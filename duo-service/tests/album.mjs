import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {webcrypto, randomBytes, createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import relay from '../worker.mjs';
const require = createRequire(import.meta.url);
const {JSDOM}=require('jsdom');
const {IDBFactory}=require('fake-indexeddb');
const access=randomBytes(32).toString('base64url');
const db = new DatabaseSync(':memory:');
db.exec('PRAGMA foreign_keys=ON;');
db.exec(readFileSync('./duo-service/drizzle/0000_lotus.sql','utf8'));
const objects = new Map(), endpoints=[];
const env = {ACCESS_HASH:createHash('sha256').update(access).digest('base64url'),DB:{
  prepare(sql) {
    const statement=db.prepare(sql);
    return {bind(...args){return {all(){return {results:statement.all(...args)}},first(){return statement.get(...args)},run(){return statement.run(...args)}}}}
  },
  batch(stmts){db.exec('BEGIN');try{const results=stmts.map(stmt=>stmt.all());db.exec('COMMIT');return results;}catch(e){db.exec('ROLLBACK');throw e}}
},BUCKET:{
  put(key,data){objects.set(key,Buffer.from(data));return {key}},
  get(key){return !objects.get(key)?null:{arrayBuffer:()=>Uint8Array.from(objects.get(key)).buffer}},
  delete(keys){keys.forEach(key=>objects.delete(key))}
}};
const config={url:'https://test.invalid/',access};
let override,offline=false;
const origin='https://appassets.androidplatform.net';
const request = async (url,options)=>{
  if(offline) throw Error('offline');
  assert.equal(options.credentials,'omit');
  assert.equal(options.redirect,'error');
  assert.equal(options.referrerPolicy,'no-referrer');
  assert(url.startsWith(config.url+'v1/'));
  const r=JSON.parse(options.body);
  assert(!options.body.includes('my-test-plaintext'));
  assert(!options.body.includes('privateKey'));
  assert(!options.body.includes('Emil & Lina'));
  assert.equal(r.token.length,43);
  endpoints.push({url,token:r.token});
  if(override)return override(url,r);
  const answer=await relay.fetch(new Request(url,{...options,headers:{...options.headers,Origin:origin}}),env);
  assert.equal(answer.headers.get('Access-Control-Allow-Origin'),origin);
  return answer;
};
// Local simulation of two physically separate handsets. The Android WebView origin,
// WebCrypto client, independent IndexedDB stores, localStorage and relay are real code.
// Only the transport and backing APIs (R2, D1, device photo store) are simulated.
const failures = [], results=[];
const deep = v=>JSON.parse(JSON.stringify(v));
const item = (stamp, text=stamp) => ({ stamp, text });
const big = item('big',randomBytes(65536).toString('base64'));
function countRows(){ return db.prepare('select count(*) as n from records').get().n; }
async function device(previous) {
  const storage=previous?.storage||new IDBFactory(), rows=previous?.rows||new Map();
  const view=new JSDOM('',{url:origin+'/assets/index.html',runScripts:'outside-only',pretendToBeVisual:true});
  const w=view.window, events=[], alarms=new Map();
  const phone={view,w,storage,events,rows,alarms,offline:false,before:null,after:null,applyHook:null,readHook:null};
  if(previous){
    for(let i=0;i<previous.w.localStorage.length;i++){
      const k=previous.w.localStorage.key(i);
      w.localStorage.setItem(k,previous.w.localStorage.getItem(k));
    }
    previous.view.window.close();
  }
  Object.defineProperty(w,'crypto',{value:webcrypto});
  Object.defineProperty(w.navigator,'onLine',{get:()=>!phone.offline});
  const realSet=w.setTimeout.bind(w), realClear=w.clearTimeout.bind(w);
  // Control the 750 ms debounce explicitly to keep race tests deterministic.
  let timer=0;
  w.setTimeout=(fn,msec,...args)=>{
    if(msec!==750)return realSet(fn,msec,...args);
    alarms.set(--timer,()=>fn(...args));
    return timer;
  };
  w.clearTimeout=id=>{if(id<0)alarms.delete(id);else realClear(id)};
  phone.flush=async()=>{for(const [id,fn] of [...alarms]){alarms.delete(id);await fn()}};
  const fetch=async(url,options)=>{
    if(phone.offline)throw Error('offline');
    const op=url.split('/').pop();
    if(phone.before)await phone.before(op);
    const response=await request(url,options);
    if(phone.after)await phone.after(op,response);
    return response;
  };
  Object.assign(w,{TextDecoder,TextEncoder,AbortController,indexedDB:storage,fetch,
    LOTUS_LOCAL:{name:'Emil & Lina'},LOTUS_DUO_CONFIG:config});
  w.LotusBookAdapter={
    inspect:async()=>new Map([...rows].map(([id,row])=>[id,{stamp:row.stamp,read:async()=>{
      if(phone.readHook)await phone.readHook(id);
      const current=rows.get(id);
      return current?.stamp===row.stamp?deep(current):null;
    }}])),
    apply:async(id,value,expected,conflict)=>{
      if(phone.applyHook)await phone.applyHook(id,value,expected,conflict);
      const localStamp=rows.get(id)?.stamp??null;
      if(expected!==localStamp)return {retry:true};
      if(value===null){rows.delete(id);return {stamp:null}}
      if(conflict&&localStamp&&localStamp>value.stamp)return {keepLocal:true};
      rows.set(id,deep(value));
      return {stamp:value.stamp};
    }
  };
  w.addEventListener('lotus:album',e=>events.push(e.detail));
  w.eval(readFileSync('./duo-link.js','utf8'));
  let albumSource=readFileSync('./duo-album.js','utf8');
  if(process.env.TEST_PATCH==='1')albumSource=albumSource.replace('const response=await link.put',"if(item && index.items[key]?.stamp==null)commit(key,id,index.items[key]?.version||0,'*pending*');const response=await link.put");
  w.eval(albumSource);
  phone.link=w.LotusDuo;phone.album=w.LotusAlbum;
  phone.edit=(id,value)=>{if(value===null)rows.delete(id);else rows.set(id,value);phone.album.changed()};
  phone.sync=()=>phone.album.sync();
  phone.reconnect=()=>{phone.offline=false;w.dispatchEvent(new w.Event('online'))};
  phone.status=()=>phone.album.status();
  await w.LotusDuo.ready;
  return phone;
}
async function pair(){
  const A=await device(),B=await device();
  await A.link.join(0);await B.link.join(1);await A.link.status();
  assert.equal(A.link.state().code,B.link.state().code);
  await A.link.confirm();await B.link.confirm();await A.link.status();
  await A.flush();await B.flush();
  assert(!A.status().error && !B.status().error);
  return [A,B];
}
async function check(name,test){
  const [A,B]=await pair();
  try{
    await test(A,B);
    results.push(name);
    console.log('PASS', name);
  }catch(e){failures.push([name,e.stack]);console.error('FAIL',name,e.message.slice(0,250));}
  finally {
    if(B.link.state().room)await B.link.leave();
    else if(A.link.state().room)await A.link.leave();
    A.w.close();B.w.close();
    assert.equal(objects.size,0);
    assert.equal(countRows(),0);
  }
}
async function stable(A,B){
  for(let i=0;i<3;i++){await A.sync();await B.sync()}
  for(const p of [A,B]){
    assert.equal(p.status().error,null);
    assert.equal(p.status().pending,0);
    assert.equal(p.status().busy,false);
  }
}
await check('Independent offline additions, restart with queued photo and reconnect', async(A,B)=>{
  A.offline=B.offline=true;
  const before=endpoints.length;
  A.edit('A',big);B.edit('B',item('b','my-test-plaintext'));
  await A.flush();await B.flush();
  for(const p of [A,B]){
    assert.equal(p.status().error,'offline');
    assert.equal(p.status().pending,1);
  }
  assert.equal(endpoints.length,before);
  assert.equal(countRows(),0);
  const N=await device(A);N.offline=true;
  await N.flush();assert.equal(N.status().pending,1);
  N.reconnect(); B.reconnect();
  await Promise.all([N.flush(),B.flush()]);await stable(N,B);
  assert.equal(N.rows.get('B').text,'my-test-plaintext');
  assert.equal(B.rows.get('A').text,big.text);
  assert.equal(objects.size,1);
  assert.equal(countRows(),2);
  assert(!N.w.localStorage.getItem('lotus:pairsync').includes('my-test-plaintext'));
  N.w.close();
});
await check('Concurrent same-ID edits converge after intentional 409 conflict',async(A,B)=>{
  A.edit('same',item('base'));await stable(A,B);
  A.edit('same',item('c'));B.edit('same',item('d'));
  let resolveHit,resolveGate;
  const hit=new Promise(resolve=>resolveHit=resolve),gate=new Promise(resolve=>resolveGate=resolve);
  B.before=async op=>{if(op==='put'){resolveHit();await gate;}};
  let code=0;
  B.after=async(op,r)=>{if(op==='put')code=r.status};
  const pb=B.sync();await hit;await A.sync();resolveGate();await pb;
  assert.equal(code,409);
  B.before=B.after=null;
  assert(B.alarms.size>0);
  await B.flush();await stable(A,B);
  assert.equal(A.rows.get('same').stamp,'d');
  assert.equal(B.rows.get('same').stamp,'d');
});
for(const first of ['delete','edit']){
  await check('Delete versus offline edit, first sync = '+first,async(A,B)=>{
    A.edit('same',big);await stable(A,B);
    A.offline=B.offline=true;
    A.edit('same',null);B.edit('same',item('z'));
    await A.flush();await B.flush();
    A.reconnect();B.reconnect();
    await (first==='delete'?A:B).flush();
    await (first==='delete'?B:A).flush();
    await stable(A,B);
    assert.equal(A.rows.size,0);assert.equal(B.rows.size,0);
    assert.equal(objects.size,0);assert.equal(countRows(),1);
    const {items}=await B.link.list('book.');
    assert.equal((await B.link.get(items[0].key)).value.value,null);
  });
}
await check('Changed stamp during apply retries and preserves newer local edit',async(A,B)=>{
  A.edit('one',item('a'));await A.sync();
  B.applyHook=async(id)=>{B.applyHook=null;B.edit(id,item('zz'));};
  await B.sync();assert.equal(B.rows.get('one').stamp,'zz');
  assert(B.alarms.size>0);await B.flush();await stable(A,B);
  assert.equal(A.rows.get('one').stamp,'zz');
});
await check('Changed stamp during read retries rather than deleting',async(A,B)=>{
  A.edit('one',item('a'));
  A.readHook=async id=>{A.readHook=null;A.edit(id,item('z'));};
  await A.sync();assert.equal(countRows(),0);assert(A.alarms.size>0);
  await A.flush();await stable(A,B);
  assert.equal(B.rows.get('one').stamp,'z');
});
await check('Local deletion during an ordinary acknowledged upload propagates',async(A,B)=>{
  A.edit('soonDeleted',big);
  A.after=async op=>{if(op==='put'){A.after=null;A.edit('soonDeleted',null);}};
  await A.sync();await A.flush();await stable(A,B);
  assert.equal(A.rows.size,0);assert.equal(B.rows.size,0);assert.equal(objects.size,0);
});
await check('Offline after first acknowledgement, restart without duplicate writes',async(A,B)=>{
  A.edit('one',item('a'));A.edit('two',item('b'));
  A.after=async op=>{if(op==='put'){A.after=null;A.offline=true}};
  await A.sync();assert.equal(A.status().pending,1);assert.equal(A.status().error,'offline');
  const first=db.prepare('select version from records').get().version;
  const N=await device(A);await N.flush();await stable(N,B);
  assert.equal(countRows(),2);assert.equal(B.rows.size,2);
  assert.equal(db.prepare('select min(version) as least from records').get().least,first);
  N.w.close();
});
await check('Lost first PUT acknowledgement followed by local deletion does not resurrect',async(A,B)=>{
  A.edit('never-restore',big);
  A.after=async op=>{if(op==='put'){A.after=null;A.offline=true;throw Error('ack lost')}};
  await A.sync();
  assert.equal(objects.size,1);
  assert.equal(A.status().error,'offline');
  A.edit('never-restore',null);await A.flush();
  console.log('  Lost-ack deletion pending while offline:',A.status().pending);
  A.reconnect();await A.flush();await stable(A,B);
  assert.equal(A.rows.size,0,'deleted photo reappeared on the originating device');
  assert.equal(B.rows.size,0,'deleted photo appeared on the other device');
  assert.equal(objects.size,0);
});
await check('Lost ACK after re-creating an ID that had a tombstone',async(A,B)=>{
  A.edit('replace',item('old'));await stable(A,B);
  A.edit('replace',null);await stable(A,B);
  assert.equal(B.rows.size,0);
  A.edit('replace',big);
  A.after=async op=>{if(op==='put'){A.after=null;A.offline=true;throw Error('ack lost')}};
  await A.sync();
  assert.equal(objects.size,1);
  A.edit('replace',null);await A.flush();
  A.reconnect();await A.flush();await stable(A,B);
  assert.equal(A.rows.size,0,'deleted replacement reappears');
  assert.equal(B.rows.size,0);assert.equal(objects.size,0);
});
await check('Re-pair starts a new independent cursor',async(A,B)=>{
  A.edit('shared',big);await stable(A,B);
  const oldRoom=A.link.state().room;
  await A.link.leave();await B.sync();
  await B.link.join(1);await A.link.join(0);await B.link.status();
  await A.link.confirm();await B.link.confirm();await A.link.status();
  assert.notEqual(A.link.state().room,oldRoom);
  A.edit('local2',item('two'));
  await stable(A,B);
  assert.equal(countRows(),2);
  assert.equal(B.rows.get('local2').stamp,'two');
});
await check('Deferral during a game or hidden window',async(A,B)=>{
  const game=A.w.document.createElement('lotus-duell');A.w.document.body.append(game);
  A.edit('game',item('foo'));await A.flush();
  assert.equal(countRows(),0);game.remove();await A.sync();assert.equal(countRows(),1);
  Object.defineProperty(B.w.document,'hidden',{value:true, configurable:true});
  await B.sync();assert.equal(B.rows.size,0);
  delete B.w.document.hidden;
  await B.sync();assert.equal(B.rows.size,1);
});
await check('List pagination across 203 records, re-pull is idempotent',async(A,B)=>{
  for(let i=0;i<203;i++)A.edit('spread-'+i,item('v'+i));
  await A.sync();await B.sync();
  assert.equal(B.rows.size,203);
  const n=endpoints.length;await B.sync();
  assert.equal(endpoints.length,n+1);
});
await check('Unpair deletes all remote data, retains local album copies',async(A,B)=>{
  A.edit('photo',big);await stable(A,B);
  await A.link.leave();await B.sync();
  assert.equal(B.link.state().paired,false);
  assert.equal(countRows(),0);assert.equal(objects.size,0);
  assert.equal(A.rows.size,1);assert.equal(B.rows.size,1);
});
console.log(results.length,'passed,',failures.length,'failed');
if(failures.length){console.error(failures.map(([name,err])=>[name,err.slice(0,500)]));process.exitCode=1;}

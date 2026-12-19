/* Local only. Run "node duo-service/tests/fotopass.mjs" from the workspace. No APK, no real data, no network. */
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {webcrypto,randomBytes,createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {setTimeout as delay} from 'node:timers/promises';
import {runInContext} from 'node:vm';
import assert from 'node:assert/strict';
import relay from '../worker.mjs';
const require=createRequire(import.meta.url);
const {JSDOM}=require('jsdom');
const {IDBFactory}=require('fake-indexeddb');
const access=randomBytes(32).toString('base64url');
const db=new DatabaseSync(':memory:');
db.exec('PRAGMA foreign_keys=ON;');
const get=p=>readFileSync(p,'utf8');
db.exec(get('duo-service/drizzle/0000_lotus.sql'));
const objects=new Map();
const env={ACCESS_HASH:createHash('sha256').update(access).digest('base64url'),DB:{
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
const config={url:'https://test.invalid/',access},origin='https://appassets.androidplatform.net';
const events=[],errors=[],devices=[];
const fixture={
  name:'Emil & Lina',from:'Testperson',greeting:'Einladung zu einer Testreise',url:'https://test.invalid/itinerary',
  start:new Date(Date.now()-72*3600*1000).toISOString().slice(0,10),days:[{id:'hanoi',title:'Testtag',note:'',events:[]},{id:'lanha',title:'Testschiff',note:'',events:[]}],letters:['Testbrief','Erinnerung an das Schiff'],
  hotels:Object.fromEntries(['hanoi','lanha','cantho','saigon','muine','siemreap','luang'].map(id=>[id,{name:'Testhaus',address:'Testort'}]))
};
function checkErrors(){
  if(errors.length)throw errors[0];
}
async function until(test,label,timeout=5000){
  const end=Date.now()+timeout;
  do {checkErrors();if(test())return;await delay(15);}while(Date.now()<end);
  console.error('last actions',events.slice(-14));
  for (const {d} of devices)console.error((d.querySelector('#sheet')?.textContent||'').slice(0,260),d.querySelector('lotus-duell')?.shadowRoot?.querySelector('main')?.textContent?.slice(0,220));
  throw new Error('timeout '+label);
}
const click=(node,desc)=>{
  assert(node,'no such button: '+desc);
  assert(!node.disabled,'disabled: '+desc);
  node.click();
};
async function device(i,storage=new IDBFactory(),local={}){
  const dom=new JSDOM(get('index.html'),{url:origin+'/assets/index.html',runScripts:'outside-only',pretendToBeVisual:true});
  const w=dom.window,d=w.document;
  for(const [k,v] of Object.entries(local)) w.localStorage.setItem(k,v);
  const x={i,w,d,storage,offset:0,albumCount:0,offline:false};
  devices.push(x);
  w.addEventListener('error',e=>errors.push(e.error||new Error(e.message)));
  w.Date.now=()=>Date.now()+x.offset;
  w.scrollTo=()=>{}; w.matchMedia=()=>({matches:false});
  w.HTMLElement.prototype.scrollIntoView=()=>{};
  w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};
  w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'));};
  Object.defineProperty(w,'crypto',{value:webcrypto});
  Object.defineProperty(w,'innerWidth',{value:i===0?320:390});
  Object.defineProperty(w.navigator,'onLine',{get:()=>!x.offline});
  Object.assign(w,{
    TextDecoder,TextEncoder,AbortController,indexedDB:storage,
    LotusAndroid:{exportDiary(){},exportPass(){},startVoices(){},canSpeak(){return true},sayPhrase(){}},
    
    fetch:async(url,options)=>{
      if (String(url).startsWith('https://api.open-meteo.com/v1/forecast?')) throw new Error('forecast offline');
      if(x.offline)throw new Error('offline');
      try{
        assert.match(url,/^https:\/\/test\.invalid\/v1\/(join|status|confirm|leave|get|put|list)$/);
        assert.equal(options.credentials,'omit');
        assert.equal(options.redirect,'error');
        assert.equal(options.referrerPolicy,'no-referrer');
        assert.doesNotMatch(options.body,/Emil & Lina|Testbrief|Testhaus|privateKey|data:image|Bildunterschrift|Unser Boot|Sonnenuntergang|Abendlicht/);
        const rq=JSON.parse(options.body);
        assert.equal(rq.token.length,43);
        if(rq.key)assert.match(rq.key,/^(?:game|book\.[a-f0-9]{64})$/);
        const response=await relay.fetch(new Request(url,{...options,headers:{...options.headers,Origin:origin}}),env);
        events.push([i,url.split('/').pop(),response.status]);
        assert.equal(response.headers.get('Access-Control-Allow-Origin'),origin);
        return response;
      }catch(e){errors.push(e);throw e;}
    }
  });
  w.Blob=Blob;
  w.FileReader=class {
    async readAsDataURL(blob){this.result='data:'+blob.type+';base64,'+Buffer.from(await blob.arrayBuffer()).toString('base64');this.onload?.({target:this});this.onloadend?.({target:this})}
  };
  w.URL.createObjectURL=b=>URL.createObjectURL(b);
  w.URL.revokeObjectURL=u=>URL.revokeObjectURL(u);
  x.changes=[];
  w.addEventListener('reise:fotobuch', e=>x.changes.push(e.detail.quelle));
  const scripts=[...d.scripts].map(script=>script.getAttribute('src')).filter(name=>name&&!name.startsWith('duo-'));
  for(const file of [...scripts,'duo-link.js','duo-book.js','duo-album.js','duo-games.js','duo-ui.js']){
    if(file==='gift.js'){
      w.LOTUS_DUO_CONFIG=structuredClone(config);w.LOTUS_LOCAL=structuredClone(fixture);w.LOTUS_GIFT=null;
      continue;
    }
    const source=get(file); runInContext(source,dom.getInternalVMContext(),{filename:file});
  }
  await w.LotusDuo.ready;
  await delay(25);
  const q=sel=>d.querySelector(sel);
  const game=()=>q('lotus-duell')?.shadowRoot;
  const btn=cmd=>game()?.querySelector('[data-cmd="'+cmd+'"]');
  Object.assign(x,{
    q,btn,game,state:()=>w.LotusDuo.state(),
    back:()=>assert(w.lotusBack()),
    tap:cmd=>click(q('[data-do="'+cmd+'"]'),cmd),
    bar:()=>click(q('button[data-duo-bar]'),'duo-bar'),
    duo:cmd=>click(q('#sheet [data-duo="'+cmd+'"]'),cmd),
    move:cmd=>click(btn(cmd),cmd),
    resume:()=>{x.offset+=16000;d.dispatchEvent(new w.Event('visibilitychange'));}
  });
  x.data=w.REISE_FOTOBUCH.daten;
  x.sync=async()=>{await w.LotusAlbum.sync();assert.equal(w.LotusAlbum.status().error,null);};
  x.list=async()=>JSON.parse(JSON.stringify(await x.data.liste()));
  x.pass=()=>x.q('reise-fotopass')?.shadowRoot;
  x.pic=id=>x.pass()?.querySelector('[data-b="'+id+'"]');
  x.quote=id=>x.pass()?.querySelector('[data-z="'+id+'"]');
  if(x.q('#sheet')?.open)x.back();
  x.tap('nav:diary');
  await until(()=>x.pass()?.querySelector('[data-klapp="hanoi"]'),'Fotopass visible');
  if(x.pass().querySelector('[data-klapp="hanoi"]').getAttribute('aria-expanded')!=='true')x.pass().querySelector('[data-klapp="hanoi"]').click();
  checkErrors();
  return x;
}
const countRecords=()=>db.prepare('SELECT count(*) n FROM records').get().n;
const synthetic=(size)=>new Blob([Buffer.from([255,216,255]),randomBytes(size),Buffer.from([255,217])],{type:'image/jpeg'});
const tag=fixture.start;
let counter=Date.now()-180000;
const now=()=>++counter;
const photos=new Map();
const newPhoto=(id,person,task,text,fp=randomBytes(16).toString('hex'))=>{
  const gross=synthetic(72000),klein=synthetic(4800);
  photos.set(id,{gross,klein});
  return {id,tag,wann:tag+'T12:15:00',b:1800,h:1200,g:gross.size,text,wer:person,stern:person==='Lina',auftrag:task,fp,geaendert:now()};
};
const newQuote=(id,person,text)=>({id,tag,text,wer:person,zeit:now(),geaendert:now()});
const changed=(row,text)=>({...row,text,geaendert:now()});
const take=async (x,pack)=>{
  const changes=await x.data.uebernimm(pack,async (id,art)=>photos.get(id)?.[art]);
  assert.equal(changes.fehlend.length,0);
  return changes;
};
const linked=async(a,b)=>{
  const d=a.w.LotusDuo,e=b.w.LotusDuo;
  await d.join(0);await e.join(1);await d.status();assert.equal(d.state().code,e.state().code);
  await d.confirm();await e.confirm();await d.status();
};
async function sync(a,b){
  // A timer can already have started a pass before these edits. Let that
  // pass finish and allow each phone to observe a retried conditional write.
  for(const x of [a,b,a,b,a,b,a,b]) {
    await until(()=>!x.w.LotusAlbum.status().busy,'sync idle');
    await x.sync();
  }
  checkErrors();
}
async function same(a,b){
  const aa=await a.list(),bb=await b.list();
  assert.deepEqual(aa.bilder,bb.bilder);
  assert.deepEqual(aa.zitate,bb.zitate);
  assert.deepEqual(aa.geloescht.toSorted((a,b)=>a.id.localeCompare(b.id)),bb.geloescht.toSorted((a,b)=>a.id.localeCompare(b.id)));
  return aa;
}
async function verifyImage(x,id) {
 const images=photos.get(id);
 for(const [art,prop] of [['gross','bild'],['klein','klein']]){
  const expected=Buffer.from(await images[art].arrayBuffer()),got=await x.data[prop](id);
  assert(got instanceof Blob);assert.equal(got.type,'image/jpeg');
  assert(Buffer.from(await got.arrayBuffer()).equals(expected),art+' payload changed for '+id);
 }
}
const gone=(id,art)=>({id,art,zeit:now()});
const display=(x,id,quoteId)=>x.pic(id)&&x.quote(quoteId);
const stable=async(a,b)=>{
 const n=events.filter(e=>e[1]==='put').length;
 await sync(a,b);
 assert.equal(events.filter(e=>e[1]==='put').length,n,'unexpected new uploads at rest');
};
try{
 const a=await device(0),b=await device(1);
 a.w.localStorage.setItem('lotus:note:'+tag,JSON.stringify('Privat-merken-059791'));
 const pa=newPhoto('firstphoto001','Emil','station:hanoi','Sonnenuntergang 🌇');
 const pb=newPhoto('otherphoto002','Lina','aufgabe:hanoi-1','Unser Boot <3 & Grüße');
 const qa=newQuote('quotation001','Lina','Eine kleine Nachricht!'),qb=newQuote('quotation002','Emil','Zitat & <Satz>');
 assert.equal((await take(a,{bilder:[pa],zitate:[qa]})).neu,1);
 assert.equal((await take(b,{bilder:[pb],zitate:[qb]})).neu,1);
 await verifyImage(a,pa.id);await verifyImage(b,pb.id);
 await until(()=>display(a,pa.id,qa.id)&&display(b,pb.id,qb.id),'local additions rendered');
 assert.equal(countRecords(),0);
 if(process.env.SEED_ONLY){
   console.log('PASS Claude Fotopass local seed');
   a.pic(pa.id).click();
   const edit=a.pass().querySelector('dialog[open]');
   await take(a,{geloescht:[gone(pa.id,'bild')]});
   const field=edit.querySelector('textarea');field.value='stale draft';field.dispatchEvent(new a.w.Event('input'));
   edit.querySelector('[data-zu]').click();await delay(100);
   const r=await device(0,a.storage,{...a.w.localStorage});
   assert.equal((await r.list()).bilder.length,0); assert.equal((await r.list()).geloescht.length,1);
 }
 else{
 await linked(a,b);
 a.offline=b.offline=true;
 for(const x of [a,b]){
  await x.w.LotusAlbum.sync();
  assert.equal(x.w.LotusAlbum.status().error,'offline');
  assert.equal(x.w.LotusAlbum.status().pending,2);
 }
 a.offline=b.offline=false;
 await Promise.all([a.sync(),b.sync()]);await sync(a,b);
 const initial=await same(a,b);
 assert.equal(b.w.localStorage.getItem('lotus:note:'+tag),null);
 for(const entry of (await b.w.LotusDuo.list('book.')).items) {
  const decoded=await b.w.LotusDuo.get(entry.key);
  assert(!JSON.stringify(decoded.value).includes('Privat-merken-059791'));
 }
 assert.equal(initial.bilder.length,2);assert.equal(initial.zitate.length,2);
 await until(()=>display(b,pa.id,qa.id)&&display(a,pb.id,qb.id),'peer photos and quotes in visible Fotopass');
 for(const x of [a,b]){
  await verifyImage(x,pa.id);await verifyImage(x,pb.id);
  assert(x.quote(qb.id).textContent.includes(qb.text));
  assert(x.pic(pb.id).textContent.includes(pb.text));
  assert.equal(x.w.REISE_FOTOBUCH.test.stand('hanoi').n,2);
  assert.equal(x.w.REISE_FOTOBUCH.test.stand('hanoi').stempel,tag);
 }
 await stable(a,b);
 console.log('PASS both directions offline additions, quotes, metadata, gross and klein JPEG bytes, joint stamp, automatic refresh');
 const paNew=changed(pa,'Abendlicht'), pbNew=changed(pb,'Neuer Bildtext');
 const qaNew=changed(qa,'Andere Erinnerung'), qbNew=changed(qb,'Heute! <3');
 assert.equal((await take(b,{bilder:[paNew],zitate:[qaNew]})).geaendert,1);
 assert.equal((await take(a,{bilder:[pbNew],zitate:[qbNew]})).geaendert,1);
 await sync(a,b);
 const revised=await same(a,b);
 for(const target of [paNew,pbNew,qaNew,qbNew]){
  const row=[...revised.bilder,...revised.zitate].find(x=>x.id===target.id);
  assert.equal(row.text,target.text);
 }
 await stable(a,b);
 console.log('PASS edits from both phones to the other person’s photos and quotes');
 const first=changed(paNew,'Früher'),second=changed(paNew,'Später');
 await take(a,{bilder:[first]});await take(b,{bilder:[second]});
 await sync(a,b);
 assert.equal((await same(a,b)).bilder.find(x=>x.id===pa.id).text,'Später');
 console.log('PASS same photo edited on both devices, newer timestamp wins');
 await take(a,{geloescht:[gone(pb.id,'bild'),gone(qb.id,'zitat')]});
 await take(b,{geloescht:[gone(pa.id,'bild'),gone(qa.id,'zitat')]});
 await sync(a,b);
 const removed=await same(a,b);
 assert.equal(removed.bilder.length,0);assert.equal(removed.zitate.length,0);assert.equal(removed.geloescht.length,4);
 for(const x of [a,b]){
  assert.equal(await x.data.bild(pa.id),undefined);assert.equal(await x.data.klein(pb.id),null);
  assert.equal(x.w.REISE_FOTOBUCH.test.stand('hanoi').n,0);
 }
 await until(()=>!a.pic(pa.id)&&!b.pic(pb.id)&&!a.quote(qa.id)&&!b.quote(qb.id),'remote removals in both UI views');
 await stable(a,b);
 assert.equal(objects.size,0);
 console.log('PASS deleting both types from either phone removes images and refreshes the UI on both phones');
 const d=await device(1,b.storage,{...b.w.localStorage});await sync(d,a);
 assert.equal((await d.list()).bilder.length,0);
 console.log('PASS deletion persisted through restart');
 const beforeQuote=events.filter(e=>e[1]==='put').length;
 const newButton=a.pass().querySelector('[data-neuzitat]');
 assert(newButton);newButton.click();
 const editor=a.pass().querySelector('dialog[open]');
 assert(editor);
 editor.querySelector('textarea').value='Zitat vom UI';
 editor.querySelector('[data-ok]').click();
 await until(()=>a.changes.includes('lokal'),'local event on quote');
 const fromUI=(await a.list()).zitate.find(r=>r.text==='Zitat vom UI');
 assert(fromUI);
 await until(()=>events.filter(e=>e[1]==='put').length>beforeQuote,'auto upload from local event');
 await d.sync();
 await until(()=>d.quote(fromUI.id),'UI quote appears on other phone');
 d.quote(fromUI.id).click();
 const edit=d.pass().querySelector('dialog[open]');
 edit.querySelector('textarea').value='Zitat überarbeitet';edit.querySelector('[data-ok]').click();
 await until(()=>d.quote(fromUI.id).textContent.includes('überarbeitet'),'quote saved');
 await sync(d,a);
 assert(a.quote(fromUI.id).textContent.includes('überarbeitet'));
 a.quote(fromUI.id).click();a.pass().querySelector('dialog[open] [data-weg]').click();
 await until(()=>!a.quote(fromUI.id),'quote removed in UI');
 await sync(a,d);
 assert(!d.quote(fromUI.id));
 console.log('PASS original quote editor add, event-driven sync, peer edit and delete');
 {
   const q=newQuote('edgequote001','Emil','base');
   await take(a,{zitate:[q]});await sync(a,d);
   const v1=changed(q,'caption v1'),v2={...v1,text:'caption v2'};
   await take(a,{zitate:[v1]});await take(d,{zitate:[v2]});await sync(a,d);
   const qA=(await a.list()).zitate.find(x=>x.id===q.id),qD=(await d.list()).zitate.find(x=>x.id===q.id);
   assert.equal(qA.text,qD.text);
   const di1=newPhoto('samefile001','Emil','station:hanoi','my photo');
   const di2={...di1,id:'samefile002'};photos.set(di2.id,photos.get(di1.id));
   await take(a,{bilder:[di1]});await take(d,{bilder:[di2]});await sync(a,d);await stable(d,a);
   assert.equal((await same(a,d)).bilder.length,2);
   const remove=gone(di1.id,'bild');await take(a,{geloescht:[remove]});await sync(a,d);
   assert.equal((await same(a,d)).bilder.length,1);
 }
 checkErrors();
 console.log('PASS',events.length,'local transactions');
 }
} finally{for(const {w} of devices)w.close();db.close();}

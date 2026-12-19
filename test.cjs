
// Run with Node 20+ from the project root. Only synthetic travel data are used.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path'),os=require('node:os'),crypto=require('node:crypto');
const {execFileSync}=require('node:child_process');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
const env={window:{}, HTMLElement:class {}, customElements:{get(){},define(){}}, console};
env.window=env;
vm.createContext(env);
for (const file of ['guide.js','phrases.js','extras.js','safety.js','claude/module.js'])vm.runInContext(read(file),env,{filename:file});
const ids=env.REISE_MODULE.orte;
assert.equal(ids.length,7);
for (const id of ids){
 const place=env.GUIDE[id];
 assert.ok(place.ideas.length>=5&&place.facts.length>=3&&place.sources.length);
 assert.ok(place.ideas.some(v=>v.min<=30));
 assert.equal(env.REISE_EXTRAS[id].filter(v=>v.kind==='Foto-Aufgabe').length,4);
}
for (const c of ['vn','kh','la']){
 assert.ok(env.WORDS[c].phrases.length>=16);
 assert.ok(env.SAFETY[c].numbers.length>=3);
 assert.ok(env.SAFETY[c].numbers.every(n=>/^\+?\d+$/.test(n.tel)));
}
const {oaqStart,oaqZuege,oaqZug}=env.REISE_MODULE.test;
for(let seed=0;seed<30;seed++){
 let s=oaqStart();
 while(!s.ende){
  const moves=oaqZuege(s);
  assert.ok(moves.length&&s.zug<160);
  s=oaqZug(s,...moves[(seed+s.zug*3)%moves.length]).s;
  const total=[...s.dan,...s.punkte].reduce((a,b)=>a+b)+10*Object.values(s.quan).filter(Boolean).length;
  assert.equal(total,70);
 }
}
async function testSW(scope){
 const handlers={},saved=new Map(),storage=new Map();
 const cache={async addAll(rs){
  for(const r of rs){
   const file=new URL(r.url).href.slice(scope.length)||'index.html';
   const bytes=fs.readFileSync(path.join(__dirname,file));
   if(file!=='index.html')assert.equal('sha256-'+crypto.createHash('sha256').update(bytes).digest('base64'),r.integrity,file);
   saved.set(r.url,new Response(bytes,{headers:{'Content-Type':file==='index.html'?'text/html':'application/octet-stream'}}));
  }
 },match:async key=>saved.get(key),keys:async()=>[...saved.keys()].map(url=>({url}))};
 const caches={async open(k){storage.set(k,cache);return cache},has:async k=>storage.has(k),keys:async()=>[...storage.keys()],match:cache.match};
 vm.runInNewContext(read('sw.js'),{self:{registration:{scope},clients:{claim(){}},addEventListener:(k,fn)=>handlers[k]=fn},URL,Request,Response,caches,fetch(){throw Error('Network disabled')}});
 for(const step of ['install','activate'])await new Promise(resolve=>handlers[step]({waitUntil:resolve}));
 for(const file of ['index.html','','?reopen','app.js','gift.js','claude/module.js','bucht.webp']){
  const res=await new Promise(resolve=>handlers.fetch({request:new Request(scope+file),respondWith:resolve}));
  assert.ok(res?.ok,file);
 }
 let status;
 const ready=async()=>{await new Promise(resolve=>handlers.message({data:'REISE_OFFLINE_STATUS',ports:[{postMessage:d=>{status=d}}],waitUntil:resolve}));return status.ready};
 assert.equal(await ready(),true);
 saved.delete(scope+'app.js');assert.equal(await ready(),false);
}
async function testSeal(){
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'lotus-'));
 try{
  fs.mkdirSync(path.join(tmp,'out'));
  const test={days:[{id:'hanoi',title:'Demo'}]};
  fs.writeFileSync(path.join(tmp,'sample.json'),JSON.stringify(test));
  execFileSync(process.execPath,[path.join(__dirname,'seal.cjs'),'sample.json','out/gift.js','test.private'],{cwd:tmp});
  const data={};vm.runInNewContext(fs.readFileSync(path.join(tmp,'out/gift.js'),'utf8'),{window:data});
  const key=Buffer.from(fs.readFileSync(path.join(tmp,'test.private'),'utf8'),'base64url');
  const bytes=Buffer.from(data.LOTUS_GIFT,'base64');
  const k=await crypto.webcrypto.subtle.importKey('raw',key,'AES-GCM',false,['decrypt']);
  const result=await crypto.webcrypto.subtle.decrypt({name:'AES-GCM',iv:bytes.subarray(0,12)},k,bytes.subarray(12));
  assert.deepEqual(JSON.parse(new TextDecoder().decode(result)),test);
 }finally{fs.rmSync(tmp,{recursive:true,force:true})}
}
(async()=>{
 for(const match of read('index.html').matchAll(/<script src="([^"]+)"/g))new vm.Script(read(match[1]),{filename:match[1]});
 await testSW('https://example.org/');
 await testSW('https://example.org/Reise/');
 await testSeal();
 console.log('OK · Guide, phrases, SOS, 28 photo tasks, game scoring, offline manifest, navigation and gift round-trip.');
})().catch(err=>{console.error(err);process.exitCode=1});


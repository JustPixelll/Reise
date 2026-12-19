
// Run with Node 20+ from the project root. Only synthetic travel data are used.
require('./claude/mitbringsel.test.cjs');
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path'),os=require('node:os'),crypto=require('node:crypto');
const {execFileSync}=require('node:child_process');
require('./claude/funfacts.test.cjs');
require('./claude/quiz.test.cjs');
require('./claude/helfer.test.cjs');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
const env={window:{}, setTimeout, Blob, DataView, ArrayBuffer, TextEncoder, TextDecoder, URL, crypto:crypto.webcrypto, addEventListener(){}, dispatchEvent(){}, Event:class {}, CustomEvent:class {}, HTMLElement:class {}, customElements:{get(){},define(){}}, console};
env.window=env;
vm.createContext(env);
for (const file of ['guide.js','phrases.js','extras.js','safety.js','claude/module.js','claude/fotobuch.js','claude/sprachkurs.js'])vm.runInContext(read(file),env,{filename:file});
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
// Language course: every lesson sentence exists once per country, and the building blocks add up to it.
{
 const {lektionen,hilfen,saetze,test}=env.REISE_KURS,W=env.REISE_MODULE.sprache;
 const plain=t=>t.toLowerCase().replace(/[\s.,!?…។/]/g,'');
 for(const c of ['vn','kh','la']){
  const all=W.saetze(c),keys=lektionen.flatMap(l=>l.saetze||[]);
  assert.equal(new Set(all.map(p=>p.de)).size,all.length,'Doppelter Satz '+c);
  assert.ok(all.every(p=>p.de&&p.local&&p.say&&p.group));
  assert.equal(saetze[c].length,saetze.vn.length);
  for(const de of keys){
   const p=all.find(x=>x.de===de),h=hilfen[c][de];
   assert.ok(p&&h&&h.t,c+' '+de);
   if(h.b){
    assert.equal(plain(h.b.map(b=>b[0]).join('')),plain(p.local),c+' '+de);
    assert.equal(plain(h.b.map(b=>b[1]).join('')),plain(p.say),c+' '+de);
   }
  }
  assert.ok(Object.keys(hilfen[c]).every(de=>keys.includes(de)));
  for(const l of lektionen)for(let n=0;n<25;n++){
   const plan=test.planLektion(c,l);
   assert.ok(plan.length>=12&&plan.length<=24,c+' '+l.id+' '+plan.length);
   for(const s of plan)if(s.pool&&s.art!=='bauen')assert.ok(test.anders(s.p,s.pool,2).length===2,c+' '+l.id+' '+s.art+' '+s.p.de);
   assert.equal(plan.filter(s=>s.art==='lage').length,l.zahlen?1:Math.min(3,l.lagen.length));
   assert.equal(plan.at(-1).art,'paare');
  }
 }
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
async function testFotopass(){
 const T=env.REISE_FOTOBUCH.test;
 // Every task resolves to text and an existing woodcut, every day offers work, nothing is asked twice.
 for(const id of T.IDS()){const a=T.aufgabe(id);assert.ok(a?.titel&&a.text&&env.REISE_MODULE.test.MOTIVE[a.motiv],id)}
 for(const ort of ids)for(let n=1;n<=5;n++){
  const seen=[];
  for(let k=0;k<n;k++){const l=T.tagesliste(ort,k,n,false);assert.ok(l.length>=3&&l.length<=5);assert.equal(l[0].art,'zwei');seen.push(...l.map(a=>a.id))}
  assert.equal(new Set(seen).size,seen.length,ort+n);
  for(let q=1;q<=4;q++)assert.ok(seen.includes('aufgabe:'+ort+'-'+q),ort+q);
 }
 assert.equal(T.namensZeit('IMG-20261222-WA0003.jpg'),'2026-12-22T12:00:00');
 assert.equal(T.namensZeit('1000012345.jpg'),null);
 // The finished book must contain every photo, every quote and the full text of every note.
 for(const n of [0,1,2,3,5,6,7,11,16,23,60]){
  const tageListe=['2026-01-01','2026-01-02','2026-01-03'].map((tag,i)=>({tag,datum:tag,ort:i<2?'hanoi':'lanha',titel:'Demo',nr:i+1,programm:[]}));
  const bilder=Array.from({length:n},(_,i)=>({id:'b'+i,tag:tageListe[(i*i)%3].tag,b:[4,3,16][i%3],h:[3,4,9][i%3],text:i%7===3?'Demo '.repeat(20):'',wer:'',stern:i%9===2,auftrag:i===1?'station:hanoi':''}));
  const zitate=Array.from({length:n%8},(_,i)=>({id:'z'+i,tag:tageListe[i%3].tag,text:'Demo '+i,wer:''}));
  const lang=('Ein Satz für die Notiz. ').repeat(n*9).trim();
  const buch=T.plane({bilder,zitate,tageListe,notizen:lang?{'2026-01-02':lang}:{},stempel:{}});
  const drin=new Set(buch.filter(s=>['kapitel','tag','gross'].includes(s.art)).flatMap(s=>[s.bild,...(s.bilder||[])]).filter(Boolean).map(b=>b.id));
  assert.equal(drin.size,n,'Fotos '+n);
  assert.equal(buch.flatMap(s=>s.worte||[]).length,zitate.length,'Zitate '+n);
  assert.equal(buch.filter(s=>s.art==='tag').map(s=>s.text).filter(Boolean).join(' '),lang,'Notiz '+n);
 }
 const daten=[['a.json',new Blob(['{}'])],['bilder/ä.jpg',new Blob([new Uint8Array(70000).fill(7)])]];
 const z=await T.zip(daten.map(([n,b])=>[n,async()=>b])),u=await T.unzip(z);
 for(const [n,b] of daten)assert.deepEqual(Buffer.from(await u.get(n).arrayBuffer()),Buffer.from(await b.arrayBuffer()));
 await assert.rejects(T.unzip(new Blob(['kein zip'])));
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
 await testFotopass();
 console.log('OK · Guide, phrases, language course, SOS, photo pass, travel book, game scoring, offline manifest, navigation and gift round-trip.');
})().catch(err=>{console.error(err);process.exitCode=1});


/* Local only. Run "node duo-service/tests/interaction.mjs" from the workspace. No APK, no real data, no network. */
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
const bookV2=get('index.html').includes('claude/fotobuch.js');
console.log('Testing','Fotopass',bookV2?'v2':'v1');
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
  start:new Date().toISOString().slice(0,10),days:[{id:'hanoi',title:'Testtag',note:'',events:[]}],letters:['Testbrief'],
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
    LotusAlbum:{sync:async()=>{x.albumCount++},status:()=>({time:x.albumCount?Date.now():0})},
    fetch:async(url,options)=>{
      if (String(url).startsWith('https://api.open-meteo.com/v1/forecast?')) throw new Error('forecast offline');
      if(x.offline)throw new Error('offline');
      try{
        assert.match(url,/^https:\/\/test\.invalid\/v1\/(join|status|confirm|leave|get|put|list)$/);
        assert.equal(options.credentials,'omit');
        assert.equal(options.redirect,'error');
        assert.equal(options.referrerPolicy,'no-referrer');
        assert.doesNotMatch(options.body,/"(?:Emil|Lina|Testbrief|Testhaus|privateKey|questions|chosen)"/);
        const rq=JSON.parse(options.body);
        assert.equal(rq.token.length,43);
        if(rq.key)assert.equal(rq.key,'game');
        const response=await relay.fetch(new Request(url,{...options,headers:{...options.headers,Origin:origin}}),env);
        events.push([i,url.split('/').pop(),response.status]);
        assert.equal(response.headers.get('Access-Control-Allow-Origin'),origin);
        return response;
      }catch(e){errors.push(e);throw e;}
    }
  });
  const scripts=[...d.scripts].map(script=>script.getAttribute('src')).filter(name=>name&&!name.startsWith('duo-'));
  for(const file of [...scripts,'duo-link.js','duo-games.js','duo-ui.js']){
    if(file==='gift.js'){
      w.LOTUS_DUO_CONFIG=structuredClone(config);w.LOTUS_LOCAL=structuredClone(fixture);w.LOTUS_GIFT=null;
      continue;
    }
    runInContext(get(file),dom.getInternalVMContext(),{filename:file});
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
  checkErrors();
  return x;
}
const countRecords=()=>db.prepare('SELECT count(*) n FROM records').get().n;
try{
  const a=await device(0),b=await device(1);
  for(const x of [a,b]){
    assert(x.q('#sheet[open]').textContent.includes(fixture.greeting));x.back();
    if(!bookV2)assert.equal(x.q('[data-status]').textContent,'Offline bereit');
    assert.match(x.q('.quick + button[data-duo-bar]').textContent,/Zu zweit/);
    assert.equal(x.d.querySelectorAll('[data-duo-bar]').length,1);
    x.tap('nav:more');await until(()=>x.q('#main .tools')&&x.q('#main .duoBar'),'settings CTA');
    if(bookV2){
      x.tap('install');assert.match(x.q('#sheet').textContent,/Offline bereit|Flugmodus/);x.back();
      assert.equal(x.d.querySelectorAll('.tools [data-do="buch"]').length,1);
      if(x.q('.tools [data-duo="book"]'))console.warn('Duplicate book CTA in Mehr, remove injected book button');
    }
    assert.equal(x.d.querySelectorAll('[data-duo-bar]').length,1);
    x.bar();assert.match(x.q('#sheet').textContent,/Wessen Handy/);x.back();
    if(bookV2){
      x.tap('nav:diary');
      const photo=()=>x.q('reise-fotopass')?.shadowRoot;
      await until(()=>photo()?.querySelector('[data-duo]'),'Claude photo CTA');
      click(photo().querySelector('[data-duo]'),'Fotopass setup');
      assert.match(x.q('#sheet').textContent,/Wessen Handy/);x.back();
      if(x.d.querySelectorAll('.duoBar').length>1)throw new Error('Duplicate photo bars');
    }
    x.tap('nav:home');await until(()=>x.q('.quick + .duoBar'),'home CTA');
    if(bookV2)assert.ok(x.q('reise-foto-heute'));
  }
  assert.equal(events.length,0);
  a.bar();
  b.tap('spiele');await until(()=>b.q('#duo-games-open + reise-spiele'),'game extension');
  b.duo('game');
  for(const x of [a,b]){
    assert.equal(x.q('[data-duo="join0"] strong').textContent,'Emil');
    assert.equal(x.q('[data-duo="join1"] strong').textContent,'Lina');
  }
  assert.equal(events.length,0);
  console.log('PASS home & Mehr mount once, app menus and no pre-consent traffic');
  a.duo('check');
  await until(()=>a.q('#sheet').textContent.includes('Test bestanden'),'single-phone test');
  assert.equal(a.state().room,null);
  assert.equal(db.prepare('SELECT count(*) n FROM rooms').get().n,0);
  assert.equal(db.prepare('SELECT count(*) n FROM devices').get().n,0);
  assert.equal(countRecords(),0);
  assert.deepEqual(events.map(x=>x[1]),['status']);
  console.log('PASS single-device check creates no room and no devices');
  a.duo('join0');
  await until(()=>a.q('#sheet').textContent.includes('Warten auf Lina'),'first join');
  b.duo('join1');
  await until(()=>a.q('.duoCode')&&b.q('.duoCode'),'pairing codes');
  assert.match(a.q('.duoCode').textContent,/^\d{3} \d{3}$/);
  assert.equal(a.q('.duoCode').textContent,b.q('.duoCode').textContent);
  assert.equal(a.albumCount+b.albumCount,0);
  assert.equal(countRecords(),0);
  b.duo('confirm');await until(()=>b.q('#sheet').textContent.includes('Fast geschafft'),'first approval');
  assert.equal(a.state().paired,false);assert.equal(b.state().paired,false);
  assert.equal(a.albumCount+b.albumCount,0);
  assert.equal(countRecords(),0);
  a.duo('confirm');
  await until(()=>a.q('.duoReady')&&b.q('.duoReady'),'second approval');
  assert.equal(a.state().role,0);assert.equal(b.state().role,1);
  assert.equal(a.state().room,b.state().room);
  assert.match(a.q('.duoBar').textContent,/Zu zweit · Lina/);
  assert.match(b.q('.duoBar').textContent,/Zu zweit · Emil/);
  a.duo('sync');
  await until(()=>a.q('#sheet').textContent.includes('Abgleich abgeschlossen'),'manual sync');
  assert(a.albumCount>0);
  console.log('PASS matching six digits, no sync until both approvals, profile names and sync action');
  a.back();b.back();a.tap('spiele');
  await until(()=>a.q('#duo-games-open'),'menu online button');
  a.duo('game');
  await until(()=>a.btn('invite/quiz'),'online game picker');
  a.move('invite/quiz');
  await until(()=>a.btn('leave')&&!a.btn('leave').disabled,'invite committed');
  assert.equal(countRecords(),1);
  assert.doesNotMatch(db.prepare('SELECT inline_data FROM records WHERE name=?').get('game').inline_data,/questions|chosen|Emil|Lina/);
  b.resume();
  await until(()=>b.q('.duoBar.duoInvite'),'invitation on home');
  assert.match(b.q('.duoBar').textContent,/Einladung zum Spiel/);
  b.tap('spiele');await until(()=>b.q('#duo-games-open'),'invitee game menu');
  b.duo('game');await until(()=>b.btn('join'),'join invitation');
  b.move('join');
  await until(()=>b.btn('answer/1')&&!b.btn('answer/1').disabled,'joined');
  await until(()=>a.btn('answer/1'),'inviter sees reply');
  for (const phone of [a,b]) assert(phone.game().querySelector('.quizPicture > *'));
  assert.equal(a.game().querySelector('.question').textContent,b.game().querySelector('.question').textContent);
  a.move('answer/1');b.move('answer/3');
  await until(()=>a.btn('next')&&b.btn('next'),'concurrent answer reveal');
  assert(events.some(e=>e[1]==='put'&&e[2]===409));
  assert.equal(a.game().querySelector('.score b').textContent,'1');
  assert.equal(b.game().querySelector('.score b').textContent,'0');
  console.log('PASS invite from Games, join from Games, home invitation, both answers with encrypted version conflict');
  b.offline=true;b.resume();
  await until(()=>b.btn('retry'),'offline state');
  assert(b.btn('next').disabled);
  assert(!b.btn('local').disabled);b.move('local');
  await until(()=>b.q('reise-spiele')&&b.q('#duo-games-open'),'local gameplay fallback');
  assert(b.q('reise-spiele').shadowRoot.querySelector('[data-spiel="quiz"]'));
  b.offline=false;b.duo('game');
  await until(()=>b.btn('next'),'resume shared game');
  b.move('next');a.move('next');
  await until(()=>a.btn('answer/1')&&b.btn('answer/1')&&!a.btn('answer/1').disabled&&!b.btn('answer/1').disabled,'advance jointly');
  assert.match(a.game().querySelector('main').textContent,/Frage 2 von 10/);
  console.log('PASS offline pause, independent local mode, reconnect and shared progress');
  a.back();a.tap('nav:more');
  await until(()=>a.q('#main .duoBar')&&a.q('#main .tools'),'settings after pairing');
  a.bar();
  await until(()=>a.q('#lotus-pair [data-duo="ask"]'),'unlink menu');
  a.duo('ask');assert.match(a.q('#sheet').textContent,/Auf beiden Handys trennen/);
  a.duo('cancel');assert.equal(a.state().paired,true);
  a.duo('ask');a.duo('unlink');
  await until(()=>!a.state().room&&!b.state().room,'both revoked');
  await until(()=>b.btn('setup'),'revocation in active game');
  assert.equal(countRecords(),0);
  assert.equal(a.state().paired,false);assert.equal(b.state().paired,false);
  assert(!b.btn('answer/1'));
  assert.equal(db.prepare('SELECT count(*) n FROM rooms').get().n,0);
  assert.match(a.q('#sheet').textContent,/Wessen Handy/);
  b.move('setup');assert.match(b.q('#sheet').textContent,/Wessen Handy/);
  checkErrors();
  console.log('PASS cancel unlink, confirmed revocation, partner game invalidated, encrypted records removed.',events.length,'local transactions');
}finally{
 for(const {w} of devices)w.close();
 db.close();
}

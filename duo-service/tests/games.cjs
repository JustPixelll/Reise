const assert=require('node:assert/strict');
const fs=require('node:fs');
const {JSDOM}=require('jsdom');
const record={value:null,version:0};
let reads=0,writes=0,conflicts=0;
const pages=[0,1].map(role=>{
  const {window:w}=new JSDOM('<div class="sheetBody"></div>',{runScripts:'outside-only',pretendToBeVisual:true,url:'https://test.invalid/'});
  w.HTMLElement.prototype.scrollIntoView=()=>{};
  for(const name of ['claude/module.js','duo-games.js'])w.eval(fs.readFileSync('./'+name,'utf-8'));
  w.LotusDuo={
    state:()=>({paired:true,names:['Erika','Valentin'],role}),
    get:async k=>{
      assert.equal(k,'game');reads++;
      if(w.offline)throw {code:'offline'};
      return structuredClone(record)
    },put:async(k,v,g)=>{
      assert.equal(k,'game');
      if(record.version!==v){conflicts++;throw {code:'conflict'};}
      writes++;
      Object.assign(record,{version:v+1,value:structuredClone(g)});
      return {version:v+1};
    }};
  w.attachGame=()=>{w.document.querySelector('.sheetBody').innerHTML='<lotus-duell></lotus-duell>';w.game=w.document.querySelector('lotus-duell')};
  w.attachGame(); return w;
});
const ready=()=>new Promise(resolve=>setImmediate(resolve));
const sync=async()=>{await ready();for(const p of pages)await p.game.poll(); await ready()};
async function click(i,cmd){
  const game=pages[i].game;
  const btn=game.main.querySelector('[data-cmd="'+cmd+'"]');
  assert.ok(btn && !btn.disabled, cmd+' '+game.main.innerText+' '+game.main.textContent);
  btn.click();
  await ready();
  assert.ok(!game.busy);
}
(async()=>{
  await sync();await click(0,'invite/quiz');await sync();await click(1,'join');await sync();
  for(let n=0;n<10;n++){
    await click(0,'answer/1');await click(1,'answer/2');await sync();
    assert.deepEqual(record.value.points,[n+1,0]);
    if(n===9)break;
    await click(1,'next');await click(0,'next');await sync();
  }
  assert.equal(record.value.phase,'end');assert.ok(conflicts>=19);
  await click(0,'invite/quiz');await sync();assert.deepEqual(record.value.previous.points,[10,0]);await click(1,'leave');await sync();await click(0,'invite/pairs');await sync();await click(1,'join');await sync();
  pages[1].offline=true;await sync();
  assert.match(pages[1].game.main.textContent,/unterbrochen/);
  pages[1].offline=false;await click(1,'retry');await sync();
  const cards=record.value.cards;
  await click(0,'card/0');await click(0,'card/'+cards.findIndex(c=>c!==cards[0]));await sync();
  pages[1].attachGame();await sync();await click(1,'hide');
  for(const id of new Set(cards))for(const [i,c] of cards.entries())if(c===id)await click(1,'card/'+i);
  await sync();
  assert.equal(record.value.phase,'end');await click(1,'leave');await sync();
  await click(1,'invite/quan');await sync();await click(0,'join');await sync();
  await click(1,'pit/5');await click(1,'sow/1');await sync();assert.equal(record.value.board.dran,0);
  await click(0,'ask');await click(0,'leave');await sync();assert.equal(record.value.k,'empty');
  await click(0,'invite/pairs');await click(1,'invite/quiz');await sync();
  assert.equal(record.value.k,'pairs');await click(1,'leave');await sync();
  console.log('Two DOM sessions, replay, cancel, reload, offline retry, quiz CAS conflicts, pairs, both board orientations OK.',{reads,writes,conflicts});
})().catch(err=>{console.error(err);process.exitCode=1}).finally(()=>pages.forEach(w=>w.close()));

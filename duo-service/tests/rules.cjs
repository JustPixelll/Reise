const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=process.argv[2]||'.';
const registry={};
const env={HTMLElement:class{},customElements:{get:name=>registry[name],define:(name,cls)=>registry[name]=cls}};
env.window=env;
vm.createContext(env);
for (const file of ['claude/module.js','duo-games.js']) vm.runInContext(fs.readFileSync(root+'/'+file,'utf8'),env,{filename:file});
const {empty,valid,move,score}=registry['lotus-duell'].test;
const {oaqZuege}=env.REISE_MODULE.test;
const take=(g,me,cmd,arg)=>{
  const prior=JSON.stringify(g);
  const out=move(g,me,cmd,arg);
  assert.ok(valid(out),'invalid '+cmd+' '+JSON.stringify(out));
  assert.equal(JSON.stringify(g),prior);
  return JSON.parse(JSON.stringify(out));
};
function start(k,host) {
  let g=take(empty(),host,'invite',k);
  assert.equal(g.phase,'wait');
  assert.equal(move(g,host,'join'),null);
  assert.equal(move(g,1-host,'invite','quiz'),null);
  assert.equal(take(g,1-host,'leave').k,'empty');
  g=take(g,1-host,'join');
  assert.equal(g.phase,'play');
  assert.equal(move(g,host,'invite','pairs'),null);
  return g;
}
assert.equal(move(empty(),2,'invite','quiz'),null);
assert.equal(move(empty(),1,'invite','fake'),null);
for(let host of [0,1]) {
  let g=start('quiz',host);
  assert.equal(new Set(g.questions).size,10);
  for(let i=0;i<10;i++){
    assert.equal(g.round,i);
    g=take(g,0,'answer',1);
    assert.equal(move(g,0,'answer',1),null);
    assert.equal(move(g,0,'next'),null);
    assert.equal(g.points[0],i);
    g=take(g,1,'answer',i%2===0?2:1);
    assert.equal(g.points[0],i+1);
    if(i===9)break;
    g=take(g,1,'next');
    assert.equal(move(g,1,'next'),null);
    g=take(g,0,'next');
  }
  assert.equal(g.phase,'end');
  assert.deepEqual(score(g),[10,5]);
  assert.equal(take(g,host,'invite','quiz').phase,'wait');
  g=start('pairs',host);
  assert.equal(new Set(g.cards).size,8);
  assert.equal(move(g,1-host,'card',0),null);
  g=take(g,host,'card',0);
  assert.equal(move(g,host,'card',0),null);
  g=take(g,host,'card',g.cards.findIndex(id=>id!==g.cards[0]));
  assert.equal(g.turn,1-host);assert.equal(g.open.length,2);
  assert.equal(move(g,host,'hide'),null);
  assert.equal(move(g,1-host,'card',5),null);
  g=take(g,1-host,'hide');
  for(const id of new Set(g.cards)){
    g=take(g,1-host,'card',g.cards.indexOf(id));
    g=take(g,1-host,'card',g.cards.lastIndexOf(id));
  }
  assert.equal(g.phase,'end');
  assert.equal(g.points[1-host],8);
  assert.equal(move(g,1-host,'card',0),null);
  for(let seed=0;seed<30;seed++){
    g=start('quan',host);
    assert.equal(move(g,host,'sow',[0,1]),null);
    assert.equal(move(g,host,'sow',[5,0]),null);
    while(g.phase!=='end'){
      const moves=oaqZuege(g.board),actor=g.board.dran;
      const pair=moves[(seed+g.board.zug*3)%moves.length];
      assert.equal(move(g,1-actor,'sow',pair),null);
      g=take(g,actor,'sow',pair);
      const b=g.board;
      assert.equal([...b.dan,...b.punkte].reduce((a,c)=>a+c)+10*Object.values(b.quan).filter(Boolean).length,70);
    }
    assert.equal(take(g,host,'leave').k,'empty');
  }
}
console.log('OK: 2 quiz and Memory playthroughs, 60 Ô Ăn Quan matches, move validation, invitations, replay, no mutations.');

/* Run from the repository root. Local, network-disabled, synthetic trip only. */
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {webcrypto}=require('node:crypto'),{JSDOM}=require('jsdom'),{IDBFactory}=require('fake-indexeddb');
const load=p=>fs.readFileSync((process.argv[2]||'.')+'/'+p,'utf8');
const errors=[], network=[], speech=[], injected=[];
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const fake={
 name:'Lina & Emil',from:'Testperson',greeting:'Willkommen zum Probelauf',url:'https://test.invalid/',
 start:'2044-12-01',days:[{id:'hanoi',title:'Testtag',note:'',events:[]}],letters:['Testbrief'],
 hotels:Object.fromEntries(['hanoi','lanha','cantho','saigon','muine','siemreap','luang'].map(id=>[id,{name:'Testhaus',address:'Testort'}]))
};
function check(){if(errors.length)throw errors[0];}
function click(root,sel){
 const element=root.querySelector(sel);
 assert(element,'Missing '+sel);assert(!element.disabled,'Disabled '+sel);
 element.click();check();return element;
}
function phone(storage={}){
 const dom=new JSDOM(load('index.html'),{url:'https://appassets.androidplatform.net/assets/index.html',runScripts:'outside-only',pretendToBeVisual:true});
 const w=dom.window,d=w.document,ctx=dom.getInternalVMContext();
 Object.defineProperty(w,'crypto',{value:webcrypto});
 Object.defineProperty(w,'indexedDB',{value:new IDBFactory()});
 Object.defineProperty(w,'innerWidth',{value:360});
 Object.defineProperty(w.navigator,'onLine',{value:false});
 for(const [k,v] of Object.entries(storage))w.localStorage.setItem(k,v);
 w.AbortController=AbortController;w.TextEncoder=TextEncoder;w.TextDecoder=TextDecoder;
 w.matchMedia=()=>({matches:false});w.scrollTo=()=>{};w.HTMLElement.prototype.scrollIntoView=()=>{};
 w.HTMLElement.prototype.scrollBy=()=>{};
 w.Date.now=()=>Date.parse('2044-11-29T12:00Z');
 w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};
 w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'));};
 w.IntersectionObserver=class{ constructor(fn){this.fn=fn;} disconnect(){} observe(el){if(!el.previousElementSibling)this.fn([{target:el,isIntersecting:true}]);} };
 w.addEventListener('error',e=>errors.push(e.error||new Error(e.message)));
 w.LotusAndroid={
   exportDiary(){},exportPass(){},canSpeak(){return true;},sayPhrase(t,l){speech.push({t,l});},startVoices(){},
   faehigkeiten(){return '{"version":1,"kameraInGalerie":true,"dateien":true,"erinnerungen":true}'},
   erinnerungen(){throw Error('schedule not requested');}
 };
 w.fetch=async (url)=>{network.push(url);throw new Error('test is offline');};
 let current=null;
 Object.defineProperty(d,'currentScript',{get:()=>current,configurable:true});
 const run=script=>{
   current=script;
   const path=new URL(script.src).pathname.slice('/assets/'.length);
   assert.match(path,/^(claude\/)?[a-z-]+\.js$/);
   if(path==='gift.js'){w.LOTUS_LOCAL=structuredClone(fake);w.LOTUS_GIFT=null;}
   else vm.runInContext(load(path),ctx,{filename:path});
   current=null;
 };
 const append=d.head.append.bind(d.head);
 d.head.append=(...args)=>{
   append(...args);
   for(const node of args)if(node.tagName==='SCRIPT'){
     assert.equal(new URL(node.src).origin,w.location.origin);
     injected.push(node.src);
     queueMicrotask(()=>{try{run(node);node.onload?.();}catch(e){errors.push(e);node.onerror?.(e);}});
   }
 };
 for(const script of [...d.scripts])run(script);
 check();
 const q=sel=>d.querySelector(sel);
 const tap=cmd=>click(d,'[data-do="'+cmd+'"]');
 const back=()=>{assert.equal(w.lotusBack(),true);check();};
 return {dom,w,d,q,tap,back};
}
const path=require('node:path');
function illustratedGuide({w,d,q,tap,back}){
 const seen=new Set(),art=new Set(),saved=['hanoi-x1','luang-a4'];
 w.localStorage.setItem('lotus:saved',JSON.stringify(saved));
 for(const id of Object.keys(w.REISE_EXTRAS)){
  tap('nav:discover');
  w.go('explore:'+id);check();
  assert.equal(d.querySelectorAll('.taste .atOpen').length,6);
  assert.equal(d.querySelectorAll('.facts .atOpen').length,5);
  for(const el of d.querySelectorAll('.atHome .atOpen, .atHome .atEntry')){
   const key=el.dataset.do.split(':')[1];
   assert(!seen.has(key),key);
   seen.add(key);
   const img=el.querySelector('img'),src=img.getAttribute('src');
   assert.match(src,/^atlas-[a-z0-9]+\.webp$/);
   art.add(src);
   el.click();check();
   assert.equal(q('#sheet h3').textContent,el.querySelector('strong').textContent);
   assert.equal(q('#sheet .atFrame img').getAttribute('src'),src);
   assert(q('#sheet .atStory p').textContent.length);
   if(el.closest('.taste')){
    assert(q('#sheet .atTip')&&q('#sheet .atLinks a[href^="https://"]'));
    tap('zoomArt');assert(q('#sheet .atFull'));tap('zoomArt');
   }
   back();assert(!q('#sheet[open]'));
  }
  w.REISE_EXTRAS[id].forEach((v,i)=>{if(v.kind!=='Foto-Aufgabe')assert(seen.has(id+'-x'+i))});
  w.GUIDE[id].ideas.forEach((v,i)=>assert(seen.has(id+'-a'+i)));
 }
 for(const src of art){
  const file=path.join(process.argv[2]||'.',src);
  assert.equal(fs.readFileSync(file).toString('ascii',8,12),'WEBP');
 }
 assert.equal(seen.size,153);
 tap('saved');assert.equal(d.querySelectorAll('#sheet .atEntry').length,2);
 tap('card:hanoi-x1:saved');assert(q('#sheet .atRemember.saved'));
 click(q('#sheet'),'.atTurn:last-child');assert(q('#sheet .atRemember.saved'));
 assert(q('#sheet h3').textContent===w.GUIDE.luang.ideas[4].title);
 back();back();
 tap('deck:luang:taste');click(q('#sheet'),'.atOpen');
 const save=()=>click(q('#sheet'),'.atRemember');
 save();assert.equal(JSON.parse(w.localStorage.getItem('lotus:saved')).length,3);
 save();assert.deepEqual(JSON.parse(w.localStorage.getItem('lotus:saved')),saved);
 back();assert(q('#sheet .atDeck'));back();
 tap('filter:30');assert.equal(d.querySelectorAll('#atTime .atEntry').length,2);
 console.log('PASS Entdecken,',seen.size,'cards, art files, time filter, zoom, existing and new bookmarks, Android back.');
}
async function quizTest(app){
 const {w,d,q,tap,back}=app;
 await w.REISE_MODULE.quizLaden();check();
 assert.equal(w.REISE_MODULE.test.FRAGEN,w.REISE_QUIZ.einfach);
 assert.ok(w.REISE_QUIZ.fragen.length>=178);
 assert.ok(w.REISE_QUIZ_BILDER.html('cyclo'));
 assert.ok(w.customElements.get('reise-quiz'));
 tap('spiele');
 const menu=q('reise-spiele').shadowRoot;
 click(menu,'[data-spiel="quiz"]');await delay(5);check();
 const el=menu.querySelector('dialog[open] reise-quiz');assert(el);
 const quiz=el.shadowRoot, pick=s=>click(quiz,s), field=s=>quiz.querySelector(s);
 pick('[data-regeln]');assert(field('dialog[open]'));back();
 assert(!field('dialog[open]'));assert(menu.querySelector('dialog[open]'));assert.equal(el.seite,'start');
 pick('[data-neu="3"]');pick('[data-t]');
 const id=el.q.id;
 back();assert.equal(el.seite,'start');assert(field('[data-weiter]'));
 pick('[data-weiter]');assert.equal(el.q.id,id);
 const answer=()=>{
    switch(el.q.t){
      case 'wahl':case 'nah':case 'bilder':case 'ton':pick('[data-a="0"]');break;
      case 'stimmts':for(const i of [0,1])pick('[data-s="'+i+'"][data-w="1"]');break;
      case 'zahl':for(const i of [0,1])pick('[data-fest]');break;
      case 'karte':for(const i of [0,1]){
        const svg=field('.karte svg');
        svg.getBoundingClientRect=()=>({width:280,height:300,left:0,top:0});
        svg.dispatchEvent(new w.MouseEvent('click',{bubbles:true,clientX:104+i*12,clientY:120}));
        pick('[data-fest]');
      }break;
      case 'folge':for(let i=0;i<el.q.a.length-1;i++)pick('[data-i="'+i+'"]');break;
      default:throw Error(el.q.t);
    }
    assert(field('.urteil'));assert(field('[data-weiter]'));check();
 };
 for(let i=0;i<9;i++){
   if(field('[data-t]'))pick('[data-t]');
   answer();pick('[data-weiter]');
 }
 for(const i of [0,1])pick('[data-s="'+i+'"][data-v="1"]');
 pick('[data-los]');answer();pick('[data-weiter]');
 assert.equal(el.seite,'ergebnis');pick('[data-f]');assert(field('dialog[open]'));back();
 assert(!field('dialog[open]'));assert.equal(el.seite,'ergebnis');
 back();assert.equal(el.seite,'start');
 pick('[data-album]');assert(field('[data-f]'));back();assert.equal(el.seite,'start');
 const types=new Set(w.REISE_QUIZ.fragen.map(f=>f.t));
 for(const t of types){
   pick('[data-neu="3"]');pick('[data-t]');
   el.frage(w.REISE_QUIZ.fragen.find(f=>f.t===t));answer();back();
 }
 back();assert(!menu.querySelector('dialog[open]'));assert(q('#sheet[open]'));back();assert(!q('#sheet[open]'));
 assert.equal(w.lotusBack(),false);
 console.log('PASS Quizduell,',w.REISE_QUIZ.fragen.length,'questions,',types.size,'types, short game, rules, resume, album and Android back. Local extra scripts',injected.length);
}
async function languages(app){
 const {w,d,q,tap,back}=app;
 function complete(course){
   const dlg=course.querySelector('dialog[open]');
   const one=sel=>dlg.querySelector(sel);
   for(let n=0;n<150;n++){
     if(one('.ende'))return;
     if(one('.unten .voll:not(:disabled)'))click(dlg,'.unten .voll:not(:disabled)');
     else if(one('[data-st]:not(:disabled)'))click(dlg,'[data-st]:not(:disabled)');
     else if(one('[data-w]:not(:disabled)'))click(dlg,'[data-w]:not(:disabled)');
     else {
       const first=one('[data-a]:not(:disabled)');
       assert(first,'No active task in '+dlg.textContent.slice(0,90));
       for(const second of dlg.querySelectorAll('[data-b]:not(:disabled)')){
         first.click();second.click();check();
         if(first.disabled)break;
       }
       assert(first.disabled,'Pair without a match');
     }
   }
   throw Error('Lesson stalled');
 }
 tap('speech:vn');
 const language=q('reise-sprache').shadowRoot;
 assert(language.querySelector('.suche'));click(language,'[data-s]');
 assert(language.querySelector('dialog[open]'));click(language,'[data-v]');back();assert(q('#sheet[open]'));
 click(language,'[data-m="kurs"]');
 for(const land of ['vn','kh','la']){
   click(language,'[data-l="'+land+'"]');
   const c=q('reise-kurs'), course=c.shadowRoot;
   assert.equal(c.getAttribute('land'),land);
   const ids=[...course.querySelectorAll('[data-l]')].map(e=>e.dataset.l);
   assert.equal(ids.length,7);
   for(const id of ids){
     click(course,'[data-l="'+id+'"]');
     assert(course.querySelector('dialog[open]'));
     const hear=course.querySelector('[data-hoer]');
     if(hear){hear.click();assert.equal(speech.at(-1).l,w.WORDS[land].locale);}
     if(id===ids[0]){
       click(course,'dialog .unten .voll');back();assert(!course.querySelector('dialog[open]'));assert(q('#sheet[open]'));
       click(course,'[data-l="'+id+'"]');
     }
     complete(course);back();assert(!course.querySelector('dialog[open]'));assert(q('#sheet[open]'));
   }
   assert.equal(course.querySelectorAll('li.ok1').length,ids.length);
   click(course,'[data-frisch]');complete(course);back();
   click(course,'[data-zwei]');click(course,'dialog .unten .voll');
   let n=0;
   while(course.querySelector('dialog [data-p="1"]')&&n<20){click(course,'[data-p="1"]');n++;}
   assert(n>0&&n<20);assert(course.querySelector('dialog [data-neu]'));back();
 }
 back();assert(!q('#sheet[open]'));tap('nav:more');tap('kurs:vn');assert(q('reise-kurs'));back();tap('nav:home');
 assert.equal(w.lotusBack(),false);assert(speech.length>=3);check();
 console.log('PASS 21 lessons completed, three refreshers, three 2-person practice rounds, phrase lookup and speech bridge, nested Android back.');
}
async function waitForHistory(done){
 for(let attempt=0;attempt<100;attempt++){
   if(done())return;
   await delay(10);
 }
 assert.fail('Navigation did not settle');
}
async function facts(app){
 const {w,d,q,tap,back}=app,prev=w.lotusBack;
 const card=q('reise-funfacts').shadowRoot;
 click(card,'.kachel');const feed=q('reise-funfacts-feed'),f=feed.shadowRoot;
 assert(f.querySelector('dialog[open]'));assert(w.history.state.funfacts);
 click(f,'[data-los="0"]');
 const count=f.querySelectorAll('.karte[data-id]').length;
 assert(count>80);
 const marker=click(f,'[data-merken]');assert.equal(marker.getAttribute('aria-pressed'),'true');
 const sel=f.querySelector('select');
 for(const country of ['vn','kh','la','gemerkt']){
   sel.value=country;sel.dispatchEvent(new w.Event('change'));check();
   assert(feed.liste.length>0);
   if(country==='gemerkt')assert.equal(feed.liste.length,1);
   else assert(feed.liste.every(x=>x.land===country));
 }
 back();await waitForHistory(()=>!w.history.state.funfacts);assert(!f.querySelector('dialog[open]'));assert.equal(w.lotusBack,prev);assert(!w.history.state.funfacts);
 assert.equal(d.documentElement.style.overflow,'');
 tap('nav:more');tap('funfacts');assert(f.querySelector('dialog[open]'));
 w.history.back();await waitForHistory(()=>!w.history.state.funfacts);assert(!f.querySelector('dialog[open]'));assert.equal(w.lotusBack,prev);
 assert(q('.tools'));tap('nav:home');assert.equal(w.lotusBack(),false);
 console.log('PASS Fun Facts,',count,'cards, home, Mehr, favorites, country filter, hardware and history back.');
}
(async()=>{
 const app=phone();
 try{
   assert(app.q('#sheet[open].nightSheet .winterTitle'));
   const reopened=phone({...app.w.localStorage});
   try{
     assert(!reopened.q('#sheet[open]'));
     reopened.tap('greeting');
     assert(reopened.q('#sheet[open].nightSheet .winterSampan'));
     reopened.back();
     reopened.tap('spiele');
     assert(!reopened.q('#sheet.nightSheet'));
     assert(reopened.q('reise-spiele'));
   }finally{reopened.w.close();}
   app.back();
   await quizTest(app);await languages(app);await facts(app);illustratedGuide(app);
   assert.equal(network.length,0);check();console.log('PASS cold launch, no network requests.');
 }finally{app.w.close();}
})().catch(err=>{console.error(err.stack);process.exitCode=1;});

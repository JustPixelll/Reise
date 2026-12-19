'use strict';
// Each plate has nine paintings. Clip to the inner square to keep a clean edge
// when Android scales the sheet to non-integral display pixels.
const LotusAtlas=(()=>{
 const {food,trivia,edits}=window.LOTUS_KARTEN;
 const titles={taste:'Kulinarik',past:'Geschichte',calm:'Ruhige Stunden',facts:'Gut zu wissen',time:'Zeit für euch',local:'Vor Ort'};
 const looks={
  hanoi:{
   order:[3,1,2,4,5,0], extra:['6','7','pfade0','pfade1','8','wege3'],
   time:['zeit10','5','zeit11','wege3','zeit13'],
   facts:['wege3','zeit12','5','wissen10','wissen11'],
   q:['Was steckt hinter den schmalen Fassaden?','Wofür steht Hàng Bạc?','Warum kam Ei in den Kaffee?']
  },
  lanha:{
   order:[0,1,2,5,3,4],extra:['6','7','pfade2','8','pfade3','wege4'],
   time:['zeit14','zeit15','zeit16','zeit17','zeit18'],
   facts:['zeit17','pfade3','zeit14','wissen12','wissen13'],
   q:['Wie viele Inseln gehören zum Welterbe?','Woher kommen die Kerben im Fels?','Kegel oder Türme?']
  },
  cantho:{
   order:[0,3,2,5,4,1],extra:['6','7','8','pfade4'],
   time:['wege5','5','zeit21','zeit22','zeit23'],
   facts:['6','wege5','zeit22','wissen14','wissen15'],
   q:['Was macht der Kürbis am Mast?','Welches Schriftzeichen wird zum Tempel?','Welches Haus wurde zum Filmstar?']
  },
  saigon:{
   order:[2,3,0,1,4,5],extra:['6','7','pfade5','8','pfade6','wege6'],
   time:['zeit24','zeit25','zeit26','zeit27','zeit28'],
   facts:['wege6','6','zeit28','wissen16','wissen17'],
   q:['Was steckt hinter der Nummer 42?','Was gibt es in der Post zu entdecken?','Was macht Bambus in der Oper?']
  },
  muine:{
   order:[1,2,0,3,4,5],extra:['6','7','8','pfade7','pfade8','wege7'],
   time:['zeit30','4','zeit31','zeit32','zeit33'],
   facts:['zeit33','zeit32','zeit31','wissen18','wissen20'],
   q:['Welche Farben hat der Sand?','Was reift in den Holzfässern?','Wer baute die drei Türme?']
  },
  siemreap:{
   order:[1,0,3,2,5,4],extra:['6','7','wege0','wege1','8','wissen28'],
   time:['zeit34','zeit35','zeit36','zeit37','zeit38'],
   facts:['wege1','zeit34','zeit37','wissen21','wissen22'],
   q:['Was bedeuten die riesigen Rechtecke?','Was hängt da in den Bäumen?','Wer hat hier den feinsten Geruchssinn?']
  },
  luang:{
   order:[0,3,5,1,4,2],extra:['6','7','wissen25','wege8','wissen27','8','wege2'],
   time:['zeit40','zeit41','zeit42','zeit43','zeit44'],
   facts:['wissen26','zeit45','zeit46','wissen23','wissen24'],
   q:['Was bedeutet Lan Xang?','Warum gehören Teiche zum Welterbe?','Wie erkennt ihr die alten Häuser?']
  }
 };
 const keys=new Map(), sections={};
 for(const id of ids){
  const style=looks[id], lists=sections[id]=Object.fromEntries(Object.keys(titles).map(k=>[k,[]]));
  const add=(category,code,art,data)=>{
   const key=id+'-'+code;
   const card={...data,id,category,key,art:art.length===1?id+art:art};
   lists[category].push(card);
   keys.set(key,card);
  };
  // Do not reorder REISE_EXTRAS. Old bookmarks and the photo pass rely on it.
  const extras=window.REISE_EXTRAS[id], n=extras.filter(e=>e.kind==='Kulinarik').length;
  style.order.forEach(i=>{
   const f=food[id][i];
   add('taste',(i<n?'x':'k')+i,String(i),{...f,title:f.name});
  });
  const kinds={'Geschichte':'past','Ruhige Stunde':'calm','Gut zu wissen':'local'};
  extras.forEach((v,i)=>{
   if(!kinds[v.kind])return;
   add(kinds[v.kind],'x'+i,style.extra[i-n],{...v,...edits[id+'-x'+i]});
  });
  GUIDE[id].ideas.forEach((v,i)=>add('time','a'+i,style.time[i],v));
  const knowledge=GUIDE[id].facts.map((body,i)=>({title:style.q[i],body})).concat(trivia[id]);
  for(const i of [3,0,4,1,2])add('facts','f'+i,style.facts[i],knowledge[i]);
 }
 function picture(v){
  const index=Number(v.art.slice(-1)),file=v.art.slice(0,-1);
  // x/y represent each panel's centre within the source image.
  const x=(index%3+.5)*100/3;
  const row=Math.floor(index/3);
  const y=file==='siemreap'?[16.67,49.29,82.65][row]:(row+.5)*100/3;
  return `<span class="atFrame" aria-hidden="true"><img alt="" draggable="false" decoding="async" src="atlas-${file}.webp" style="transform:translate(-${x}%,-${y}%)"></span>`;
 }
 const arrow=(reversed=false)=>`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${reversed?'m15 6-6 6 6 6':'m9 6 6 6-6 6'}"/></svg>`;
 function mark(card,labels=false){
  const saved=savedItems().includes(card.key);
  return action('save:'+card.key,labels?`<span>${saved?'Gemerkt':'Merken'}</span>`:'','mark',(labels?'pill atRemember':'circle atFlag')+(saved?' saved':''),`aria-pressed="${saved}" aria-label="Merken · ${esc(card.title)}"`);
 }
 function tile(v,from=''){
  return `<article class="atTile">
   ${action('card:'+v.key+':'+from,`${picture(v)}<strong>${esc(v.title)}</strong>${v.subtitle?`<span class="atSub">${esc(v.subtitle)}</span>`:''}`,'','atOpen')}
   ${mark(v)}
  </article>`;
 }
 function listRow(v,from=''){
  const line=[from==='saved'?locs[v.id][0]:'',v.category==='time'?v.min+' Min. · '+v.mode:''].filter(Boolean).join(' · ');
  return `<div class="atListRow">${action('card:'+v.key+':'+from,`${picture(v)}<span>${line?`<small>${esc(line)}</small>`:''}<strong>${esc(v.title)}</strong></span>`,'','atEntry')}${mark(v)}</div>`;
 }
 function band(id,k){
  const items=sections[id][k];
  return `<section class="atBand ${k}" aria-label="${titles[k]}">
   <div class="atHeading"><h2>${titles[k]}</h2>${action('deck:'+id+':'+k,`Alle ${items.length}${arrow()}`,'','atAll',`aria-label="Alle ${items.length} Karten · ${titles[k]}"`)}</div>
   <div class="atRail${items.length===2?' two':''}">${items.map(v=>tile(v)).join('')}</div>
  </section>`;
 }
 function deck(id,k){
  popup(titles[k],`<div class="atDeck">${sections[id][k].map(v=>tile(v,'deck')).join('')}</div>`,true);
  sheet.classList.add('atSheet');
 }
 function backFromCard(){
  const target=sheet.querySelector('[data-return]');
  if(!target)return false;
  go(target.dataset.return);
  return true;
 }
 function activeList(v,from){
  if(from==='saved'){
   const saved=savedItems().map(key=>keys.get(key)).filter(Boolean);
   return saved.includes(v)?saved:[v];
  }
  const same=sections[v.id][v.category];
  return v.category==='time'&&!from&&v.id===place&&view==='discover'?same.filter(inTime):same;
 }
 function open(key,from=''){
  const v=keys.get(key);
  if(!v)return;
  const {id,category:k}=v;
  const list=activeList(v,from),number=list.indexOf(v);
  const caption=v.subtitle||(v.min?v.min+' Min. · '+v.mode:'');
  const more=from==='saved'?'saved':from==='deck'?`deck:${id}:${k}`:'';
  const page=(i,back)=>action('card:'+list[(number+i+list.length)%list.length].key+':'+from,back?arrow(true):arrow(),'','circle atTurn',`aria-label="${back?'Vorige':'Nächste'} Karte"`);
  const enlarge='<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2" aria-hidden="true"><path d="M4 10V4h6M14 4h6v6M20 14v6h-6M10 20H4v-6"/></svg>';
  popup(titles[k],`<article class="atPage">
   ${action('zoomArt',picture(v)+`<span class="atZoom">${enlarge}<span>${k==='taste'?'Groß zeigen':'Ganzes Bild'}</span></span>`,'','atArt',`aria-expanded="false" aria-label="Illustration von ${esc(v.title)} vergrößern"`)}
   <div class="atStory"><span class="eyebrow">${esc(locs[id][0])}</span>
    <h3>${esc(v.title)}</h3>${caption?`<strong class="atCaption">${esc(caption)}</strong>`:''}
    <p>${esc(v.body)}</p>
    ${v.tip?`<div class="atTip">${ic(k==='taste'?'heart':'star',22)}<p>${esc(v.tip)}</p></div>`:''}
    ${v.query||v.source?`<div class="atLinks">${v.query?map(v.query,'In Maps öffnen'):''}${v.source?link(v.source,'Quelle ansehen','','textBtn'):''}</div>`:''}
   </div>
  </article><div class="atFoot">${mark(v,true)}${list.length>1?`<div class="atPager">${page(-1,true)}<span>${number+1} / ${list.length}</span>${page(1,false)}</div>`:''}</div>`);
  sheet.classList.add('atReader');
  if(more){
   sheet.querySelector('.sheethead').insertAdjacentHTML('afterbegin',action(more,arrow(true),'','circle',`aria-label="Zurück zur Übersicht" data-return="${more}"`));
  }
  // One-finger swipes across the illustration turn the page. Scrolling the
  // text or pinching an image must never select a different card.
  const art=sheet.querySelector('.atArt');
  if(list.length>1){
   let start=null;
   art.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true});
   art.addEventListener('touchcancel',()=>{start=null});
   art.addEventListener('touchend',e=>{
    if(!start||e.touches.length)return;
    const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY;
    start=null;
    if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.6){
     if(e.cancelable)e.preventDefault();
     open(list[(number+(dx<0?1:-1)+list.length)%list.length].key,from);
    }
   },{passive:false});
  }
 }
 function zoom(){
  const art=sheet.querySelector('.atArt');
  if(!art)return;
  const on=art.classList.toggle('atFull');
  if(!art.dataset.small)art.dataset.small=art.querySelector('.atZoom span').textContent;
  art.setAttribute('aria-expanded',String(on));
  art.setAttribute('aria-label',on?'Bild verkleinern':'Bild vergrößern');
  art.querySelector('.atZoom span').textContent=on?'Verkleinern':art.dataset.small;
  sheet.scrollTop=0;
 }
 function inTime(v){return (filter==='all'||v.min<=Number(filter))&&(mode==='alle'||mode===v.mode)}
 function timeHTML(id){
  const all=sections[id].time;
  const chip=(a,t,on)=>action(a,t,'','chip'+(on?' selected':''),`aria-pressed="${on}"`);
  const ideas=all.filter(inTime);
  return `<h2>Zeit für euch</h2>
   <div class="chips">${['30','60','90'].map(t=>chip('filter:'+(filter===t?'all':t),'Bis '+t+' Min.',filter===t)).join('')}${[...new Set(all.map(v=>v.mode))].map(t=>chip('mode:'+(mode===t?'alle':t),t,mode===t)).join('')}</div>
   <p class="muted">Dauer vor Ort, ohne Anfahrt. Öffnungszeiten und freie Plätze vorher prüfen.</p>
   <div aria-live="polite">${ideas.map(v=>listRow(v)).join('')||`<p>Für diese Kombination gibt es hier keine Idee.</p>${action('reset','Alle Ideen zeigen')}`}</div>
   ${sources(GUIDE[id].sources)}`;
 }
 function refreshTime(){
  const box=$('#atTime');
  if(box)box.innerHTML=timeHTML(place);
 }
 function page(id){
  const c=country(id),local=sections[id].local;
  return `<div class="atHome">
   <div class="row between topGap">${placeSelect(id,'place')}${action('saved','Merkliste','mark')}</div>
   <section class="hero short"><img class="cover" src="${pic(id)}" alt=""><div class="copy"><div class="eyebrow">${countries[c]} · ${locs[id][4]}</div><h1>${locs[id][0]}</h1><p>${esc(GUIDE[id].intro)}</p></div></section>
   <div class="atActions">${action('weather:'+id,'Wetter','cloud')}${action('toTime','Zeit für euch','time')}${has('fotopass')?action('pass:'+id,'Fotopass','camera'):''}</div>
   ${band(id,'taste')}${band(id,'past')}${band(id,'calm')}
   ${has('mitbringsel')?`<reise-mitbringsel-karte ort="${id}" data-do="mitbringsel:${id}"></reise-mitbringsel-karte>`:''}
   ${band(id,'facts')}${has('funfacts')?action('funfacts:'+id,'Mehr Fun Facts','star','pill atFacts'):''}
   <div class="columns atColumns">
    <section id="atTime">${timeHTML(id)}</section>
    <aside>${local.length?`<section class="atLocal"><h2>Vor Ort</h2>${local.map(v=>listRow(v)).join('')}</section>`:''}
     <details class="atGuest"><summary>Gut zu Gast</summary>${WORDS[c].etiquette.map(s=>`<p>${esc(s)}</p>`).join('')}${sources(WORDS[c].sources)}</details>
    </aside>
   </div>
  </div>`;
 }
 return {page,open,deck,zoom,refreshTime,backFromCard,card:key=>keys.get(key),listRow};
})();

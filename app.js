
'use strict';
const has=key=>!!customElements.get('reise-'+key);
const inAndroid=!!window.LotusAndroid;
let firstDay=here(), temporary=false, accessValue=null;
const pendingNotes=new Map();
const noteText=k=>pendingNotes.has(k)?pendingNotes.get(k):get(k,'');
function persistNote(input){
 const key=noteKey(Number(input.dataset.index)),value=input.value;
 if(keep(key,value)){pendingNotes.delete(key);$('#noteStatus').textContent='Auf diesem Gerät gespeichert.'}
 else{pendingNotes.set(key,value);$('#noteStatus').textContent='Nur vorübergehend verfügbar. Text vor dem Schließen sichern.'}
}
function adaptTrip(){
 window.REISE_PRIVAT=trip?{
  namen:trip.name.split(' & '),
  adressen:ids.filter(id=>trip.hotels[id]).map(id=>({
   ort:id,land:country(id),name:trip.hotels[id].name,
   adresse:(id==='lanha'?'':trip.hotels[id].name+' · ')+trip.hotels[id].address
  })),
  briefe:trip.days.map((d,i)=>({
   ort:d.id,datum:isoAt(i),titel:d.title,text:trip.letters[i],
   von:trip.letters[i].endsWith(trip.from)?'':'Euer '+trip.from
  }))
 }:{};
 window.dispatchEvent(new Event('reise:privat'));
}
function relock(){
 if(sheet.open)sheet.close();
 sheet.replaceChildren();accessValue=null;temporary=false;trip=null;adaptTrip();day=0;place='hanoi';view='home';draw();
}
function verifyAccess(){
 if(accessValue&&!temporary&&get('access')!==accessValue)relock();
}
window.addEventListener('storage',verifyAccess);
function historyState(){
 return {lotus:true,view,place,day,filter,mode,y:window.scrollY,personal:!!trip};
}
function remember(replace=false){
 try{history[replace?'replaceState':'pushState'](historyState(),'')}catch{}
}
window.addEventListener('popstate',e=>{
 if(sheet.open)sheet.close();
 const p=e.state;
 if(!p?.lotus||p.personal!==!!trip||!ids.includes(p.place)||!['home','route','discover','diary','more'].includes(p.view)){view='home';day=nowIndex();draw();return}
 view=p.view;place=p.place;day=clamp(p.day);filter=p.filter;mode=p.mode;draw();window.scrollTo(0,p.y||0);
});
function contextId(){return view==='discover'?place:stop()}
function header(){
 const tabs=[['home',trip?'Heute':'Start','home'],['diary','Fotopass','camera'],['route',trip?'Reiseplan':'Orte','route'],['discover','Entdecken','compass'],['more','Mehr','more']];
 $('#top').innerHTML=`<div class="bar"><button class="brand" data-do="nav:home">${ic('lotus',36)}Lotus</button>
 <nav aria-label="Hauptmenü">${tabs.map(([v,t,i])=>action('nav:'+v,t,i,v===view?'active':'',v===view?'aria-current="page"':'')).join('')}</nav>
 <div class="row right">${action('sos','SOS','shield','sos')}</div></div>`;
}
function hero(){
 const current=plan()[day],pre=trip&&realDay()<0&&day===0,showDay=trip&&!pre;
 const title=showDay?locs[stop()][0]:'Indochina';
 const info=showDay?`Tag ${day+1} von ${plan().length}  ·  ${dateFmt(isoAt(day),{weekday:'long',day:'numeric',month:'long'})}`:trip?`Für ${esc(trip.name)}`:'Vietnam · Kambodscha · Laos';
 const sub=showDay?esc(current.title):trip?`Vietnam, Kambodscha und Laos<br>${dateFmt(trip.start,{day:'numeric',month:'long'})} – ${dateFmt(isoAt(plan().length-1),{day:'numeric',month:'long',year:'numeric'})}`:'Sieben Orte zwischen der Bucht von Lan Hạ und dem Mekong.';
 return `<section class="hero"><img class="cover ${showDay?'smallArt':''}" src="${pic(showDay?stop():'lanha')}" alt="">${showDay?action('weather:'+stop(),'<span id="airText">Wetter</span>','cloud','air'):''}<div class="copy">
 <div class="eyebrow">${info}</div><h1>${title}</h1><p>${sub}</p>
 <div class="row">${showDay?action('agenda','Tagesplan','calendar','pill light'):action('nav:route',trip?'Reiseplan öffnen':'Orte ansehen','route','pill light')}
 ${trip?action(pre?'greeting':'letters',pre?'Weihnachtspost':`Post von ${esc(trip.from)}`,'mail','pill glass'):window.LOTUS_GIFT?action('unlock','Geschenk öffnen','gift','pill glass'):''}</div></div></section>`;
}
const onTour=()=>trip&&realDay()>=0;
function shortcuts(id){
 // During the trip the weather sits in the hero, which frees the place for the meeting point.
 const list=[onTour()&&has('treffpunkt')?null:['weather:'+id,'cloud','Wetter'],['money:'+country(id),'money','Geld'],['speech:'+country(id),'chat','Sprache'],trip?['hotel:'+id,'taxi','Taxi']:['saved','mark','Merkliste'],onTour()&&has('treffpunkt')?['treff','pin','Treffpunkt']:null,has('spiele')?['spiele','game','Spiele']:['more','more','Mehr']].filter(Boolean);
 return `<div class="quick">${list.map(([a,i,t])=>action(a,`<span>${t}</span>`,i,'quickBtn')).join('')}</div>`;
}
// Current temperature in the hero. Cached for half an hour, silent without a connection.
async function heroAir(){
 const id=stop(),[,,lat,lon]=locs[id];
 if(!$('#airText')||day!==nowIndex())return;
 try{
  const {now,stale}=await Live.weather(lat,lon),el=$('#airText');
  if(!el||stop()!==id||stale)return;
  el.textContent=Math.round(now.temp)+' °C';
  el.previousElementSibling?.remove();el.insertAdjacentHTML('beforebegin',ic(weatherIcon(now.code)));
  el.parentElement.setAttribute('aria-label',`Wetter in ${locs[id][0]}, jetzt ${Math.round(now.temp)} Grad`);
 }catch{ /* The button still opens the forecast. */ }
}
function timeline(i){
 const d=plan()[i];
 return `<div class="timeline">${d.events.map(([time,name,body,q])=>`<div class="event"><span class="time">${esc(time)}</span><div><h3>${esc(name)}</h3><p>${esc(body)}</p>${q?map(q,'Auf Karte ansehen'):''}</div></div>`).join('')}</div>`;
}
function dayActions(i){
 const d=plan()[i];
 return `<div class="row">${action('hotel:'+d.id,i===plan().length-1?'Hotel vor Abflug':d.id==='lanha'?'Schiff & Pier':'Unterkunft','hotel')}${action('note:'+i,'Notiz','feather')}</div>`;
}
function souvenirs(i){
 const id=plan()[i].id,anlass=[plan()[i-1]?.id!==id&&'ankunft',plan()[i+1]?.id!==id&&'abschied'].filter(Boolean).join(' ');
 return has('mitbringsel')&&anlass?`<reise-mitbringsel-tag ort="${id}" anlass="${anlass}" data-do="mitbringsel:${id}"></reise-mitbringsel-tag>`:'';
}
function dayPanel(i){
 const d=plan()[i];
 return `<div class="row between">${action('datePick','Tag '+(i+1)+' · '+dateFmt(isoAt(i)),'calendar','textBtn')}${i!==nowIndex()?action('nav:home',realDay()>=0&&realDay()<plan().length?'Heute':'Zurück','time','textBtn'):''}</div>
 <h2>${esc(d.title)}</h2>
 ${d.note?`<p class="hint">${esc(d.note)}</p>`:''}${dayActions(i)}${souvenirs(i)}${timeline(i)}
 <div class="row between">${i?action('day:'+(i-1),'Vortag','','pill'):''}${i<plan().length-1?action('day:'+(i+1),'Nächster Tag','','pill dark'):action('nav:diary','Fotopass','camera','pill dark')}</div>`;
}
function factPanel(id){
 return `<section class="fact"><div class="row between"><span class="eyebrow">${ic('star',18)} Gut zu wissen</span><span id="factNum">1 / 3</span></div><h2>${locs[id][0]}</h2><p id="funfact">${esc(GUIDE[id].facts[0])}</p><div class="row between">${action('fact:'+id,'Nächster Fakt','','textBtn')}${has('funfacts')?action('funfacts:'+id,'Alle durchwischen','','textBtn'):''}</div></section>`;
}
function clockPanel(){
 return `<div class="clocks"><div><span class="muted">Indochina</span><b data-time="Asia/Bangkok">${clock()}</b></div>${ic('globe',30)}<div><span class="muted">Österreich</span><b data-time="Europe/Vienna">${clock('Europe/Vienna')}</b></div></div>`;
}
function home(){
 const id=stop(),placeName=locs[id][0];
 return `${temporary?'<p class="hint">Der Browser konnte den Zugang nicht speichern. Die Reise ist nur bis zum Schließen verfügbar. Bitte den QR-Code aufbewahren.</p>':''}${hero()}${shortcuts(id)}${day===nowIndex()?['treffpunkt-leiste','himmel','morgen'].map(k=>has(k)?`<reise-${k}></reise-${k}>`:'').join(''):''}${has('foto-heute')?'<reise-foto-heute></reise-foto-heute>':''}
 ${trip?`<div class="columns"><section id="agenda">${dayPanel(day)}</section><aside>
 ${has('funfacts')?'<reise-funfacts></reise-funfacts>':factPanel(id)}
 <section class="mini"><h2>Zeit für euch</h2><p>Wie viel Zeit habt ihr in ${placeName}?</p>
 <div class="row">${['30','60','all'].map(t=>action(`explore:${id}:${t}`,t==='all'?'Alle Ideen':t+' Min.','','pill')).join('')}</div></section>
 ${clockPanel()}
 </aside></div>`:
 `<div class="row between"><h2>Orte entdecken</h2>${action('nav:route','Alle sieben Orte','','textBtn')}</div>
 ${locationGrid(ids.slice(0,3))}<div class="columns split"><div>${has('funfacts')?'<reise-funfacts></reise-funfacts>':factPanel(id)}</div><div>${clockPanel()}</div></div>`}`;
}
function locationGrid(keys=ids){
 return `<div class="destinations">${keys.map(id=>`<button data-do="explore:${id}" class="destination"><img src="${pic(id)}" alt=""><span><small>${countries[country(id)]}</small><strong>${locs[id][0]}</strong></span></button>`).join('')}</div>`;
}
function pageIntro(small,title,body=''){return `<div class="intro"><span class="eyebrow">${small}</span><h1>${esc(title)}</h1>${body?`<p>${esc(body)}</p>`:''}</div>`}
function route(){
 if (!trip) return pageIntro('Indochina','Sieben Orte','Wählt einen Ort für Ausflugsideen, Geschichten und praktische Tipps.')+locationGrid();
 return pageIntro(`Für ${esc(trip.name)}`,'Eure Reise',`${plan().length} Tage · ${ids.length} Stationen · 3 Länder`)+`<div class="row gapB">${action('datePick','Tag wählen','calendar')}${action('flights','Flüge & Transfers','plane')}</div>
 <div class="stages">${ids.map((id)=>{
 const ix=plan().map((d,i)=>d.id===id?i:-1).filter(i=>i>=0);
 if(!ix.length)return '';
 return `<article class="stage"><div class="stageCover"><img src="${pic(id)}" alt=""><div><span class="eyebrow">${countries[country(id)]}</span><h2>${locs[id][0]}</h2></div></div>
 <div class="stageBody">${ix.map(i=>`<button data-do="day:${i}" class="dayRow ${i===realDay()?'current':''}"><span>${dateFmt(isoAt(i),{day:'numeric',month:'short'})}</span><strong>${esc(plan()[i].title)}</strong>${i===realDay()?'<small>Heute</small>':''}</button>`).join('')}
 <div class="row">${action('hotel:'+id,id==='lanha'?'Schiff':'Hotel','hotel','textBtn')}${action('explore:'+id,'Ortsführer','compass','textBtn')}</div></div></article>`;
 }).join('')}</div><p class="muted">Alle Zeiten sind Ortszeiten. Die hier zusammengefasste Planung wird nicht automatisch aktualisiert. Aktuelle Tickets und Absprachen mit eurer Reiseleitung haben Vorrang.</p>`;
}
function dates(){
 popup('Reisetag wählen',plan().map((d,i)=>`<button data-do="day:${i}" class="dayRow ${i===day?'current':''}"><span>${dateFmt(isoAt(i))}</span><strong>${esc(d.title)}</strong></button>`).join(''));
}
const savedItems=()=>get('saved',[]);
function ideaCard(id,i,extra=false){
 const v=(extra?window.REISE_EXTRAS[id]:GUIDE[id].ideas)[i];
 const key=id+'-'+(extra?'x':'a')+i;
 const saved=savedItems().includes(key);
 return `<article class="idea"><div class="row between">
 <small>${extra?esc(v.kind):`${v.min} Min. · ${esc(v.mode)}`}</small>
 ${action('save:'+key,'','mark','circle saveBtn'+(saved?' saved':''),`aria-label="Merken · ${esc(v.title)}" aria-pressed="${saved}"`)}</div>
 <h3>${esc(v.title)}</h3><p>${esc(v.body)}</p>${v.query?map(v.query,'In Maps öffnen'):v.source?link(v.source,'Quelle','','textBtn'):''}</article>`;
}
function savedList(){
 const cards=savedItems().map(key=>{
  const [id,code]=key.split('-');const extra=code.startsWith('x'),i=Number(code.slice(1));
  return (extra?window.REISE_EXTRAS?.[id]:GUIDE[id]?.ideas)?.[i]?`<div><h3>${locs[id][0]}</h3>${ideaCard(id,i,extra)}</div>`:'';
 }).join('');
 popup('Merkliste',(cards||'<p>Tippt bei einem Tipp auf das Lesezeichen. So findet ihr ihn auch ohne Netz wieder.</p>')+(has('mitbringsel')?action('mitbringsel:liste','Eure Mitbringsel-Liste','gift','tile single'):''));
}
function discover(){
 const id=place,guide=GUIDE[id],c=country(id);
 const modes=[...new Set(guide.ideas.map(v=>v.mode))];
 const chip=(a,t,on)=>action(a,t,'','chip'+(on?' selected':''),`aria-pressed="${on}"`);
 const ideas=guide.ideas.map((v,i)=>(filter==='all'||v.min<=Number(filter))&&(mode==='alle'||mode===v.mode)?ideaCard(id,i):'').join('');
 const extras=window.REISE_EXTRAS?.[id]||[];
 const choices=[...new Set(extras.map(v=>v.kind))].filter(k=>k!=='Foto-Aufgabe'||!has('fotopass'));
 return `<div class="row between topGap">${placeSelect(id,'place')}${action('saved','Merkliste','mark')}</div>
 <section class="hero short"><img class="cover" src="${pic(id)}" alt=""><div class="copy"><div class="eyebrow">${countries[c]} · ${locs[id][4]}</div><h1>${locs[id][0]}</h1><p>${esc(guide.intro)}</p></div></section>
 <div class="row gapB topRow">${action('weather:'+id,'Wetter','cloud')}${has('fotopass')?action('pass:'+id,'Foto-Aufgaben','camera'):''}</div>
 ${has('mitbringsel')?`<reise-mitbringsel-karte class="gapB" ort="${id}" data-do="mitbringsel:${id}"></reise-mitbringsel-karte>`:''}
 <div class="columns"><section><h2>Zeit für euch</h2>
 <div class="chips">${['30','60','90'].map(t=>chip('filter:'+(filter===t?'all':t),'Bis '+t+' Min.',filter===t)).join('')}${modes.map(t=>chip('mode:'+(mode===t?'alle':t),t,mode===t)).join('')}</div>
 <p class="muted">Dauer vor Ort, ohne Anfahrt. Öffnungszeiten und freie Plätze vorher prüfen.</p>
 ${ideas||`<p>Für diese Kombination gibt es hier keine Idee.</p>${action('reset','Alle Ideen zeigen')}`}
 ${sources(guide.sources)}</section>
 <aside>${factPanel(id)}
 <section class="mini"><h2>Gut zu Gast</h2>${WORDS[c].etiquette.map(s=>`<p>${esc(s)}</p>`).join('')}${sources(WORDS[c].sources)}</section>
 ${choices.map(k=>`<details class="extra"><summary>${esc(k)}</summary>${extras.map((v,i)=>v.kind===k?ideaCard(id,i,true):'').join('')}</details>`).join('')}
 </aside></div>`;
}
let passOrt='';
function diary(){
 if(has('fotopass'))return `<div class="topGap"><reise-fotopass${passOrt?` ort="${passOrt}"`:''}></reise-fotopass></div>`;
 const entries=plan().map((d,i)=>({i,txt:noteText(noteKey(i)),id:d.id})).filter(x=>x.txt.trim());
 return pageIntro('Für später','Euer Tagebuch','Ein Gericht, das ihr nachkochen wollt? Ein Wort, das ihr euch merken möchtet? Eure Notizen bleiben auf diesem Gerät.')+`<div class="row gapB">${action('note:'+day,'Eintrag schreiben','feather','pill dark')}${action('export','Als Text sichern','download')}${action('saved','Merkliste','mark')}</div>
 <div class="journal">${entries.map(({i,txt,id})=>`<button class="entry" data-do="note:${i}"><img src="${pic(id)}" alt=""><span><small>${trip?dateFmt(isoAt(i))+' · ':''}${locs[id][0]}</small><span class="preserve">${esc(txt)}</span></span></button>`).join('')||`<div class="empty">${ic('book',45)}<h2>Ein Moment, den ihr mitnehmt</h2><p>Wählt beim Schreiben den passenden Reisetag oder Ort. Hier wächst daraus eure Sammlung.</p></div>`}</div>`;
}
const noteKey=i=>trip?'note:'+isoAt(i):'note:'+plan()[i].id;
function note(i){
 popup('Eintrag schreiben',`<select aria-label="Tag oder Ort" data-select="note">${plan().map((d,j)=>`<option value="${j}" ${i===j?'selected':''}>${trip?dateFmt(isoAt(j))+' · ':''}${locs[d.id][0]}</option>`).join('')}</select><textarea id="note" data-index="${i}" rows="7" placeholder="Das bleibt uns in Erinnerung …" aria-label="Reisenotiz">${esc(noteText(noteKey(i)))}</textarea><p class="muted" id="noteStatus">Speichert beim Schreiben auf diesem Gerät.</p>${action('doneNote','Fertig','check','pill dark')}`);
}
function exportNotes(){
 const str=plan().map((d,i)=>noteText(noteKey(i)).trim()?`${trip?dateFmt(isoAt(i))+' · ':''}${locs[d.id][0]}\n${noteText(noteKey(i))}`:'').filter(Boolean).join('\n\n');
 if(!str)return say('Schreibt zuerst eine Notiz.');
 saveText('Lotus-Tagebuch.txt','Indochina\n\n'+str);
}
function more(){
 const tiles=list=>`<div class="tools">${list.filter(Boolean).map(([a,t,i])=>action(a,t,i,'tile')).join('')}</div>`;
 const rows=list=>`<div class="quiet">${list.filter(Boolean).map(([a,t,i])=>action(a,`<span>${t}</span>`,i,'dayRow')).join('')}</div>`;
 const c=country(stop());
 return pageIntro('Reisehelfer','Mehr')+
 `<h2 class="group">Für schöne Stunden</h2>`+tiles([has('postkarte')&&['postkarte','Postkarte nach Hause','mail'],trip&&['letters','Reisepost','heart'],has('fotopass')&&['buch','Reisebuch','book'],has('spiele')&&['spiele','Spiele für zwei','game'],has('funfacts')&&['funfacts','Fun Facts','star'],has('kurs')&&['kurs:'+c,'Sprachkurs','chat']])+
 `<h2 class="group">Praktisch unterwegs</h2>`+tiles([trip&&has('morgen')&&['morgen','Was morgen wichtig ist','calendar'],has('treffpunkt')&&['treff','Treffpunkt merken','pin'],has('geld')&&['trinkgeld:'+c,'Trinkgeld','money'],trip&&['flights','Flüge & Transfers','plane'],has('mitbringsel')&&['mitbringsel:'+stop(),'Mitbringsel','gift'],['saved','Merkliste','mark'],['nav:discover','Ideen vor Ort','compass'],['weather:'+stop(),'Wetter','cloud']])+
 `<h2 class="group">Einmal erledigen</h2>`+rows([['pack','Vor dem Abflug: Internet, eSIM, Unterlagen','bag'],['entry','Einreise nach Vietnam, Kambodscha und Laos','pass'],['export','Notizen als Text sichern','download'],['install',inAndroid?'App ohne Internet nutzen':'App offline nutzen und installieren','info'],['about','Datenschutz & Quellen','info'],window.LOTUS_GIFT&&(trip?['lock','Reise sperren','lock']:['unlock','Geschenk öffnen','gift'])])+
 (trip?`<p>${link(trip.url,'Originalplan bei Wetu','globe','textBtn')}</p>`:'');
}
let shownView;
function draw(top=true){
 const main=$('#main');
 main.classList.remove('arrive');
 if(shownView && shownView!==view && top){
  void main.offsetWidth;
  main.classList.add('arrive');
 }
 shownView=view;
 header();$('#main').innerHTML=({home,route,discover,diary,more})[view]();
 if(view==='home')heroAir();
 if(top){window.scrollTo(0,0);$('#main').focus({preventScroll:true})}
}


function statusText(){
 for(const el of document.querySelectorAll('[data-status]'))el.textContent=temporary?'Nur vorübergehend':offlineOk?'Offline bereit':offlineIssue?'Offline prüfen':'Offline nutzen';
}
async function offline(){
 if(inAndroid||location.protocol==='file:'){offlineOk=true;statusText();return}
 const timeout=setTimeout(()=>{if(!offlineOk){offlineIssue=true;statusText()}},18000);
 try{
  await navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'});
  const reg=await navigator.serviceWorker.ready;
  const channel=new MessageChannel();
  channel.port1.onmessage=({data})=>{clearTimeout(timeout);offlineOk=data.ready;offlineIssue=!offlineOk;statusText();channel.port1.close()};
  reg.active.postMessage('REISE_OFFLINE_STATUS',[channel.port2]);
 }catch{clearTimeout(timeout);offlineIssue=true;statusText()}
}
function install(){
 if(inAndroid){
  popup('Offline bereit',`<section class="post"><div class="eyebrow">${ic('lotus')} Lotus für Android</div><h3>Auch im Flugmodus</h3>
  <p>Alle Reisetage, Adressen, Briefe, Sprachkarten, Spiele und Notrufnummern sind in der App gespeichert.</p>
  <p>Neue Wetterdaten, Wechselkurse und externe Karten brauchen Internet. Für Anrufe braucht ihr Telefonempfang.</p>
  <p>Eure Fotos und Notizen bleiben auf diesem Handy. Vor dem Löschen der App wichtige Erinnerungen separat sichern.</p></section>
  ${action('close','Verstanden','check','pill dark')}`);
  return;
 }
 popup('Unterwegs ohne Internet',`<h3 data-status></h3><p>${temporary?'Die Reise konnte nicht dauerhaft gespeichert werden. Prüft die Speicherfreigabe.':location.protocol==='file:'?'Ihr nutzt die heruntergeladene Datei. Bewahrt sie auf dem Gerät auf.':offlineOk?'Alle App-Dateien sind in diesem Browser gespeichert. Öffnet die App zur Probe im Flugmodus.':'Öffnet diese Seite einmal mit guter Verbindung und wartet auf „Offline bereit“. Bei Problemen im normalen Browser neu laden und freien Speicher prüfen.'}</p>
 <p>Der Ortsführer, die Notfallkarten und ein bereits geöffnetes Geschenk sind dann auch ohne Internet verfügbar. Frisches Wetter, neue Kurse und Kartenlinks brauchen Netz. Telefonate benötigen Telefonempfang.</p>
 ${location.protocol!=='file:'?`<h3>Zum Startbildschirm</h3><p><b>iPhone</b> · In Safari „Teilen“ und „Zum Home-Bildschirm“ wählen. Dann über das neue Symbol öffnen.</p><p><b>Android</b> · In Chrome im Menü „Zum Startbildschirm hinzufügen“ oder „App installieren“ wählen.</p>
 <p>Bei getrennter Speicherung auf dem Startbildschirm den vollständigen Link unter „Geschenk öffnen“ einfügen. Vor der Abreise in dieser Ansicht ebenfalls den Offline-Status prüfen.</p>`:''}
 <p>Die Karte mit dem Geschenklink aufbewahren. Beim Löschen der Browserdaten können der lokale Zugang und eure Einträge verloren gehen.</p>
 ${action('close','Verstanden','check','pill dark')}`);
 statusText();
}
function about(){
 popup('Datenschutz & Quellen',`<p>Lotus speichert Notizen, Merkliste, selbst gewählte Fotos und Fortschritt lokal. Sichert Wichtiges zusätzlich außerhalb der App. Nur wenn ihr zwei Handys koppelt, werden Fotopass und gemeinsame Spiele verschlüsselt abgeglichen. Es gibt keine App-Analyse.</p>
 ${inAndroid?`<p>Der Reiseplan ist Teil der Installationsdatei. Gebt die Datei und den QR-Code nur an Personen weiter, die den Plan lesen dürfen. Die App startet ohne Internetverbindung. Sie kann vorhandene Offline-Stimmen des Geräts verwenden.</p>`:`<p>Das Öffnen des Geschenklinks entschlüsselt den Reiseplan auf dem Gerät. Der Schlüssel bleibt im lokalen Browserspeicher, bis ihr die Reise sperrt oder die Website-Daten entfernt. Wer die Karte oder den vollständigen Link hat, kann den Plan lesen.</p>
 <p>Beim Aufruf der App erhält der Webhost technisch notwendige Verbindungsdaten.</p>`}
 <p>Für das Wetter auf der Startseite, am Abend und im Wetterbericht wird der jeweilige Ort bei Open-Meteo abgefragt, ohne Angaben zu euch. Die Zahlhilfe holt die Eurokurse von ExchangeRate-API. Der eingegebene Betrag bleibt auf dem Gerät.</p>
 <p>GPS wird nur auf Anforderung in der Notfallhilfe und beim Treffpunkt verwendet. Der gemerkte Platz bleibt auf dem Gerät. Karten, Anrufe, der Reiseplan bei Wetu und externe Quellen öffnen die jeweiligen fremden Dienste.</p>
 <p>Programm und Abholungen bei der Reiseleitung bestätigen. Quellen findet ihr beim jeweiligen Ort, Wetterbericht und Notfallkontakt. Die Illustrationen sind künstlerische Ansichten.</p>
 <p>Schriften unter SIL Open Font License 1.1 · DM Sans und Fraunces. ${link('https://open-meteo.com/','Open-Meteo','','source')} · ${link('https://www.exchangerate-api.com/','ExchangeRate-API','','source')}</p>`);
}
function component(k,arg,ansicht=''){
 const tag='reise-'+k;
 const title=({spiele:'Spiele für zwei',sprache:'Sprachführer',post:'Reisepost',geld:'Zahlhilfe',treffpunkt:'Treffpunkt',morgen:'Für morgen'})[k];
 popup(title,`<${tag} ${k==='sprache'?`land="${arg}" ansicht="${ansicht}"`:k==='geld'?`land="${arg}" ${ansicht}`:k==='morgen'?'immer':arg?`nur="${arg}"`:''}></${tag}>${k==='sprache'?'<p class="muted">Aussprache nur angenähert. Die Übersetzungen sind nicht für medizinische Entscheidungen geprüft.</p>':''}`,true);
}
function letter(i=day){
 const text= trip.letters[i];
 popup('Post von '+trip.from,`<section class="post"><div class="row between">${ic('mail',35)}<small>${dateFmt(isoAt(i))+' · '+locs[plan()[i].id][0]}</small></div>
 <p class="preserve">${esc(text)}</p>${text.endsWith(trip.from)?'':`<em>Euer ${esc(trip.from)}</em>`}</section>
 <div class="row">${action('letters','Alle Briefe','book')}${action('note:'+i,'Etwas festhalten','feather')}</div>`);
}
function letters(){
 if(has('post'))return popup('Reisepost',`<reise-post heute="${here()}"></reise-post>${action('greeting','Weihnachtsgruß','gift','pill')}`,true);
 popup('Eure Post',`${action('greeting','Weihnachtsgruß','gift','tile single')}`+
 plan().map((d,i)=>action('letterAt:'+i,`<span>${dateFmt(isoAt(i))}</span><strong>${locs[d.id][0]}</strong>`,'mail','dayRow')).join(''));
}
function greeting(){
 const night=window.lotusNight?.();
 popup('Frohe Weihnachten',`${night?'<div class="nightView">'+night+'</div>':''}<section class="post"><span class="eyebrow">${ic('heart')} Für ${esc(trip.name)}</span><p>${esc(trip.greeting)}</p><em>Euer ${esc(trip.from)}</em></section><div class="row">${action('close','Reise ansehen','compass','pill dark')}${action('letters','Alle Tagesbriefe','mail')}</div>`);
 if(night){
  const title=sheet.querySelector('#sheetTitle');
  title.className='winterTitle';
  title.innerHTML='<span>Frohe </span>Weihnachten';
  title.tabIndex=-1;
  sheet.querySelector('.nightView').append(title);
  sheet.classList.add('nightSheet','openGift');
  title.focus({preventScroll:true});
 }
}
function unlockForm(problem=false){
 popup('Geschenk öffnen',`<p>Scannt den QR-Code der Geschenkkarte oder fügt den vollständigen privaten Link hier ein. Der Reiseplan wird auf diesem Gerät gespeichert.</p><form id="unlockForm"><label>Geschenklink<input type="password" id="giftInput" autocomplete="off" spellcheck="false" required></label><p class="error" role="alert">${problem?'Öffnen fehlgeschlagen. Prüft den vollständigen Geschenklink und verwendet einen aktuellen Browser.':''}</p><button class="pill dark">Reise öffnen</button></form>`);
 $('#unlockForm').onsubmit=e=>{e.preventDefault();openTrip($('#giftInput').value.trim().split('#').pop().replace(/^gift=/,''),true)};
}
async function openTrip(key,manual=false){
 try{
  if(!/^[A-Za-z0-9_-]{43}$/.test(key)||!window.LOTUS_GIFT)throw Error();
  const buf=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
  const packet=buf(window.LOTUS_GIFT);
  const k=await crypto.subtle.importKey('raw',buf(key),'AES-GCM',false,['decrypt']);
  const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:packet.slice(0,12)},k,packet.slice(12));
  const t=JSON.parse(new TextDecoder().decode(plain));
  if(!t.days.every(d=>ids.includes(d.id)&&Array.isArray(d.events)&&t.hotels[d.id])||!t.days.length||t.days.length!==t.letters.length)throw Error();
  const firstOpen=get('access')!==key;
  trip=t;adaptTrip();accessValue=key;temporary=!keep('access',key);
  if(sheet.open)sheet.close();
  day=nowIndex();view='home';place=stop();draw();
  if(manual||firstOpen)greeting();
 }catch{if(!manual)draw();unlockForm(true)}
}
function go(cmd){
 const [a,b,x,y]=cmd.split(':');
 const leave=()=>{if(sheet.open)sheet.close()};
 const push=['nav','day','explore'].includes(a);
 if(push)remember(true);
 switch(a){
  case 'nav':
   leave();view=b;
   if(view==='home'){day=nowIndex();}
   if(view==='discover'){place=stop();mode='alle';filter='all'}
   draw();break;
  case 'day':leave();day=clamp(Number(b));view='home';draw();break;
  case 'agenda':$('#agenda').scrollIntoView({block:'start'});break;
  case 'datePick':dates();break;
  case 'close':leave();break;
  case 'explore':leave();view='discover';place=b;filter=x||'all';mode='alle';draw();if(x)$('#main .columns').scrollIntoView();break;
  case 'filter':filter=b;draw(false);break;
  case 'mode':mode=b;draw(false);break;
  case 'reset':filter='all';mode='alle';draw(false);break;
  case 'fact':{
   const f=GUIDE[b].facts,n=parseInt($('#factNum').textContent,10)%f.length;
   $('#factNum').textContent=(n+1)+' / '+f.length;$('#funfact').textContent=f[n];break;
  }
  case 'saved':savedList();break;
  case 'save':{
   const list=savedItems(),was=list.includes(b);
   if(!keep('saved',was?list.filter(k=>k!==b):[...list,b]))break;
   document.querySelectorAll(`[data-do="save:${b}"]`).forEach(el=>{el.classList.toggle('saved',!was);el.setAttribute('aria-pressed',String(!was))});
   if(sheet.open)savedList();else say(was?'Von der Merkliste entfernt.':'Für später gemerkt.');break;
  }
  case 'weather':case 'refresh':weather(b,a==='refresh');break;
  case 'money':component('geld',b);break;
  case 'trinkgeld':component('geld',b,`modus="trinkgeld" rolle="${x||'guide'}" anzahl="${Number(y)||1}"`);break;
  case 'treff':component('treffpunkt');break;
  case 'morgen':component('morgen');break;
  case 'postkarte':if(window.REISE_FOTOBUCH?.postkarte)REISE_FOTOBUCH.postkarte();break;
  case 'sos':help(b||emergencyCountry());break;
  case 'gps':gps();break;
  case 'helpWords':popup('Hilfe vorzeigen',phraseCards(b,true)+action('sos:'+b,'Notfallnummern','shield'));break;
  case 'speech':speech(b);break;
  case 'kurs':component('sprache',b,'kurs');break;
  case 'phrase':largePhrase(b,x,y);break;
  case 'pack':pack();break;
  case 'entry':entry();break;
  case 'hotel':hotel(b);break;
  case 'flights':flights();break;
  case 'note':note(Number(b));break;
  case 'doneNote':leave();if(view==='diary')draw();break;
  case 'export':exportNotes();break;
  case 'spiele':component(a,b);break;
  case 'mitbringsel':popup('Mitbringsel',`<reise-mitbringsel ort="${ids.includes(b)?b:contextId()}" ${b==='liste'?'ansicht="liste"':x?`ding="${esc(x)}"`:''}></reise-mitbringsel>`,true);break;
  case 'pass':leave();remember(true);view='diary';passOrt=ids.includes(b)?b:'';draw();remember();passOrt='';break;
  case 'more':go('nav:more');break;
  case 'install':install();break;
  case 'about':about();break;
  case 'buch':if(window.REISE_FOTOBUCH)REISE_FOTOBUCH.zeigeBuch();break;
  case 'letter':letter(b===undefined?day:Number(b));break;
  case 'letterAt':letter(Number(b));break;
  case 'letters':letters();break;
  case 'greeting':greeting();break;
  case 'unlock':unlockForm();break;
  case 'lock':popup('Reise sperren?',`<p>Ihr braucht danach wieder den Geschenklink. Eigene Notizen, Fotos, Packliste und Spielstände bleiben lokal erhalten. Das Sperren löscht nur den Reisezugang.</p>${action('doLock','Jetzt sperren','lock','pill dark')}`);break;
  case 'doLock':if(keep('access',null)||temporary){relock();remember(true)}break;
 }
 if(push)remember();
}
document.addEventListener('click',e=>{const el=e.target.closest('[data-do]');if(el)go(el.dataset.do)});
document.addEventListener('input',e=>{if(e.target.id==='note')persistNote(e.target)});
sheet.addEventListener('close',()=>{if(view==='diary'&&!sheet.open)draw(false)});
function tick(){
 verifyAccess();
 if(firstDay!==here()&&!sheet.open){
  firstDay=here();day=nowIndex();if(view==='home')draw()
 }
 document.querySelectorAll('[data-time]').forEach(t=>t.textContent=clock(t.dataset.time));
}
setInterval(tick,20000);
window.addEventListener('pageshow',tick);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick()});
// Android calls this before using WebView history. Close the topmost dialog first.
if(inAndroid) {
 window.lotusBack=()=>{
  const offen=[];
  const suche=root=>root.querySelectorAll('*').forEach(el=>{if(el.tagName==='DIALOG'&&el.open)offen.push(el);if(el.shadowRoot)suche(el.shadowRoot)});
  suche(document);
  const oben=offen.pop();
  if(!oben)return false;
  if(!oben.dataset.fest)oben.close();
  return true;
 };
 document.addEventListener('click',e=>{
  const a=e.composedPath().find(el=>el?.tagName==='A');
  if(a)a.target='_self';
 },true);
}
function boot(){
 const fragment=location.hash.match(/^#gift=([^&]+)/)?.[1];
 if(fragment){try{history.replaceState(null,'',location.pathname+location.search)}catch{ /* embedded browser */ }}
 const key=fragment||get('access');
 if(window.LOTUS_LOCAL){
  trip=window.LOTUS_LOCAL;
  adaptTrip();day=nowIndex();place=stop();draw();remember(true);
  if(inAndroid&&!get('greetingSeen:'+trip.start)){
   greeting();
   // An interrupted first run should not bring the greeting back on each launch.
   keep('greetingSeen:'+trip.start,true);
   window.lotusJustWelcomed=here();
  }
 }
 else if(window.LOTUS_GIFT&&key)openTrip(key);
 else draw();
 offline();
}
boot();


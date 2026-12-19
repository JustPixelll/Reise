/* Lotus for two phones. Open the pairing sheet only on request, never on launch. */
(() => {
 'use strict';
 const link = window.LotusDuo;
 if (!link || !window.LOTUS_DUO_CONFIG) return;
 const screen = document.getElementById('main');
 const sheet = document.getElementById('sheet');
 const active = name => !!sheet?.open && !!sheet.querySelector(name);
 const names = s => s.names.map(esc);
 const avatar = (name,i) => '<span aria-hidden="true" class="duoFace face'+i+'">'+esc(Array.from(name)[0])+'</span>';
 const seal = s => '<span class="duoFaces">'+s.names.map(avatar).join('')+'</span>';
 const button = (cmd,body,kind='') => '<button type="button" class="duoBtn '+kind+'" data-duo="'+cmd+'">'+body+'</button>';
 const friendly = code => ({
  offline:'Zum Verbinden und für Live-Spiele braucht ihr Internet. Eure Fotos bleiben auf dem Handy und werden später abgeglichen.',
  unpaired:'Die Verbindung ist beendet oder die 15 Minuten sind vorbei. Wählt eure Namen erneut.',
  occupied:'Dieser Name ist schon vergeben. Wählt auf diesem Handy den anderen Namen.',
  full:'Beide Plätze sind belegt. Zum Handywechsel zuerst auf einem verbundenen Handy die Verbindung lösen.',
  mismatch:'Diese Geräte passen nicht mehr zusammen. Bitte die Verbindung lösen und neu starten.',
  unavailable:'Der Abgleich ist gerade nicht erreichbar. Probiert es in einem Moment erneut.',
  unsupported:'Bitte Android System WebView aktualisieren.',
  storage:'Der Gerätespeicher ist nicht verfügbar. Prüft den freien Platz und öffnet Lotus erneut.',
  forbidden:'Diese Version hat keinen Zugang zum Abgleich.',
  invalid:'Bitte prüft die Verbindung auf beiden Handys.',
  decrypt:'Eine Datei ließ sich nicht öffnen. Der lokale Stand bleibt erhalten.',
  quota:'Der gemeinsame Speicher ist voll. Die Bilder bleiben auf diesem Handy.',
  too_large:'Ein Bild ist zu groß für den Abgleich. Eine kleinere Kopie kann helfen.'
 }[code] || 'Der Abgleich wurde unterbrochen. Versucht es noch einmal.');
 let busy = false, disconnect = false, lastError = '', note='', invitation='', pollBusy=false, previous='', nextGame=0;
 const album = () => window.LotusAlbum;
 const stamp = time => time ? new Date(time).toLocaleTimeString('de-AT',{hour:'2-digit',minute:'2-digit'}) : '';
 function detail(s) {
  const x = album()?.status?.() || {};
  if (!s.paired) return s.room ? 'Auf beiden Handys bestätigen' : 'Fotopass teilen und gegeneinander spielen';
  if (!s.online || !navigator.onLine) return 'Offline · Abgleich später';
  if (x.pending) return x.pending+' '+(x.pending===1?'Änderung wartet':'Änderungen warten');
  if (x.busy) return 'Fotopass wird abgeglichen …';
  if (x.error) return 'Abgleich erneut versuchen';
  return x.time ? 'Fotopass abgeglichen · '+stamp(x.time) : 'Handys verbunden';
 }
 function content(s) {
  const n=names(s), you=n[s.role], other=n[1-s.role];
  const msg = lastError || (['storage','mismatch','unsupported','disabled','forbidden'].includes(s.error) ? s.error : '');
  const warning = msg ? '<p class="duoWarn" role="alert">'+friendly(msg)+'</p>' : '';
  const off = (!navigator.onLine || (s.room && !s.online)) && !msg;
  if (disconnect) return '<h3>Verbindung lösen?</h3><p>Damit beendet ihr den Abgleich auf beiden Handys. Der gemeinsame Online-Speicher und der aktuelle Spielstand werden gelöscht. Schon gespeicherte Bilder bleiben auf den Handys. Sichert Wichtiges vorher auf beiden Geräten.</p>'+warning+button('unlink','Auf beiden Handys trennen','danger')+button('cancel','Zurück','quiet');
  if (!s.room) return '<div class="duoHero">'+seal(s)+'<h3>Wessen Handy ist das?</h3></div>'+
   '<p>Öffnet auf beiden Handys „Zu zweit“. Wählt jeweils euren eigenen Namen und vergleicht danach die Zahlen.</p>'+
   '<div class="chooseDuo">'+n.map((name,i)=>button('join'+i,avatar(s.names[i],i)+'<strong>'+name+'</strong>'+'<svg width="20" height="20" viewBox="0 0 20 20"><path d="M7 4L13 10L7 16" fill="none" stroke="currentColor" stroke-width="2"/></svg>','profile')).join('')+'</div>'+
   warning+(off?'<p class="duoWarn">Für die erste Verbindung braucht ihr auf beiden Handys Internet.</p>':'')+
   button('check',ic('check',18)+' Verbindung testen','quiet')+
   (note?'<div role="status" class="duoSummary">'+esc(note)+'</div>':'<p class="duoFine">Der Test funktioniert mit einem Handy und belegt keinen Platz.</p>')+
   '<p class="duoFine">Sobald beide bestätigen, teilt ihr die bisherigen und neuen Bilder, Bildtexte und Zitate aus dem Fotopass und eure gemeinsamen Spiele. Die Übertragung kann mobile Daten verbrauchen. Andere Bilder auf dem Handy, private Notizen und Standort bleiben außen vor.</p>';
  if (!s.paired) {
   const code = s.code ? s.code.slice(0,3)+' '+s.code.slice(3) : '';
   return '<div class="duoHero">'+seal(s)+'<span class="eyebrow">Dieses Handy · '+you+'</span><h3>'+
    (code ? s.confirmed ? 'Fast geschafft' : 'Seht ihr dieselbe Zahl?' : 'Warten auf '+other)+'</h3></div>'+
    (code?'<output class="duoCode">'+esc(code)+'</output><p>'+(s.confirmed?'Jetzt bestätigt '+other+' die Zahl auf dem anderen Handy.':'Vergleicht beide Bildschirme. Bestätigt nur, wenn alle sechs Ziffern übereinstimmen.')+'</p>'+
    (s.confirmed?'':button('confirm','Ja, die Zahlen stimmen überein')):
    '<p>Auf dem zweiten Handy bitte ebenfalls „Zu zweit“ öffnen und <b>'+other+'</b> wählen. Die Zahl erscheint dann automatisch auf beiden Geräten.</p>')+
    (off?'<p class="duoWarn">Bitte Internetverbindung prüfen.</p>':'')+warning+
    '<p class="duoFine">Für das Verbinden habt ihr 15 Minuten Zeit. Später müsst ihr die Zahl nicht mehr eingeben.</p>'+
    button('unlink','Kopplung abbrechen','quiet');
  }
  const x=album()?.status?.()||{};
  return '<div class="duoHero">'+seal(s)+'<span class="eyebrow">Dieses Handy · '+you+'</span><h3>'+n.join(' & ')+'</h3><strong class="duoReady">'+ic('check',18)+' Verbunden</strong></div>'+
   '<div class="duoSummary"><b>'+esc(detail(s))+'</b><p>'+(off?'Neue Fotos und Einträge bleiben hier gespeichert. Öffnet Lotus mit Internet, damit sie auch auf dem anderen Handy ankommen.':
   x.error?friendly(x.error):'Ihr könnt beide Fotos hinzufügen. Der Abgleich läuft, wenn Lotus geöffnet ist. Spiele auf zwei Handys brauchen Internet.')+'</p></div>'+
   warning+(note?'<p class="duoFine" role="status">'+esc(note)+'</p>':'')+
   button('book',ic('pass')+'Zum Fotopass')+button('game',ic('game')+(invitation||'Auf zwei Handys spielen'))+button('sync','Jetzt abgleichen','quiet')+
   '<p class="duoFine">Nur eure Handys haben die Schlüssel für die gemeinsamen Inhalte. Vor einem Gerätewechsel erst alle Bilder abgleichen, sichern und dann die Verbindung lösen.</p>'+
   button('ask','Verbindung lösen','subtle');
 }
 function refresh() {
  const node=sheet.querySelector('#lotus-pair');
  if(!node || !sheet.open)return;
  const html=content(link.state());
  if (previous!==html || !node.firstChild) {
   const focus=node.contains(document.activeElement)?document.activeElement?.dataset?.duo:null;
   node.innerHTML=html;previous=html;
   if(focus) node.querySelector('[data-duo="'+focus+'"]')?.focus({preventScroll:true});
  }
  for(const el of node.querySelectorAll('button'))el.disabled=busy;
 }
 function quick(s){
  const host=screen.querySelector('[data-duo-bar]');
  if(!host)return;
  const label=invitation|| (s.paired?'Zu zweit · '+names(s)[1-s.role]:'Zu zweit');
  const html=seal(s)+'<span><b>'+label+'</b><small>'+esc(detail(s))+'</small></span>'+ic(invitation?'game':'heart',22);
  if(host.innerHTML!==html)host.innerHTML=html;
  host.dataset.duo=invitation?'game':'setup';
  host.classList.toggle('duoInvite',!!invitation);
 }
 function mount(){
  if(!window.document||!screen?.isConnected)return;
  if(screen.querySelector('[data-duo-bar]'))return;
  const home=screen.querySelector('.hero:not(.short)'),more=screen.querySelector('.tools');
  const photo=screen.querySelector('reise-fotopass');
  const ref = home||more||photo;
  if(!ref)return;
  const btn=document.createElement('button');btn.type='button';btn.className='duoBar';btn.dataset.duoBar='';
  if (home) (screen.querySelector('.quick')||home).after(btn);
  else (more?.previousElementSibling?.matches('h2')?more.previousElementSibling:ref).before(btn);
  quick(link.state());
 }
 function extendSheet(){
  if(!window.document||!sheet.open||sheet.querySelector('#duo-games-open'))return;
  const menu=sheet.querySelector('reise-spiele');
  if(!menu)return;
  menu.insertAdjacentHTML('beforebegin','<div id="duo-games-open">'+button('game',ic('game')+' Auf zwei Handys spielen')+'<p class="duoFine">Oder unten auf einem Handy weiterspielen.</p></div>');
  const block=menu.previousElementSibling,root=menu.shadowRoot;
  if(root&&block){
    const showMenu=()=>{block.hidden=!root.querySelector('[data-spiel]')};
    showMenu();
    new MutationObserver(showMenu).observe(root,{childList:true,subtree:true});
  }
 }
 function redraw(){
  if(!link.state().paired)invitation='';
  refresh();quick(link.state());
 }
 function setup(){
  lastError='';disconnect=false;previous='';note='';
  popup('Zu zweit','<div id="lotus-pair"></div>');
  refresh();poll();
 }
 function games(){
  invitation='';
  if(!link.state().paired)return setup();
  popup('Spielen zu zweit','<lotus-duell></lotus-duell>',true);
 }
 async function act(cmd){
  if(cmd==='setup')return setup();
  if(cmd==='game')return games();
  if(cmd==='book')return link.book();
  if(busy)return;
  if(cmd==='ask'||cmd==='cancel'){disconnect=cmd==='ask';refresh();return;}
  lastError='';note='';busy=true;refresh();
  try{
   if(cmd==='check'){
    note='Verbindung wird geprüft …';refresh();
    await link.check();
    note='Test bestanden. Der Dienst ist erreichbar. Speichern und Verschlüsseln funktionieren auf diesem Handy. Es wurde kein Handy gekoppelt.';
   }
   if(cmd==='join0'||cmd==='join1') await link.join(Number(cmd.slice(-1)));
   if(cmd==='confirm')await link.confirm();
   if(cmd==='unlink'){await link.leave();disconnect=false;invitation=''}
   if(cmd==='sync'){
    await link.status();
    await album()?.sync?.();
    if(!album()?.status?.().error) note='Abgleich abgeschlossen.';
   }
  }catch(e){note='';lastError=e.code||'offline';if(!link.state().room)disconnect=false}
  finally{busy=false;redraw();queue(1000)}
 }
 let scheduled;
 function queue(delay){
  if(!window.document)return;
  clearTimeout(scheduled);
  if(document.hidden||!link.state().room)return;
  scheduled=setTimeout(poll,delay);
 }
 async function poll(){
  if(document.hidden||pollBusy||!link.state().room)return;
  if(busy || active('lotus-duell'))return queue(4000);
  pollBusy=true;
  const s=link.state();
  try {
   if(!navigator.onLine)return;
   await link.status();
   lastError='';
   if (link.state().paired && !document.hidden) {
    if (Date.now()>=nextGame && !active('lotus-duell')) {
     nextGame=Date.now()+14000;
     const {value}=await link.get('game');
     invitation=value?.phase==='wait'&&value.host!==s.role?'Einladung zum Spiel':'';
    }
    if(!active('lotus-duell'))await album()?.sync?.();
   }
  }catch(e){
   if(['unpaired','mismatch','forbidden'].includes(e.code))lastError=e.code;
  }finally{
   pollBusy=false;redraw();
   const current=link.state();
   queue(!current.online?17000:current.paired?(active('#lotus-pair')?6500:14500):2400);
  }
 }
 link.setup=setup;link.games=games;
 document.addEventListener('click',e=>{
  const node=e.target.closest?.('[data-duo]');
  if(node&&node.tagName==='BUTTON')act(node.dataset.duo);
 });
 window.addEventListener('lotus:duo',redraw);
 window.addEventListener('lotus:album',redraw);
 window.addEventListener('online',()=>queue(200));
 document.addEventListener('visibilitychange',()=>queue(250));
 new MutationObserver(mount).observe(screen,{childList:true});
 new MutationObserver(extendSheet).observe(sheet,{childList:true});
 link.ready.then(()=>{mount();extendSheet();redraw();queue(300)});
})();

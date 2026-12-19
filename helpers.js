
'use strict';
const weatherLabel=c=>c===0?'Klar':c<=2?'Leicht bewölkt':c===3?'Bedeckt':c<=48?'Nebel':c<=57?'Nieselregen':c<=67?'Regen':c<=77?'Schnee':c<=82?'Schauer':c<=86?'Schneeschauer':'Gewitter';
const weatherIcon=c=>c<=1?'sun':c>=51?'rain':'cloud';
const round=n=>Math.round(n)+'°';
async function weather(id,refresh=false){
 const [name,,lat,lon]=locs[id];
 popup('Wetter',`${placeSelect(id,'weather')}<div id="weather" aria-live="polite"><p>Wetter für ${name} wird geladen …</p></div><p class="muted">Ortszeit · °C · Regenwahrscheinlichkeit in %. Je Tag wird der höchste Stundenwert angezeigt. Modellwerte für den Ort, auf See gilt die Auskunft der Crew.</p>
 <small>${link('https://open-meteo.com/','Open-Meteo','','source')} · ${link('https://creativecommons.org/licenses/by/4.0/','CC BY 4.0','','source')} · gerundet</small>`);
 const box=$('#weather');
 try{
  const {now,days,hours,stale,cached}=await Live.weather(lat,lon,{refresh});
  const near=hours.filter(h=>h.time.slice(0,13)>=now.time.slice(0,13)).slice(0,8);
  const wet=near.find(h=>h.rain>=60);
  box.innerHTML=`${stale?'<p class="hint">Nur gespeicherte Werte verfügbar. Diese Vorhersage kann veraltet sein.</p>':''}<div class="forecast"><div class="row">${ic(weatherIcon(now.code),42)}<h1>${round(now.temp)}</h1> ${weatherLabel(now.code)}</div>
  <div>Gefühlt ${round(now.feels)} · ${now.humidity} % Feuchte · ${Math.round(now.wind)} km/h Wind</div>
  <div>Sonnenaufgang ${days[0].sunrise.slice(11)} · Untergang ${days[0].sunset.slice(11)}</div></div>
  <p class="muted">${cached?'Gespeichert · ':''}Stand ${dateFmt(now.time.slice(0,10))}, ${now.time.slice(11)} Uhr</p>
  ${!stale&&wet?`<p class="hint">Für ${wet.time.slice(11)} Uhr sind ${wet.rain} % Regenwahrscheinlichkeit gemeldet. Eine Regenjacke lohnt sich.</p>`:''}
  <div class="scrollHours">${near.map(h=>`<div>${h.time.slice(11)}${ic(weatherIcon(h.code))}<b>${round(h.temp)}</b>${h.rain} %</div>`).join('')}</div>
  ${days.map(d=>`<div class="weatherRow"><b>${dateFmt(d.date)}</b>${ic(weatherIcon(d.code))}<span>${round(d.min)} / ${round(d.max)}</span><span>${d.rain} %</span></div>`).join('')}
  <div class="row">${action('refresh:'+id,'Aktualisieren')}${action('explore:'+id,'Ideen vor Ort','compass')}</div>`;
 }catch{box.innerHTML=`<p class="hint">Der Wetterdienst ist gerade nicht erreichbar. Für ${name} ist noch keine Vorhersage gespeichert.</p><div class="row">${action('refresh:'+id,'Erneut versuchen')}${action('explore:'+id,'Ideen vor Ort','compass')}</div>`}
}
const currency={vn:'VND',la:'LAK',kh:'KHR'};
let rates=null;
const number=n=>n.toLocaleString('de-AT',{maximumFractionDigits:2});
const parseMoney=s=>{
 let raw=s.trim().replace(/[\s'’]/g,'');
 if(/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(raw))raw=raw.replace(/\./g,'');
 if(!/^\d*([,.]\d*)?$/.test(raw))return NaN;
 return Number(raw.replace(',','.'));
};
function calculate(){
 const sel=$('#currency'),output=$('#result');
 if(!output)return;
 const code=sel.value,own=parseMoney($('#customRate').value),r=own>0?own:rates?.rates[code];
 const amt=parseMoney($('#amount').value),euro=$('#direction').value==='eur';
 $('#rateInfo').textContent=r?`1 EUR ≈ ${number(r)} ${code}${own>0?' · eigener Kurs':''}`:'';
 if($('#customRate').value.trim()&&(!Number.isFinite(own)||own<=0)){output.textContent='Bitte einen gültigen Kurs eingeben.';return}
 output.textContent=!r?'Kurs benötigt':!Number.isFinite(amt)||amt<0?'Betrag prüfen':`≈ ${number(euro?amt*r:amt/r)} ${euro?code:'EUR'}`;
}
async function money(c,refresh=false){
 const old=$('#currency')?.value||currency[c];
 const amount=$('#amount')?.value??'10',dir=$('#direction')?.value;
 popup('Währungsrechner',`<label>Währung<select id="currency">${Object.entries({VND:'Vietnamesischer Đồng',KHR:'Kambodschanischer Riel',LAK:'Laotischer Kip',USD:'US-Dollar'}).map(([v,n])=>`<option value="${v}" ${old===v?'selected':''}>${v} · ${n}</option>`).join('')}</select></label>
 <label>Richtung<select id="direction"><option value="eur">Euro in gewählte Währung</option><option value="local" ${dir==='local'?'selected':''}>Gewählte Währung in Euro</option></select></label>
 <label>Betrag<input inputmode="decimal" id="amount" maxlength="20" value="${esc(amount)}"></label>
 <div class="forecast"><h2 id="result" aria-live="polite">…</h2><span id="rateInfo"></span></div>
 <p class="muted" id="rateStatus">Kurse werden geladen …</p>
 <label>Eigener Kurs je Euro (optional)<input inputmode="decimal" id="customRate" maxlength="20" placeholder="z. B. vom Geldwechsel"></label>
 ${action('rates:'+c,'Kurs aktualisieren')}<p class="muted">Richtwert ohne Gebühren. Dezimalstellen mit Komma eingeben. ${link('https://www.exchangerate-api.com','Rates By Exchange Rate API','','source')}</p>`);
 const msg=$('#rateStatus');
 $('#currency').onchange=()=>{$('#customRate').value='';calculate()};
 $('#direction').onchange=$('#amount').oninput=$('#customRate').oninput=calculate;
 try{const response=await Live.rates({refresh});if(!msg.isConnected)return;rates=response;msg.textContent=`${rates.stale?'Letzter gespeicherter Kurs, möglicherweise veraltet':'Referenzkurs'} · ${dateFmt(rates.date,{day:'numeric',month:'long',year:'numeric'})}.`}
 catch{msg.textContent='Kurse nicht verfügbar. Ihr könnt unten einen eigenen Kurs eingeben.'}
 calculate();
}
function hotel(id){
 const h=trip.hotels[id],pier=id==='lanha',dest=pier?h.address:h.name+' '+h.address;
 popup(pier?'Schiff & Pier':'Taxi-Karte',`${placeSelect(id,'hotel')}<div class="taxiCard">
 <small>${pier?'Departure lounge':'Please take us to'}</small><h2>${esc(pier?'Heritage Line · Ylang':h.name)}</h2><p>${esc(h.address)}</p>
 </div><div class="row">${map(dest,'Ziel in Maps')}${link('tel:'+h.tel,pier?'Lounge anrufen':'Hotel anrufen','phone','pill dark')}${link(h.url,pier?'Weg zum Pier':'Hotelseite','globe')}</div>
 <p>${esc(h.tel)}</p><p class="muted">${pier?'Anschrift und Telefon gehören zur Welcome Lounge am Hafen. An Bord direkt die Crew ansprechen.':'Zeigt die Karte der Fahrerin oder dem Fahrer. Die Adresse bleibt auch ohne Netz sichtbar.'}</p>`);
}
function flights(){
 const list=plan().map((d,i)=>[d,i,d.events.filter(([time,name,body])=>/VN \d|[Tt]ransfer|[Aa]bholung|[Aa]usschiffung|[Pp]rivat(er|en) (Wagen|Fahrt)|[Ff]lughafen/.test([time,name,body].join(' ')))]);
 popup('Flüge & Transfers',`<p class="hint">Geplante Ortszeiten, kein Live-Flugstatus. Am letzten Reisetag weichen zwei Zeitangaben voneinander ab. Bitte vorab mit der Airline klären.</p>
 ${list.map(([d,i,e])=>e.length?`<section class="leg"><small>${dateFmt(isoAt(i))} · ${locs[d.id][0]}</small>${e.map(([time,name,body,q])=>`<h3>${esc(time)} · ${esc(name)}</h3><p>${esc(body)}</p>${q?map(q):''}`).join('')}${action('day:'+i,'Tag ansehen','calendar','textBtn')}</section>`:'').join('')}${link(trip.url,'Originalplan','globe')}`);
}
function phraseCards(c,helpOnly=false){
 return WORDS[c].phrases.map((p,i)=>helpOnly&&p.group!=='Hilfe'?'':`<button class="phrase" data-do="phrase:${c}:${i}:${helpOnly?'help':'words'}"><b>${esc(p.de)}</b><span lang="${WORDS[c].locale}">${esc(p.local)}</span><small>${esc(p.say)}</small></button>`).join('');
}
function speech(c){
 if(has('sprache'))return component('sprache',c);
 popup('Sprachführer',`${countrySelect(c,'speech')}<h3>${WORDS[c].language}</h3><p class="muted">Die Aussprache ist angenähert. Tippt zum Vorzeigen auf einen Satz.</p>${phraseCards(c)}${sources(WORDS[c].sources)}`);
}
function largePhrase(c,i,origin){
 const p=WORDS[c].phrases[i];
 popup('Zum Vorzeigen',`<div class="taxiCard"><p>${esc(p.de)}</p><h2 lang="${WORDS[c].locale}">${esc(p.local)}</h2><p>${esc(p.say)}</p></div>${action((origin==='help'?'sos:':'speech:')+c,origin==='help'?'Zur Notfallhilfe':'Zum Sprachführer')}`);
}
function help(c){
 const {numbers,advice,sources:links}=SAFETY[c];
 const tel=({label,tel,note})=>`<a href="tel:${tel}" class="call"><span><strong>${esc(label)}</strong><small>${esc(note)}</small></span><b>${ic('phone',18)}${tel}</b></a>`;
 popup('Notfallhilfe',`<p><b>In welchem Land seid ihr gerade?</b></p>${countrySelect(c,'sos')}<p class="muted">Kurzwahlen gelten vor Ort in ${countries[c]}. Telefonnetz erforderlich. Bei Sprachproblemen Rezeption oder Guide einbeziehen.</p>
 <section class="urgent">${numbers.slice(0,3).map(tel).join('')}</section>
 <div class="row gapB">${action('gps','Standort anzeigen','location')}${action('helpWords:'+c,'Hilfe vorzeigen','chat')}</div><div id="gps" aria-live="polite"></div>
 ${SAFETY.at.numbers.map(tel).join('')}${numbers.slice(3).map(tel).join('')}
 <h3>Im Ernstfall</h3>${[...SAFETY.at.advice,...advice].map(t=>`<p>${esc(t)}</p>`).join('')}
 <small>Stand 19.12.2026 · Erreichbarkeit kann je nach Netz abweichen.</small>${sources([...links,...SAFETY.at.sources])}`);
}
function gps(){
 const box=$('#gps');
 box.textContent='Position wird bestimmt …';
 if(!navigator.geolocation){box.textContent='Standort nicht verfügbar. Nennt eine Straße oder einen markanten Ort in der Nähe.';return}
 navigator.geolocation.getCurrentPosition(({coords})=>{
  const q=coords.latitude.toFixed(5)+', '+coords.longitude.toFixed(5);
  box.innerHTML=`<p class="hint"><b>${q}</b><br>Genauigkeit ca. ${Math.round(coords.accuracy)} m</p>${map(q,'In Maps öffnen')}<p class="muted">Koordinaten laut vorlesen. Erst der Kartenlink gibt die Position an Google Maps weiter.</p>`;
 },()=>{box.textContent='Keine Standortfreigabe oder kein GPS-Signal. Nennt eine Straße oder einen markanten Ort in der Nähe.'},{enableHighAccuracy:true,timeout:10000,maximumAge:10000});
}
const baseList=[
 'Internet geklärt? EU-Roaming gilt in Vietnam, Kambodscha und Laos nicht. Tarif oder eSIM für alle drei Länder besorgen',
 'eSIM noch zu Hause im WLAN einrichten und das Datenroaming der eigenen SIM ausschalten',
 'Reisepässe noch mindestens sechs Monate gültig, Visa ausgedruckt',
 'Kambodscha: e-Arrival ausfüllen, möglich ab sieben Tage vor Ankunft',
 'Laos: je ein Passfoto, saubere und neue Geldscheine',
 'Fotos von Pässen, Visa und Versicherungskarte am Handy',
 'Notrufnummer der Reiseversicherung eingespeichert',
 'Bankkarten für Asien freigeschaltet',
 'Medikamente im Handgepäck',
 'Ladekabel, Stecker und Powerbank. Die Powerbank muss ins Handgepäck',
 'Platz am Handy für viele Fotos',
 'Karten der Orte in Google Maps offline gespeichert',
 'Jacke für Hanoi und die Bucht, lange leichte Hose für die Tempel'
];
function pack(){
 const all=[...baseList,...get('items',[])],done=get('checked2',[]);
 popup('Vor dem Abflug',`<p id="count">${all.filter((_,i)=>done.includes(i)).length} von ${all.length} erledigt</p>
 ${all.map((t,i)=>`<label class="check"><input type="checkbox" data-pack="${i}" ${done.includes(i)?'checked':''}><span>${esc(t)}</span></label>`).join('')}
 <form id="packForm"><input aria-label="Eigener Eintrag" id="addItem" maxlength="80" placeholder="Was fehlt euch noch?" required><button class="pill dark">Hinzufügen</button></form>
 <p class="muted">Einreiseregeln hängen von eurer Staatsangehörigkeit ab. Prüft sie für jede Person.</p>
 ${sources(Object.values(SAFETY).slice(0,3).map(v=>v.sources[0]))}`);
 $('#packForm').onsubmit=e=>{e.preventDefault();const txt=$('#addItem').value.trim();if(txt&&keep('items',[...get('items',[]),txt])){pack();$('#addItem').focus()}};
}
document.addEventListener('change',e=>{
 const el=e.target;
 if(el.matches('[data-pack]')){
  const all=[...sheet.querySelectorAll('[data-pack]')],done=all.filter(s=>s.checked).map(s=>Number(s.dataset.pack));
  keep('checked2',done);$('#count').textContent=`${done.length} von ${all.length} erledigt`;
 }else if(el.dataset.select){
  if(el.dataset.select==='place')go('explore:'+el.value);
  if(el.dataset.select==='hotel')hotel(el.value);
  if(el.dataset.select==='weather')weather(el.value);
  if(el.dataset.select==='note')note(Number(el.value));
 }
});


// Use the trip calendar for defaults, never infer an emergency location from a browsed day.
function emergencyCountry(){
 if(!trip)return country(contextId());
 const i=nowIndex(),d=plan()[i],prev=plan()[i-1];
 const flight=d.events.find(e=>e[1].startsWith('VN ')&&/^\d\d:\d\d–\d\d:\d\d$/.test(e[0]));
 if(prev&&flight&&realDay()===i&&clock()<flight[0].slice(-5))return country(prev.id);
 return country(d.id);
}
function entry(){
 const info={
 vn:'Visum vor der Reise prüfen und das genehmigte E-Visum ausdrucken. Bei Rückflug über Hanoi vorab mit der Airline klären, ob ihr erneut einreisen müsst, etwa zur Gepäckabholung. Dann muss das Visum diese Einreise abdecken.',
 kh:'Bei Anreise per Flugzeug zusätzlich zum Visum die Cambodia e-Arrival innerhalb der sieben Tage vor Ankunft ausfüllen und die Bestätigung ausdrucken. Der Reisepass muss bei Einreise mindestens sechs Monate gültig sein.',
 la:'Zusätzlich zum Visum die Online-Registrierung vor der Einreise und vor der Ausreise erledigen. Den Reisepass auf mindestens sechs Monate Gültigkeit bei Ankunft prüfen.'
 };
 popup('Einreise prüfen',`<p>Für Personen mit österreichischem Reisepass · Stand 19.12.2026. Prüft die aktuellen Regeln und die Dokumente für jede Person separat.</p>`+
 Object.keys(info).map(c=>`<div class="leg"><h3>${countries[c]}</h3><p>${info[c]}</p>${link(SAFETY[c].sources[0].url,'Aktuelle Hinweise des BMEIA','globe')}</div>`).join('')+action('pack','Vor dem Abflug','bag'));
}


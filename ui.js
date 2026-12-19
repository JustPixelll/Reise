
'use strict';
const $=q=>document.querySelector(q);
const locs={
  hanoi:['Hanoi','vn',21.0285,105.8542,'Hà Nội'],
  lanha:['Lan-Hạ-Bucht','vn',20.79,107.08,'Vịnh Lan Hạ'],
  cantho:['Cần Thơ','vn',10.037,105.785,'Mekongdelta'],
  saigon:['Saigon','vn',10.776,106.701,'Hồ Chí Minh'],
  muine:['Mũi Né','vn',10.943,108.19,'Südchinesisches Meer'],
  siemreap:['Siem Reap','kh',13.36,103.86,'សៀមរាប'],
  luang:['Luang Prabang','la',19.89,102.136,'ຫຼວງພະບາງ']
};
const countries={vn:'Vietnam',kh:'Kambodscha',la:'Laos'}, ids=Object.keys(locs);
const signs={
 home:'M3 10 12 3 21 10V21H15V14H9V21H3Z',
 route:'M3 5 9 3 15 5 21 3V19L15 21 9 19 3 21ZM9 3V19M15 5V21',
 compass:'M12 2a10 10 0 1 1 0 20 10 10 0 1 1 0-20ZM16.4 7.6l-2.8 6-6 2.8 2.8-6Z',
 book:'M12 6Q6 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q18 3 12 6V20',
 camera:'M3 7H7.5L9.5 4H14.5L16.5 7H21V20H3ZM16 13.2A4 4 0 1 1 8 13.2A4 4 0 1 1 16 13.2Z',
 more:'M3 3H10V10H3ZM14 3H21V10H14ZM3 14H10V21H3ZM14 14H21V21H14Z',
 mark:'M6 4Q6 3 8 3H16Q18 3 18 5V21L12 17 6 21Z',
 close:'M6 6 18 18M6 18 18 6',
 pin:'M20 10C20 15 12 22 12 22S4 15 4 10A8 8 0 1 1 20 10ZM15 10A3 3 0 1 1 9 10A3 3 0 1 1 15 10Z',
 phone:'M6 3H3Q1 20 21 21V16L16 14 13 16Q9 14 7 10L9 7 7 3Z',
 cloud:'M6 19H17A4.5 4.5 0 1 0 16 10A6 6 0 0 0 4 12A3.6 3.6 0 0 0 6 19ZM18 3V1M21 6H23M21 3 22 2',
 sun:'M17 12A5 5 0 1 1 7 12A5 5 0 1 1 17 12ZM12 1V4M12 20V23M1 12H4M20 12H23M4 4 6 6M18 18 20 20M4 20 6 18M18 6 20 4',
 money:'M3 6H21V18H3ZM3 10Q7 10 7 6M17 18Q17 14 21 14M14.5 12A2.5 2.5 0 1 1 9.5 12A2.5 2.5 0 1 1 14.5 12Z',
 chat:'M3 4H21V17H11L6 21V17H3ZM7 9H17M7 13H14',
 taxi:'M4 10 6 5H18L20 10M5 18V21M19 18V21M3 10H21V18H3ZM3 9 1 8M21 9 23 8M6 14H8M16 14H18M10 2H14',
 game:'M8 6H16Q20 5 21 12L22 17C22 21 18 20 15 16H9C6 20 2 21 2 17L3 12Q4 5 8 6ZM6 11H10M8 9V13M16 10H16.4M18 12H18.4',
 bag:'M4 7H20V21H4ZM9 7V3H15V7M8 7V21M16 7V21',
 mail:'M2 5H22V19H2ZM2 6 12 13 22 6M2 19 9 11M22 19 15 11',
 time:'M12 2a10 10 0 1 1 0 20 10 10 0 1 1 0-20ZM12 6V12L16 14',
 gift:'M3 9H21V13H3ZM5 13V21H19V13M12 9V21M12 9C-2 8 9-5 12 9C26 8 15-5 12 9',
 calendar:'M3 5H21V21H3ZM3 10H21M8 3V7M16 3V7M8 14H9M12 14H13M16 14H17M8 17H9M12 17H13',
 globe:'M12 2a10 10 0 1 1 0 20 10 10 0 1 1 0-20ZM12 2Q3 12 12 22Q21 12 12 2M2 12H22',
 hotel:'M3 20V5H12V20M12 10H21V20M1 21H23M7 9H8M7 13H8M7 17H8M16 14H17M16 17H17',
 info:'M12 2a10 10 0 1 1 0 20 10 10 0 1 1 0-20ZM11 11H12V17M11 7H12',
 star:'M12 2Q13 11 22 12Q13 13 12 22Q11 13 2 12Q11 11 12 2Z',
 check:'M4 12 10 18 20 6',
 shield:'M12 2 21 6V12Q20 19 12 22Q4 19 3 12V6ZM8 12H16M12 8V16',
 download:'M4 16V21H20V16M12 3V15L7 10M12 15 17 10',
 location:'M20 12A8 8 0 1 1 4 12A8 8 0 1 1 20 12ZM12 1V6M12 18V23M1 12H6M18 12H23M13 12A1 1 0 1 1 11 12A1 1 0 1 1 13 12Z',
 lock:'M5 10H19V21H5ZM8 10V7A4 4 0 1 1 16 7V10M12 15V17',
 pass:'M4 2H20V22H4ZM16 10A4 4 0 1 1 8 10A4 4 0 1 1 16 10ZM9 18H15M8 10H16',
 feather:'M3 21 15 9M6 18V11L14 3Q22 1 21 10L13 18Z',
 plane:'M12 2Q14 2 14 9L22 14V16L14 14V19L16 21V22L12 21 8 22V21L10 19V14L2 16V14L10 9Q10 2 12 2Z',
 lotus:'M12 20Q4 12 12 2Q20 12 12 20ZM12 20Q3 19 2 8Q6 8 8.5 11M12 20Q21 19 22 8Q18 8 15.5 11M3 19Q6 22 10 21M21 19Q18 22 14 21',
 rain:'M6 15A3.6 3.6 0 0 1 5 8A6 6 0 0 1 17 7A4 4 0 0 1 18 15M9 14 6 21M14 14 11 21M18 18 17 21',
 heart:'M12 21C9 18 2 14 2 8A5.5 5.5 0 0 1 12 5A5.5 5.5 0 0 1 22 8C22 14 15 18 12 21Z'
};
const ic=(k,size=21)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${signs[k]}"/></svg>`;
const esc=v=>String(v??'').replace(/[<>"'&]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pic=id=>id==='lanha'?'bucht.webp':id+'.webp';
const action=(a,label,icon='',cls='pill',extra='')=>`<button type="button" class="${cls}" data-do="${esc(a)}" ${extra}>${icon?ic(icon):''}${label}</button>`;
const link=(url,label,ico='',cls='pill')=>/^https:\/\/|^tel:\+?\d+$/.test(url)?`<a href="${esc(url)}" ${url.startsWith('tel:')?'':'target="_blank" rel="noopener noreferrer"'} class="${cls}">${ico?ic(ico):''}${esc(label)}</a>`:'';
const map=(q,label='Karte')=>q?link('https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(q),label,'pin'):'';
const sources=(list)=>`<details class="sources"><summary>Quellen & weiterführende Links</summary>${list.map(({title,url})=>link(url,title,'','source')).join('')}</details>`;
function get(k,def=null){try{return JSON.parse(localStorage.getItem('lotus:'+k))??def}catch{return def}}
function keep(k,val){try{if(val===null)localStorage.removeItem('lotus:'+k);else localStorage.setItem('lotus:'+k,JSON.stringify(val));return true}catch{say('Speichern auf diesem Gerät nicht möglich.');return false}}
let toastID;
function say(msg){const el=$('#toast');el.textContent=msg;el.classList.add('on');clearTimeout(toastID);toastID=setTimeout(()=>el.classList.remove('on'),3600)}
const sheet=$('#sheet');
function popup(title,html,wide=false){
 sheet.className=wide?'wide':'';
 sheet.innerHTML=`<div class="sheethead"><h2 id="sheetTitle">${esc(title)}</h2>${action('close','','close','circle','aria-label="Schließen" autofocus')}</div><div class="sheetBody">${html}</div>`;
 if(!sheet.open)sheet.showModal();sheet.scrollTop=0;sheet.querySelector('[autofocus]').focus({preventScroll:true});
}
sheet.addEventListener('click',e=>{if(e.target===sheet){const r=sheet.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)sheet.close()}});
sheet.addEventListener('close',()=>{if(!sheet.open)sheet.replaceChildren()});
const zone='Asia/Bangkok', here=()=>new Date(Date.now()+7*3600000).toISOString().slice(0,10);
const clock=(timeZone=zone)=>new Date().toLocaleTimeString('de-AT',{hour:'2-digit',minute:'2-digit',timeZone});
const dateFmt=(iso,options={weekday:'short',day:'numeric',month:'short'})=>new Date(iso+'T12:00Z').toLocaleDateString('de-AT',{...options,timeZone:'UTC'});
let trip=null,day=0,view='home',place='hanoi',filter='all',mode='alle',offlineOk=false,offlineIssue=false;
const demo=ids.map(id=>({id,title:locs[id][0],events:[]}));
const plan=()=>trip?trip.days:demo;
const isoAt=i=>new Date(Date.parse(trip.start+'T00:00Z')+i*86400000).toISOString().slice(0,10);
const realDay=()=>trip?Math.round((Date.parse(here())-Date.parse(trip.start))/86400000):0;
const clamp=n=>Math.min(plan().length-1,Math.max(0,n));
const nowIndex=()=>clamp(realDay());
const stop=()=>plan()[day].id;
const country=id=>locs[id][1];
const countrySelect=(c,cmd)=>`<div class="chips">${Object.entries(countries).map(([v,t])=>action(cmd+':'+v,t,'','chip'+(v===c?' selected':''))).join('')}</div>`;
function placeSelect(sel,cmd){
 return `<select aria-label="Ort wählen" data-select="${cmd}">${ids.map(id=>`<option value="${id}"${id===sel?' selected':''}>${locs[id][0]}</option>`).join('')}</select>`;
}
function saveText(name,txt){
 if(window.LotusAndroid)return window.LotusAndroid.exportDiary(txt);
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:'text/plain;charset=utf-8'}));a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}


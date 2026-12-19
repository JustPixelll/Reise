/* Only the Fotopass contributes records. Never enumerate gallery files or personal notes. */
(() => {
 'use strict';
 const link=window.LotusDuo;
 if(!link)return;
 link.book=()=>window.go('nav:diary');
 const db=()=>{
  const api=window.REISE_FOTOBUCH?.daten;
  if(!api?.liste||!api?.uebernimm)fail('incompatible');
  return api;
 };
 function fail(code){throw Object.assign(new Error(code),{code})}
 const types=['geloescht','bilder','zitate'];
 const time=(type,m)=>Number(type==='geloescht'?m.zeit:m.geaendert);
 async function encode(blob){
  if(!blob?.size)fail('storage');
  const bytes=new Uint8Array(await blob.arrayBuffer());
  let data='';
  for(let i=0;i<bytes.length;i+=24576)data+=btoa(String.fromCharCode(...bytes.subarray(i,i+24576)));
  return data;
 }
 function decode(data){
  if(!data||typeof data!=='string')fail('invalid');
  const bin=atob(data),bytes=new Uint8Array(bin.length);
  for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
  if(bytes[0]!==255||bytes[1]!==216)fail('invalid');
  return new Blob([bytes],{type:'image/jpeg'});
 }
 async function inspect(){
  const api=db(), list=await api.liste(), items=new Map();
  if(list.version!==1)fail('incompatible');
  for(const type of types){
   if(!Array.isArray(list[type]))fail('storage');
   for(const meta of list[type]){
    const id=meta.id, ms=time(type,meta);
    if(!/^[a-z0-9]{3,40}$/.test(id)||!(ms>0))fail('storage');
    if(items.get(id)?.ms>=ms)continue;
    items.set(id,{stamp:type+':'+ms,type,ms,async read(){
     if(type!=='bilder')return {type,meta};
     const full=await api.bild(id);
     if(!full&&(await inspect()).get(id)?.type!=='bilder')return null;
     return {type,meta,gross:await encode(full),klein:await encode(await api.klein(id))};
    }});
   }
  }
  return items;
 }
 async function apply(id,value,expected,conflict){
  const before=(await inspect()).get(id);
  if((before?.stamp??null)!==expected)return {retry:true};
  if(value===null){
   if(!before||before.type==='geloescht')return {stamp:before?.stamp??null};
   value={type:'geloescht',meta:{id,art:before.type==='bilder'?'bild':'zitat',zeit:Date.now()}};
  }
  const {type,meta}=value;
  if(!types.includes(type)||!meta||meta.id!==id||!/^[a-z0-9]{3,40}$/.test(id))fail('invalid');
  const ms=time(type,meta);
  if(!Number.isSafeInteger(ms)||ms<1)fail('invalid');
  if(before?.ms>ms||(before?.ms===ms&&before.type==='geloescht'&&type!=='geloescht'))return {keepLocal:true};
  // For a genuine tie, both phones use the first revision already accepted by the service.
  const tie=before?.stamp===type+':'+ms;
  if(tie&&(!conflict||type==='geloescht'))return {stamp:before.stamp};
  const result=await db().uebernimm({duo:true,vorrang:tie,[type]:[meta]},async (item,art)=>{
   if(id!==item||!['gross','klein'].includes(art))fail('invalid');
   return decode(value[art]);
  });
  if(result.fehlend.length)fail('storage');
  const after=(await inspect()).get(id);
  if(after?.ms>ms)return {keepLocal:true};
  return {stamp:after?.stamp??null};
 }
 window.LotusBookAdapter={inspect,apply};
 window.addEventListener('reise:fotobuch',event=>{
  if(event.detail?.quelle==='lokal')window.LotusAlbum?.changed();
 });
})();

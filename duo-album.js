/* One encrypted record per contribution. Persist the acknowledged revision after each write.
 * A fresh scan after a restart is also the retry queue. Never sync the rest of the phone. */
(() => {
 'use strict';
 const link = window.LotusDuo;
 if(!link)return;
 let state={busy:false,pending:0,time:0,error:null}, running,changed=false,update,roomId='';
 function publish(values){
  state={...state,...values};
  window.dispatchEvent(new CustomEvent('lotus:album',{detail:{...state}}));
 }
 function failed(code){throw Object.assign(new Error(code),{code})}
 function same(room){
  const s=link.state();
  if(s.room!==room||!s.paired)failed('unpaired');
 }
 const keyOf=async (room,id)=>{
  const raw=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(room+'|'+id));
  return 'book.'+Array.from(new Uint8Array(raw),v=>v.toString(16).padStart(2,'0')).join('');
 };
 const load=room=>{
  const raw=localStorage.getItem('lotus:pairsync');
  const current=raw?JSON.parse(raw):null;
  return current?.room===room?current:{room,after:0,items:{},time:0};
 };
 function write(index){
  same(index.room);
  try{localStorage.setItem('lotus:pairsync',JSON.stringify(index))}catch{failed('storage')}
 }
 const delay=()=>document.hidden||!!document.querySelector('lotus-duell');
 async function reconcile(room) {
  const book=window.LotusBookAdapter;
  if(!book)failed('incompatible');
  const index=load(room), local=await book.inspect();
  same(room);
  const known=new Map(Object.entries(index.items).map(([k,v])=>[v.id,k]));
  const writes=new Map();
  for(const [id,item] of local){
   const key=known.get(id)||await keyOf(room,id);
   if(index.items[key]?.stamp!==item.stamp)writes.set(key,{id,item});
  }
  for(const [key,base] of Object.entries(index.items)){
   if(base.stamp!==null&&!local.has(base.id))writes.set(key,{id:base.id,item:null});
  }
  publish({pending:writes.size,time:index.time});
  if(!navigator.onLine)failed('offline');
  let again=true;
  const commit=(key,id,version,stamp)=>{
   index.items[key]={id,version,stamp};write(index);
  };
  // Pull since the last complete cursor, retaining unrelated offline edits.
  while(again){
   same(room);
   const page=await link.list('book.',index.after);
   again=page.more;
   for(const entry of page.items){
    same(room);
    if(delay())return;
    const key=entry.key, old=index.items[key];
    if(!old||old.version<entry.version){
     const result=await link.get(key);
     const rec=result.value;
     if(!rec||rec.v!==1||typeof rec.id!=='string'||rec.id.length>256||
        await keyOf(room,rec.id)!==key||!Object.prototype.hasOwnProperty.call(rec,'value'))failed('invalid');
     const {id,value}=rec;
     const localEdit=writes.get(key);
     same(room);
     const localStamp=local.get(id)?.stamp??null;
     // A confirmed removal wins over an older offline edit. Separate new photos always have separate IDs.
     if(localEdit&&localEdit.item===null&&value!==null){
      commit(key,id,result.version,old.stamp);
     }else{
      const answer=await book.apply(id,value,localStamp,!!localEdit);
      if(!answer||answer.retry) {changed=true;return}
      if(answer.keepLocal){
       commit(key,id,result.version,'*pending*');
      }else{
       commit(key,id,result.version,answer.stamp);
       writes.delete(key);
      }
     }
    }
    index.after=entry.version;
    write(index);
   }
  }
  publish({pending:writes.size});
  for(const [key,{id,item}] of writes){
   if(delay())return;
   same(room);
   const value=item?await item.read():null;
   if(item&&value==null){changed=true;return}
   same(room);
   if(item && index.items[key]?.stamp==null)commit(key,id,index.items[key]?.version||0,'*pending*');
   const response=await link.put(key,index.items[key]?.version||0,{v:1,id,value});
   commit(key,id,response.version,item?.stamp??null);
   publish({pending:Math.max(0,state.pending-1)});
  }
  same(room);
  if(!changed){
   index.time=Date.now();write(index);
   publish({pending:0,time:index.time,error:null});
  }
 }
 function sync(){
  if(running)return running;
  const {room,paired}=link.state();
  if(!room||!paired||delay())return Promise.resolve();
  changed=false;publish({busy:true});
  running=reconcile(room).catch(e=>{
   const code=e?.code;
   if(code==='conflict')changed=true;
   else if(code==='unpaired')publish({pending:0,time:0,error:null});
   else publish({error:typeof code==='string'?code:'storage'});
  }).finally(()=>{
   running=null;publish({busy:false});
   if(changed)soon();
  });
  return running;
 }
 function soon(){
  clearTimeout(update);update=setTimeout(sync,750);
 }
 function monitor(){
  const s=link.state(),next=s.paired?s.room:'';
  if(roomId===next)return;
  roomId=next;publish({time:0,pending:0,error:null});
  if(next)soon();
 }
 window.LotusAlbum={sync,status:()=>({...state}),changed:()=>{
  if(!link.state().paired)return;
  changed=true;soon();
 }};
 window.addEventListener('lotus:duo',monitor);
 window.addEventListener('online',soon);
 link.ready.then(monitor);
})();

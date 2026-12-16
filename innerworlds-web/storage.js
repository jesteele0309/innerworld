function open(name,create){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open(name);
  req.onupgradeneeded=()=>{if(create)req.result.createObjectStore('items');else req.transaction.abort()};
  req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('Close other studio tabs and reopen.'));
 });
}
function operation(db,table,fn,mode='readonly'){
 return new Promise((resolve,reject)=>{
  const tx=db.transaction(table,mode);
  const q=fn(tx.objectStore(table));
  tx.oncomplete=()=>resolve(q.result);tx.onabort=()=>reject(tx.error);
 });
}
let db;
export async function load(){
 db=await open('innerworld.studio.2',true);
 return operation(db,'items',t=>t.get('workspace'));
}
export function save(data){
 return operation(db,'items',t=>t.put(data,'workspace'),'readwrite');
}
export async function earlier(){
 const list=await indexedDB.databases?.();
 const has=n=>!list||list.some(d=>d.name===n);
 const legacy=[];
 if(has('iw-app-v1')){
  let old;
  try{
   old=await open('iw-app-v1');
   const pieces=await operation(old,'pieces',t=>t.getAll());
   for(const p of pieces.filter(p=>p.kept||p.painting||p.response)){
    const blob=await operation(old,'images',t=>t.get(p.id));
    legacy.push({id:p.id,title:p.title||p.day,image:blob instanceof Blob?URL.createObjectURL(blob):'',day:p.day,reflection:p.response||''});
   }
  }catch{}finally{old?.close()}
 }
 let prior;
 if(has('innerworld-reference-studio')){
  let db;
  try{db=await open('innerworld-reference-studio');prior=await operation(db,'folios',t=>t.get('working'))}catch{}finally{db?.close()}
 }
 return {legacy,prior};
}

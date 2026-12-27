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
let db,revision,queue=Promise.resolve();
export async function load(){
 db=await open('innerworld.studio.2',true);
 const data=await operation(db,'items',t=>t.get('workspace'));
 revision=data?.accountRevision;
 return data;
}
export async function current(){
 return (await operation(db,'items',t=>t.get('accountRevision')))===revision;
}
// Atomically fence off stale tabs after a link, account edit or sign-out.
export function save(data){
 const work=queue.then(()=>new Promise((resolve,reject)=>{
  const tx=db.transaction('items','readwrite'),table=tx.objectStore('items');
  const check=table.get('accountRevision');
  let next=revision,stale=false;
  check.onsuccess=()=>{
   if(check.result!==revision){stale=true;tx.abort();return}
   if(data.link||revision){
    next=data.link?crypto.randomUUID():undefined;
    if(next)table.put(next,'accountRevision');else table.delete('accountRevision');
    data.accountRevision=next;
   }
   table.put(data,'workspace');
  };
  tx.oncomplete=()=>{revision=next;resolve()};
  tx.onabort=()=>reject(stale?Error('stale'):tx.error);
 }));
 queue=work.catch(()=>{});
 return work;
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

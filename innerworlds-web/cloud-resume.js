// A device-local checkpoint. Only opaque account/revision identifiers, local
// fingerprints and already-encrypted ciphertext are retained. Never send this
// record to the cloud or include it in a Studio/Atlas snapshot.
const memory=new Map();
let database;
async function open(){
 if(!database)database=new Promise((resolve,reject)=>{
  const request=indexedDB.open('innerworld.cloud-resume.1',1);
  request.onupgradeneeded=()=>request.result.createObjectStore('pending');
  request.onsuccess=()=>resolve(request.result);
  request.onerror=()=>reject(request.error);
  request.onblocked=()=>reject(Error('Close other Studio tabs.'));
 }).catch(error=>{database=null;throw error});
 return database;
}
async function operation(mode,fn){
 const db=await open();
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('pending',mode),request=fn(tx.objectStore('pending'));
  tx.oncomplete=()=>resolve(request.result);
  tx.onabort=()=>reject(tx.error);
  tx.onerror=()=>reject(tx.error);
 });
}
export const checkpoints={
 async load(id){
  if(memory.has(id))return structuredClone(memory.get(id));
  if(typeof indexedDB!=='undefined')try{return await operation('readonly',s=>s.get(id))}catch{}
 },
 async save(id,state){
  // The in-memory fallback retains retries if local storage is unavailable.
  memory.set(id,structuredClone(state));
  if(typeof indexedDB!=='undefined'){
   try{await operation('readwrite',s=>s.put(state,id));memory.delete(id)}catch{}
  }
 },
 async clear(id){
  memory.delete(id);
  if(typeof indexedDB!=='undefined')try{await operation('readwrite',s=>s.delete(id))}catch{}
 }
};

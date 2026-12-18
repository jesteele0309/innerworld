// Portable metadata only. No artist names, credentials, signed URLs or examples.
export const jobId=v=>typeof v==='string'&&/^[a-zA-Z0-9_-]{12,100}$/.test(v);
export const weightFile=v=>typeof v==='string'&&v.length<=500&&/^https:\/\/(?:[a-z0-9-]+\.)?fal\.media\/files\/(?:[\w-]+\/){1,4}[\w-][\w.-]*$/.test(v);
export function adapterRecord(x){
 if(!jobId(x?.id)||!['pending','canceling','failed','ready'].includes(x.state))return null;
 const record={id:x.id,state:x.state};
 if(x.state==='ready'){
  if(!weightFile(x.path))return null;
  record.path=x.path;
 }
 return record;
}
export const trigger='IWRKSTYLE';
export const steps=1000;

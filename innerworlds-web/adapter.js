// Portable metadata only. No artist names, credentials, signed URLs or examples.
export const jobId=v=>typeof v==='string'&&/^[a-zA-Z0-9_-]{12,100}$/.test(v);
export const weightFile=v=>typeof v==='string'&&v.length<=500&&/^https:\/\/(?:[a-z0-9-]+\.)?fal\.media\/files\/(?:[\w-]+\/){1,4}[\w-][\w.-]*$/.test(v);
export const visualRecord=v=>Array.isArray(v)&&v.length===6&&Array.from(v).every(n=>Number.isInteger(n)&&n>=0&&n<=100);
export function adapterRecord(x){
 if(!jobId(x?.id)||!['pending','canceling','failed','ready'].includes(x.state))return null;
 const record={id:x.id,state:x.state};
 if(x.state==='ready'){
  if(!weightFile(x.path))return null;
  record.path=x.path;
 }
 const b=x.baseline;
 if(Number.isSafeInteger(b?.at)&&b.at>0&&b.at<=8640000000000000&&Number.isInteger(b.count)&&b.count>=4&&b.count<=12&&visualRecord(b.visual)){
  record.baseline={at:b.at,count:b.count,visual:[...b.visual]};
 }
 return record;
}
export const trigger='IWRKSTYLE';
export const steps=1000;

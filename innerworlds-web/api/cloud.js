import {createHash,timingSafeEqual,randomUUID} from 'node:crypto';

const digest=value=>createHash('sha256').update(value).digest('hex');
const hex=/^[0-9a-f]{64}$/;
const version=/^"?[0-9a-zA-Z._:-]{1,128}"?$/;
const cipher=/^[\w-]{16}\.[\w-]{22,}$/;
const reply=(status,value={})=>Response.json(value,{status,headers:{'cache-control':'private, no-store','vary':'Authorization',...(status===429?{'retry-after':'60'}:{})}});
const attempts=new Map();
function limit(key,n){
 const now=Date.now(),times=(attempts.get(key)||[]).filter(t=>now-t<60000);
 if(times.length>=n)return true;
 if(attempts.size>=4096)attempts.delete(attempts.keys().next().value);
 attempts.set(key,[...times,now]);return false;
}
const options={access:'private',useCache:false};
async function read(store,path){
 const item=await store.get(path,options);
 if(!item)return null;
 return {body:await new Response(item.stream).text(),etag:item.blob.etag};
}
function write(store,path,body,etag){
 return store.put(path,body,{access:'private',addRandomSuffix:false,contentType:'application/octet-stream',
  ...(etag?{allowOverwrite:true,ifMatch:etag}:{allowOverwrite:false})});
}
async function files(store,prefix){
 let cursor,result=[];
 do{
  const page=await store.list({prefix,cursor,limit:500});
  result=result.concat(page.blobs);cursor=page.hasMore?page.cursor:null;
 }while(cursor);
 return result;
}
const root=(space,id)=>'studio-v1/'+space+'/'+id+'/';
const alias=(space,name)=>'signin-v1/'+space+'/'+name+'.bin';
const atlas=(space,id)=>'atlas-v1/'+space+'/'+id+'.bin';
export async function purge(store,space,id){
 const prefix=root(space,id);
 const link=await read(store,prefix+'login');
 if(link&&hex.test(link.body)){
  const path=alias(space,link.body),entry=await read(store,path);
  if(entry&&JSON.parse(entry.body).id===id)await store.del(path,{ifMatch:entry.etag});
 }
 const paths=(await files(store,prefix)).map(b=>b.pathname);
 for(let i=0;i<paths.length;i+=100)await store.del(paths.slice(i,i+100));
}
async function identity(store,space,id,input){
 const {name,proof,wrapped,action}=input;
 if(![name,proof].every(v=>typeof v==='string'&&hex.test(v)))return reply(400);
 const path=alias(space,name),entry=await read(store,path),record=entry&&JSON.parse(entry.body);
 const verifier=digest('login-v1/'+name+'/'+proof);
 if(action==='login'){
  if(!record||!timingSafeEqual(Buffer.from(record.verifier),Buffer.from(verifier))||
     !(await read(store,atlas(space,record.id))))return reply(401);
  return reply(200,{wrapped:record.wrapped});
 }
 if(typeof wrapped!=='string'||!cipher.test(wrapped)||wrapped.length>256)return reply(400);
 const binding=root(space,id)+'login',existing=await read(store,binding);
 if((existing&&existing.body!==name)||(record&&record.id!==id))return reply(409);
 if(!existing)await write(store,binding,name);
 try{
  await write(store,path,JSON.stringify({id,verifier,wrapped}),entry?.etag);
 }catch(e){
  if(!existing){
   const check=await read(store,path);
   if(check&&JSON.parse(check.body).id!==id)await store.del(binding);
  }
  throw e;
 }
 return reply(200,{saved:true});
}
const max=64*1024*1024,expiry=86400000;
const precondition=e=>e.name==='BlobPreconditionFailedError'||e.constructor?.name==='BlobPreconditionFailedError';
// Deliberately not a JSON document: legacy handlers expose the physical
// head ETag only after JSON.parse succeeds. After migration older clients
// cannot acquire the new write precondition, and cached ETags are stale.
const envelope='INNERWORLDS-STUDIO-CATALOG-2\n';
const encodeCatalog=state=>envelope+JSON.stringify(state);

// The current blob is the single CAS authority for publication and staging.
// Physical blob ETags fence metadata edits. The public revision changes only
// on commit, so uploads, retries and garbage collection cannot cause conflicts.
async function catalog(store,head,folder){
 const entry=await read(store,head);
 if(entry?.body.startsWith(envelope)){
  const state=JSON.parse(entry.body.slice(envelope.length));
  if(state?.format!==2)throw Error('Unrecognized Studio catalog');
  return {entry,state};
 }
 const old=entry&&JSON.parse(entry.body);
 // Preserve the same public revision and entries if an earlier v2 preview
 // already made the JSON-only catalog. CAS invalidates its physical ETag.
 if(old?.format===2){
  try{await write(store,head,encodeCatalog(old),entry.etag)}
  catch(e){if(!precondition(e))throw e}
  return null;
 }
 const slots={};
 for(const b of await files(store,folder)){
  const path=b.pathname.slice(folder.length);
  if(hex.test(path))slots[path]={path,size:b.size,at:new Date(b.uploadedAt).getTime(),ready:true};
 }
 const state={format:2,revision:entry?.etag??null,body:old?.body??null,parts:old?.parts??[],slots};
 try{await write(store,head,encodeCatalog(state),entry?.etag)}
 catch(e){if(!precondition(e)&&!(await read(store,head)))throw e}
 return null; // Re-read the winning catalog; never act on a losing migration.
}
async function change(store,head,folder,edit){
 for(let n=0;n<32;n++){
  const current=await catalog(store,head,folder);
  if(!current)continue;
  const {entry,state}=current,result=edit(state);
  if(!result.changed)return result;
  try{await write(store,head,encodeCatalog(state),entry.etag);return result}
  catch(e){if(!precondition(e))throw e}
 }
 throw Error('Concurrent Studio operation; retry');
}
const expired=(slot,now)=>!Number.isFinite(slot.at)||now-slot.at>=expiry;
async function sweep(store,head,folder){
 // Mark first, using CAS against the same record that commits must update.
 // Once marked, a slot can never be committed or reused. Each new reservation
 // has a unique physical path: even delayed duplicate deletes are harmless.
 const retired=await change(store,head,folder,state=>{
  const keep=new Set(state.parts),now=Date.now();
  let changed=false;
  for(const [id,slot] of Object.entries(state.slots)){
   if(!keep.has(id)&&!slot.retired&&expired(slot,now)){slot.retired=true;changed=true}
  }
  return {changed,rows:Object.entries(state.slots).filter(([,slot])=>slot.retired)};
 });
 if(!retired.rows.length)return;
 // Bounded batches avoid provider request limits; failed batches retain
 // reservations and quota until a later sweep succeeds.
 const removed=[];
 for(let i=0;i<retired.rows.length;i+=100){
  const batch=retired.rows.slice(i,i+100);
  try{await store.del(batch.map(([,slot])=>folder+slot.path));removed.push(...batch)}catch{}
 }
 if(!removed.length)return;
 await change(store,head,folder,state=>{
  let changed=false;
  for(const [id,slot] of removed){
   if(state.slots[id]?.path===slot.path&&state.slots[id].retired){
    delete state.slots[id];changed=true;
   }
  }
  return {changed};
 });
}
async function workspace(store,prefix,input){
 const {action,etag,body,part,parts}=input,folder=prefix+'parts/',head=prefix+'current';
 if(action==='download'){
  if(typeof part!=='string'||!hex.test(part))return reply(400);
  const {slot}=await change(store,head,folder,state=>({slot:state.slots[part]}));
  if(!slot?.ready||slot.retired)return reply(404);
  const file=await read(store,folder+slot.path);
  return file?reply(200,{body:file.body}):reply(404);
 }
 if(action==='head'){
  return reply(200,await change(store,head,folder,state=>({
   etag:state.revision,...(state.revision?{body:state.body,parts:state.parts}:{}),
   available:Object.entries(state.slots).filter(([id,s])=>s.ready&&!s.retired&&(state.parts.includes(id)||!expired(s,Date.now()))).map(([id])=>id)
  })));
 }
 if(etag!==null&&(typeof etag!=='string'||!version.test(etag)))return reply(400);
 if(typeof body!=='string'||!cipher.test(body))return reply(400);
 if(action==='upload'){
  if(typeof part!=='string'||part!==digest(body))return reply(400);
  // Reject stale devices before doing cleanup or reserving additional storage.
  if((await change(store,head,folder,s=>({etag:s.revision}))).etag!==etag)return reply(409);
  await sweep(store,head,folder);
  const reserved=await change(store,head,folder,state=>{
   if(state.revision!==etag)return {status:409};
   const existing=state.slots[part];
   if(existing?.retired)return {status:503};
   if(existing)return {slot:existing};
   const all=Object.values(state.slots);
   if(all.length>=1024||all.reduce((n,b)=>n+b.size,0)+body.length>max*2)return {status:413};
   const slot={path:randomUUID()+'/'+part,size:body.length,at:Date.now(),ready:false};
   state.slots[part]=slot;
   return {changed:true,slot};
  });
  if(reserved.status)return reply(reserved.status,reserved.status===413?{reason:'staging'}:{});
  const slot=reserved.slot,path=folder+slot.path;
  if(slot.ready)return reply(200);
  try{await write(store,path,body)}
  catch(e){
   const found=await read(store,path);
   if(!found||digest(found.body)!==part)throw e;
  }
  const done=await change(store,head,folder,state=>{
   const current=state.slots[part];
   if(!current||current.path!==slot.path||current.retired)return {status:409,orphan:true};
   if(state.revision!==etag)return {status:409};
   if(current.ready)return {status:200};
   current.ready=true;current.at=Date.now();
   return {changed:true,status:200};
  });
  // A delayed writer whose reservation expired must never resurrect that slot.
  if(done.orphan)await store.del(path).catch(()=>{});
  return reply(done.status);
 }
 if(action!=='commit'||body.length>180000||!Array.isArray(parts)||!parts.length||parts.length>500||
   parts.some(v=>typeof v!=='string'||!hex.test(v))||new Set(parts).size!==parts.length)return reply(400);
 // Check physical presence as well as the CAS reservation. Only the latter
 // can fence a concurrent sweep, and the former detects a missing blob.
 const physical=new Set((await files(store,folder)).map(b=>b.pathname));
 const saved=await change(store,head,folder,state=>{
  if(state.revision!==etag)return {status:409};
  if(parts.some(p=>!state.slots[p]?.ready||state.slots[p].retired||!physical.has(folder+state.slots[p].path)))return {status:409};
  if(parts.reduce((n,p)=>n+state.slots[p].size,0)>max)return {status:413};
  const keep=new Set(parts);
  for(const p of state.parts)if(!keep.has(p)&&state.slots[p])state.slots[p].retired=true;
  state.body=body;state.parts=parts;state.revision=randomUUID();
  return {changed:true,status:200,etag:state.revision};
 });
 if(saved.status!==200)return reply(saved.status);
 // Publication succeeded; a failed cleanup must not invalidate it.
 await sweep(store,head,folder).catch(()=>{});
 return reply(200,{etag:saved.etag});
}
export async function POST(request){
 if(!process.env.BLOB_READ_WRITE_TOKEN)return reply(503);
 return handleCloud(request,await import('@vercel/blob'),process.env.VERCEL_ENV==='production'?'live':'preview');
}
export async function handleCloud(request,store,space){
 if(request.method!=='POST')return reply(405);
 const origin=request.headers.get('origin'),host=request.headers.get('x-forwarded-host')||request.headers.get('host');
 if(!origin||origin!==new URL(request.url).origin&&(!host||origin!=='https://'+host))return reply(403);
 if(!/^application\/json(?:;|$)/i.test(request.headers.get('content-type')||''))return reply(415);
 const ip=request.headers.get('x-vercel-forwarded-for')||request.headers.get('x-real-ip')||'local';
 if(limit('ip:'+ip,240))return reply(429);
 let input;
 try{
  let text='';
  for await(const chunk of request.body){
   if(text.length+chunk.byteLength>3100000)return reply(413);
   text+=Buffer.from(chunk).toString('latin1');
  }
  input=JSON.parse(text);
 }catch{return reply(400)}
 const action=input?.action;
 if(!['login','bind','head','download','upload','commit'].includes(action))return reply(400);
 try{
  if(action==='login'){
   if(limit('login:'+ip,12))return reply(429);
   return await identity(store,space,null,input);
  }
  const token=request.headers.get('authorization')?.match(/^Bearer ([\w-]{43})$/)?.[1];
  if(!token)return reply(401);
  const id=digest(token);
  if(!(await read(store,atlas(space,id))))return reply(401);
  let result;
  try{result=action==='bind'?await identity(store,space,id,input):await workspace(store,root(space,id),input)}
  finally{
   // Even an interrupted mutation can have written private staging metadata.
   if(!(await read(store,atlas(space,id)))){
    await purge(store,space,id);
    return reply(401);
   }
  }
  return result;
 }catch(e){
  if(e.name==='BlobPreconditionFailedError'||e.constructor?.name==='BlobPreconditionFailedError')return reply(409);
  return reply(503);
 }
}

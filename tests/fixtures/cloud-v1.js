// Frozen legacy cloud handler from pre-PR31 app commit 286ff4726d8de429f124f62b3d5dc13a96fa2761. Used only for mixed-generation regression tests.
import {createHash,timingSafeEqual} from 'node:crypto';

const digest=value=>createHash('sha256').update(value).digest('hex');
const hex=/^[0-9a-f]{64}$/;
const version=/^"?[0-9a-zA-Z._:-]{1,128}"?$/;
const cipher=/^[\w-]{16}\.[\w-]{22,}$/;
const reply=(status,value={})=>Response.json(value,{status,headers:{'cache-control':'private, no-store','vary':'Authorization'}});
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
 if(paths.length)await store.del(paths);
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
const max=64*1024*1024;
async function workspace(store,prefix,input){
 const {action,etag,body,part,parts}=input,folder=prefix+'parts/',head=prefix+'current';
 if(action==='download'){
  if(typeof part!=='string'||!hex.test(part))return reply(400);
  const file=await read(store,folder+part);
  return file?reply(200,{body:file.body}):reply(404);
 }
 const old=await read(store,head);
 if(action==='head')return reply(200,old?{...JSON.parse(old.body),etag:old.etag}:{etag:null});
 if(etag!==null&&(typeof etag!=='string'||!version.test(etag)))return reply(400);
 if((old?.etag??null)!==etag)return reply(409);
 if(typeof body!=='string'||!cipher.test(body))return reply(400);
 if(action==='upload'){
  if(typeof part!=='string'||part!==digest(body))return reply(400);
  const all=await files(store,folder);
  if(all.some(b=>b.pathname===folder+part))return reply(200);
  if(all.length>=1024||all.reduce((n,b)=>n+b.size,0)+body.length>max*2)return reply(413);
  await write(store,folder+part,body);
  return reply(200);
 }
 if(action!=='commit'||body.length>180000||!Array.isArray(parts)||!parts.length||parts.length>500||
   parts.some(v=>typeof v!=='string'||!hex.test(v))||new Set(parts).size!==parts.length)return reply(400);
 const all=await files(store,folder),sizes=new Map(all.map(b=>[b.pathname,b.size]));
 if(parts.some(p=>!sizes.has(folder+p)))return reply(409);
 if(parts.reduce((n,p)=>n+sizes.get(folder+p),0)>max)return reply(413);
 // Publish only after all encrypted parts exist. Concurrent commits must match the same revision.
 const saved=await write(store,head,JSON.stringify({body,parts}),etag);
 const prior=new Set(old?JSON.parse(old.body).parts:[]);
 const keep=new Set(parts);
 const retired=all.filter(b=>{
  const key=b.pathname.slice(folder.length);
  return !keep.has(key)&&(prior.has(key)||Date.now()-new Date(b.uploadedAt).getTime()>86400000);
 });
 if(retired.length)await store.del(retired.map(b=>b.pathname)).catch(()=>{});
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
  const result=action==='bind'?await identity(store,space,id,input):await workspace(store,root(space,id),input);
  if(result.ok&&['bind','upload','commit'].includes(action)&&!(await read(store,atlas(space,id)))){
   await purge(store,space,id);
   return reply(401);
  }
  return result;
 }catch(e){
  if(e.name==='BlobPreconditionFailedError'||e.constructor?.name==='BlobPreconditionFailedError')return reply(409);
  return reply(503);
 }
}

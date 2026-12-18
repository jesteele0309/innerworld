import {createHash} from 'node:crypto';

const reply=(status,value={})=>Response.json(value,{status,headers:{'cache-control':'private, no-store','vary':'Authorization'}});
const seen=new Map();
function allowed(req,create){
 const ip=req.headers.get('x-vercel-forwarded-for')||req.headers.get('x-real-ip')||'local';
 const key=(create?'new:':'sync:')+ip;
 const now=Date.now(),recent=(seen.get(key)||[]).filter(t=>t>now-60000);
 if(recent.length>=(create?4:48))return false;
 if(seen.size>4096)seen.delete(seen.keys().next().value);
 seen.set(key,[...recent,now]);return true;
}
const encrypted=/^[A-Za-z0-9_-]{16}\.[A-Za-z0-9_-]{22,8192}$/;
const version=/^"?[0-9a-zA-Z._:-]{1,128}"?$/;
export function GET(){return reply(200,{ready:!!process.env.BLOB_READ_WRITE_TOKEN})}
export async function POST(request){
 if(!process.env.BLOB_READ_WRITE_TOKEN)return reply(503);
 return handleSync(request,await import('@vercel/blob'),process.env.VERCEL_ENV==='production'?'live':'preview');
}
export async function handleSync(request,storage,space){
 if(request.method!=='POST')return reply(405);
 const origin=request.headers.get('origin'),host=request.headers.get('x-forwarded-host')||request.headers.get('host');
 if(!origin||origin!==new URL(request.url).origin&&(!host||origin!=='https://'+host))return reply(403);
 if(!/^application\/json(?:;|$)/i.test(request.headers.get('content-type')||''))return reply(415);
 const auth=request.headers.get('authorization')?.match(/^Bearer ([a-zA-Z0-9_-]{43})$/);
 if(!auth)return reply(401);
 const id=createHash('sha256').update(auth[1]).digest('hex');
 const path='atlas-v1/'+space+'/'+id+'.bin';
 let input;
 try{
  let text='';
  for await(const chunk of request.body){
   if(text.length+chunk.byteLength>8704)return reply(413);
   text+=Buffer.from(chunk).toString('ascii');
  }
  input=JSON.parse(text);
 }catch{return reply(400)}
 const {action,etag,body}=input||{};
 if(!['read','create','write','delete'].includes(action))return reply(400);
 if(!allowed(request,action==='create'))return reply(429);
 if(['write','delete'].includes(action)&&(typeof etag!=='string'||!version.test(etag)))return reply(400);
 if(['write','create'].includes(action)&&(typeof body!=='string'||!encrypted.test(body)))return reply(400);
 try{
  if(action==='read'){
   const result=await storage.get(path,{access:'private',useCache:false});
   if(!result)return reply(404);
   return reply(200,{etag:result.blob.etag,body:await new Response(result.stream).text()});
  }
  if(action==='delete'){
   // A connection can fail after the Atlas was removed but before cleanup.
   // A retry with the same bearer must still finish deleting its private files.
   if(!storage.list||await storage.get(path,{access:'private',useCache:false})){
    await storage.del(path,{ifMatch:etag});
   }
   if(storage.list)await (await import('./cloud.js')).purge(storage,space,id);
   return reply(200,{removed:true});
  }
  const result=await storage.put(path,body,{access:'private',addRandomSuffix:false,contentType:'application/octet-stream',
   ...(action==='write'?{allowOverwrite:true,ifMatch:etag}:{allowOverwrite:false})});
  return reply(200,{etag:result.etag});
 }catch(e){
  if(storage.BlobPreconditionFailedError&&e instanceof storage.BlobPreconditionFailedError||e.name==='BlobPreconditionFailedError'||e.constructor?.name==='BlobPreconditionFailedError')return reply(409);
  if(e.name==='BlobNotFoundError'||e.constructor?.name==='BlobNotFoundError')return reply(404);
  return reply(503);
 }
}

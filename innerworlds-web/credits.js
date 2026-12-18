import {createHash,randomUUID} from 'node:crypto';
import {actions,daily} from './plans.js';
import {sandbox,subscription} from './subscriptions.js';

const digest=s=>createHash('sha256').update(s).digest('hex');
const uuid=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;
const fail=(status,error)=>Response.json({error},{status,headers:{'cache-control':'no-store','x-iw-limit':error}});
export function privateStore(blob){
 return {
  async read(path){
   const entry=await blob.get(path,{access:'private',useCache:false});
   if(!entry)return null;
   if(!entry.blob?.etag||!entry.stream)throw Error('storage');
   return {etag:entry.blob.etag,value:await new Response(entry.stream).json()};
  },
  async write(path,value,etag){
   await blob.put(path,JSON.stringify(value),{access:'private',contentType:'application/json',addRandomSuffix:false,
    ...(etag?{allowOverwrite:true,ifMatch:etag}:{allowOverwrite:false})});
  },
  async exists(path){
   const entry=await blob.get(path,{access:'private',useCache:false});
   if(entry?.stream)await entry.stream.cancel();
   return !!entry?.blob?.etag;
  }
 };
}
async function update(store,path,change){
 for(let i=0;i<6;i++){
  const prev=await store.read(path);
  const rows=prev?prev.value:[];
  if(!Array.isArray(rows))throw Error('ledger');
  const result=change(rows);
  if(result)return result;
  try{await store.write(path,rows,prev?.etag);return null}
  catch(e){
   if(!['BlobPreconditionFailedError','BlobAlreadyExistsError'].includes(e.name)&&
      e.constructor?.name!=='BlobPreconditionFailedError')throw e;
   await new Promise(r=>setTimeout(r,20*(i+1)));
  }
 }
 throw Error('busy');
}
const pending=(r,now)=>r.state==='hold'&&now-r.at<180000;
function balance(rows,owner,now,limit){
 const own=rows.filter(r=>r.owner===owner);
 const spent=own.filter(r=>r.state==='done').reduce((n,r)=>n+r.cost,0);
 const held=own.filter(r=>pending(r,now)).reduce((n,r)=>n+r.cost,0);
 return {spent,held,limit,left:Math.max(0,limit-spent-held)};
}
// One small private ledger per UTC day. CAS makes the site and artist
// ceilings a single decision across concurrent serverless instances.
export async function credits(request,{kind,perform,action='status',env=process.env,store,now=Date.now(),send}={}){
 try{
  if(!store){
   if(!env.BLOB_READ_WRITE_TOKEN)return fail(503,'meter');
   store=privateStore(await import('@vercel/blob'));
  }
  const space=env.VERCEL_ENV==='production'?'live':'preview';
  const day=new Date(now).toISOString().slice(0,10);
  const path='credits-v1/'+space+'/'+day+'.json';
  const auth=request.headers.get('authorization');
  let account=null;
  if(auth){
   const token=auth.match(/^Bearer ([a-zA-Z0-9_-]{43})$/)?.[1];
   if(!token)return fail(401,'account');
   account=digest(token);
   if(!await store.exists('atlas-v1/'+space+'/'+account+'.bin'))return fail(401,'account');
  }
  const config=sandbox(env);
  if(action!=='status'&&(!account||!config))return fail(403,'closed');
  const info=await subscription({config,account,store,action,send});
  if(action!=='status'){
   if(!info.url)return fail(409,'billing');
   return Response.json(info,{headers:{'cache-control':'no-store'}});
  }
  const guest=request.headers.get('x-iw-browser');
  const ip=request.headers.get('x-vercel-forwarded-for')||request.headers.get('x-real-ip')||'local';
  const owner=digest(day+'|'+(account?'account:'+account:uuid.test(guest)?'device:'+guest:'guest:'+ip));
  const limit=daily[info.plan];
  const ceiling=Number(env.IW_DAILY_CREDIT_CAP??240);
  if(!Number.isSafeInteger(ceiling)||ceiling<0||ceiling>2000)throw Error('cap');
  const total=rows=>rows.reduce((n,r)=>n+r.cost,0);
  if(!kind){
   const rows=(await store.read(path))?.value??[];
   const history=rows.filter(r=>r.owner===owner).slice(-12).reverse().map(r=>({
    kind:r.kind,cost:r.cost,at:r.at,state:r.state==='done'?'used':pending(r,now)?'pending':'released'
   }));
   return Response.json({...info,...balance(rows,owner,now,limit),history,
    scope:account?'account':'browser',reset:Date.parse(day+'T00:00:00Z')+86400000,
    available:Math.max(0,ceiling-total(rows))},{headers:{'cache-control':'private, no-store'}});
  }
  if(!Object.hasOwn(actions,kind))return fail(400,'action');
  const cost=actions[kind][1];
  const id=request.headers.get('x-iw-attempt')||randomUUID();
  if(!uuid.test(id))return fail(400,'attempt');
  const denied=await update(store,path,rows=>{
   if(rows.some(r=>r.owner===owner&&r.id===id))return fail(409,'duplicate');
   if(balance(rows,owner,now,limit).left<cost)return fail(429,'credits');
   if(total(rows)+cost>ceiling)return fail(429,'capacity');
   rows.push({owner,id,kind,cost,at:now,state:'hold'});
  });
  if(denied)return denied;
  let response;
  try{response=await perform()}catch{response=Response.json({error:'provider'},{status:502})}
  let left;
  await update(store,path,rows=>{
   const entry=rows.find(r=>r.owner===owner&&r.id===id);
   if(!entry||entry.state!=='hold')throw Error('settlement');
   entry.state=response.ok?'done':'released';
   left=balance(rows,owner,now,limit).left;
  });
  response.headers.set('x-iw-left',String(left));
  response.headers.set('x-iw-cost',String(response.ok?cost:0));
  response.headers.set('cache-control','private, no-store');
  return response;
 }catch{return fail(503,'meter')}
}
export const meter=(request,kind,perform)=>credits(request,{kind,perform});

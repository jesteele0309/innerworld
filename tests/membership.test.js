import {test} from 'node:test';
import assert from 'node:assert/strict';
import {credits,privateStore} from '../innerworlds-web/credits.js';
import {sandbox} from '../innerworlds-web/subscriptions.js';
import {handle} from '../innerworlds-web/api/paint.js';
import {POST} from '../innerworlds-web/api/membership.js';
import {randomUUID} from 'node:crypto';

const now=Date.parse('2026-12-18T20:00:00Z'),browser=randomUUID(),auth='Bearer '+'A'.repeat(43);
function request({device=browser,id=randomUUID(),authorization,body={}}={}){
 return new Request('https://studio.test/api/membership',{method:'POST',headers:{origin:'https://studio.test',
  'content-type':'application/json','x-iw-browser':device,'x-iw-attempt':id,...(authorization?{authorization}:{})},
  body:JSON.stringify(body)});
}
function storage(){
 const files=new Map();
 const store=privateStore({
  get:async(p,opts)=>{
   assert.equal(opts.access,'private');assert.equal(opts.useCache,false);
   const entry=files.get(p);
   return entry?{blob:{etag:entry.etag},stream:new Response(entry.body).body}:null;
  },
  put:async(p,body,opts)=>{
   assert.equal(opts.access,'private');assert.equal(opts.addRandomSuffix,false);
   if(files.get(p)?.etag!==opts.ifMatch)throw Object.assign(Error('stale'),{name:'BlobPreconditionFailedError'});
   assert.equal(opts.allowOverwrite,files.has(p));
   files.set(p,{body,etag:randomUUID()});
  }
 });
 return {store,files};
}
const ok=async()=>Response.json({image:'example'});
function setup(extra={}){
 const {store,files}=storage();
 const run=(kind,options={},req={})=>credits(request(req),{kind,perform:ok,env:{},store,now,...extra,...options});
 const status=async(req={},opts={})=>(await run(null,opts,req)).json();
 return {run,status,files,store};
}
test('costs apply once, failures release, abandoned holds expire and midnight UTC starts a new ledger',async()=>{
 const {run,status,files}=setup();
 const id=randomUUID();
 assert.equal((await run('generate',{}, {id})).headers.get('x-iw-left'),'10');
 assert.equal((await run('generate',{}, {id})).status,409);
 assert.equal((await run('companion',{perform:async()=>{throw Error('provider')}})).status,502);
 assert.equal((await run('edit',{perform:async()=>new Response(null,{status:422})})).headers.get('x-iw-cost'),'0');
 let start,finish;
 const started=new Promise(resolve=>start=resolve);
 const result=run('analyze',{perform:()=>new Promise(resolve=>{finish=resolve;start()})});
 await started;
 assert.equal((await status()).held,1);
 assert.equal((await status({},{now:now+181000})).held,0);
 finish(await ok());await result;
 const s=await status();
 assert.deepEqual([s.spent,s.left,s.held],[3,9,0]);
 assert.equal(s.history.filter(x=>x.state==='released').length,2);
 assert.equal((await status({},{now:s.reset})).spent,0);
 assert.equal((await status({device:randomUUID()})).spent,0);
 const raw=JSON.stringify([...files]);
 for(const word of [auth,browser,'example','provider','prompt','journal'])assert.equal(raw.includes(word),false);
});
test('concurrent calls on the last two credits cannot both reach a provider',async()=>{
 const {run,status}=setup();
 for(let i=0;i<5;i++)assert.equal((await run('generate')).status,200);
 let calls=0;
 const perform=async()=>{calls++;return ok()};
 const replies=await Promise.all([run('generate',{perform}),run('edit',{perform})]);
 assert.equal(calls,1);
 assert.deepEqual(replies.map(r=>r.status).sort(),[200,429]);
 assert.equal((await status()).left,0);
 assert.equal((await run('rewrite')).headers.get('x-iw-limit'),'credits');
});
test('a site cap includes failed attempts across identities and storage errors fail closed',async()=>{
 const {run}=setup({env:{IW_DAILY_CREDIT_CAP:'2'}});
 await run('generate',{perform:()=>Response.json({},{status:502})});
 let calls=0;const perform=async()=>{calls++;return ok()};
 assert.equal((await run('rewrite',{perform},{device:randomUUID()})).headers.get('x-iw-limit'),'capacity');
 assert.equal((await run('edit',{perform,store:{read:()=>{throw Error('unavailable')}}})).status,503);
 assert.equal((await run('set',{perform,env:{IW_DAILY_CREDIT_CAP:'0'}})).status,429);
 assert.equal(calls,0);
});
test('linked accounts share their own usage and may not claim a tier or customer',async()=>{
 const {run,status,store}=setup();
 assert.equal((await run('edit',{}, {authorization:auth})).status,401);
 store.exists=async path=>/^atlas-v1\/preview\/[a-f0-9]{64}\.bin$/.test(path);
 await run('edit',{}, {authorization:auth});
 const other=await status({authorization:auth,device:randomUUID(),body:{plan:'studio',left:600,customer:'other'}});
 assert.deepEqual([other.scope,other.left,other.plan],['account',10,'free']);
 assert.equal((await status()).left,12);
 assert.equal((await run(null,{action:'checkout'},{authorization:auth})).status,403);
 assert.equal((await POST(new Request('https://studio.test/api/membership',{method:'POST'}))).status,403);
 assert.equal((await POST(request({body:{action:'upgrade'}}))).status,400);
});
test('only a verified active test subscription for the configured price grants test credits',async()=>{
 const env={STRIPE_TEST_SECRET_KEY:'sk_test_fake',STRIPE_TEST_PRICE:'price_test',STRIPE_TEST_ORIGIN:'https://studio.test',VERCEL_ENV:'preview'};
 assert.equal(sandbox({...env,VERCEL_ENV:'production'}),null);
 assert.equal(sandbox({...env,STRIPE_TEST_SECRET_KEY:'sk_live_fake'}),null);
 let data=[],requests=[];
 const send=async(url,options)=>{
  requests.push([url,String(options.body)]);
  if(url.endsWith('/customers'))return Response.json({id:'cus_123',livemode:false});
  if(url.includes('/subscriptions?'))return Response.json({data});
  if(url.includes('/checkout/sessions?'))return Response.json({data:[]});
  if(url.endsWith('/checkout/sessions'))return Response.json({url:'https://checkout.stripe.com/c/test'});
  if(url.endsWith('/billing_portal/sessions'))return Response.json({url:'https://billing.stripe.com/p/test'});
  throw Error('unexpected');
 };
 const {run,status,store}=setup({env,send});store.exists=async()=>true;
 const req={authorization:auth,body:{customer:'cus_other',price:'price_other'}};
 const start=await run(null,{action:'checkout'},req);
 assert.equal((await start.json()).url,'https://checkout.stripe.com/c/test');
 assert.ok(requests.at(-1)[1].includes('price_test'));assert.ok(requests.at(-1)[1].includes('cus_123'));
 assert.ok(!JSON.stringify(requests).includes('cus_other'));
 assert.equal((await status(req)).plan,'free');
 const sub={livemode:false,status:'active',customer:'cus_123',items:{data:[{price:{id:'price_test'},quantity:1}]}};
 for(const change of [{status:'past_due'},{livemode:true},{customer:'cus_other'},{items:{data:[]}}]){
  data=[{...sub,...change}];assert.equal((await status(req)).plan,'free');
 }
 data=[{...sub,cancel_at_period_end:true}];
 const active=await status(req);assert.deepEqual([active.plan,active.limit,active.ending],['studio',60,true]);
 assert.equal((await run(null,{action:'checkout'},req)).status,409);
 assert.equal((await (await run(null,{action:'portal'},req)).json()).url,'https://billing.stripe.com/p/test');
 data=[{...sub,status:'canceled'}];assert.equal((await status(req)).plan,'free');
});
test('invalid requests never create holds and the server determines the real action and cost',async()=>{
 const {store,status}=setup();
 const meter=(req,kind,perform)=>credits(req,{kind,perform,env:{},store,now});
 const paint=body=>handle(request({body}),'fixture',async()=>Response.json({data:[]}),meter);
 assert.equal((await paint({action:'generate',refs:[],intent:''})).status,400);
 assert.equal((await status()).history.length,0);
 assert.equal((await paint({action:'generate',refs:[],intent:'A bird',cost:0})).status,502);
 const entry=(await status()).history[0];
 assert.deepEqual([entry.kind,entry.cost,entry.state],['generate',2,'released']);
});

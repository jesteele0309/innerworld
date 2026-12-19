import test from 'node:test';
import assert from 'node:assert/strict';
import {training,archive} from '../innerworlds-web/api/finetune.js';
import {trainPigment,transform} from '../innerworlds-web/pigment.js';
import {snapshot,merge} from '../innerworlds-web/account-data.js';
import {adapterRecord,weightFile} from '../innerworlds-web/adapter.js';
const jpg=i=>'data:image/jpeg;base64,'+Buffer.concat([Buffer.from([255,216]),Buffer.alloc(2500,i),Buffer.from([255,217])]).toString('base64');
const id='abc-123456789-xyz',path='https://v3b.fal.media/files/b/abc/test.safetensors';
const examples={action:'train',rights:true,confirmSteps:1000,images:[1,2,3,4].map(jpg)};
const generate={action:'generate',paid:true,strength:65,prompt:'A pearl in an oyster',aspect:'portrait',path};
const run=(body,send,origin='https://test.app',key='Key user:test')=>training(new Request('https://test.app/api/finetune',{
 method:'POST',headers:{origin,Authorization:key,'Content-Type':'application/json'},body:JSON.stringify(body)}),send);
test('equal exposure to examples, actual training, deterministic predictions and zero strength bypass',()=>{
 const warm=new Uint8ClampedArray([190,90,55,255,225,168,100,255,140,90,20,255]);
 const cool=new Uint8ClampedArray([50,106,190,255,90,165,230,255,30,72,126,255]);
 const first=trainPigment([warm]),second=trainPigment([cool]);
 assert.deepEqual(first,trainPigment([warm]));assert.notDeepEqual(first,second);
 const pixels=new Uint8ClampedArray([115,115,115,255,125,125,125,235,183,183,183,255]);
 const a=pixels.slice(),b=pixels.slice();
 transform(a,first,0);assert.deepEqual(a,pixels);
 transform(a,first,90);transform(b,second,90);
 assert.ok(a[0]>b[0]&&b[2]>a[2]);assert.equal(a[7],235);
});
test('validated model metadata syncs independently of local weights, original examples, switches and key',()=>{
 const adapter={id,path,state:'ready'};
 const clean=snapshot({adapter:{...adapter,apiKey:'private'},useAdapter:id,images:examples.images,pigment:{weights:[1,2,3]}});
 assert.deepEqual(clean.adapter,adapter);assert.deepEqual(clean,{...snapshot(),adapter});
 assert.equal(adapterRecord({...adapter,path:'https://elsewhere.test/model'}),null);
 assert.equal(weightFile(path+'?identity=signed'),false);
 assert.deepEqual(merge(snapshot(),clean,snapshot({keys:['art0']})).adapter,adapter);
 assert.equal(merge(snapshot(),clean,snapshot({adapter:{...adapter,id:id+'2'}})),null);
 assert.ok(!merge(clean,snapshot(),clean).adapter);
});
test('key, rights, cost, duplicate and endpoint checks precede any transfer',async()=>{
 let calls=0;const send=()=>{calls++};
 for(const payload of [{...examples,rights:false},{...examples,images:[jpg(1)]},{...examples,images:[1,2,3,1].map(jpg)},
  {...examples,confirmSteps:999},{...generate,paid:false},{...generate,path:'https://evil.test/fal.media/files/a/b'},
  {...generate,path:'https://v3b.fal.media/files/b/../x'},{action:'status',id:'../../bad'},{...generate,strength:101}]){
  assert.equal((await run(payload,send)).status,400);
 }
 assert.equal((await run(examples,send,'https://different.test')).status,403);
 assert.equal((await run(examples,send,undefined,'Key iw1_not_an_api_key')).status,401);
 assert.equal(calls,0);
});
test('training submits one numbered JPEG archive for FLUX style tuning with no history',async()=>{
 let calls=0,request;
 const result=await run(examples,async(url,opts)=>{
  calls++;request={url,opts};return Response.json({request_id:id});
 });
 assert.deepEqual(await result.json(),{id,state:'pending'});assert.equal(calls,1);
 assert.equal(request.url,'https://queue.fal.run/fal-ai/flux-lora-fast-training');
 const input=JSON.parse(request.opts.body);
 assert.ok(input.is_style&&input.enable_safety_checker);assert.equal(input.steps,1000);
 assert.equal(request.opts.headers['X-Fal-Store-IO'],'0');
 assert.equal(JSON.parse(request.opts.headers['X-Fal-Object-Lifecycle-Preference']).initial_acl.default,'forbid');
 const zip=Buffer.from(input.images_data_url.split(',')[1],'base64');
 assert.equal(zip.readUInt32LE(),0x04034b50);assert.equal(zip.readUInt16LE(zip.length-12),4);
 assert.ok(zip.includes('study-4.jpg'));assert.deepEqual(zip,archive(examples.images.map(x=>Buffer.from(x.slice(23),'base64'))));
});
test('poll, retrieve only the trained weights, request cancellation and hide provider failures',async()=>{
 const body={action:'status',id};
 for(const [status,state] of [['IN_PROGRESS','pending'],['IN_QUEUE','pending'],['CANCELLED','failed'],['COMPLETED','ready']]){
  const result=await run(body,async url=>Response.json(url.endsWith('/status')?{status}:{diffusers_lora_file:{url:path}}));
  const value=await result.json();assert.equal(value.state,state);if(state==='ready')assert.equal(value.path,path);
 }
 const stop=await run({action:'cancel',id},async(url,opts)=>{assert.equal(opts.method,'PUT');return Response.json({status:'CANCELLATION_REQUESTED'})});
 assert.equal((await stop.json()).state,'canceling');
 const bad=await run(examples,async()=>new Response('private credentials',{status:402}));
 assert.equal(bad.status,402);assert.doesNotMatch(await bad.text(),/private/);
});
test('generation signs private weights, applies trigger and strength, and never returns key or link',async()=>{
 const calls=[];
 const result=await run(generate,async(url,opts)=>{
  calls.push({url,opts});
  if(url.startsWith('https://rest.fal.ai/'))return Response.json({token:'temp'});
  if(url===path+'/sign')return new Response(path+'?identity=short');
  return Response.json({images:[{url:jpg(2)}]});
 });
 assert.equal(result.status,200);assert.equal(calls.length,3);
 assert.equal(calls[1].opts.headers.Authorization,'Bearer temp');
 assert.equal(calls[2].url,'https://fal.run/fal-ai/flux-lora');
 const input=JSON.parse(calls[2].opts.body);
 assert.deepEqual(input.image_size,{width:832,height:1248});
 assert.deepEqual(input.loras,[{path:path+'?identity=short',scale:.65}]);assert.match(input.prompt,/IWRKSTYLE.*pearl/);
 assert.equal(input.enable_safety_checker,true);assert.doesNotMatch(await result.text(),/identity|user:test|temp/);
});
test('comparison uses fixed dimensions and a verified seed, rejects invalid inputs before spending',async()=>{
 const params={...generate,aspect:'study',path:'https://fal.media/files/b/current',seed:426};
 let calls=0;
 const send=async(url,options)=>{
  calls++;
  const request=JSON.parse(options.body);
  assert.deepEqual(request.image_size,{width:960,height:960});
  assert.equal(request.seed,426);
  return Response.json({images:[{url:jpg(1)}],seed:calls===1?426:90});
 };
 for(const seed of [undefined,0,'12',22.23,2147483648]){
  assert.equal((await run({...params,seed},send)).status,400);
 }
 assert.equal(calls,0);
 assert.equal((await run(params,send)).status,200);
 assert.equal((await run(params,send)).status,502);
 assert.equal(calls,2);
});
test('validation baseline and personal calls differ only by LoRA and enforce an explicit paid study',async()=>{
 const baseline={action:'baseline',paid:true,validation:true,prompt:'A turned head',aspect:'study',seed:17};
 const calls=[];
 const send=async(url,opts)=>{
  calls.push(JSON.parse(opts.body));
  return Response.json({seed:17,images:[{url:jpg(1)}]});
 };
 for(const invalid of [{paid:false},{validation:false},{strength:10},{path},{seed:undefined},{aspect:'portrait'}])
  assert.equal((await run({...baseline,...invalid},send)).status,400);
 assert.equal(calls.length,0);
 assert.equal((await run(baseline,send)).status,200);
 assert.equal((await run({...baseline,action:'generate',strength:55,path:'https://fal.media/files/b/style'},send)).status,200);
 assert.deepEqual(calls[0].loras,[]);
 assert.deepEqual({...calls[0],loras:[{path:'https://fal.media/files/b/style',scale:.55}]},calls[1]);
 assert.equal((await run({...baseline,seed:18},send)).status,502);
});

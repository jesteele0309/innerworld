import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {newKey,credentials,snapshot,seal,unseal} from '../innerworlds-web/account-data.js';
import {exchange} from '../innerworlds-web/account.js';
import {pack,plan,transfer} from '../innerworlds-web/cloud.js';
import {cloudStore} from './cloud-store.js';
const sha=s=>createHash('sha256').update(s).digest('hex');
const day=86400000;
const blank=()=>({s:{id:'piece',format:1,draft:'',refs:[],versions:[]},boards:[],taste:[],projects:[],pins:[]});
const artwork=n=>({...blank(),pins:Array.from({length:n-1},(_,i)=>'data:image/webp;base64,art'+i)});
const privateWrite={access:'private',addRandomSuffix:false,allowOverwrite:false};
const clock=t=>{
 let now=Date.now();
 t.mock.method(Date,'now',()=>now);
 return {advance:ms=>{now+=ms},wait:async ms=>{now+=ms}};
};
function checkpoints(){
 const rows=new Map();
 return {rows,async load(id){return structuredClone(rows.get(id))},
  async save(id,value){rows.set(id,structuredClone(value))},async clear(id){rows.delete(id)}};
}
async function setup(){
 const {files,store,send}=cloudStore(),auth=await credentials(newKey());
 const account=await exchange(auth,'create',snapshot(),null,send);
 const prefix='studio-v1/test/'+sha(auth.token)+'/',folder=prefix+'parts/';
 const call=(action,payload={})=>send('/api/cloud',{method:'POST',headers:{
  authorization:'Bearer '+auth.token,'content-type':'application/json'},body:JSON.stringify({action,...payload})});
 const head=async()=> (await call('head')).json();
 const writePart=async(text,etag=null)=>{
  const body=await seal(auth.studio,text),part=sha(body);
  return {body,part,etag};
 };
 const change=async(data,base={etag:null},options={})=>transfer(auth,await plan(data),base,{send,...options});
 return {auth,files,store,send,call,head,prefix,folder,account,writePart,change};
}
test('exactly 500 unique parts upload and restore through the real 240-request limiter',async t=>{
 const time=clock(t),{change,send,files}=await setup();
 const local=artwork(500),p=await plan(local);assert.equal(p.pieces.size,500);
 const attempts=[],throttled=[];
 const track=async(path,options)=>{
  const action=JSON.parse(options.body).action,r=await send(path,options);
  if(r.status===429)throttled.push({action,retryAfter:r.headers.get('retry-after')});
  if(action==='upload'&&r.ok)attempts.push(JSON.parse(options.body).part);
  return r;
 };
 let first;
 try{first=await change(local,undefined,{send:track,wait:time.wait,checkpoint:checkpoints()})}
 catch(e){throw Error('500-part upload stopped after '+attempts.length+' accepted parts; HTTP '+e.status,{cause:e})}
 assert.ok(first.state.etag);assert.equal(attempts.length,500);assert.equal(new Set(attempts).size,500);
 assert.equal([...files.keys()].filter(p=>p.includes('/parts/')).length,500);
 const restored=await change(blank(),undefined,{send:track,wait:time.wait,empty:true,checkpoint:checkpoints()});
 assert.deepEqual(pack(restored.studio),pack(local));
 assert.ok(throttled.some(r=>r.action==='upload'));assert.ok(throttled.some(r=>r.action==='download'));
 assert.ok(throttled.every(r=>r.retryAfter==='60'));
});
test('a lost upload response resumes against the same encrypted part and skips acknowledged parts after reload',async()=>{
 const {change,send,files}=await setup(),local=artwork(24),saved=checkpoints();
 let uploads=0,lost;
 const interrupted=async(path,options)=>{
  const input=JSON.parse(options.body),r=await send(path,options);
  if(input.action==='upload'&&++uploads===10){lost=input;assert.equal(r.status,200);throw Error('lost acknowledgement')}
  return r;
 };
 await assert.rejects(change(local,undefined,{send:interrupted,checkpoint:saved}),/lost acknowledgement/);
 const pending=[...saved.rows.values()][0];
 assert.equal(pending.next.part,lost.part);assert.equal(pending.next.body,lost.body);
 assert.doesNotMatch(JSON.stringify(pending),/data:image|Bearer/);
 const retry=[];
 const resumed=(path,options)=>{
  const input=JSON.parse(options.body);
  if(input.action==='upload')retry.push(input.part);
  return send(path,options);
 };
 const next=await change(local,undefined,{send:resumed,checkpoint:saved});
 assert.equal(retry.length,14);assert.ok(!retry.includes(lost.part));
 assert.equal([...files.keys()].filter(p=>p.includes('/parts/')).length,24);
 assert.equal(saved.rows.size,0);assert.ok(next.state.etag);
});
test('a rejected upload replays identical ciphertext and an acknowledged-but-interrupted commit resolves by fingerprint',async()=>{
 const {change,send,head}=await setup(),local=artwork(4),saved=checkpoints();
 let rejected;
 const offline=(path,options)=>{
  const input=JSON.parse(options.body);
  if(input.action==='upload'){rejected=input;throw Error('offline')}
  return send(path,options);
 };
 await assert.rejects(change(local,undefined,{send:offline,checkpoint:saved}),/offline/);
 let replayed=false;
 const lostCommit=async(path,options)=>{
  const input=JSON.parse(options.body);
  if(input.action==='upload'&&!replayed){assert.equal(input.body,rejected.body);assert.equal(input.part,rejected.part);replayed=true}
  const r=await send(path,options);
  if(input.action==='commit'){assert.equal(r.status,200);throw Error('lost commit reply')}
  return r;
 };
 await assert.rejects(change(local,undefined,{send:lostCommit,checkpoint:saved}),/lost commit reply/);
 const remote=await head();
 const retried=await change(local,undefined,{checkpoint:saved,send:(path,opts)=>{
  assert.equal(JSON.parse(opts.body).action,'head');return send(path,opts);
 }});
 assert.equal(retried.state.etag,remote.etag);assert.equal(saved.rows.size,0);
});
async function seedLegacy(env,count,{ages=0,size}={}){
 const {store,auth,folder,prefix,files}=env;
 const data=blank(),p=await plan(data),cache={};
 for(const [id,text] of p.pieces){
  const body=await seal(auth.studio,text),part=sha(body);
  await store.put(folder+part,body,privateWrite);cache[id]=part;
 }
 const parts=Object.values(cache);
 const body=await seal(auth.studio,{v:1,files:p.files,cache,fingerprint:p.fingerprint,count:0,at:0});
 const current=await store.put(prefix+'current',JSON.stringify({body,parts}),privateWrite);
 for(const part of parts)files.get(folder+part).uploadedAt=new Date(Date.now()-2*day);
 for(let i=0;i<count;i++){
  const body=await seal(auth.studio,'abandoned '+i),part=sha(body);
  const row=await store.put(folder+part,body,privateWrite);
  row.uploadedAt=new Date(Date.now()-ages);
  if(size)row.size=size;
 }
 return {etag:current.etag,parts,data};
}
test('legacy staging at 1024 parts recovers after expiry, without deleting the committed old revision or fresh stages',async t=>{
 const time=clock(t),env=await setup(),{head,writePart,call,store,files,folder,change}=env;
 const old=await seedLegacy(env,1022,{ages:day/2});
 const fresh=await writePart('fresh stage',old.etag);
 assert.equal((await call('upload',fresh)).status,200);
 const candidate=await writePart('new part',old.etag);
 assert.equal((await call('upload',candidate)).status,413);
 assert.equal((await head()).etag,old.etag);
 time.advance(day/2+1);
 const del=store.del;
 store.del=async()=>{throw Error('temporary cleanup failure')};
 assert.equal((await call('upload',candidate)).status,413);
 assert.equal(files.size,1026); // Atlas, catalog, 1024 parts.
 store.del=del;
 assert.equal((await call('upload',candidate)).status,200);
 assert.equal((await head()).etag,old.etag);assert.ok(files.has(folder+old.parts[0]));
 assert.equal([...files.keys()].filter(p=>p.includes('/parts/')).length,3);
 assert.equal((await call('download',{part:fresh.part})).status,200);
 const different=blank();different.s.draft='Restore the saved version';
 const restored=await change(different,undefined,{empty:true});
 assert.deepEqual(restored.studio,old.data);
 assert.equal((await call('upload',fresh)).status,200);
 assert.equal([...files.keys()].filter(p=>p.includes('/parts/')).length,3);
});
test('legacy byte quota reclaims expired staging, but not fresh bytes or committed ciphertext',async t=>{
 const time=clock(t),env=await setup(),{call,writePart,head,files,folder}=env;
 // Metadata-size fixture exercises the byte quota without allocating 128 MiB.
 const old=await seedLegacy(env,2,{size:64*1024*1024});
 const part=await writePart('new',old.etag);
 assert.equal((await call('upload',part)).status,413);
 time.advance(day+1);
 assert.equal((await call('upload',part)).status,200);
 assert.equal((await head()).etag,old.etag);
 assert.ok(files.has(folder+old.parts[0]));
});
test('concurrent uploads cannot over-reserve the final staging slot',async()=>{
 const env=await setup(),{call,writePart,files}=env;
 const old=await seedLegacy(env,1022);
 const uploads=await Promise.all([writePart('race A',old.etag),writePart('race B',old.etag)]);
 const results=await Promise.all(uploads.map(p=>call('upload',p)));
 assert.deepEqual(results.map(r=>r.status).sort(),[200,413]);
 assert.equal([...files.keys()].filter(p=>p.includes('/parts/')).length,1024);
});
test('GC claims a stale part before deleting it; overlapping commit cannot publish it; delayed deletion cannot remove its replacement',async t=>{
 const time=clock(t),env=await setup(),{call,store,writePart,head,files,folder}=env;
 const old=await seedLegacy(env,0);
 const stale=await writePart('stale',old.etag);
 await store.put(folder+stale.part,stale.body,privateWrite);
 time.advance(day+1);
 let entered,release;
 const marked=new Promise(r=>entered=r),gate=new Promise(r=>release=r),del=store.del;
 let delayed=true;
 store.del=async(paths,options)=>{
  if(delayed&&[paths].flat().includes(folder+stale.part)){delayed=false;entered();await gate}
  return del(paths,options);
 };
 const first=call('upload',await writePart('new A',old.etag));
 await marked;
 try{
  const commit=await call('commit',{etag:old.etag,parts:[stale.part],body:await seal(env.auth.studio,{})});
  assert.equal(commit.status,409);assert.equal((await head()).etag,old.etag);
  assert.equal((await call('upload',stale)).status,200); // second sweep then new unique path
  assert.ok(!files.has(folder+stale.part));
 }finally{release()}
 assert.equal((await first).status,200);
 const row=await call('download',{part:stale.part});
 assert.equal(row.status,200);assert.equal((await row.json()).body,stale.body);
 assert.ok(files.has(folder+old.parts[0]));
});
test('two devices racing publication: one wins, one conflicts, no winning part is reclaimed',async()=>{
 const {change,call,head,writePart,auth}=await setup();
 const initial=await change(blank()),etag=initial.state.etag;
 const [a,b]=await Promise.all([writePart('A',etag),writePart('B',etag)]);
 assert.deepEqual((await Promise.all([call('upload',a),call('upload',b)])).map(r=>r.status),[200,200]);
 assert.equal((await head()).etag,etag);
 const commit=async p=>call('commit',{etag,parts:[p.part],body:await seal(auth.studio,{})});
 const results=await Promise.all([commit(a),commit(b)]);
 assert.deepEqual(results.map(r=>r.status).sort(),[200,409]);
 const saved=await head();
 assert.notEqual(saved.etag,etag);assert.equal(saved.parts.length,1);
 assert.equal((await call('download',{part:saved.parts[0]})).status,200);
});
test('a disconnected tab stops while throttled without committing',async()=>{
 const {change,send,head}=await setup();
 let active=true,uploads=0,commits=0;
 const throttle=(path,options)=>{
  const {action}=JSON.parse(options.body);
  if(action==='commit')commits++;
  if(action==='upload'){uploads++;return Response.json({}, {status:429,headers:{'retry-after':'1'}})}
  return send(path,options);
 };
 await assert.rejects(change(artwork(2),undefined,{send:throttle,guard:async()=>active,
  wait:async()=>{active=false},checkpoint:checkpoints()}),/device changed/);
 assert.equal(uploads,1);assert.equal(commits,0);assert.equal((await head()).etag,null);
});

test('an interruption between saving ciphertext and acknowledging the reservation resumes without duplicating the blob',async()=>{
 const {change,store,files}=await setup(),saved=checkpoints(),local=artwork(2),put=store.put;
 let failed=false,firstPath;
 store.put=async(path,value,opts)=>{
  if(path.includes('/parts/')&&!firstPath)firstPath=path;
  if(firstPath&&path.endsWith('/current')&&!failed){
   failed=true;throw Error('metadata network interruption');
  }
  return put(path,value,opts);
 };
 await assert.rejects(change(local,undefined,{checkpoint:saved}),{status:503});
 assert.ok(files.has(firstPath));
 store.put=put;
 await change(local,undefined,{checkpoint:saved});
 assert.ok(files.has(firstPath));
 assert.equal([...files.keys()].filter(p=>p.includes('/parts/')).length,2);
 assert.equal(saved.rows.size,0);
});

test('account deletion during a delayed staged write reaps the abandoned ciphertext and catalog',async()=>{
 const {auth,account,store,call,send,files,writePart}=await setup();
 let entered,release;
 const started=new Promise(r=>entered=r),gate=new Promise(r=>release=r),put=store.put;
 store.put=async(path,value,opts)=>{
  if(path.includes('/parts/')){entered();await gate}
  return put(path,value,opts);
 };
 const uploading=call('upload',await writePart('pending ciphertext'));
 await started;
 try{await exchange(auth,'delete',null,account.etag,send)}
 finally{release()}
 assert.equal((await uploading).status,401);
 assert.equal(files.size,0);
});

test('a missing physical ciphertext cannot be published from a stale ready reservation',async()=>{
 const {auth,call,head,files,writePart}=await setup();
 const part=await writePart('removed from backing store');
 assert.equal((await call('upload',part)).status,200);
 files.delete([...files.keys()].find(p=>p.includes('/parts/')&&p.endsWith(part.part)));
 const result=await call('commit',{etag:null,parts:[part.part],body:await seal(auth.studio,{})});
 assert.equal(result.status,409);assert.equal((await head()).etag,null);
});

test('legacy deployment cannot discover a migrated head ETag or overwrite its catalog',async()=>{
 const {handleCloud:legacy}=await import('./fixtures/cloud-v1.js');
 const env=await setup(),{auth,files,prefix,store,call,change,writePart}=env;
 const old=await seedLegacy(env,0);
 const request=(action,payload={})=>legacy(new Request('https://studio.test/api/cloud',{
  method:'POST',headers:{origin:'https://studio.test',authorization:'Bearer '+auth.token,'content-type':'application/json'},
  body:JSON.stringify({action,...payload})
 }),store,'test');
 const cached=(await (await request('head')).json()).etag;assert.equal(cached,old.etag);
 const migrated=await (await call('head')).json();assert.equal(migrated.etag,old.etag);
 assert.match(files.get(prefix+'current').value,/^INNERWORLDS-STUDIO-CATALOG-2\n/);
 assert.equal((await request('head')).status,503);
 const part=await writePart('legacy change',cached);
 assert.equal((await request('upload',part)).status,409);
 const legacyCommit={etag:cached,body:await seal(auth.studio,{v:1}),parts:old.parts};
 assert.equal((await request('commit',legacyCommit)).status,409);
 const data=blank();data.s.draft='new version';
 const updated=await change(data,{etag:old.etag});
 assert.ok(updated.state.etag);assert.notEqual(updated.state.etag,old.etag);
 assert.equal((await request('head')).status,503);
 const restored=await change(blank(),undefined,{empty:true});
 assert.deepEqual(pack(restored.studio),pack(data));
});

test('a legacy commit already in flight cannot overwrite a CAS-protected migrated catalog',async()=>{
 const {handleCloud:legacy}=await import('./fixtures/cloud-v1.js');
 const env=await setup(),{auth,files,prefix,store,call}=env;
 const old=await seedLegacy(env,0),body=await seal(auth.studio,{v:1});
 let started,release;
 const pending=new Promise(r=>started=r),gate=new Promise(r=>release=r);
 const put=store.put;
 store.put=async(path,value,opts)=>{
  if(path===prefix+'current'&&value[0]==='{'){started();await gate}
  return put(path,value,opts);
 };
 const attempt=legacy(new Request('https://studio.test/api/cloud',{method:'POST',headers:{origin:'https://studio.test',authorization:'Bearer '+auth.token,'content-type':'application/json'},body:JSON.stringify({action:'commit',etag:old.etag,body,parts:old.parts})}),store,'test');
 await pending;
 try{const migrated=await (await call('head')).json();assert.equal(migrated.etag,old.etag)}
 finally{release();store.put=put}
 assert.equal((await attempt).status,409);
 assert.match(files.get(prefix+'current').value,/^INNERWORLDS-STUDIO-CATALOG-2\n/);
});

test('JSON-only v2 preview is rewrapped without altering its public revision or encrypted references',async()=>{
 const env=await setup(),{files,prefix,store,change,call}=env;
 const data=blank();data.s.draft='existing preview';
 const saved=await change(data);
 const row=files.get(prefix+'current'),state=JSON.parse(row.value.slice(row.value.indexOf('\n')+1));
 await store.put(prefix+'current',JSON.stringify(state),{...privateWrite,allowOverwrite:true,ifMatch:row.etag});
 const migrated=await (await call('head')).json();
 assert.equal(migrated.etag,saved.state.etag);assert.deepEqual(migrated.parts,state.parts);
 assert.match(files.get(prefix+'current').value,/^INNERWORLDS-STUDIO-CATALOG-2\n/);
 const restored=await change(blank(),undefined,{empty:true});
 assert.deepEqual(pack(restored.studio),pack(data));
});

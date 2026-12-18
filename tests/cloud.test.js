import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newKey,credentials,snapshot} from '../innerworlds-web/account-data.js';
import {exchange} from '../innerworlds-web/account.js';
import {passwordLogin,pack,plan,transfer,installStudio} from '../innerworlds-web/cloud.js';
import {cloudStore} from './cloud-store.js';
const blank=()=>({s:{id:'piece',format:1,draft:'',refs:[],versions:[]},boards:[],taste:[],projects:[],pins:[]});
async function setup(){
 const {files,send}=cloudStore(),code=newKey(),auth=await credentials(code);
 const {etag}=await exchange(auth,'create',snapshot(),null,send);
 const change=async(data,base={etag:null},options={})=>transfer(auth,await plan(data),base,{send,...options});
 return {code,auth,etag,send,files,change};
}
test('cloud login, key recovery, isolation and account deletion',async()=>{
 const {code,auth,etag,send,files,change}=await setup();
 const email='Art@Example.com',secret='A long password 31',next='a different phrase 328';
 const login=(password,key)=>passwordLogin(email,password,key,send);
 await assert.rejects(login('short',code),/15/);
 await login(secret,code);
 assert.equal(await passwordLogin(email.toLowerCase(),secret,null,send),code);
 await assert.rejects(login(next),{status:401});
 await assert.rejects(login(next,newKey()),{status:401});
 const stranger=newKey(),other=await credentials(stranger);
 const created=await exchange(other,'create',snapshot(),null,send);
 await assert.rejects(login(next,stranger),{status:409});
 await exchange(other,'delete',null,created.etag,send);
 await login(next,code);await assert.rejects(login(secret),{status:401});
 assert.equal(await login(next),code);
 await change(blank());
 for(const row of files.values())for(const s of [code,secret,next,email.toLowerCase(),auth.token])assert.ok(!row.value.includes(s));
 await exchange(auth,'delete',null,etag,send);
 assert.equal(files.size,0);
 await assert.rejects(login(next),{status:401});
 await assert.rejects(change(blank()),{status:401});
});
test('cloud artwork and version history round trip across request limits, omit personal data and reuse images',async()=>{
 const {files,change,send,auth}=await setup();
 const image='data:image/webp;base64,'+'a'.repeat(1950000)+'b'.repeat(1950000)+'c'.repeat(1200000);
 const a=blank();
 a.s.refs=[{image,role:'texture'}];a.s.draft='Copper study';a.s.versions=[{id:'1',image},{id:'2',parent:'1',image}];
 a.projects=[{...a.s,reflection:'personal',fit:'personal'}];a.boards=[{title:'Indigo',refs:a.s.refs}];
 a.vocabulary=[{id:1,note:'personal',name:'Gesture'}];a.pins=[1,4];a.elements=[{label:'copper'}];
 Object.assign(a,{sky:{date:'personal'},link:{code:'personal'},days:{note:'personal'},resonance:{1:['personal']},creditAuto:'personal'});
 assert.equal(pack(a).length,2);assert.ok(!pack(a)[0].includes('personal'));
 const {state}=await change(a);
 const pieces=()=>[...files.values()].filter(row=>row.pathname.includes('/parts/'));
 assert.equal(pieces().length,4);
 for(const row of files.values()){
  assert.ok(row.size<3100000);assert.doesNotMatch(row.value,/Copper study|personal|data:image|Indigo/);
 }
 const b=blank(),copy=await change(b,undefined,{empty:true});
 b.s.reflection='my local note';installStudio(b,copy.studio);
 assert.deepEqual(pack(b),pack(a));assert.equal(b.s.reflection,'my local note');
 assert.equal(b.projects[0].versions[1].image,image);
 const old=pieces();a.s.draft='Blue';await change(a,state);
 assert.equal(pieces().filter(p=>old.includes(p)).length,3);
 const part=pieces().at(-1).pathname.split('/').at(-1);
 const other=await credentials(newKey());await exchange(other,'create',snapshot(),null,send);
 const download=token=>send('/api/cloud',{method:'POST',headers:{authorization:'Bearer '+token,'content-type':'application/json'},body:JSON.stringify({action:'download',part})});
 assert.equal((await download(other.token)).status,404);
 assert.equal((await download(auth.token)).status,200);
 pieces().at(-1).value='corrupt';
 await assert.rejects(change(blank(),undefined,{empty:true}));
});
test('cloud offline edits require review and a stale resolution cannot overwrite a newer draft',async()=>{
 const {change,send,auth}=await setup();
 const a=blank(),b=blank(),{state}=await change(a);
 a.s.draft='version one';const next=await change(a,state);
 b.s.draft='offline edit';
 const {conflict}=await change(b,state);
 assert.equal(conflict.etag,next.state.etag);
 const use=choice=>change(b,state,{resolve:{...conflict,choice}});
 assert.equal((await use('cloud')).studio.s.draft,a.s.draft);
 a.s.draft='newer';await change(a,next.state);
 await assert.rejects(use('device'),/changed again/);
 const latest=await change(b,state);
 await change(b,state,{resolve:{...latest.conflict,choice:'device'}});
 assert.equal((await change(blank(),undefined,{empty:true})).studio.s.draft,b.s.draft);
 const request=(origin,body)=>send('/api/cloud',{method:'POST',headers:{origin,authorization:'Bearer '+auth.token,'content-type':'application/json'},body});
 assert.equal((await request('https://other.test','{}')).status,403);
 assert.equal((await request('https://studio.test','a'.repeat(3100001))).status,413);
});

test('private notes reopen only on the same browser and never enter the cloud snapshot',async()=>{
 const {deviceNotes}=await import('../innerworlds-web/cloud.js');
 const auth=await credentials(newKey()),a=blank();
 a.s.reflection='local response';a.s.fit='Yes';a.vocabulary=[{id:42,note:'secret note'}];
 await deviceNotes(a,auth,'save');
 assert.doesNotMatch(JSON.stringify(a.localAnnotations),/local response|secret note/);
 assert.doesNotMatch(pack(a)[0],/localAnnotations|local response|secret note/);
 const b={...blank(),localAnnotations:a.localAnnotations,vocabulary:[{id:42}]};
 await deviceNotes(b,await credentials(newKey()),'restore');assert.equal(b.s.fit,undefined);
 await deviceNotes(b,auth,'restore');
 assert.equal(b.s.reflection,'local response');assert.equal(b.vocabulary[0].note,'secret note');
 await deviceNotes(b,auth,'forget');assert.deepEqual(b.localAnnotations,{});
});

test('an interrupted publication leaves the previous Studio readable and cleanup can be retried',async()=>{
 const {files,store,send}=cloudStore(),auth=await credentials(newKey());
 const {etag}=await exchange(auth,'create',snapshot(),null,send);
 const a=blank();a.s.draft='protected version';
 const first=await transfer(auth,await plan(a),{etag:null},{send});
 a.s.draft='incomplete edit';
 const offline=(path,options)=>JSON.parse(options.body).action==='commit'?Promise.reject(Error('offline')):send(path,options);
 await assert.rejects(transfer(auth,await plan(a),first.state,{send:offline}),/offline/);
 const b=await transfer(auth,await plan(blank()),{etag:null},{send,empty:true});
 assert.equal(b.studio.s.draft,'protected version');
 const del=store.del;
 store.del=async(path,options)=>{if(Array.isArray(path))throw Error('retry cleanup');return del(path,options)};
 await assert.rejects(exchange(auth,'delete',null,etag,send),{status:503});
 store.del=del;
 await exchange(auth,'delete',null,etag,send);
 assert.equal(files.size,0);
});

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {snapshot,merge,credentials,newKey,seal,openProfile} from '../innerworlds-web/account-data.js';
import {exchange} from '../innerworlds-web/account.js';
import {handleSync} from '../innerworlds-web/api/sync.js';
import {fit,nextPair,modelFor,pairs} from '../innerworlds-web/learner.js';
import {art} from '../innerworlds-web/engine.js';
import {atlasPicks,atlasDirection,portraitImages,savedCues,activeCues} from '../innerworlds-web/atlas.js';

test('private account key separates authentication and encryption, rejects tampering',async()=>{
 const code=newKey(),auth=await credentials(code),other=await credentials(newKey());
 assert.notEqual(auth.token,code.slice(4));assert.notEqual(auth.token,other.token);
 const data=snapshot({enabled:true,keys:['art0','secret','birth2'],votes:{0:1,1:9},date:'2000',useModel:true});
 assert.deepEqual(data,{v:1,keys:['art0','birth2'],votes:{0:1},epoch:'',stretch:false});
 const value=await seal(auth.key,data);
 assert.notEqual(value,await seal(auth.key,data));
 assert.deepEqual(await openProfile((await credentials(code)).key,value),data);
 await assert.rejects(openProfile(other.key,value));
 await assert.rejects(openProfile(auth.key,(value[0]==='x'?'y':'x')+value.slice(1)));
 await assert.rejects(credentials('short'));
});
test('merge preserves independent edits and removals, detects collisions and honors resets',()=>{
 const a=snapshot({keys:['art1','art2'],votes:{1:1}});
 const b=snapshot({keys:['art1','art3'],votes:{0:0}});
 const c=snapshot({keys:['art1','art2','art5'],votes:{1:1,2:3},stretch:true});
 assert.deepEqual(merge(a,b,c),snapshot({keys:['art1','art5','art3'],votes:{0:0,2:3},stretch:true}));
 assert.equal(merge(a,b,{...c,votes:{0:1}}),null);
 assert.equal(merge(a,b,{...c,keys:['art1','art2','art5','art6','art7','art9']}),null);
 const reset=snapshot({epoch:crypto.randomUUID()});
 assert.deepEqual(merge(a,b,reset).votes,{});assert.deepEqual(merge(a,reset,b).votes,{});
});
test('model learns opposite rankings, suggests unused comparisons and only guides when enabled',()=>{
 const votes={},inverse={};
 for(let n=0;n<6;n++){
  const {i,pair}=nextPair(votes);assert.equal(votes[i],undefined);
  votes[i]=pair[0];inverse[i]=pair[1];
 }
 const first=fit(votes),second=fit(inverse);
 assert.deepEqual(first,fit({...votes}));
 first.scores.forEach((x,i)=>assert.ok(Math.abs(x+second.scores[i])<1e-8));
 assert.equal(nextPair(Object.fromEntries(pairs.map(([v],i)=>[i,v]))),null);
 const data={atlas:{enabled:true,keys:[],votes}};
 assert.equal(modelFor(data),null);assert.deepEqual(atlasPicks(data,art),[]);
 data.atlas.useModel=true;
 const best=first.scores.indexOf(Math.max(...first.scores));
 assert.equal(atlasPicks(data,art)[0].index,best);
 assert.equal(portraitImages(data,art)[0].title,art[best].title);
 assert.ok(atlasDirection(data,art).includes(first.terms.join(', ')));
 data.variations={exclude:['atlas']};
 assert.equal(atlasDirection(data,art),'');assert.deepEqual(atlasPicks(data,art),[]);
});
test('a second browser can use selected cues independently of the private studies',()=>{
 const keys=['birth2','feeling3','practice-light','medium-Painting','#fefefe'];
 const data={atlas:{keys,imported:keys},variations:{exclude:['elements','preferred']}};
 assert.equal(savedCues(data,art).length,5);
 assert.equal(activeCues(data,art).length,3);
});
test('private store receives only encrypted profiles, isolates keys and rejects stale writes and deletes',async()=>{
 const files=new Map();let seq=0;
 class BlobPreconditionFailedError extends Error{}
 const storage={
  BlobPreconditionFailedError,
  async get(path,options){
   assert.equal(options.useCache,false);assert.equal(options.access,'private');
   const row=files.get(path);return row?{stream:row.value,blob:{etag:row.etag}}:null;
  },
  async put(path,value,options){
   assert.equal(options.access,'private');assert.doesNotMatch(value,/art0|votes|enabled/);
   if(files.has(path)&&(!options.allowOverwrite||options.ifMatch!==files.get(path).etag))throw new BlobPreconditionFailedError();
   const row={etag:String(++seq),value};files.set(path,row);return row;
  },
  async del(path,options){
   if(files.get(path)?.etag!==options.ifMatch)throw new BlobPreconditionFailedError();
   files.delete(path);
  }
 };
 const code=newKey(),auth=await credentials(code);
 const send=(p,opts)=>{
  assert.ok(!JSON.stringify(opts).includes(code));
  return handleSync(new Request('https://example.test'+p,{...opts,headers:{...opts.headers,origin:'https://example.test'}}),storage,'test');
 };
 const call=(action,body,etag)=>exchange(auth,action,body,etag,send);
 const created=await call('create',snapshot({keys:['art0']}));
 assert.deepEqual(await call('read'),created);
 await assert.rejects(exchange(await credentials(newKey()),'read',null,null,send),{status:404});
 const saved=await call('write',snapshot(),created.etag);
 await assert.rejects(call('write',snapshot(),created.etag),{status:409});
 await assert.rejects(call('delete',null,created.etag),{status:409});
 await call('delete',null,saved.etag);
 await assert.rejects(call('read'),{status:404});
 assert.equal(files.size,0);
 assert.equal((await handleSync(new Request('https://example.test',{method:'POST'}),storage,'test')).status,403);
});

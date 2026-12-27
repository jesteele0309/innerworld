// Optional integration test against a private Vercel Blob store. Isolate the
// test account and clean up even if a conditional write behaves unexpectedly.
if(!process.env.BLOB_READ_WRITE_TOKEN)throw Error('Set a private test store token to run the storage integration test');
{
 const {handleSync}=await import('./api/sync.js');
 const storage=await import('@vercel/blob');
 const {credentials,newKey,snapshot}=await import('./account-data.js');
 const {exchange}=await import('./account.js');
 const {handleCloud}=await import('./api/cloud.js');
 const {passwordLogin,transfer,plan}=await import('./cloud.js');
 const key=newKey(),auth=await credentials(key);
 const send=(p,opts)=>(p==='/api/cloud'?handleCloud:handleSync)(new Request('https://example.test'+p,{...opts,headers:{...opts.headers,origin:'https://example.test'}}),storage,'check');
 const call=(action,profile,etag)=>exchange(auth,action,profile,etag,send);
 const first=await call('create',snapshot());
 const email=crypto.randomUUID()+'@example.invalid',password=crypto.randomUUID();
 try{
  const old=await call('read');
  if(old.etag!==first.etag)throw Error('Mismatched revision');
  await call('write',snapshot({votes:{0:1}}),old.etag);
  const result=await call('read');
  if(result.profile.votes[0]!==1)throw Error('Encrypted profile did not round trip');
  const stale=await call('write',snapshot(),old.etag).then(()=>0,e=>e.status);
  if(stale!==409)throw Error('Stale write result '+stale);
  await passwordLogin(email,password,key,send);
  const fresh=await credentials(await passwordLogin(email,password,null,send));
  const empty={s:{format:1,refs:[],versions:[],draft:''},boards:[],pins:[],taste:[],projects:[]};
  const local=structuredClone(empty);
  local.s.draft='Test sketch';
  local.s.refs=[{image:'data:image/png;base64,iVBORw0KGgo='}];
  const base={etag:null};
  const firstUpload=await transfer(auth,await plan(local),base,{send});
  local.s.draft='Updated sketch';
  await transfer(auth,await plan(local),firstUpload.state,{send});
  const restored=await transfer(fresh,await plan(empty),base,{send,empty:true});
  if(restored.studio.s.draft!==local.s.draft||restored.studio.s.refs[0].image!==local.s.refs[0].image)throw Error('Workspace restore mismatch');
 }finally{
  await call('delete',null,(await call('read')).etag);
 }
 if(await call('read').then(()=>0,e=>e.status)!==404)throw Error('Delete verification failed');
 if(await passwordLogin(email,password,null,send).then(()=>0,e=>e.status)!==401)throw Error('Login still active');
 console.log('Private cloud login, Studio round trip, conflict and deletion verified');
}

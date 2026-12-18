// Optional integration test against a private Vercel Blob store. Isolate the
// test account and clean up even if a conditional write behaves unexpectedly.
if(!process.env.BLOB_READ_WRITE_TOKEN)throw Error('Set a private test store token to run the storage integration test');
{
 const {handleSync}=await import('./api/sync.js');
 const storage=await import('@vercel/blob');
 const {credentials,newKey,snapshot}=await import('./account-data.js');
 const {exchange}=await import('./account.js');
 const auth=await credentials(newKey());
 const send=(p,opts)=>handleSync(new Request('https://example.test'+p,{...opts,headers:{...opts.headers,origin:'https://example.test'}}),storage,'check');
 const call=(action,profile,etag)=>exchange(auth,action,profile,etag,send);
 const first=await call('create',snapshot());
 try{
  const old=await call('read');
  if(old.etag!==first.etag)throw Error('Mismatched revision');
  await call('write',snapshot({votes:{0:1}}),old.etag);
  const result=await call('read');
  if(result.profile.votes[0]!==1)throw Error('Encrypted profile did not round trip');
  const stale=await call('write',snapshot(),old.etag).then(()=>0,e=>e.status);
  if(stale!==409)throw Error('Stale write result '+stale);
 }finally{
  await call('delete',null,(await call('read')).etag);
 }
 if(await call('read').then(()=>0,e=>e.status)!==404)throw Error('Delete verification failed');
 console.log('Private sync round trip, conflict and deletion verified');
}

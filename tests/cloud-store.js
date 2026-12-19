import {handleSync} from '../innerworlds-web/api/sync.js';
import {handleCloud} from '../innerworlds-web/api/cloud.js';

export function cloudStore(origin="https://studio.test"){
 const files=new Map(),ip=crypto.randomUUID();
 let rev=0;
 class BlobPreconditionFailedError extends Error{}
 const store={
  BlobPreconditionFailedError,
  async get(path,opts){
   if(opts.access!=='private'||opts.useCache!==false)throw Error('Unexpected access');
   const row=files.get(path);
   return row?{stream:row.value,blob:{etag:row.etag}}:null;
  },
  async put(path,value,opts){
   if(opts.access!=='private'||opts.addRandomSuffix!==false)throw Error('Wrong write options');
   if(files.has(path)&&(!opts.allowOverwrite||files.get(path).etag!==opts.ifMatch))throw new BlobPreconditionFailedError();
   const row={etag:String(++rev),value,pathname:path,size:value.length,uploadedAt:new Date(Date.now())};
   files.set(path,row);return row;
  },
  async list({prefix,cursor,limit=500}){
   const all=[...files.values()].filter(row=>row.pathname.startsWith(prefix)),start=Number(cursor||0),end=start+limit;
   return {blobs:all.slice(start,end),hasMore:end<all.length,cursor:end<all.length?String(end):undefined};
  },
  async del(path,opts){
   if(opts?.ifMatch&&files.get(path)?.etag!==opts.ifMatch)throw new BlobPreconditionFailedError();
   for(const item of [path].flat())files.delete(item);
  }
 };
 const send=(path,options)=> (path==='/api/cloud'?handleCloud:handleSync)(
  new Request(origin+path,{...options,headers:{'x-real-ip':ip,origin,...options.headers}}),store,'test');
 return {files,send,store};
}

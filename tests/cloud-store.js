import {handleSync} from '../innerworlds-web/api/sync.js';
import {handleCloud} from '../innerworlds-web/api/cloud.js';

export function cloudStore(){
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
   const row={etag:String(++rev),value,pathname:path,size:value.length,uploadedAt:new Date()};
   files.set(path,row);return row;
  },
  async list({prefix}){return {blobs:[...files.values()].filter(row=>row.pathname.startsWith(prefix))}},
  async del(path,opts){
   if(opts?.ifMatch&&files.get(path)?.etag!==opts.ifMatch)throw new BlobPreconditionFailedError();
   for(const item of [path].flat())files.delete(item);
  }
 };
 const send=(path,options)=> (path==='/api/cloud'?handleCloud:handleSync)(
  new Request('https://studio.test'+path,{...options,headers:{'x-real-ip':ip,origin:'https://studio.test',...options.headers}}),store,'test');
 return {files,send,store};
}

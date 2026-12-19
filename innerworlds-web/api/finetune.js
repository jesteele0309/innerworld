import {crc32} from 'node:zlib';
import {jobId,weightFile,trigger,steps} from '../adapter.js';
export const config={maxDuration:120};
const trainer='https://queue.fal.run/fal-ai/flux-lora-fast-training';
const generate='https://fal.run/fal-ai/flux-lora';
const reply=(status,value)=>Response.json(value,{status,headers:{'Cache-Control':'private, no-store','Vary':'Authorization'}});
const fail=(status,error)=>reply(status,{error});
export function GET(){return reply(200,{training:'flux-lora-fast-training',steps,credentials:'artist'})}
export function POST(req){return training(req,fetch)}

// Store JPEGs without recompression. Emit only numbered entries, never artist
// filenames, directory names or caller-supplied archive contents.
export function archive(images){
 const records=[],directory=[];
 let offset=0;
 for(const [i,bytes] of images.entries()){
  const name=Buffer.from('study-'+(i+1)+'.jpg');
  const head=Buffer.alloc(30);
  head.writeUInt32LE(0x04034b50);head.writeUInt16LE(20,4);head.writeUInt16LE(33,12);
  head.writeUInt32LE(crc32(bytes),14);
  head.writeUInt32LE(bytes.length,18);head.writeUInt32LE(bytes.length,22);
  head.writeUInt16LE(name.length,26);
  const entry=Buffer.alloc(46);
  entry.writeUInt32LE(0x02014b50);entry.writeUInt16LE(20,4);
  head.copy(entry,6,4);entry.writeUInt32LE(offset,42);
  records.push(head,name,bytes);directory.push(entry,name);
  offset+=head.length+name.length+bytes.length;
 }
 const listing=Buffer.concat(directory),end=Buffer.alloc(22);
 end.writeUInt32LE(0x06054b50);end.writeUInt16LE(images.length,8);end.writeUInt16LE(images.length,10);
 end.writeUInt32LE(listing.length,12);end.writeUInt32LE(offset,16);
 return Buffer.concat([...records,listing,end]);
}
function jpeg(value){
 if(typeof value!=='string'||!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(value))return null;
 const b=Buffer.from(value.slice(23),'base64');
 return b.length>=1024&&b.readUInt16BE(0)===0xffd8&&b.readUInt16BE(b.length-2)===0xffd9?b:null;
}
async function read(req){
 const chunks=[];let size=0;
 for await(const chunk of req.body){
  size+=chunk.length;
  if(size>3850000)throw Error();
  chunks.push(chunk);
 }
 return JSON.parse(Buffer.concat(chunks).toString());
}
async function privateLink(path,call){
 if(!path.startsWith('https://v3b.fal.media/files/b/'))return path;
 const result=await call('https://rest.fal.ai/storage/auth/token?storage_type=fal-cdn-v3','POST',{expiration_seconds:600});
 if(!result.token)throw Error();
 const url=await call(path+'/sign','POST',{duration:600,scope:['read']},'Bearer '+result.token,true);
 if(!url.startsWith(path+'?'))throw Error();
 return url;
}
export async function training(req,send){
 const host=req.headers.get('x-forwarded-host')||req.headers.get('host'),origin=req.headers.get('origin');
 if(req.method!=='POST'||!origin||origin!==new URL(req.url).origin&&(!host||origin!=='https://'+host))return fail(403,'origin');
 if(!/^application\/json(?:;|$)/i.test(req.headers.get('content-type')||''))return fail(415,'input');
 const key=req.headers.get('authorization');
 if(!/^Key [A-Za-z0-9_-]+:[A-Za-z0-9_.-]+$/.test(key)||key.length>512)return fail(401,'key');
 let input;
 try{input=await read(req)}catch{return fail(400,'input')}
 const {action,id,images,path,prompt,aspect,strength}=input||{};
 async function call(url,method='GET',body,auth=key,plain=false){
  const headers={Authorization:auth,'Content-Type':'application/json'};
  if(url===trainer||url===generate){
   headers['X-Fal-Store-IO']='0';
   headers['X-Fal-Object-Lifecycle-Preference']=JSON.stringify({initial_acl:{default:'forbid',rules:[]}});
  }
  const response=await send(url,{method,headers,body:body&&JSON.stringify(body),redirect:'error',cache:'no-store',signal:AbortSignal.timeout(url===generate?95000:20000)});
  if(!response.ok)throw Object.assign(Error(),{status:response.status});
  if(response.status===204)return {};
  return plain?(await response.text()).trim():response.json();
 }
 try{
  if(action==='train'){
   if(input.rights!==true||input.confirmSteps!==steps||!Array.isArray(images)||images.length<4||images.length>12||new Set(images).size!==images.length)return fail(400,'examples');
   const files=images.map(jpeg);
   if(files.some(x=>!x))return fail(400,'examples');
   const result=await call(trainer,'POST',{
    images_data_url:'data:application/zip;base64,'+archive(files).toString('base64'),
    data_archive_format:'zip',trigger_word:trigger,steps,is_style:true,create_masks:false,enable_safety_checker:true
   });
   if(!jobId(result.request_id))return fail(502,'unconfirmed');
   return reply(200,{id:result.request_id,state:'pending'});
  }
  if(action==='generate'||action==='baseline'){
   const study=aspect==='study',baseline=action==='baseline';
   if(typeof prompt!=='string'||!prompt.trim()||prompt.length>6800||input.paid!==true)return fail(400,'input');
   if(baseline){
    if(!study||input.validation!==true||path!==undefined||strength!==undefined)return fail(400,'input');
   }else if(!weightFile(path)||!Number.isInteger(strength)||strength<10||strength>100)return fail(400,'input');
   if(study?(!Number.isInteger(input.seed)||input.seed<1||input.seed>2147483647):input.seed!==undefined)return fail(400,'input');
   const size=study?{width:960,height:960}:aspect==='portrait'?{width:832,height:1248}:aspect==='landscape'?{width:1248,height:832}:'square_hd';
   // Keep the Studio trigger and all sampling parameters identical. Only the adapter changes.
   const loras=baseline?[]:[{path:await privateLink(path,call),scale:strength/100}];
   const result=await call(generate,'POST',{prompt:'In the style of '+trigger+'. '+prompt,
    ...(study?{seed:input.seed}:{}),loras,image_size:size,num_images:1,sync_mode:true,output_format:'jpeg',enable_safety_checker:true});
   if(result.has_nsfw_concepts?.[0])return fail(422,'filtered');
   const image=result.images?.[0]?.url;
   if(!image||image.length>3600000||!jpeg(image))return fail(502,'output');
   if(study&&result.seed!==input.seed)return fail(502,'unconfirmed');
   return reply(200,{image,model:baseline?'FLUX.1 · standard':'FLUX.1 · personal LoRA'});
  }
  if(!jobId(id))return fail(400,'input');
  const target=trainer+'/requests/'+id;
  if(action==='cancel'){
   await call(target+'/cancel','PUT');
   return reply(200,{id,state:'canceling'});
  }
  if(action!=='status')return fail(400,'input');
  const info=await call(target+'/status');
  if(info.error||['FAILED','CANCELLED','CANCELED'].includes(info.status))return reply(200,{id,state:'failed'});
  if(info.status!=='COMPLETED')return reply(200,{id,state:'pending',running:info.status==='IN_PROGRESS'});
  const result=await call(target);
  const file=result.diffusers_lora_file?.url;
  if(!weightFile(file))return fail(502,'weights');
  return reply(200,{id,state:'ready',path:file});
 }catch(e){
  // No provider payloads, request bodies or credentials in errors or logs.
  const code=[400,401,402,403,404,422,429].includes(e.status)?e.status:502;
  return fail(code,code===502?'unconfirmed':'provider');
 }
}

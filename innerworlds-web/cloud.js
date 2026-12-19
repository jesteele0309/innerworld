import {canvasPrefs} from './living.js';
import {standards} from './calibration.js';
import {cards} from './validation.js';
import {credentials,seal,unseal} from './account-data.js';

const utf8=new TextEncoder();
async function hash(text){
 const digest=await crypto.subtle.digest('SHA-256',utf8.encode(text));
 return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
}
async function call(send,token,action,payload={}){
 const headers={'Content-Type':'application/json'};
 if(token)headers.Authorization='Bearer '+token;
 const response=await send('/api/cloud',{method:'POST',cache:'no-store',redirect:'error',headers,
  body:JSON.stringify({action,...payload}),signal:AbortSignal.timeout(30000)});
 if(!response.ok){
  const message=({401:action==='login'?'Check your email and password.':'Reconnect with your artist key.',
   409:action==='bind'?'Use the original email for this account, or choose an unused email for a new login.':'Another device saved first. Sync again to compare.',
   413:'Studio storage is full. Reduce the collection and retry. Your changes remain here.',
   429:'Too many attempts. Try again in a minute.'})[response.status];
  throw Object.assign(Error(message||'Cloud unavailable. Try again.'),{status:response.status});
 }
 return response.json();
}

// The email is a login identifier, never proof of control of a mailbox.
// Independent halves authenticate the login and wrap the high-entropy recovery key.
export async function passwordLogin(email,password,code=null,send=fetch){
 const normalized=email.trim().toLowerCase().normalize('NFC');
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)||normalized.length>254)throw Error('Enter an email address.');
 if(password.length<15||password.length>256)throw Error('Use a password of 15 to 256 characters.');
 const name=await hash('innerworld.login.v1/'+normalized);
 const source=await crypto.subtle.importKey('raw',utf8.encode(password),'PBKDF2',false,['deriveBits']);
 const bytes=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',iterations:600000,
  salt:utf8.encode('innerworld.password.v1/'+name)},source,512);
 const proof=await hash(new Uint8Array(bytes,0,32).join(','));
 const key=await crypto.subtle.importKey('raw',bytes.slice(32),'AES-GCM',false,['encrypt','decrypt']);
 if(code){
  const auth=await credentials(code);
  await call(send,auth.token,'bind',{name,proof,wrapped:await seal(key,{code})});
  return code;
 }
 const {wrapped}=await call(send,null,'login',{name,proof});
 const result=await unseal(key,wrapped);
 await credentials(result.code);
 return result.code;
}

const fields=['s','projects','boards','pins','taste','defaults','elements','variations','signature','vocabulary','language','validation','standards','canvasPrefs'];
const privateFields=new Set(['reflection','fit','note','journal','sky','days','resonance','apiKey','providerKey','link','creditAuto']);
export function localStudio(data){
 return Object.fromEntries(fields.filter(k=>data[k]!==undefined).map(k=>[k,k==='canvasPrefs'?canvasPrefs(data[k]):k==='validation'?cards(data[k]):k==='standards'?standards(data[k]):data[k]]));
}
export function pack(data){
 const images=new Map();
 const text=JSON.stringify(localStudio(data),(key,value)=>{
  if(privateFields.has(key))return undefined;
  if(typeof value==='string'&&value.startsWith('data:image/')){
   if(!images.has(value))images.set(value,images.size);
   return {$studioImage:images.get(value)};
  }
  return value;
 });
 return [text,...images.keys()];
}
function unpack([text,...images]){
 const value=JSON.parse(text,(_,v)=>{
  if(v&&typeof v==='object'&&Object.hasOwn(v,'$studioImage')){
   const image=images[v.$studioImage];
   if(!image?.startsWith('data:image/'))throw Error('Incomplete image. Retry Studio sync.');
   return image;
  }
  return v;
 });
 if(value?.s?.format!==1||![value.s.refs,value.s.versions,value.projects,value.pins,value.boards,value.taste].every(Array.isArray))
  throw Error('Unsupported Studio format. Update and retry.');
 return localStudio(value);
}
export function installStudio(data,next,keepNotes=true){
 const works=[data.s,...data.projects],cards=[data.signature,...(data.vocabulary||[])].filter(Boolean);
 for(const field of fields){
  if(next[field]===undefined)delete data[field];else data[field]=next[field];
 }
 if(!keepNotes)return;
 for(const work of [data.s,...data.projects]){
  const local=works.find(w=>w.id===work.id);
  work.reflection=work.reflection||local?.reflection||'';
  if(!work.fit&&local?.fit)work.fit=local.fit;
 }
 for(const card of [data.signature,...(data.vocabulary||[])].filter(Boolean)){
  card.note=card.note||cards.find(c=>c.id&&c.id===card.id)?.note||'';
 }
}
// A cached fingerprint is local only. Cloud filenames hash randomized ciphertext.
export async function plan(data){
 const values=pack(data),files=[],pieces=new Map();
 let total=0;
 for(const [i,text] of values.entries()){
  const file=[],step=i?1900000:320000;
  total+=text.length;
  if(total>50_000_000)throw Error('Studio exceeds the sync limit. Remove large works and retry.');
  for(let j=0;j<text.length;j+=step){
   const chunk=text.slice(j,j+step),id=await hash(chunk);
   file.push(id);pieces.set(id,chunk);
  }
  files.push(file);
 }
 if(pieces.size>500)throw Error('Too many files to sync. Reduce the collection and retry.');
 return {files,pieces,count:data.projects.length,fingerprint:await hash(JSON.stringify(files))};
}
export async function transfer(auth,local,base,{send=fetch,resolve,empty=false,guard=async()=>true}={}){
 const api=(action,payload)=>call(send,auth.token,action,payload);
 const remote=await api('head'),etag=remote.etag;
 if(resolve&&resolve.etag!==etag)throw Error('The cloud changed again. Compare before choosing.');
 if(base.etag&& !etag)throw Error('Cloud revision missing. Reconnect before syncing.');
 const dirty=local.fingerprint!==base.fingerprint;
 if(base.etag===etag&&!dirty)return {state:base};
 let index;
 if(etag){
  index=await unseal(auth.studio,remote.body);
  if(index.v!==1||!Array.isArray(index.files))throw Error('Update INNERWORLDS to restore this Studio.');
  if(index.fingerprint===local.fingerprint)return {state:{etag,fingerprint:index.fingerprint,cache:index.cache}};
  if(etag!==base.etag&&dirty&&!empty&&!resolve)return {conflict:{etag,count:index.count,at:index.at}};
 }
 if(etag&&etag!==base.etag&&resolve?.choice!=='device'){
  const values=[],chunks=new Map();
  for(const file of index.files){
   let value='';
   for(const id of file){
    if(!chunks.has(id)){
     let text=local.pieces.get(id);
     if(text===undefined){
      const {body}=await api('download',{part:index.cache[id]});
      text=await unseal(auth.studio,body);
      if(typeof text!=='string'||await hash(text)!==id)throw Error('Could not verify this Studio. Retry sync.');
     }
     chunks.set(id,text);
    }
    value+=chunks.get(id);
   }
   values.push(value);
  }
  if(await hash(JSON.stringify(index.files))!==index.fingerprint)throw Error('Invalid Studio revision.');
  return {studio:unpack(values),state:{etag,fingerprint:index.fingerprint,cache:index.cache}};
 }
 const cache={},files=local.files,fingerprint=local.fingerprint;
 for(const [id,text] of local.pieces){
  if(index?.cache[id]){cache[id]=index.cache[id];continue}
  const body=await seal(auth.studio,text),part=await hash(body);
  if(!await guard())throw Error('This device changed. Reload before syncing.');
  await api('upload',{etag,body,part});cache[id]=part;
 }
 const body=await seal(auth.studio,{v:1,files,cache,fingerprint,count:local.count,at:Date.now()});
 if(!await guard())throw Error('This device changed. Reload before syncing.');
 const saved=await api('commit',{etag,parts:Object.values(cache),body});
 return {state:{etag:saved.etag,cache,fingerprint}};
}

// Device-only annotations are kept separately when the account workspace is closed.
// A different artist on the same browser cannot reopen them with their own key.
export async function deviceNotes(data,auth,action){
 const id=await hash('innerworld.notes.v1/'+auth.token);
 const records=data.localAnnotations??={};
 if(action==='forget'){delete records[id];return}
 const works=[...data.projects,data.s],cards=[...(data.vocabulary||[]),data.signature].filter(Boolean);
 if(action==='save'){
  const notes={
   works:works.filter(w=>w.reflection||w.fit).map(({id,reflection,fit})=>({id,reflection,fit})),
   cards:cards.filter(c=>c.id&&c.note).map(({id,note})=>({id,note}))
  };
  if(notes.works.length||notes.cards.length)records[id]=await seal(auth.studio,notes);
  else delete records[id];
  return;
 }
 if(!records[id])return;
 const notes=await unseal(auth.studio,records[id]);
 for(const work of works){
  const saved=notes.works.findLast(w=>w.id===work.id);
  if(saved)Object.assign(work,saved);
 }
 for(const card of cards){
  const saved=notes.cards.findLast(c=>c.id===card.id);
  if(saved)card.note=saved.note;
 }
}

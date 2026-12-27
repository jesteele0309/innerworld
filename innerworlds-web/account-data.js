import {visualIds} from './visual.js';
import {cleanChoices} from './evolution.js';
import {collectionSnapshot,mergeCollections} from './collection-memory.js';
import {adapterRecord} from './adapter.js';
import {pairs} from './learner.js';
const encoding=new TextEncoder();
function encode(bytes){
 const input=new Uint8Array(bytes);
 let text='';
 for(let i=0;i<input.length;i+=16384)text+=String.fromCharCode(...input.subarray(i,i+16384));
 return btoa(text).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
}
function decode(s){
 const text=atob(s.replaceAll('-','+').replaceAll('_','/')),out=new Uint8Array(text.length);
 for(let i=0;i<text.length;i++)out[i]=text.charCodeAt(i);
 return out;
}
export const newKey=()=>'iw1_'+encode(crypto.getRandomValues(new Uint8Array(32)));
export async function credentials(code){
 if(!/^iw1_[a-zA-Z0-9_-]{43}$/.test(code))throw Error('Check the artist key, including iw1_.');
 const bytes=decode(code.slice(4));
 if(encode(bytes)!==code.slice(4))throw Error('Check the end of the key.');
 const root=await crypto.subtle.importKey('raw',bytes,'HKDF',false,['deriveBits']);
 const derive=purpose=>crypto.subtle.deriveBits({name:'HKDF',hash:'SHA-256',salt:encoding.encode('innerworld.account.v1'),info:encoding.encode(purpose)},root,256);
 const token=encode(await derive('authenticate'));
 const key=await crypto.subtle.importKey('raw',await derive('encrypt'),'AES-GCM',false,['encrypt','decrypt']);
 const studio=await crypto.subtle.importKey('raw',await derive('studio-v1'),'AES-GCM',false,['encrypt','decrypt']);
 return {token,key,studio};
}
export async function seal(key,profile){
 const iv=crypto.getRandomValues(new Uint8Array(12));
 const ciphertext=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,encoding.encode(JSON.stringify(profile)));
 return encode(iv)+'.'+encode(ciphertext);
}
export async function unseal(key,blob){
 const [iv,body]=blob.split('.');
 const clear=await crypto.subtle.decrypt({name:'AES-GCM',iv:decode(iv)},key,decode(body));
 return JSON.parse(new TextDecoder().decode(clear));
}
export async function openProfile(key,blob){
 const raw=await unseal(key,blob);
 if(raw.v!==1)throw Error('Update INNERWORLD to open this account.');
 return snapshot(raw);
}
const valid=/^(?:art(?:[0-9]|1[01])|#[a-f0-9]{6}|(?:birth|lens)(?:[0-9]|1[01])|feeling(?:[0-9]|1[01])|practice-(?:light|composition|texture|palette)|medium-(?:Painting|Photography|Print|Collage|Architecture|Object))$/i;
// The Atlas allowlist. Refit the model from these decisions on each device.
export function snapshot(atlas={}){
 const keys=Array.isArray(atlas.keys)?atlas.keys.filter(k=>typeof k==='string'&&valid.test(k)):[];
 const votes={};
 for(const [id,pair] of pairs.entries())if(pair.includes(atlas.votes?.[id]))votes[id]=atlas.votes[id];
 const adapter=adapterRecord(atlas.adapter);
 const next=adapterRecord(atlas.replacement);
 const staged=adapter?.state==='ready'&&next&&next.id!==adapter.id&&atlas.replacement.parent===adapter.id?
  {replacement:{...next,parent:adapter.id}}:{};
 const evolution=cleanChoices(atlas.evolution);
 const visual=visualIds(atlas.visual);
 return {v:1,...(visual.length?{visual}:{}),...(evolution?{evolution}:{}),...staged,...collectionSnapshot(atlas),...(adapter?{adapter}:{}),keys:[...new Set(keys)].slice(0,5),stretch:atlas.stretch===true,
  epoch:typeof atlas.epoch==='string'&&/^[0-9a-f-]{36}$/.test(atlas.epoch)?atlas.epoch:'',votes};
}
export const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function merge(base,local,remote){
 const out=snapshot(remote);
 // A reviewed portrait is one decision. Never silently combine conflicting edits.
 if(!same(local.visual,base.visual)){
  if(!same(remote.visual,base.visual)&&!same(local.visual,remote.visual))return null;
  out.visual=local.visual;
 }
 const collections=mergeCollections(base,local,remote);
 if(!collections)return null;
 delete out.collections;delete out.collectionEpoch;Object.assign(out,collections);
 // The two slots form one revision. Never attach a stale job to a new parent.
 const jobs=p=>[p.adapter,p.replacement];
 if(!same(jobs(local),jobs(base))){
  if(!same(jobs(remote),jobs(base))&&!same(jobs(local),jobs(remote)))return null;
  out.adapter=local.adapter;out.replacement=local.replacement;
 }
 if(!same(local.evolution,base.evolution)){
  if(!same(remote.evolution,base.evolution)&&!same(local.evolution,remote.evolution))return null;
  out.evolution=local.evolution;
 }
 if(local.stretch!==base.stretch)out.stretch=local.stretch;
 // Respect removals on either side and combine independent additions.
 out.keys=[...new Set([...remote.keys,...local.keys])].filter(k=>!base.keys.includes(k)||local.keys.includes(k)&&remote.keys.includes(k));
 if(out.keys.length>5)return null;
 if(local.epoch!==remote.epoch){
  // Never reintroduce old votes after an explicit model reset.
  if(remote.epoch===base.epoch){out.epoch=local.epoch;out.votes=local.votes}
  else if(local.epoch!==base.epoch)return null;
 }else{
  for(const i of pairs.keys()){
   const a=local.votes[i],b=remote.votes[i],before=base.votes[i];
   if(a===before)continue;
   if(b!==before&&a!==b)return null;
   if(a===undefined)delete out.votes[i];else out.votes[i]=a;
  }
 }
 return snapshot(out);
}

import {deviceNotes,localStudio,installStudio,plan,transfer,clearTransfer} from './cloud.js';
import {modelFor} from './learner.js';
import {credentials,seal,openProfile,snapshot,same,merge} from './account-data.js';

export async function exchange(auth,action,profile,etag,send=fetch){
 const body=profile?await seal(auth.key,profile):undefined;
 const response=await send('/api/sync',{method:'POST',cache:'no-store',redirect:'error',
  headers:{Authorization:'Bearer '+auth.token,'Content-Type':'application/json'},
  body:JSON.stringify({action,body,etag}),signal:AbortSignal.timeout(16000)});
 if(!response.ok){
  const message=({404:'Account not found. Check the key or sign out if this account was deleted.',409:'Another device just saved a change. Sync again.',429:'Too many requests. Try again in a minute.'})[response.status];
  throw Object.assign(Error(message||'Sync is unavailable. Please try again.'),{status:response.status});
 }
 const result=await response.json();
 if(action==='delete')return;
 if(!result.etag)throw Error('No revision received. Try again.');
 return {etag:result.etag,profile:action==='read'?await openProfile(auth.key,result.body):profile};
}

export function accountManager({data,persist,refresh,available=()=>true,currentTab=async()=>true,canInstall=()=>true,installed=()=>{},empty=()=>false,send=fetch}){
 const tabs=typeof BroadcastChannel==='function'?new BroadcastChannel('innerworld.artist'):null;
 let disconnected=false;
 if(tabs)tabs.onmessage=()=>{
  if(!data.link)return;
  disconnected=true;clearTimeout(timer);
  if(data.link.vault)credentials(data.link.code).then(clearTransfer).catch(()=>{});
  restoreLocal(data.link);
  data.atlas=data.link.original||{keys:[],enabled:false,stretch:false};
  delete data.link;conflict=null;show('Signed out in another tab. Reload before linking.');refresh();
 };
 let timer,running=false,status='',conflict=null,changedAt=0;
 let collision=null,cloudStatus='',queued=false;
 const here=()=>snapshot(data.atlas);
 function statusText(){
  if(status)return status;
  if(!data.link)return 'On this device';
  if(!same(here(),data.link.base))return 'Changes waiting to sync';
  return 'Synced · Atlas · '+new Date(data.link.at).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});
 }
 function show(text){
  status=text;
  document.querySelectorAll('[data-sync-status]').forEach(el=>el.textContent=statusText());
 }
 function cloudText(){
  if(cloudStatus)return cloudStatus;
  const at=data.link?.vault?.at;
  return at?'Studio synced · '+new Date(at).toLocaleString():'Studio sync is off on this device';
 }
 function showCloud(message){
  cloudStatus=message;
  document.querySelectorAll('[data-cloud-status]').forEach(el=>el.textContent=cloudText());
 }
 function schedule(edited=true){
  if(edited&&data.link?.vault&&!collision){
   queued=true;
   showCloud('Studio changes waiting to sync');
  }
  if(running||!data.link||conflict||collision)return;
  const atlasDirty=!same(here(),data.link.base);
  if(!atlasDirty&&!queued)return;
  clearTimeout(timer);
  if(atlasDirty)show('Changes waiting to sync');
  timer=setTimeout(()=>run('sync'),1400);
 }
 function restoreLocal(link){
  if(link.vault){
   installStudio(data,link.vault.original,false);
   delete link.vault;
   installed(true);
  }
  cloudStatus='';collision=null;queued=false;
 }
 async function studioSync(link,action){
  const vault=link.vault;
  const guard=async()=>!disconnected&&available()&&data.link===link&&await currentTab();
  showCloud('Syncing Studio…');
  queued=false;
  const local=await plan(data);
  const resolve=action==='use-cloud'||action==='use-device'?{etag:collision?.etag,choice:action.slice(4)}:null;
  const auth=await credentials(link.code);
  const result=await transfer(auth,local,vault,{
   guard,send,resolve,empty:!vault.etag&&empty()
  });
  if(!await guard())throw Error('Account changed. Reload before syncing.');
  if(result.conflict){
   collision=result.conflict;showCloud('Both Studios have work. Choose a version below.');return true;
  }
  // Identical workspaces can still have different device-only annotations.
  if(!vault.etag&&!result.studio&&data.localAnnotations){
   const copy=structuredClone(localStudio(data));
   copy.localAnnotations=data.localAnnotations;
   result.studio=copy;
  }
  if(result.studio){
   const current=await plan(data);
   if(current.fingerprint!==local.fingerprint||queued||!canInstall()){
    showCloud('Finish editing and sync again to restore the cloud version.');return false;
   }
   if(!vault.etag){
    result.studio.localAnnotations=data.localAnnotations;
    await deviceNotes(result.studio,auth,'restore');
    if(!await guard()||queued||!canInstall())throw Error('Studio changed during restore. Sync again.');
   }
   installStudio(data,result.studio);
   installed(false);
  }
  collision=null;
  if(result.state!==vault){
   Object.assign(vault,result.state,{at:Date.now()});
   if(!await persist())throw Error('Could not save Studio on this device. Reload and retry.');
  }
  showCloud(queued?'Studio changes waiting to sync':'');
  return !!result.studio||!!resolve;
 }
 function apply(profile){
  const a=data.atlas??={};
  const imported=profile.keys.filter(k=>a.imported?.includes(k)||!a.keys?.includes(k));
  if(profile.adapter?.id!==a.adapter?.id)a.useAdapter=null;
  if(!same(profile.evolution,a.evolution))a.useEvolution=false;
  if(!profile.visual)delete a.visual;
  if(!profile.evolution)delete a.evolution;
  if(!profile.replacement)delete a.replacement;
  if(!profile.adapter)delete a.adapter;
  if(!profile.collections){delete a.collections;a.useCollections=false}
  if(!profile.collectionEpoch)delete a.collectionEpoch;
  Object.assign(a,structuredClone(profile),{imported});
  if(!modelFor(data))a.useModel=false;
  if(!profile.visual?.length&&!profile.keys.length&&!a.useModel&&!a.useCollections&&!a.useEvolution&&!data.language?.some(r=>r.use))a.enabled=false;
 }
 async function sync(link,auth,mode){
  for(let attempt=0;attempt<3;attempt++){
   const remote=await exchange(auth,'read',null,null,send);
   const current=here();
   if(mode!=='sync'&&(!conflict||conflict.etag!==remote.etag)){
    conflict=remote;throw Error('The account changed again. Review the choices before continuing.');
   }
   const next=mode==='remote'?remote.profile:mode==='device'?current:merge(link.base,current,remote.profile);
   if(!next){conflict=remote;throw Error('These edits cannot be combined automatically. Choose which Atlas to use.')}
   let accepted=remote;
   if(!same(next,remote.profile)){
    if(disconnected||!await currentTab())throw Error('Account changed in another tab. Reload this page to sync.');
    try{accepted=await exchange(auth,'write',next,remote.etag,send)}
    catch(e){if(e.status===409&&mode==='sync')continue;throw e}
   }
   // A tap during an in-flight write must survive the acknowledgement.
   const fresh=here();
   const after=same(current,fresh)?next:merge(current,fresh,next);
   if(!after){conflict=accepted;throw Error('Changes overlapped. Choose which version to keep.')}
   if(disconnected)throw Error('Signed out in another tab.');
   if(!same(fresh,after))apply(after);
   link.base=accepted.profile;link.etag=accepted.etag;link.at=Date.now();conflict=null;
   return !same(fresh,after);
  }
  throw Error('The account is busy. Your choices remain here. Try syncing again.');
 }
 async function run(action,code){
  if(running)return false;
  if(disconnected||!available()){show('Browser storage unavailable. Reload before syncing.');return false}
  const link=data.link;
  if(!link&&!['join','create'].includes(action))return false;
  if(link&&['join','create'].includes(action))return false;
  running=true;clearTimeout(timer);show('Syncing…');
  let redraw=false,ok=false,cloudWork=false;
  try{
   if(disconnected||!await currentTab())throw Error('Account changed in another tab. Reload this page to sync.');
   const oldEtag=link?.etag;
   if(action==='join'||action==='create'){
    const auth=await credentials(code);
    const original=structuredClone(data.atlas||{keys:[],enabled:false,stretch:false});
    const result=await exchange(auth,action==='create'?'create':'read',action==='create'?here():null,null,send);
    if(action==='join'){
     if(!same(snapshot(original),here()))throw Error('This Atlas changed while connecting. Try again.');
     data.atlas={keys:[],enabled:false,useModel:false};apply(result.profile);
    }
    data.link={code,base:result.profile,etag:result.etag,at:Date.now(),original:action==='join'?original:null};
    redraw=true;
   }else if(action==='enable-cloud'){
    if(link.vault||!canInstall())throw Error('Finish editing and try again.');
    link.vault={original:structuredClone(localStudio(data)),etag:null};
    redraw=true;
   }else if(action==='leave'||action==='delete'||action==='disable-cloud'){
    if(!canInstall())throw Error('Finish editing before disconnecting.');
    if(action!=='delete'&&link.vault){
     const local=await plan(data).catch(()=>null);
     if((!local||local.fingerprint!==link.vault.fingerprint)&&!confirm('Discard unsynced Studio changes on this device?')){
      show('');return false;
     }
     await deviceNotes(data,await credentials(link.code),'save');
    }
    if(action==='delete'){
     const auth=await credentials(link.code);
     await exchange(auth,'delete',null,link.etag,send);
     await deviceNotes(data,auth,'forget');
    }
    if(link.vault)await clearTransfer(await credentials(link.code));
    restoreLocal(link);
    if(action!=='disable-cloud'){
     data.atlas=link.original||{keys:[],enabled:false,stretch:false};delete data.link;conflict=null;
    }
    redraw=true;
   }else if(!['use-device','use-cloud'].includes(action)){
    redraw=await sync(link,await credentials(link.code),action);
   }
   if((redraw||link?.etag!==oldEtag)&&!await persist())throw Error('Browser storage failed. Reload before switching accounts.');
   if(action==='leave'||action==='delete')tabs?.postMessage('signed-out');
   changedAt=Date.now();show('');
   if(link?.vault&&['sync','enable-cloud','use-cloud','use-device'].includes(action)){
    cloudWork=true;
    redraw=await studioSync(link,action)||redraw;
   }
   ok=true;
  }catch(e){
   const message=e.status||e.constructor===Error?e.message:'Connection unavailable. Your changes remain on this device.';
   if(cloudWork){showCloud(message);if(collision){collision=null;redraw=true}}
   else{show(message);if(link?.vault)showCloud('Studio sync paused. Sync again when connected.')}
  }finally{
   running=false;
   if(redraw||conflict||data.link&&location.hash==='#account'&&action!=='sync')refresh();
   if(ok)schedule(false);
  }
  return ok;
 }
 function check(){
  if(available()&&data.link&&!conflict&&!collision&&!document.hidden&&!running&&Date.now()-changedAt>15000)run('sync');
 }
 window.addEventListener('online',()=>{changedAt=0;check()});
 document.addEventListener('visibilitychange',check);
 setInterval(check,90000);
 return {run,check,schedule,statusText,cloudText,get collision(){return collision},get conflict(){return conflict},get busy(){return running}};
}

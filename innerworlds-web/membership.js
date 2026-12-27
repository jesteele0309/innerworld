import {credentials} from './account-data.js';
import {daily,actions} from './plans.js';

let current=()=>null,device,paused=false,tabPause=false,last;
const browserKey='innerworld.credits.browser',pauseKey='innerworld.credits.pause';
// Read the latest shared preference even before an asynchronous storage event
// arrives. Keep the last known value if storage cannot be read. If a pause
// cannot be saved, keep this tab paused independently of the shared value.
function isPaused(){
 try{paused=localStorage.getItem(pauseKey)==='true'}catch{}
 return paused||tabPause;
}
function pauseChanged(event){
 if(event.key!==pauseKey&&event.key!==null)return;
 // Ignore sessionStorage and environments where localStorage is inaccessible.
 try{if(event.storageArea!==localStorage)return}catch{return}
 refresh();
}
export function membershipContext(getCode){
 current=getCode;
 isPaused();
 window.addEventListener('storage',pauseChanged);
}
function browser(){
 if(device)return device;
 try{device=localStorage.getItem(browserKey)}catch{}
 if(!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(device)){
  device=crypto.randomUUID();
  try{localStorage.setItem(browserKey,device)}catch{}
 }
 return device;
}
async function headers(){
 const code=current();
 if(!code)return {'x-iw-browser':browser()};
 const auth=await credentials(code);
 if(current()!==code)throw Error('Your account changed. Please reopen Studio.');
 return {authorization:'Bearer '+auth.token};
}
const messages={
 credits:'Not enough credits. Check Membership for the reset time or use a local study.',
 capacity:'Studio’s shared AI allowance is low. Local tools are still available.',
 meter:'Credit tracking is unavailable. Try a local study and check your balance later.',
 duplicate:'That request was already received. Check your usage before trying again.',
 account:'Account unavailable. Check the linked artist account.',
 paused:'AI credits are paused on this device. Resume in Membership.'
};
function caption(on=isPaused()){
 if(on)return 'AI paused';
 return last&&last.account===current()&&last.day===new Date().toISOString().slice(0,10)?last.left+' credits left':'Membership';
}
const pauseNotice=on=>on?'New Studio AI requests are paused. Local tools still work.':'Studio AI is available again.';
function refresh(){
 const on=isPaused();
 for(const label of document.querySelectorAll('[data-balance]'))label.textContent=caption(on);
 const panel=document.querySelector('.mb-panel');
 const checkbox=panel?.querySelector('#mb-pause');
 if(checkbox&&checkbox.checked!==on){
  checkbox.checked=on;
  panel.querySelector('.mb-note').textContent=pauseNotice(on);
 }
}
function pausedResponse(){
 refresh();
 return Response.json({error:'paused'},{status:429,headers:{'x-iw-limit':'paused'}});
}
export function creditLink(label){
 return `<button type="button" data-act="membership" class="mb-entry" aria-label="Membership and credits"><span>${label}</span><b data-balance>${caption()}</b></button>`;
}
export function limitMessage(response){return messages[response.headers.get('x-iw-limit')]||''}
export async function studioRequest(url,options){
 if(url!=='/api/paint'&&url!=='/api/rewrites'&&url!=='/api/insight')throw Error('Unknown studio action.');
 if(isPaused())return pausedResponse();
 const account=current(),day=new Date().toISOString().slice(0,10);
 const identity=await headers();
 // Account credentials are asynchronous. A different tab can pause while
 // they are being prepared. Check again with no await before fetch.
 if(current()!==account)throw Error('Your account changed. Please reopen Studio.');
 if(isPaused())return pausedResponse();
 const response=await fetch(url,{...options,cache:'no-store',redirect:'error',
  headers:{...options.headers,...identity,'x-iw-attempt':crypto.randomUUID()}});
 const left=response.headers.get('x-iw-left');
 if(current()===account&&left!==null&&/^\d+$/.test(left)){
  last={account,day,left:+left};refresh();
 }
 return response;
}

export function membershipView(){
 if(document.querySelector('.mb-panel'))return;
 const panel=document.createElement('dialog');
 panel.className='mb-panel';
 panel.setAttribute('aria-labelledby','mb-title');
 panel.innerHTML=`<div class="row between"><div><small>INNERWORLD · Membership</small>
  <h2 tabindex="-1" autofocus id="mb-title">Your credits</h2></div>
  <button class="icon" data-dismiss aria-label="Close membership">×</button></div>
  <div class="mb-balance" aria-live="polite"></div>
  <div class="mb-controls"><label><input type="checkbox" id="mb-pause" ${isPaused()?'checked':''}> Pause Studio AI on this device</label>
   <button class="plain" data-refresh>Refresh</button></div>
  <p class="mb-note" role="status"></p>
  <section><h3>What uses credits?</h3>
   <div class="mb-line"><span>Image or AI edit</span><b>2</b></div>
   <div class="mb-line"><span>AI suggestions, analysis, comparison, review or Companion reply</span><b>1 each</b></div>
   <div class="mb-line"><span>Visual choices, local studies, reframing, Folio and on-device guidance</span><b>Free</b></div>
   <p>Each new AI suggestion request counts once. Automatic suggestions also count. A failed provider request releases its hold. Closing a request after it starts may still use credits.</p>
   <p>Personal FLUX generation and training use your separate fal account and cost confirmation. This pause only covers Studio credits.</p>
  </section>
  <section class="mb-plans"><h3>Membership options</h3>
   <div class="mb-line"><strong>Free</strong><span>${daily.free} credits per day</span></div>
   <div class="mb-line"><strong>Studio · Preview</strong><span>${daily.studio} credits per day</span></div>
   <p>Daily allowances are provisional. No purchases, overage fees or automatic top-ups. Both plans share a daily service limit.</p>
   <div class="mb-billing"></div></section>
  <section class="mb-history"></section>
  <details><summary>How usage is counted</summary><p>Credits reset at midnight UTC. The private daily ledger records the request type, time, credit amount, outcome, request ID and a daily identifier. It excludes the artwork, prompt and journal. Linked devices share an artist balance. Guest use is tracked separately in each browser.</p></details>
  <a class="soft" href="#account">Artist account &amp; sync →</a>`;
 document.body.append(panel);
 const q=s=>panel.querySelector(s);
 const linked=current(),note=q('.mb-note');
 panel.onclose=()=>panel.remove();
 q('[data-dismiss]').onclick=()=>panel.close();
 q('a').onclick=()=>panel.close();
 q('#mb-pause').onchange=e=>{
  const requested=e.target.checked;
  let saved=true;
  try{
   localStorage.setItem(pauseKey,String(requested));paused=requested;tabPause=false;
  }catch{tabPause=requested;saved=false}
  refresh();
  note.textContent=pauseNotice(isPaused());
  if(!saved)note.textContent+=requested?' Could not save the pause for other tabs.':' Could not save resume to shared storage.';
 };
 function paint(info){
  const {limit,left,held,spent,reset,history,plan,scope,available}=info;
  if(!Object.hasOwn(daily,plan)||limit!==daily[plan]||![left,held,spent,reset,available].every(Number.isSafeInteger))throw Error();
  last={account:linked,day:new Date(reset-1).toISOString().slice(0,10),left};refresh();
  const when=new Date(reset).toLocaleString([],{weekday:'short',hour:'numeric',minute:'2-digit',timeZoneName:'short'});
  q('.mb-balance').innerHTML=`<small>${plan==='studio'?'Studio test':'Free'} · ${scope==='account'?'Artist account':'This browser'}</small>
   <div><strong>${left}</strong> of ${limit} left today</div>
   <progress max="${limit}" value="${left}" aria-label="Credits remaining"></progress>
   <p>${spent} used · ${held} pending · Resets ${when}</p>
   ${available<2?'<p>Shared daily capacity is low. New image requests are paused.</p>':!left?'<p>Out of credits today. You can keep creating with local studies.</p>':''}`;
  q('.mb-history').innerHTML='<h3>Recent activity today</h3>'+(history.map(row=>{
   if(!Object.hasOwn(actions,row.kind))return '';
   const time=new Date(row.at).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});
   return `<div class="mb-line"><span>${time} · ${actions[row.kind][0]}</span><b>${row.state==='used'?'−'+actions[row.kind][1]:row.state==='pending'?'Pending':'Released'}</b></div>`;
  }).join('')||'<p>No Studio AI activity yet.</p>');
  q('.mb-billing').innerHTML=info.billing==='manage'?
   `<p>${info.ending?'Test plan ends after this period.':'Stripe test mode.'}</p><button class="soft" data-action="portal">Manage test subscription ↗</button>`:
   info.billing==='test'?'<button class="soft" data-action="checkout">Try Stripe test checkout ↗</button>':
   info.billing==='link'?'<p>Link a test artist account to try sandbox billing.</p>':'<p>Subscriptions are closed during this preview.</p>';
 }
 let busy=false;
 async function load(action='status'){
  if(busy)return;
  busy=true;
  const balance=q('.mb-balance');
  const status=action==='status';
  if(status)balance.textContent='Checking your balance…';
  else note.textContent='Opening Stripe test mode…';
  q('[data-refresh]').disabled=true;
  try{
   if(linked!==current())throw Error();
   const res=await fetch('/api/membership',{method:'POST',cache:'no-store',redirect:'error',
    headers:{'Content-Type':'application/json',...await headers()},body:JSON.stringify({action}),signal:AbortSignal.timeout(15000)});
   if(!res.ok)throw Error();
   const info=await res.json();
   if(!panel.open)return;
   if(linked!==current())throw Error();
   if(status)paint(info);
   else{
    const url=new URL(info.url);
    if(url.origin!==(action==='checkout'?'https://checkout.stripe.com':'https://billing.stripe.com'))throw Error();
    location.assign(url.href);
   }
  }catch{
   if(status){
    balance.textContent='Balance unavailable. Refresh to try again. Local tools are free.';
    q('.mb-history').replaceChildren();q('.mb-billing').replaceChildren();last=null;refresh();
   }else note.textContent='Test billing is unavailable. Refresh your membership before trying again.';
  }finally{busy=false;q('[data-refresh]').disabled=false}
 }
 q('[data-refresh]').onclick=()=>load();
 q('.mb-billing').onclick=e=>{if(e.target.dataset.action)load(e.target.dataset.action)};
 panel.showModal();load();
}

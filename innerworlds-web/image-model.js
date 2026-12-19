import {assessChange,trainingPoint} from './retraining.js';
import {folioPicker,folioSources} from './retraining-view.js';
import {collection} from './curator-view.js';
import {capacity} from './curator.js';
import {readImage,photo,resize,art} from './engine.js';
import {adapterRecord,jobId,steps} from './adapter.js';
import {fitArtwork,applyPigment} from './pigment.js';

export const keyField='<label>fal API key<input type="password" class="fal-key" placeholder="Key ID and secret" autocomplete="off" spellcheck="false"></label>';
export const priceLink='<a href="https://fal.ai/models/fal-ai/flux-lora" target="_blank" rel="noreferrer">Check generation pricing ↗</a>';
const pricing='<a href="https://fal.ai/models/fal-ai/flux-lora-fast-training" target="_blank" rel="noreferrer">Check live training price ↗</a>';
const dash='<a href="https://fal.ai/dashboard" target="_blank" rel="noreferrer">Manage jobs and files at fal ↗</a>';
const keyHelp='<a href="https://fal.ai/dashboard/keys" target="_blank" rel="noreferrer">Get a dedicated fal API key ↗</a>';
export async function fal(key,payload){
 if(!/^[\w-]+:[\w.-]+$/.test(key))throw Error('Enter a fal API key. Your INNERWORLDS artist key is different.');
 const unsure='No confirmation received. Check your fal history before retrying to avoid duplicate charges.';
 let r,value;
 try{
  r=await fetch('/api/finetune',{method:'POST',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(115000),
   headers:{'Content-Type':'application/json',Authorization:'Key '+key},body:JSON.stringify(payload)});
  value=await r.json();
 }catch{throw Error(unsure)}
 if(!r.ok)throw Error(({400:'Check the training examples or current job status.',401:'Check your fal API key.',402:'Check your fal balance.',403:'Your key cannot access this job or file.',404:'Job or model unavailable. Check the original fal account.',413:'The set is too large. Try fewer works.',422:'The provider could not process this request.',429:'Rate limit reached. Check your fal dashboard.'})[r.status]||
  (value.error==='weights'?'Training returned an unsupported file. Check your fal dashboard.':unsure));
 return value;
}
export const activeAdapter=a=>a?.adapter?.state==='ready'&&a.useAdapter===a.adapter.id?a.adapter:null;
export const amount=a=>Number.isInteger(a?.strength)?a.strength:65;
export function imageModelView({root,data,save,manager}){
 const a=data.atlas??={keys:[],enabled:false,stretch:false};

 const jobs=()=>JSON.stringify([a.adapter,a.replacement]);
 const current=()=>a.replacement||a.adapter;
 const sources=folioSources(data);
 let busy=false,preview=0,timer,serial=0,lastJob;
 const here=()=>data.atlas===a&&root.querySelector('.im-page')===view;
 const state=msg=>{if(here())view.querySelector('.im-status').textContent=msg};
 const view=document.createElement('section');
 view.refreshAdapter=()=>{
  if(!busy&&here())board.refresh();
  if(!busy&&here()&&lastJob!==jobs()){
   clearTimeout(timer);
   draw('Your account model changed. Review it before continuing.');
  }
 };
 view.ownerAtlas=a;view.className='dna learning im-page';
 root.replaceChildren(view);
 const board=collection(view,here,task,data,save);
 function draw(message=''){
  if(!here())return;
  lastJob=jobs();
  const job=a.adapter,ready=job?.state==='ready',next=a.replacement;
  const running=['pending','canceling'].includes(current()?.state),canTrain=!job||ready&&!next;
  view.innerHTML=`<div class="dna-title"><a href="#atlas">← Artistic DNA Atlas</a><a href="#account">Artist account · <span data-sync-status></span></a></div>
   <small>Image models</small><h1>Learn from my artwork</h1>
   <p>Choose pieces that share a visual language across different subjects. Try a portrait, a landscape and a still life with similar marks and light.</p>
   <div id="rt-change"></div>
   <a class="im-link" href="#validation">Test my model against standard FLUX →</a>
   <a class="im-link" href="#evolution">${next?.state==='ready'?'Compare both models before switching':'Model Evolution Studio · Try a comparison'} →</a>
   ${ready&&!next?folioPicker(sources):''}
   <section id="curator"  aria-label="Training collection"></section>
   <input type="file" id="im-files" multiple accept="image/jpeg,image/png,image/webp" hidden>
   <div class="im-status" role="status"></div>
   <div class="im-grid"><section>
    <small>Training permission</small><h2>Use the included pieces</h2>
    <label><input type="checkbox" id="im-rights"> I created these works or have permission to train on them.</label>

    ${a.pigment?`<div class="row between wrap"><h2>Color proof</h2><button id="im-next" class="soft">Next subject</button></div>
     <div class="im-pair"><figure><img src="${art[preview].image}" alt="${art[preview].desc}"><figcaption>Original study</figcaption></figure>
     <figure><img id="im-proof" alt="Personal color model preview"><figcaption>With your color model</figcaption></figure></div>`:''}
   </section>
   <aside>
    <small>01 · On this device · Free</small><h2>Color model</h2>
    <p>Learn a color and contrast curve from one or more works. This model processes new images after rendering. Training stays in this browser.</p>
    <button class="soft" id="im-fit">${a.pigment?'Retrain color model':'Train color model'}</button>
    ${a.pigment?`<p>Trained on ${a.pigment.count} ${a.pigment.count===1?'work':'works'}</p><label><input id="im-color" type="checkbox" ${a.usePigment?'checked':''}> Apply to new images and local studies</label>
     <button class="soft" id="im-clear">Delete color model</button>`:''}
    <hr><small>02 · fal · Paid</small><h2 id="rt-job" tabindex="-1">${ready?'Your FLUX model':'Fine-tune FLUX'}</h2>
    <p>Train a style LoRA on 4–12 works to guide how FLUX renders shapes, lighting, color and marks. Results vary. New text-to-image generations only.</p>
    ${job?`<div class="im-job"><b>${({pending:'Queued or training',canceling:'Cancellation requested',failed:'Failed or canceled',ready:'Model ready'})[job.state]}</b><p>Job ${job.id}</p>
     ${ready?`<label><input type="checkbox" id="im-use" ${activeAdapter(a)?'checked':''}> Use for new Studio images</label><p>Each generation requires a fal key and separate confirmation. Edits and image references use the regular Studio model.</p>`:''}</div>`:''}
    ${next?`<div class="im-job"><b>Replacement · ${({pending:'Queued or training',canceling:'Cancellation requested',failed:'Failed or canceled',ready:'Ready to switch'})[next.state]}</b>
     <p>Job ${next.id}</p>
     ${next.state==='ready'?'<a href="#evolution">Compare on the same brief →</a><button class="primary" id="rt-switch">Replace current model</button><p>Enable the new model for Studio separately on each device.</p>':''}
     <button id="rt-discard" class="soft">Keep original and unlink replacement</button></div>`:''}
    ${job&&!next?'<button class="soft" id="im-unlink">Unlink model</button>':''}
    ${canTrain||running?`<p>Use an inference key with a spending limit. Your key passes through the INNERWORLDS server to fal for this operation. We don’t save it.</p>${keyHelp}${keyField}`:''}
    ${running?`<div class="row wrap"><button class="primary" id="im-status">Check status</button><button class="soft" id="im-cancel">Request cancellation</button></div>
      <p>A job can finish after a cancellation request. Check fal before submitting again.</p>`:''}
    ${canTrain?`${ready?'<h2>Train a replacement</h2><p>Re-add originals and recent pieces to the board. You decide when to switch.</p><label><input type="checkbox" id="rt-approve"> I approve the included collection for retraining.</label>':''}
     <p>1,000 steps · estimated $2 per run. Actual charges depend on fal pricing.</p>${pricing}
     <p>We send resized copies through INNERWORLDS to fal. We request restricted outputs and disabled request history. Provider storage policies apply. Anyone with a legacy public file link may access that model.</p>
     <label><input type="checkbox" id="im-consent"> Send the included works to fal and charge my fal account. Save the six visual averages of the included set, model link and job ID with my Atlas, encrypted when synced.</label>
     <button class="primary" id="im-train">${ready?'Start paid retraining':'Start paid training'}</button>
     <details><summary>Resume a training job</summary><label>fal training request ID<input id="im-resume-id" autocomplete="off"></label><button class="soft" id="im-resume">Resume job</button></details>`:''}
    ${dash}<p>Unlinking or deleting an Atlas leaves provider files and jobs at fal. Remove them separately there.</p>
    ${a.pigment||ready?`<hr><label for="im-strength">Model strength · <output>${amount(a)}%</output></label>
      <input id="im-strength" type="range" min="10" max="100" step="5" value="${amount(a)}">
      <a href="#studio">Open Studio →</a>`:''}
    <div class="im-note" role="alert"></div>
   </aside></div>`;
  view.querySelector('[data-sync-status]').textContent=manager.statusText();
  board.update();
  state(message);
  if(a.pigment)proof();
 }
 async function proof(){
  const id=++serial;
  try{
   const src=await applyPigment(art[preview].image,a.pigment,amount(a),480);
   if(id===serial&&here()&&view.querySelector('#im-proof'))view.querySelector('#im-proof').src=src;
  }catch{state('Could not prepare the color proof.')}
 }
 function lock(on){
  busy=on;
  view.querySelectorAll('button,input').forEach(el=>el.disabled=on);
  if(board.works.length>=capacity)view.querySelector('#im-add').disabled=true;
 }
 async function task(fn){
  if(busy||!here())return;
  lock(true);
  try{await fn()}catch(e){
   if(here()){
    state(e.message);
    view.querySelector('.im-note').textContent=e.message;
   }
  }finally{if(here()){lock(false);view.refreshAdapter()}}
 }
 async function add(files){
  const errors=[];
  state('Preparing your work…');
  for(const file of files){
   if(board.works.length>=capacity){errors.push('24 works maximum.');break}
   try{
    if(typeof file!=='string'&&!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('Use JPEG, PNG or WebP.');
    const src=typeof file==='string'?await resize(file,1536,1600000):await readImage(file,1536);
    if(board.works.some(w=>w.src===src))throw Error('Duplicate skipped.');
    const im=await photo(src);
    if(Math.min(im.width,im.height)<320)throw Error('Use at least 320 pixels on the short side.');
    board.add(src,im);
   }catch(e){errors.push(e.message)}
  }
  draw([...new Set(errors)].join(' ')||'Ready for review.');
 }
 async function commit(message){
  if(!here())return;
  const saved=await save();
  draw(saved?message:'Storage failed. Record your job ID before leaving.');
 }
 async function watch(key,id,action='status'){
  clearTimeout(timer);
  const before=jobs(),previous=current(),stage=a.adapter?.state==='ready';
  if(stage&&a.adapter.id===id)throw Error('This is already your current model.');
  const result=await fal(key,{action,id});
  if(data.atlas!==a||before!==jobs())return;
  const record=adapterRecord(result);
  if(!record||record.id!==id)throw Error('Check the training job in fal.');
  if(previous?.state==='canceling'&&record.state==='pending')record.state='canceling';
  delete record.baseline;
  if(previous?.id===id&&previous.baseline)record.baseline=previous.baseline;
  if(stage)a.replacement={...record,parent:a.adapter.id};
  else a.adapter=record;
  const saved=await save();
  draw(!saved?'Copy your job ID before leaving. Storage failed.':result.running?'Training in progress…':'Training status updated.');
  if(here()&&['pending','canceling'].includes(record.state)){
   timer=setTimeout(()=>{if(here()&&current()?.id===id)task(()=>watch(key,id))},15000);
  }
 }
 function requireSet(n){
  if(board.chosen().length<n)throw Error('Choose at least '+n+' distinct works.');
  if(!view.querySelector('#im-rights').checked)throw Error('Confirm your training rights first.');
 }
 view.ondragover=e=>e.preventDefault();
 view.ondrop=e=>{e.stopPropagation();e.preventDefault();task(()=>add([...e.dataTransfer.files]))};
 view.onchange=e=>{
  const t=e.target;
  if(t.hasAttribute('data-include'))return board.include(t);
  if(t.id==='im-files')return task(()=>add([...t.files]));
  if(t.id==='im-use'){a.useAdapter=t.checked?a.adapter.id:null;if(t.checked)a.usePigment=false}
  else if(t.id==='im-color'){a.usePigment=t.checked;if(t.checked)a.useAdapter=null}
  else if(t.id==='im-strength'){save();return}
  else return;
  if(t.id==='im-use'){
   const enabled=t.checked;
   state('Saving Studio preference…');
   save().then(ok=>{
    if(t.isConnected&&t.checked===enabled)state(ok?(enabled?'FLUX enabled for Studio.':'FLUX disabled for Studio.'):'Studio preference could not be saved.');
   });
  }else save();
  const other=view.querySelector(t.id==='im-use'?'#im-color':'#im-use');
  if(t.checked&&other)other.checked=false;
 };
 view.oninput=e=>{
  if(e.target.id!=='im-strength')return;
  a.strength=+e.target.value;view.querySelector('output').textContent=a.strength+'%';
  if(a.pigment)proof();
 };
 view.onclick=e=>{
  const b=e.target.closest('button');if(!b||busy)return;
  if(b.dataset.folio!=null)return task(()=>add([sources[+b.dataset.folio]]));
  if(b.id==='rt-jump')return view.querySelector('#rt-job').focus();
  if(b.id==='im-add')return view.querySelector('#im-files').click();
  if(b.closest('#curator'))return board.click(b);
  if(b.closest('.cu-lightbox'))return;
  if(b.id==='im-next'){
   preview=(preview+1)%art.length;
   const im=view.querySelector('figure img');im.src=art[preview].image;im.alt=art[preview].desc;proof();return;
  }
  task(async()=>{
   const samples=board.chosen();
   const key=view.querySelector('.fal-key')?.value.trim();
   if(lastJob!==jobs())return;
   if(b.id==='rt-later'){
    const change=assessChange(data);
    a.revisit=change.state==='later'?null:change.token;
   }else if(b.id==='rt-point'){
    const point=trainingPoint(board.works);
    if(!confirm('Are these the original '+point.count+' training pieces? Save six visual averages and the date with your model. No images will be sent.'))return;
    a.adapter={...a.adapter,baseline:point};
   }else if(b.id==='rt-switch'){
    const next=a.replacement;
    if(next?.state!=='ready'||next.parent!==a.adapter?.id)return;
    if(manager.busy||manager.conflict)throw Error('Finish account sync first.');
    if(!confirm('Replace the current model across your Atlas devices? Save the old ID '+a.adapter.id+' to resume it later at fal. Studio use will switch off until enabled.'))return;
    a.adapter=adapterRecord(next);delete a.replacement;a.useAdapter=null;
   }else if(b.id==='rt-discard'){
    if(!confirm('Unlink this replacement across your Atlas devices? This does not cancel training or delete files at fal. Charges may still apply.'))return;
    clearTimeout(timer);delete a.replacement;
   }else if(b.id==='im-clear'){
    if(!confirm('Delete this browser’s color model?'))return;
    delete a.pigment;a.usePigment=false;
   }else if(b.id==='im-fit'){
    requireSet(1);
    if(a.pigment&&!confirm('Replace your previous color model?'))return;
    state('Learning colors…');
    a.pigment=await fitArtwork(samples);a.usePigment=false;
   }else if(b.id==='im-train'){
    requireSet(4);
    const parent=a.adapter?.id;
    if(a.replacement||parent&&a.adapter.state!=='ready')return;
    if(parent&&!view.querySelector('#rt-approve').checked)throw Error('Approve the included collection for retraining first.');
    const baseline=trainingPoint(board.works);
    if(!view.querySelector('#im-consent').checked)throw Error('Review and confirm the fal upload and charge.');
    if(!key||!confirm('Send '+samples.length+' included works to fal for one paid training run?')){
     if(!key)throw Error('Enter a fal key.');return;
    }
    view.querySelector('#im-consent').checked=false;
    view.querySelector('.fal-key').value='';
    state('Preparing the paid training request…');
    const images=[];
    for(const src of samples)images.push(await resize(src,1200,Math.floor(3750000/samples.length)));
    if(!here()||lastJob!==jobs())return;
    if(manager.busy||manager.conflict)throw Error('Finish account sync and resolve any conflicting changes first.');
    const record=adapterRecord(await fal(key,{action:'train',rights:true,confirmSteps:steps,images}));
    if(!record)throw Error('Check the training history in fal before retrying.');
    if(data.atlas!==a||lastJob!==jobs()||record.id===parent){alert('Save your fal training ID to resume this job: '+record.id);return}
    record.baseline=baseline;
    if(parent)a.replacement={...record,parent};
    else{a.adapter=record;a.useAdapter=null}
    const saved=await save();
    draw(saved?'Submitted to fal. Status refreshes every 15 seconds.':'Copy your job ID before leaving. Storage failed.');
    timer=setTimeout(()=>{if(here()&&current()?.id===record.id)task(()=>watch(key,record.id))},15000);
    return;
   }else if(b.id==='im-unlink'){
    if(!confirm('Remove this model link across your Atlas devices? This does not cancel the job or delete files at fal.'))return;
    clearTimeout(timer);delete a.adapter;a.useAdapter=null;
   }else if(b.id==='im-status'||b.id==='im-cancel'||b.id==='im-resume'){
    const id=b.id==='im-resume'?view.querySelector('#im-resume-id').value.trim():current().id;
    if(!jobId(id))throw Error('Check the fal training request ID.');
    if(b.id==='im-cancel'&&!confirm('Request cancellation at fal? Charges may still apply.'))return;
    return watch(key,id,b.id==='im-cancel'?'cancel':'status');
   }else return;
   await commit('Changes saved.');
  });
 };
 draw();
}

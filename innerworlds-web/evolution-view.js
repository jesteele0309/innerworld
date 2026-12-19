import {art,photo,readImage} from './engine.js';
import {describeImage} from './curator.js';
import {amount,fal,keyField,priceLink} from './image-model.js';
import {traits,readStudy,cleanChoices,describeChoices,pairOf,comparisonRequest} from './evolution.js';

const letters=['A','B'];
const examples=[art[0],art[10]];
const seed=()=>1+crypto.getRandomValues(new Uint32Array(1))[0]%2147483647;
const samples=[
 'A tightly cropped ivory horse turning into the light, a quiet background and one copper accent.',
 'A folded linen cloth beside a bowl of lemons, lit by a single high window.',
 'A solitary figure crossing a long shadow in a courtyard after rain.'
];
const swatches=colors=>`<span class="ev-colors">${colors.map(c=>`<i style="background:${c}" title="${c}"></i>`).join('')}</span>`;
async function study(src,title,alt){
 const im=await photo(src);
 return {src,title,alt,traits:readStudy(describeImage(im))};
}
export function evolutionView({root,data,save,manager}){
 const a=data.atlas??={keys:[],enabled:false,stretch:false};
 const view=document.createElement('section');
 view.className='dna ev-page';view.ownerAtlas=a;root.replaceChildren(view);
 const $=selector=>view.querySelector(selector);
 const here=()=>view.isConnected&&location.hash==='#evolution'&&data.atlas===a;
 const message=s=>{if(here())$('#ev-message').textContent=s};
 const pair=pairOf(a),identity=JSON.stringify(pair);
 const valid=()=>here()&&identity===JSON.stringify(pairOf(a));
 let busy=false,panels=[],choices=[],pending=null,idea=0,caption='',stale=false;
 const blocked=()=>data.variations?.enabled===false||data.variations?.exclude?.includes('atlas');
 const suggested=()=>samples[idea];
 view.innerHTML=`<div class="dna-title"><a href="#atlas">← Artistic DNA Atlas</a><a href="#validation">Blind validation →</a><a href="#model">Manage FLUX models →</a></div>
  <small>Comparative studies</small><h1>Model Evolution Studio</h1>
  <p>Look at the same detail twice. Choose what you’d like to keep from each study.</p>
  ${pair?`<details class="ev-brief" open><summary>One brief, two FLUX models</summary>
  <div class="ev-form"><div>
  <label for="ev-prompt">Shared brief</label>
  <textarea rows="3" maxlength="1200" id="ev-prompt" placeholder="${suggested()}"></textarea>
  <div class="row wrap"><button id="ev-use" class="soft">Use suggestion</button><button id="ev-next" class="plain">Another idea ↻</button></div>
  <div class="ev-settings"><label>Seed<input type="number" min="1" max="2147483647" step="1" id="ev-seed" value="${seed()}"></label>
   <label>Strength · <output>${amount(a)}%</output><input id="ev-strength" type="range" min="10" max="100" step="5" value="${amount(a)}"></label></div>
  </div><div><small>Paid comparison · fal</small>
   <p>Two 960 × 960 images with the same seed and strength. Only the typed brief and model links go through INNERWORLDS to fal with your key. No Atlas cues are added. Your key is never saved.</p>
   ${priceLink}${keyField}
   <button class="primary" id="ev-run">Generate pair · est. $0.07</button>
   <button class="soft" id="ev-retry" hidden>Retry B only · est. $0.035</button>
  </div></div></details>`:`<p class="ev-info">Try the example studies or load two images from your device for free. To generate a matched pair, <a href="#model">prepare a replacement FLUX model</a> and return before switching.</p>`}
  <div role="status" id="ev-message"></div>
  <div class="row between wrap ev-tools"><small id="ev-source"></small><div class="row wrap">
   <button id="ev-files" class="soft">Compare files</button>
   <input type="file" hidden multiple id="ev-input" accept="image/jpeg,image/png,image/webp">
   <button id="ev-split" class="soft" aria-pressed="false">Split view</button>
  </div></div>
  <div id="ev-images"></div>
  <p id="ev-caption"></p>
  <p class="ev-hint">Images clear when you leave. Save any generated images you want to keep.</p>
  <div class="ev-bottom"><div><h2>What feels like you?</h2>
   <p>Choose A or B for each quality. Select again to clear. These are estimates from the visible images. Scores run from 0 to 100.</p>
   <div id="ev-traits"></div></div>
   <aside><small>Direction for future prompts</small>
    <p id="ev-draft" aria-live="polite"></p>
    <p>Saving replaces your previous selections. Only these traits, color values and A/B choices sync with a linked Atlas. The model itself stays unchanged.</p>
    <label class="ev-check"><input type="checkbox" id="ev-enable" ${blocked()?'disabled':''}> Use these choices and enable Atlas guidance on this device</label>
    <button class="primary" id="ev-save">Save to Atlas</button>
    <div id="ev-saved"></div>
    <div id="ev-feedback" role="status"></div>
    <a href="#studio">Open Studio →</a><a href="#model">Review or switch models →</a>
   </aside></div>`;

 function saved(){
  const text=describeChoices(a.evolution);
  $('#ev-saved').innerHTML=text?`<hr><small>${a.useEvolution&&a.enabled&&!blocked()?'Active on this device':'Saved · Paused'}</small><p>${text}</p>
   <div class="row wrap"><button class="soft" id="ev-toggle" ${blocked()&&!a.useEvolution?'disabled':''}>${a.useEvolution?'Pause choices':'Enable with Atlas'}</button>
   <button class="plain" id="ev-forget">Forget choices</button></div>`:'';
  if(blocked())$('#ev-saved').insertAdjacentHTML('beforeend','<p>Atlas personalization is paused in Prompt Variations.</p>');
 }
 function draft(){
  const text=describeChoices(choices);
  $('#ev-draft').textContent=text||'Select the qualities you want to carry forward.';
  $('#ev-save').disabled=!text||busy;
  for(const b of view.querySelectorAll('[data-axis]')){
   b.setAttribute('aria-pressed',String(choices[+b.dataset.axis]?.side===b.dataset.side));
  }
 }
 function gallery(){
  const split=$('#ev-split').getAttribute('aria-pressed')==='true'&&panels.length===2;
  const img=(p,i)=>`<img src="${p.src}" alt="${letters[i]} · ${p.alt}">`;
  $('#ev-images').innerHTML=`<div class="ev-pair ${split?'ev-overlay':''}">
   ${panels.map((p,i)=>`<figure>${img(p,i)}
    <figcaption><small>${letters[i]}</small> ${p.title}
     ${p.generated?`<a download="INNERWORLDS-${letters[i]}-${p.seed}.jpg" href="${p.src}">Save ${letters[i]} ↓</a>`:''}</figcaption></figure>`).join('')}
   ${split?`<div class="ev-wipe">${panels.map(img).join('')}<i></i></div>
    <label>Reveal A from the left<input id="ev-slide" type="range" min="0" max="100" value="50"></label>`:''}
  </div>`;
  $('#ev-caption').textContent=caption;
 }
 function show(items,source,detail=''){
  panels=items;caption=detail;choices=traits.map(()=>null);
  $('#ev-source').textContent=source;
  $('#ev-feedback').textContent='';
  $('#ev-enable').checked=false;
  $('#ev-split').setAttribute('aria-pressed','false');
  gallery();
  $('#ev-traits').innerHTML=panels.length!==2?'':traits.map(([name],i)=>`<div class="ev-row" role="group" aria-label="${name}">
   <strong>${name}</strong>${panels.map((p,j)=>{
    const t=p.traits[i];
    return `<button data-axis="${i}" data-side="${letters[j]}" aria-pressed="false"><span><b>${letters[j]}</b> ${traits[i][t.band]}</span>
     ${t.colors?swatches(t.colors):`<span class="ev-bar" aria-hidden="true"><i style="width:${t.score}%"></i></span><span class="ev-score">${t.score}</span>`}</button>`;
   }).join('')}</div>`).join('');
  draft();
 }
 function syncButtons(){
  for(const t of view.querySelectorAll('input,button,textarea'))t.disabled=busy;
  $('#ev-enable').disabled=busy||blocked();
  $('#ev-split').disabled=busy||panels.length!==2;
  if($('#ev-run')){
   $('#ev-run').disabled=busy||stale;
   $('#ev-retry').hidden=!pending||stale;
  }
  if($('#ev-toggle'))$('#ev-toggle').disabled=busy||blocked()&&!a.useEvolution;
  draft();
 }
 async function task(fn){
  if(busy||!here())return;
  busy=true;syncButtons();
  try{await fn()}catch(e){message(e.message)}
  finally{busy=false;if(here())syncButtons()}
 }
 function check(){
  if(!valid()||stale||manager.busy||manager.conflict)throw Error('Check your synced models and reopen this page before generating.');
 }
 async function run(retry){
  check();
  const key=$('.fal-key').value.trim();
  if(!/^[\w-]+:[\w.-]+$/.test(key))throw Error('Enter your fal key for this comparison.');
  const requests=retry?pending:comparisonRequest(pair,$('#ev-prompt').value,+$('#ev-strength').value,+$('#ev-seed').value);
  const {prompt,strength,seed}=requests[0];
  const label=`${prompt} · Seed ${seed} · ${strength}% strength · 960 × 960`;
  if(!confirm((retry?'Pay fal for B only (estimated $0.035)? Check fal history first to avoid a duplicate charge. This uses the original brief and settings.':'Send this brief for two paid fal generations (estimated $0.07 total)? This replaces the previews. Save any images you want first.')+'\n\n'+label))return;
  $('.fal-key').value='';
  let left=retry?panels[0]:null;
  for(let i=retry?1:0;i<2;i++){
   check();
   message('Generating '+letters[i]+' of A / B…');
   const result=await fal(key,requests[i]);
   if(!here())return;
   if(!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(result.image))throw Error('Check the returned image in fal before retrying.');
   const p={...await study(result.image,i?'Replacement':'Current','FLUX '+(i?'replacement':'original')+' study'),generated:true,seed};
   if(!here())return;
   if(i===0){
    left=p;pending=requests;
    show([left],'FLUX · A only',label);
   }else{
    pending=null;
    show([left,p],'FLUX · Matched comparison',label);
   }
  }
  message(stale?'Models changed. These images are from the earlier pair.':'Comparison ready. No model settings changed.');
  $('#ev-source').scrollIntoView({block:'start'});
 }


 async function persist(action){
  const feedback=$('#ev-feedback');
  if(manager.busy||manager.conflict){feedback.textContent='Finish syncing before changing these choices.';return}
  const before={evolution:a.evolution,useEvolution:a.useEvolution,enabled:a.enabled};
  if(action==='ev-save'){
   const selection=cleanChoices(choices);if(!selection)return;
   a.evolution=selection;
   a.useEvolution=!blocked()&&$('#ev-enable').checked;
  }else if(action==='ev-toggle'){
   a.useEvolution=!a.useEvolution&&!blocked();
  }else{
   if(!confirm('Forget these choices on this device and across your linked Atlas?'))return;
   delete a.evolution;a.useEvolution=false;
  }
  if(a.useEvolution)a.enabled=true;
  else if(!a.useCollections&&!a.visual?.length&&!a.keys?.length&&!a.useModel&&!data.language?.some(r=>r.use))a.enabled=false;
  const after=a.evolution;
  const ok=await save();
  if(!ok&&a.evolution===after)Object.assign(a,before);
  if(!here())return;
  saved();
  feedback.textContent=!ok?'Could not save. Check browser storage.':action==='ev-forget'?'Choices forgotten.':'Atlas updated.';
 }
 view.refreshEvolution=()=>{
  if(!valid()){
   stale=true;
   if($('.fal-key'))$('.fal-key').value='';
   message('Models changed on another device. Reopen Model Evolution Studio to compare the latest pair.');
  }
  saved();syncButtons();
 };
 view.oninput=e=>{
  if(e.target.id==='ev-slide')$('.ev-wipe').style.setProperty('--reveal',e.target.value+'%');
  if(e.target.id==='ev-strength')$('output').textContent=e.target.value+'%';
 };
 view.onchange=e=>{
  if(e.target.id!=='ev-input')return;
  const files=Array.from(e.target.files);e.target.value='';
  if(files.length!==2)return message('Choose two image files together.');
  task(async()=>{
   const items=await Promise.all(files.map(async(f,i)=>study(await readImage(f,1536),'Local image '+(i+1),'Selected local image '+(i+1))));
   if(!here())return;
   pending=null;show(items,'On this device · Your files');message('No images were uploaded.');
  });
 };
 view.onclick=e=>{
  const b=e.target.closest('button');if(!b||busy)return;
  const id=b.id;
  if(b.hasAttribute('data-axis')){
   const i=+b.dataset.axis,side=b.dataset.side;
   choices[i]=choices[i]?.side===side?null:{...panels[letters.indexOf(side)].traits[i],side};
   $('#ev-feedback').textContent='';draft();
  }else if(id==='ev-split'){
   b.setAttribute('aria-pressed',String(b.getAttribute('aria-pressed')!=='true'));gallery();
  }else if(id==='ev-files')$('#ev-input').click();
  else if(id==='ev-use'){$('#ev-prompt').value=suggested();$('#ev-prompt').focus()}
  else if(id==='ev-next'){
   idea=(idea+1)%samples.length;
   $('#ev-prompt').placeholder=suggested();
   if($('#ev-prompt').value)message('Suggested brief · '+suggested());
  }else if(id==='ev-run'||id==='ev-retry')task(()=>run(id==='ev-retry'));
  else if(['ev-save','ev-toggle','ev-forget'].includes(id))task(()=>persist(id));
 };
 saved();
 task(async()=>{
  const items=await Promise.all(examples.map(p=>study(p.image,p.title,p.desc)));
  if(here())show(items,'Example studies · Free','Two collection examples for practice. These images were chosen to explore contrasting palettes.');
 });
}

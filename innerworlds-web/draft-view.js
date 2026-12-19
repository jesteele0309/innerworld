import {fitSurface,sampleSurface,readFrame,draftPlan,develop,looks} from './draft-model.js';
import {photo} from './engine.js';
import {checkBrief} from './living.js';

export const draftEntry=`<div class="gd-entry">
 <button type="button" id="gd-start" class="primary" disabled>Explore 3 drafts →</button>
 <p>Free · On this device. A small neural model learns texture from the displayed image for this session. It varies the surface, color and light of what’s here.</p>
 <details><summary>How words guide drafts</summary><p>Try “warm linen, light from the left” or “cool silk, light from the right”. These cues steer the treatment. Other words stay in your brief. To change the subject, open a different image.</p></details>
</div>`;

export function draftRoom({q,tab,live,run,commit,readArea,s,src,demo,field,settings,context,layout,esc,compareMode}){
 const panel=q('#gd-panel'),main=q('#lc-art'),start=q('#gd-start');
 let batch,choice=[0,0,0],strength=72,seed=1,material=-1;
 const select=(label,i)=>`<label>${label}<select data-part="${i}">${looks.map((name,k)=>`<option value="${k}">${'ABC'[k]} · ${name}</option>`).join('')}<option value="3">No added treatment</option></select></label>`;
 panel.innerHTML=`<div class="gd-title"><h2>Drafts</h2><button id="gd-back">← Brief</button></div>
 <p id="gd-note"></p>
 <div class="gd-list" role="group" aria-label="Select a draft">${looks.map((name,i)=>`<button data-draft="${i}"><canvas aria-hidden="true"></canvas><span>${'ABC'[i]} · ${name}</span></button>`).join('')}</div>
 <div class="gd-adjust"><label for="gd-power">Treatment</label><input type="range" id="gd-power" min="1" max="100" value="72"><input aria-label="Treatment percentage" type="number" id="gd-number" value="72" min="1" max="100"></div>
 <details class="gd-blend"><summary>Combine details from A, B and C</summary>
  ${['Color','Lighting','Surface'].map(select).join('')}
  ${s.refs.length?`<label>Learn surface from<select id="gd-source"><option value="-1">Current image</option>${s.refs.map((r,i)=>`<option value="${i}">Reference ${i+1} · ${esc(r.role)}</option>`).join('')}</select></label>`:''}
  <button class="soft" id="gd-resample">Resample texture</button>
 </details>
 <div class="gd-context"></div>
 <div class="lc-row gd-tools"><button id="gd-protect">Protect details</button><button id="gd-mix">Mix influences</button><button id="gd-compare">Compare</button></div>
 <button id="gd-review" class="primary">Review full size →</button>
 <div id="gd-check" hidden>
  <p id="gd-size"></p>
  <label><input type="checkbox" id="gd-confirm"> I checked the composition and protected details.</label>
  <button class="primary" id="gd-finish" disabled>Keep final as a new version</button>
  <p>The original stays available. Save to Folio to collect the project.</p>
 </div>
 <p id="gd-status" role="status"></p>`;
 const tiles=[...panel.querySelectorAll('[data-draft]')],parts=[...panel.querySelectorAll('[data-part]')];
 const note=text=>{q('#gd-status').textContent=text};
 const fingerprint=()=>JSON.stringify([s[field],s.keep,s.standard,settings,readArea(),s.refs.map(r=>r.role),context().colors]);
 function clear(){
  batch=null;
  q('#gd-check').hidden=true;q('#gd-confirm').checked=false;q('#gd-finish').disabled=true;
  q('#gd-review').hidden=false;
 }
 function current(){
  return live()&&batch&&!panel.hidden&&batch.key===fingerprint()&&batch.source===context().image;
 }
 function render(target,frame,plan){
  const {width:w,height:h,data}=frame;
  const result=develop(data,w,h,plan,batch.colors,batch.surfaces[plan.texture],batch.area);
  target.width=w;target.height=h;
  target.getContext('2d').putImageData(new ImageData(result.pixels,w,h),0,0);
  return result.preserved;
 }
 function draw(full=false){
  if(!current())throw Error('The study changed. Reopen Drafts from Direct.');
  batch.final=null;note('');
  q('#gd-confirm').checked=false;q('#gd-finish').disabled=true;q('#gd-check').hidden=true;q('#gd-review').hidden=false;
  const plan=draftPlan(settings,s[field],choice,strength);
  const label=choice.map(x=>'ABC'[x]||'–').join(' · ');
  const frame=full?readFrame(batch.source,settings.frame):batch.small;
  const preserved=render(main,frame,plan);
  layout();
  q('#lc-meta').textContent=(full?'Full size':'Draft')+' · '+label+' · '+main.width+' × '+main.height;
  q('#gd-note').textContent='Color, light, surface · '+label+' · On device';
  parts.forEach((p,i)=>p.value=choice[i]);
  tiles.forEach((b,i)=>b.setAttribute('aria-pressed',String(choice.every(j=>i===j))));
  q('#gd-review').disabled=choice.every(n=>n===3);
  q('#gd-resample').disabled=choice[2]===3;
  if(q('#gd-review').disabled)note('Choose at least one treatment to review.');
  if(full){
   const image=main.toDataURL('image/png');
   if(!image.startsWith('data:image/png;base64,'))throw Error('Unable to prepare the final. Your original is unchanged.');
   batch.final={src,image,area:batch.area,preserved,colors:batch.colors,settings:plan.settings,demo,
    label:'Final · '+label+' · '+strength+'%',draft:{method:'surface-v1',parts:[...choice],strength,seed,material}};
   q('#gd-review').hidden=true;q('#gd-check').hidden=false;
   q('#gd-size').textContent=main.width+' × '+main.height+' px · PNG · '+(preserved?preserved.toLocaleString()+' protected pixels retained':'No marked pixel locks');
   note('Full-size result ready. Inspect with Zoom or Compare before keeping.');
  }
 }
 function safely(fn){
  try{fn()}catch(e){clear();note(e.message);q('#gd-review').disabled=true}
 }
 function samples(){
  batch.surfaces=tiles.map((b,i)=>{
   const {data,width,height}=batch.small;
   return sampleSurface(batch.model,data,width,height,seed*37+i);
  });
  thumbnails();draw();
 }
 function thumbnails(){
  tiles.forEach((b,i)=>render(b.querySelector('canvas'),batch.thumb,draftPlan(settings,s[field],[i,i,i],strength)));
 }
 async function build(){
  clear();note('');
  const {image,colors,recipe,pending}=context();
  if(pending){tab('mix');return}
  if(!image)throw Error('Wait for the artwork to load.');
  const area=readArea();
  const conflicts=checkBrief({words:s[field]||'Study',keep:s.keep,refs:s.refs,area,frame:settings.frame})
   .filter(x=>!x.startsWith('Add a subject'));
  if(conflicts.length){q('#lc-check').textContent=conflicts.join(' ');throw Error(conflicts.join(' '))}
  const key=fingerprint(),small=readFrame(image,settings.frame,512);
  const sample=material<0?small:readFrame(await photo(s.refs[material].image),'original',512);
  if(!live()||key!==fingerprint())return;
  const model=fitSurface(sample.data,sample.width,sample.height);
  batch={key,source:image,small,thumb:readFrame(image,settings.frame,180),model,area,colors:[...colors]};
  q('.gd-context').textContent=[recipe?'Palette · '+recipe:'',s.keep?'Protected details · '+s.keep:'',
   area?area.boxes.length+(area.boxes.length===1?' marked area · ':' marked areas · ')+(area.mode==='inside'?'edit inside only':'preserve inside'):'Only marked areas lock pixels.'].filter(Boolean).join(' · ');
  q('#gd-review').disabled=false;
  tab('drafts');compareMode(false);safely(samples);
 }
 start.onclick=()=>run(build).then(()=>{
  if(current()){(tiles[choice[0]]||q('#gd-back')).focus({preventScroll:true});panel.scrollIntoView({block:'nearest'})}
 });
 const exit=k=>{clear();compareMode(false);tab(k)};
 q('#gd-back').onclick=()=>exit('direct');
 q('#gd-protect').onclick=()=>exit('protect');
 q('#gd-mix').onclick=()=>exit('mix');
 q('#gd-compare').onclick=()=>compareMode(q('#lc-old').hidden);
 tiles.forEach((b,i)=>b.onclick=()=>safely(()=>{choice=[i,i,i];draw()}));
 parts.forEach((p,i)=>p.onchange=()=>safely(()=>{choice[i]=Number(p.value);draw()}));
 const adjust=n=>safely(()=>{
  strength=Math.min(100,Math.max(1,Math.round(n)||1));
  q('#gd-power').value=q('#gd-number').value=strength;thumbnails();draw();
 });
 q('#gd-power').oninput=e=>adjust(+e.target.value);
 q('#gd-number').onchange=e=>adjust(+e.target.value);
 q('#gd-resample').onclick=()=>safely(()=>{seed++;samples()});
 if(q('#gd-source'))q('#gd-source').onchange=e=>run(async()=>{
  material=Number(e.target.value);
  try{await build()}catch(error){exit('direct');throw error}
 });
 q('#gd-review').onclick=()=>safely(()=>draw(true));
 q('#gd-confirm').onchange=e=>q('#gd-finish').disabled=!e.target.checked;
 q('#gd-finish').onclick=()=>run(async()=>{
  if(!current()||!batch.final||!q('#gd-confirm').checked)throw Error('Review the current draft before keeping.');
  const result=batch.final;batch.final=null;
  await commit(result);
 });
 return clear;
}

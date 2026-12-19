import {art,photo,resize} from './engine.js';
import {lenses,lensKeys,studyImage,differences,directionPlan} from './director.js';
import {areaEditor} from './director-area.js';
import {finishes,finishImage,restorePixels} from './regions.js';
import {studioRequest,limitMessage} from './membership.js';
import {buildPrompt} from './atelier-state.js';
import {proposal,directions} from './journey.js';

export function directorView({root,data,day,esc,signal,valid,request,apply,commit}){
 const s=data.s,v=s.versions.find(item=>item.id===s.active);
 const previous=v&&s.versions.find(item=>item.id===v.parent);
 const sources=[
  ...(v?[{label:'Canvas · V'+(s.versions.indexOf(v)+1),image:v.image}]:[]),
  ...s.refs.map((r,i)=>({label:'Reference '+(i+1),image:r.image})),
  ...(previous?[{label:'Before · V'+(s.versions.indexOf(previous)+1),image:previous.image}]:[])
 ];
 const demo=!sources.length;
 if(demo)sources.push({label:'Example · Ivory Horse',image:art[0].image});
 const page=document.createElement('section');
 page.className='dna adr';root.replaceChildren(page);
 const q=selector=>page.querySelector(selector);
 const live=()=>!signal.aborted&&page.isConnected&&valid();
 const picks={},stats=new Map(),reviews=new Map();
 let at=0,round=0,token=0,local=null,preview=null,loading=false,job;
 const original=v?s.change:s.draft;
 const action=v?'edit':'generate';
 page.innerHTML=`<div class="dna-title"><a href="#studio">← Studio</a><a href="#calibration">Your standard →</a><a href="#atlas">Artistic DNA Atlas →</a></div>
  <div class="adr-heading"><div><small>${v?'Refine a version':'Build a brief'}</small><h1>Art Director</h1></div>
  <p>Choose what to carry forward from each image. Review your direction in Studio before generating. Leaving this page discards unapplied changes.</p></div>
  <div class="adr-layout">
   <div class="adr-left">
    <div class="adr-line adr-sources" role="group" aria-label="Study an image">
     ${sources.map((x,i)=>`<button data-source-index="${i}"><img src="${esc(x.image)}" alt="">${esc(x.label)}</button>`).join('')}
    </div>
    <figure class="adr-mount"><div><img id="adr-picture" alt=""><div class="adr-layer" aria-hidden="true"></div></div></figure>
    <div class="adr-line adr-caption"><span id="adr-label"></span><span class="adr-swatches"></span></div>
    ${demo?`<p>Try the example, or bring your own images into Studio.</p>
     <div class="adr-line"><button data-act="edit:0" class="soft">Edit the horse in Studio</button>
     <button data-act="upload" class="soft">Add references</button><button data-act="import" class="soft">Open an artwork</button></div>`:''}
    ${v?`<div id="adr-area"></div>
     <details id="adr-local"><summary>Try a local adjustment · Free</summary>
      <p>Mark areas above, then preview a change on this device. Saving creates a new version and returns you to Studio.</p>
      <div class="adr-line"><select aria-label="Local adjustment" id="adr-finish">${Object.entries(finishes).map(([k,n])=>`<option value="${k}">${n}</option>`).join('')}</select>
      <button class="soft" id="adr-preview">Preview adjustment</button></div>
      <div id="adr-result" hidden><img alt="Adjusted canvas preview"><p></p>
       <button class="primary" id="adr-version">Save as new version</button></div>
      <p role="status" id="adr-local-status"></p>
     </details>`:''}
   </div>
   <div class="adr-right">
    <div class="adr-line"><h2>Take a closer look</h2><small id="adr-origin"></small></div>
    <p id="adr-compare"></p>
    <div id="adr-rows"></div>
    <div id="adr-critique"></div>
    <details id="adr-ai"><summary>Ask for an AI critique · 1 credit</summary>
     <label>What should the viewer notice or feel?<textarea maxlength="600" rows="2" id="adr-aim" placeholder="Strength held in reserve, with the eye as the focal point."></textarea></label>
     <label id="adr-second-label">Compare with<select id="adr-second"></select></label>
     <p>Shares the displayed image, any selected comparison, this question and the protected text below. Images are resized. Journal and account details stay out.</p>
     <button class="soft" id="adr-request">Send for critique · 1 credit</button>
     <button class="soft" id="adr-return" hidden>Return to local reading</button>
     <p id="adr-status" role="status"></p>
    </details>
    <h2>Direct the next version</h2>
    <p>Pick one source per quality. Only checked directions enter your brief. You can edit each one.</p>
    <div id="adr-picks"></div>
    <label>${v?'What should change?':'What are you making?'}<textarea id="adr-words" rows="3" maxlength="${v?800:1650}"></textarea></label>
    <div class="adr-line" id="adr-ideas"><button class="soft" id="adr-use">Use suggestion</button><button class="soft" id="adr-next">Another idea ↻</button></div>
    <label>Keep intact<textarea rows="2" id="adr-keep" maxlength="800" placeholder="The angle of the head, the gaze and the brushwork…"></textarea></label>
    <details><summary>Existing art direction and prompt preview</summary>
     <label>Existing direction<textarea rows="4" id="adr-direction" maxlength="3200"></textarea></label>
     <pre id="adr-prompt"></pre></details>
    <p id="adr-error" role="alert"></p>
    <button id="adr-apply" class="primary">Review in Studio →</button>
    <p>Restore draft in Studio undoes this handoff. Image generation is a separate action.</p>
   </div>
  </div>`;
 const words=q('#adr-words'),keep=q('#adr-keep'),direction=q('#adr-direction'),second=q('#adr-second');
 words.value=original||'';keep.value=s.keep||'';direction.value=s.direction||'';
 function idea(){
  const plan=proposal(data,day,round%3,Math.floor(round/3));
  const horse=[
   'Turn the head slightly into warm light. Model the cheek in four broad value planes and keep the eye crisp against a softer jaw.',
   'Exchange the warm ground for a wash of indigo. Let one copper highlight catch in the mane and keep the shadow side quiet.',
   'Frame an abstract close-up. Let the tips of the ears leave the frame and break the contour where the mane meets the ground.'
  ];
  words.placeholder=demo?art[0].desc+'. '+horse[round%3]:plan.idea;
  q('#adr-ideas').hidden=!!words.value;
  q('#adr-use').textContent='Use suggestion · '+directions[round%3];
 }
 const dirty=()=>{page.dataset.editing='true'};
 const invalidate=()=>{preview=null;if(v){q('#adr-result').hidden=true;q('#adr-local-status').textContent=''}};
 const readArea=v?areaEditor(page,v.area,()=>{dirty();invalidate();update()}):()=>null;
 function plan(){
  return directionPlan({direction:direction.value,picks,keep:keep.value,words:words.value,editing:!!v,area:readArea()});
 }
 function update(){
  try{
   const next=plan();
   q('#adr-prompt').textContent=buildPrompt({...request(action),direction:next.direction,keep:next.keep,area:next.area,
    [v?'change':'intent']:next.words});
   q('#adr-error').textContent='';q('#adr-apply').disabled=!!job||loading;
  }catch(e){
   q('#adr-prompt').textContent='';q('#adr-error').textContent=e.message;q('#adr-apply').disabled=true;
  }
 }
 function refreshPicks(){
  q('#adr-picks').innerHTML=lensKeys.filter(k=>picks[k]).map(k=>`<div class="adr-choice">
   <div class="adr-line"><label for="adr-${k}">${lenses[k]} · ${esc(picks[k].label)}</label><button data-remove-pick="${k}">Remove</button></div>
   <textarea rows="2" id="adr-${k}" data-edit-pick="${k}" maxlength="240">${esc(picks[k].text)}</textarea></div>`).join('');
  update();
 }
 function showStudy(){
  if(!local)return;
  const ai=reviews.get(at),review=ai||local;
  q('#adr-origin').textContent=ai?'AI reading'+ai.context:'On device · 64 × 64 sample';
  q('#adr-return').hidden=!ai;
  q('#adr-rows').innerHTML=lensKeys.map(k=>{
   const [see,tryIt]=review.rows[k],entry=picks[k];
   const chosen=entry?.index===at&&entry.ai===!!ai;
   return `<button data-lens="${k}" aria-pressed="${chosen}">
    <span class="adr-mark" aria-hidden="true">${chosen?'✓':entry?'↔':'+'}</span>
    <span><b>${lenses[k]}</b> ${esc(see)}<span>${esc(tryIt)}</span>
    ${entry&&!chosen?`<small>Replace ${esc(entry.label)} selection</small>`:''}</span></button>`;
  }).join('');
  q('#adr-critique').innerHTML=`<small>${ai?'Creative critique':'A question to test'}</small>
   <p>${esc(review.strength)}</p>${ai?`<p><b>Possible reading</b> · ${esc(review.interpretation)}</p>`:''}
   <p>${esc(review.risk)}</p><p><b>Next edit</b> · ${esc(review.revision)}</p>
   <button id="adr-revise" class="soft">Add this revision</button>`;
  q('#adr-revise').onclick=()=>{
   const next=[words.value,review.revision].filter(Boolean).join('\n');
   if(next.length>words.maxLength){q('#adr-error').textContent='Shorten your brief before adding a revision.';return}
   words.value=next;words.dispatchEvent(new Event('input',{bubbles:true}));words.focus();
  };
 }
 function getStats(i){
  if(!stats.has(i))stats.set(i,studyImage(sources[i].image));
  return stats.get(i);
 }
 async function choose(index){
  if(job)return;
  at=index;const ticket=++token,source=sources[at];
  local=null;
  for(const button of page.querySelectorAll('[data-source-index]'))button.setAttribute('aria-pressed',String(+button.dataset.sourceIndex===at));
  q('#adr-picture').src=source.image;q('#adr-picture').alt=source.label;
  q('#adr-label').textContent=source.label;
  q('#adr-rows').textContent='Reading visual relationships…';q('#adr-critique').replaceChildren();
  q('.adr-swatches').replaceChildren();q('#adr-compare').textContent='';
  q('#adr-origin').textContent='';q('#adr-status').textContent='';
  if(v)for(const el of ['#adr-area','.adr-layer','#adr-local'])q(el).hidden=at!==0;
  second.innerHTML='<option value="">No comparison</option>'+sources.map((item,i)=>i===at?'':`<option value="${i}">${esc(item.label)}</option>`).join('');
  q('#adr-second-label').hidden=sources.length===1;q('#adr-request').disabled=true;
  try{
   const current=await getStats(at);
   if(ticket!==token||!live())return;
   local=current;showStudy();q('#adr-request').disabled=false;
   q('.adr-swatches').innerHTML=local.palette.filter(c=>/^#[a-f0-9]{6}$/i.test(c)).map(c=>`<i title="${c}" style="background:${c}"></i>`).join('');
   if(previous&&at===0){
    const before=await getStats(sources.length-1);
    if(ticket===token&&live())q('#adr-compare').textContent='Since the previous version · '+differences(current,before);
   }
  }catch{if(ticket===token&&live())q('#adr-compare').textContent='This image could not be measured.'}
 }
 page.oninput=e=>{
  dirty();
  if(e.target===words)q('#adr-ideas').hidden=!!words.value;
  if(e.target.dataset.editPick)picks[e.target.dataset.editPick].text=e.target.value;
  update();
 };
 q('.adr-sources').onclick=e=>{const b=e.target.closest('[data-source-index]');if(b)choose(+b.dataset.sourceIndex)};
 q('#adr-rows').onclick=e=>{
  const b=e.target.closest('[data-lens]');if(!b||!local)return;
  const key=b.dataset.lens,ai=reviews.get(at);
  if(b.getAttribute('aria-pressed')==='true')delete picks[key];
  else picks[key]={index:at,label:sources[at].label,ai:!!ai,text:(ai||local).rows[key][1]};
  dirty();refreshPicks();showStudy();q('[data-lens="'+key+'"]').focus({preventScroll:true});
 };
 q('#adr-picks').onclick=e=>{
  const k=e.target.dataset.removePick;
  if(k){delete picks[k];refreshPicks();showStudy()}
 };
 q('#adr-use').onclick=()=>{words.value=words.placeholder;words.dispatchEvent(new Event('input',{bubbles:true}));words.focus()};
 q('#adr-next').onclick=()=>{round++;idea()};
 q('#adr-return').onclick=()=>{reviews.delete(at);showStudy();q('#adr-status').textContent='Local reading restored. Your selected qualities are unchanged.'};
 q('#adr-request').onclick=async()=>{
  if(!live()||job||!local)return;
  const ids=second.value===''?[at]:[at,+second.value];
  const aim=q('#adr-aim').value,protect=keep.value;
  const status=q('#adr-status'),controller=job=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),105000);
  status.textContent='Reading your selection…';dirty();
  const controls=page.querySelectorAll('[data-source-index],#adr-request,#adr-second,#adr-aim,#adr-keep,#adr-return,#adr-preview,#adr-version');
  controls.forEach(el=>el.disabled=true);update();
  try{
   const refs=await Promise.all(ids.map(async i=>({image:await resize(sources[i].image,1120,490000)})));
   if(!live()||controller.signal.aborted)return;
   const response=await studioRequest('/api/paint',{method:'POST',headers:{'Content-Type':'application/json'},signal:controller.signal,
    body:JSON.stringify({action:'analyze',purpose:'director',consent:true,imageConsent:true,refs,aim,protect})});
   if(!response.ok)throw Error(limitMessage(response)||'No critique returned. Your local reading and choices are still here.');
   const result=await response.json();
   if(!live())return;
   if(!lensKeys.every(k=>Array.isArray(result.rows?.[k])&&result.rows[k].length===2))throw Error('Incomplete reading. Your choices are unchanged.');
   reviews.set(at,{...result,context:ids.length>1?' · Compared with '+sources[ids[1]].label:''});showStudy();
   status.textContent='Critique ready. Review it above. Your earlier selections are unchanged.';
   q('#adr-rows').scrollIntoView({block:'start'});
  }catch(e){if(live())status.textContent=controller.signal.aborted?'Request stopped. Check credits before retrying.':e.message}
  finally{clearTimeout(timeout);job=null;controls.forEach(el=>el.disabled=false);update()}
 };
 signal.addEventListener('abort',()=>job?.abort(),{once:true});
 q('#adr-apply').onclick=async()=>{
  if(!live()||loading||job)return;
  try{page.inert=true;await apply(plan(),Object.values(picks).map(p=>p.text.trim()))}
  catch(e){q('#adr-error').textContent=e.message}finally{page.inert=false}
 };
 if(v){
  const status=q('#adr-local-status'),finish=q('#adr-finish');
  finish.onchange=invalidate;
  q('#adr-preview').onclick=async()=>{
   if(job||loading||!live())return;
   invalidate();loading=true;update();q('#adr-preview').disabled=true;
   try{
    const area=readArea(),kind=finish.value;
    if(!area)throw Error('Mark at least one area to protect or edit.');
    const im=await photo(v.image);
    const result=await restorePixels(im,finishImage(im,kind),area);
    if(!live()||kind!==finish.value||JSON.stringify(area)!==JSON.stringify(readArea()))return;
    preview={...result,area,label:finishes[kind]};
    q('#adr-result img').src=result.image;
    q('#adr-result p').textContent=result.preserved.toLocaleString()+' pixels protected. Check edges before saving.';
    q('#adr-result').hidden=false;
   }catch(e){status.textContent=e.message}
   finally{loading=false;q('#adr-preview').disabled=false;update()}
  };
  q('#adr-version').onclick=async()=>{
   if(!live()||!preview||job||loading)return;
   try{page.inert=true;await commit(preview,plan())}catch(e){status.textContent=e.message}finally{page.inert=false}
  };
 }
 idea();choose(0);update();
}

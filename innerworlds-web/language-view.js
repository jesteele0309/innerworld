import {limits,names,lenses,record,history,evolution,eligible,synthesis} from './language.js';
import {parseReading} from './language-ai.js';
import {art,readImage,resize} from './engine.js';
import {studioRequest,limitMessage} from './membership.js';
import {atlasDirection} from './atlas.js';

const hints={motif:'A copper feather',meaning:'The freedom to start again',technique:'Dry brush over raw linen',intent:'Quiet anticipation',expression:'Let a single warm edge appear inside a cool shadow.'};
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function languageView({root,data,save,apply}){
 const works=[];
 for(const p of [data.s,...data.projects]){
  const v=p.versions.find(v=>v.id===p.active);
  if(!v?.image||works.some(w=>w.id===p.id))continue;
  works.push({id:p.id,title:p.title||'Untitled work',image:v.image});
 }
 const fresh=()=>({id:crypto.randomUUID(),title:''});
 let source=works[0]||fresh(),job=null,busy=false,dirty=false;
 function draw(message=''){
  dirty=false;
  const rows=history(data,true),active=history(data),current=rows.find(r=>r.id===source.id);
  const overview=evolution(active),live=synthesis(data),blocked=!eligible(data);
  const field=k=>`<div class="ml-field"><label for="ml-${k}">${names[k]}</label>
   <input id="ml-${k}" name="${k}" maxlength="${limits[k]}" autocomplete="off" placeholder="${hints[k]}" value="${esc(current?.[k])}">
   <div data-hint="${k}"></div></div>`;
  root.innerHTML=`<section class="ml">
   <div class="row between wrap"><a href="#atlas">← Artistic DNA Atlas</a><a href="#studio">Back to Studio →</a></div>
   <h1>My visual language</h1>
   <p>What gives an image its meaning for you? Start with one detail. Add more when you’re ready.</p>
   <div class="ml-layout">
    <section>
     <div class="ml-image"><img alt="${source.image?esc(source.title):'Example study of an ivory horse'}" src="${esc(source.image||art[0].image)}">
     <small>${source.image?esc(source.title||'Selected image'):current?'Image unavailable · example only':'Example · In the Blood'}</small></div>
     <div class="row wrap ml-tools">
      <button id="ml-upload" class="soft">Choose image</button><input type="file" id="ml-file" accept="image/jpeg,image/png,image/webp,image/avif" hidden>
      <button class="soft" id="ml-new">New reading</button>
     </div>
     ${works.length?`<label for="ml-work">Canvas &amp; Folio</label><select id="ml-work"><option value="">Choose a work</option>${works.map((w,i)=>`<option value="${i}" ${w.id===source.id?'selected':''}>${esc(w.title)}</option>`).join('')}</select>`:''}
     <div class="ml-ai">
      <h2>A second look</h2>
      <p>${source.image?'Ask the Companion for two possible meanings grounded in one visible detail. Only this resized image goes to AI.':'Choose an image for an AI reading or use the form on its own. The example is for inspiration.'}</p>
      <button id="ml-read" class="soft" ${source.image?'':'disabled'}>Read image · 1 credit</button>
      <button id="ml-stop" class="soft" hidden>Stop</button>
      <p role="status" id="ml-message"></p>
     </div>
    </section>
    <form id="ml-form">
     <small>In your own words</small>
     <label for="ml-title">Study name</label>
     <input id="ml-title" maxlength="80" name="title" value="${esc(current?.title||source.title)}" placeholder="Untitled study">
     ${Object.keys(limits).map(field).join('')}
     <label for="ml-lens">What would you like to explore next?</label>
     <select id="ml-lens" name="lens"><option value="">Choose a focus</option>${Object.entries(lenses).map(([k,l])=>`<option value="${k}" ${current?.lens===k?'selected':''}>${l.label}</option>`).join('')}</select>
     <div data-hint="lens"></div>
     <label class="ml-use"><input id="ml-use" type="checkbox" ${current?.use?'checked':''}>
      <span>Use these details in my Atlas, discovery and AI requests</span></label>
     <p class="hint">${blocked?'Personalization is paused in Prompt Variations.':!data.atlas?.enabled?'Atlas guidance is paused. Turn it on in the Atlas to use saved details.':'Your brief and protected details take priority.'}
     Readings are saved separately from the artwork. Studio sync includes saved text. Images chosen here are temporary.</p>
     <div class="row wrap"><button type="submit" class="primary">${current?'Update reading':'Save reading'}</button>
      ${current?'<button type="button" class="soft" id="ml-forget">Forget reading</button>':''}</div>
     ${current?.use&&!live&&!blocked?'<a href="#atlas" class="ml-entry">Turn on guidance in Atlas →</a>':''}
     <p id="ml-status" role="status">${esc(message)}</p>
    </form>
   </div>
   <section class="ml-history"><small>${active.length} enabled · ${rows.length} saved</small>
    <h2>What’s changing?</h2>
    <p>${esc(overview.story||overview.change||(overview.recurring.length?'These details recur in your enabled work.':'Add the same motif, technique or intent to two different works to see a connection.'))}</p>
    ${overview.story&&overview.change?`<p>${esc(overview.change)}</p>`:''}
    ${overview.recurring.slice(0,5).map(group=>`<details><summary>${names[group.key]} · ${esc(group.label)} · ${group.works.length} works</summary>
      <p>${group.works.map(r=>esc(r.title)).join(' · ')}</p></details>`).join('')}
    ${live?`<section class="ml-test"><small>Try one change · ${esc(live.now.title)}</small><p>${esc(live.test)}</p>
     <button id="ml-try" class="soft">Add experiment to Studio</button>
     <details><summary>What will guide AI?</summary><p>${esc(atlasDirection(data,art))}</p></details></section>`:
     active.length?'<a class="soft" href="#atlas">Review Atlas guidance →</a>':''}
    ${rows.length?`<p class="hint">Ordered by first save. Editing a reading keeps its original date. Repeated labels are counted across enabled works. The current work or a match in your brief takes priority, then the most recent enabled work.</p>`:''}
    <div class="ml-saved">${rows.map((r,i)=>`<button data-reading="${i}"><small>${esc(new Date(r.first).toLocaleDateString())} · ${r.use?'Enabled':'Saved only'}</small>
      <strong>${esc(r.title)}</strong><span>${esc([r.motif,r.meaning,r.technique,r.intent].filter(Boolean).join(' · '))}</span></button>`).join('')}</div>
   </section></section>`;
  const view=root.querySelector('.ml'),q=sel=>view.querySelector(sel),form=q('#ml-form');
  const status=text=>q('#ml-status').textContent=text;
  const note=text=>q('#ml-message').textContent=text;
  const ready=()=>!busy&&(!dirty||confirm('Leave your unsaved reading?'));
  const choose=target=>{job?.abort();source=target;draw();root.querySelector('.ml-layout').scrollIntoView({block:'start'})};
  form.oninput=()=>{dirty=true;view.dataset.editing='true';status('')};
  q('#ml-new').onclick=()=>{if(ready())choose(fresh())};
  if(q('#ml-work'))q('#ml-work').onchange=e=>{
   if(e.target.value!==''&&ready())choose(works[+e.target.value]);
   else e.target.value=works.findIndex(w=>w.id===source.id).toString();
  };
  q('#ml-upload').onclick=()=>q('#ml-file').click();
  q('#ml-file').onchange=async e=>{
   const file=e.target.files[0];e.target.value='';
   if(!file||!ready())return;
   busy=true;view.inert=true;
   try{
    const image=await readImage(file,900);
    const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(image));
    const id='file-'+Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
    if(view.isConnected)choose({id,image,title:''});
   }catch(e){note(e.message)}finally{busy=false;view.inert=false}
  };
  q('#ml-stop').onclick=()=>job?.abort();
  q('#ml-read').onclick=async()=>{
   if(job||busy||!source.image)return;
   const controller=job=new AbortController();
   view.dataset.editing='true';
   const timer=setTimeout(()=>controller.abort(),85000);
   q('#ml-read').disabled=true;q('#ml-stop').hidden=false;
   note('Looking closely…');
   try{
    const image=await resize(source.image,850,160000);
    if(!view.isConnected||controller.signal.aborted)return;
    const response=await studioRequest('/api/paint',{method:'POST',headers:{'Content-Type':'application/json'},
     cache:'no-store',redirect:'error',signal:controller.signal,
     body:JSON.stringify({action:'companion',goal:'reading',consent:true,imageConsent:true,refs:[{image}]})});
    const result=response.ok?parseReading(JSON.stringify(await response.json())):null;
    if(!view.isConnected||controller.signal.aborted)return;
    if(!result)throw Error(limitMessage(response)||'No reliable reading returned. Try again or use your own words.');
    dirty=true;note('AI observation · '+result.observation+' Choose any suggestions you agree with. Nothing has been saved.');
    for(const key of [...Object.keys(limits),'lens']){
     const box=q('[data-hint="'+key+'"]');box.replaceChildren();
     for(const value of key==='meaning'?[result.meaning,result.alternate]:[result[key]]){
      const button=document.createElement('button');
      button.type='button';button.textContent='+ '+(key==='lens'?lenses[value].label:value);
      button.onclick=()=>{
       const field=q('#ml-'+key);
       if(field.value&&field.value!==value&&key!=='lens'&&!confirm('Replace this field with the suggestion?'))return;
       field.value=value;field.dispatchEvent(new Event('input',{bubbles:true}));field.focus();
      };
      box.append(button);
     }
    }
   }catch(e){note(controller.signal.aborted?'Stopped. Your text is unchanged.':e.message)}
   finally{clearTimeout(timer);if(controller.signal.aborted)note('Stopped. Your text is unchanged.');if(job===controller)job=null;if(!dirty)delete view.dataset.editing;q('#ml-read').disabled=false;q('#ml-stop').hidden=true}
  };
  async function commit(next,remove=false){
   if(busy||job){status('Finish or stop the reading before saving.');return}
   busy=true;view.inert=true;
   const before=data.language;data.language=next;
   try{
    if(!await save())throw Error('Could not save. Check browser storage.');
    if(remove)source=fresh();
    if(view.isConnected){
     draw(remove?'Reading removed.':'Reading saved.');
     root.querySelector('#ml-status').setAttribute('tabindex','-1');root.querySelector('#ml-status').focus({preventScroll:true});
    }
   }catch(e){data.language=before;status(e.message)}
   finally{view.inert=false;busy=false}
  }
  form.onsubmit=e=>{
   e.preventDefault();
   try{
    const values=Object.fromEntries(new FormData(form));values.use=q('#ml-use').checked;
    commit(record(data.language||[],source,values));
   }catch(e){status(e.message)}
  };
  if(current)q('#ml-forget').onclick=()=>{
   if(confirm('Remove this reading from your history and future guidance?'))commit(data.language.filter(r=>r.id!==source.id),true);
  };
  for(const b of view.querySelectorAll('[data-reading]'))b.onclick=()=>{
   const row=rows[+b.dataset.reading];
   if(ready())choose(works.find(w=>w.id===row.id)||(source.id===row.id?source:{id:row.id,title:row.title}));
  };
  if(live)q('#ml-try').onclick=()=>{if(ready())try{apply(live.test)}catch(e){status(e.message);q('#ml-status').scrollIntoView()}};
 }
 draw();
}

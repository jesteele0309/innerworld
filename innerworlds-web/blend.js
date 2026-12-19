import {scopedCue} from './living.js';
import {activeStandard,evidence} from './calibration.js';
import {studioRequest,limitMessage} from './membership.js';
import {tasteOf,requestFor} from './variations.js';

export function learn(history=[],choices){
 const recent=[...new Set(choices)].filter(Boolean);
 return [...recent.map(label=>({label,count:1+(history.find(x=>x.label===label)?.count||0)})),
  ...history.filter(x=>!recent.includes(x.label))].slice(0,32);
}
export function profileFor(data,art){
 if(data.variations?.enabled===false)return {};
 const profile=tasteOf(data,art);
 const r=activeStandard(data);
 if(r)profile.direction=[evidence(data,r).idea,profile.direction].filter(Boolean).join(' ').slice(0,400);
 if(scopedCue(data))profile.direction=[scopedCue(data),profile.direction].filter(Boolean).join(' ').slice(0,400);
 for(const key of data.variations?.exclude||[])delete profile[key];
 return profile;
}
export function fragments(text){
 return [...new Set(text.split(/[,;•\n]|\.\s+/).map(x=>x.trim()).filter(x=>x.length>1&&x.length<=100))].slice(0,10);
}
export async function recommend(prompt,keep,profile,edit,signal){
 const response=await studioRequest('/api/rewrites',{method:'POST',headers:{'Content-Type':'application/json'},
  body:JSON.stringify({...requestFor(prompt,keep,profile,edit),recommend:true}),signal});
 if(!response.ok)throw Object.assign(Error('Suggestion unavailable. You can still write your own.'),{limit:limitMessage(response)});
 const {ideas}=await response.json();
 if(!Array.isArray(ideas)||ideas.length!==3||ideas.some(x=>typeof x!=='string'||!x.trim()||!x.includes(keep)||x.length>800))throw Error('Try another suggestion.');
 return ideas;
}

// Suggestions never enter a draft through focus, blur, or submission.
export function ghost(field,bar,load,initial=''){
 const original=field.placeholder;
 bar.innerHTML='<button type="button" hidden>Use suggestion</button><button type="button">Suggest with AI</button><span class="mb-cost">1 credit per AI request</span><span role="status"></span>';
 const [use,next,cost,status]=bar.children;
 let pool=[],controller,current='';
 function show(text){
  current=text;field.placeholder=text||original;
  use.hidden=!text;next.textContent=text?'Another suggestion':'Suggest with AI';
  if(text){field.style.height='auto';field.style.height=Math.min(280,Math.max(84,field.scrollHeight+4))+'px'}
 }
 function changed(){
  bar.hidden=!!field.value;
  if(field.value){controller?.abort();field.style.height=''}
  else show(current);
 }
 field.addEventListener('input',changed);
 use.onclick=()=>{
  if(field.value||!current)return;
  field.value=current;field.dispatchEvent(new Event('input',{bubbles:true}));field.focus();
 };
 next.onclick=async()=>{
  if(field.value||next.disabled)return;
  next.disabled=true;status.textContent='Considering your direction…';
  const job=controller=new AbortController();
  const timer=setTimeout(()=>job.abort(),33000);
  try{
   if(!pool.length){
    const ideas=await load(job.signal);
    if(job!==controller||job.signal.aborted||!field.isConnected||field.value)return;
    pool=ideas.filter(x=>x!==current);
   }
   if(!pool.length)throw Error('No fresh idea yet.');
   show(pool.shift());cost.textContent=pool.length?'Next suggestion · Free':'1 credit per AI request';status.textContent='Suggestion ready';
  }catch(e){if(job===controller)status.textContent=e.limit||'Try again or write your own.'}
  finally{clearTimeout(timer);if(job===controller){next.disabled=false;if(job.signal.aborted)status.textContent=''}}
 };
 show(initial);changed();
 return text=>{controller?.abort();controller=null;pool=[];next.disabled=false;status.textContent='';show(text);changed()};
}

export function blend({items,initial='',keep='',limit,load,apply,history=[],forget,personal=true,offline=false}){
 const d=document.createElement('dialog');
 d.className='iw-blend';d.setAttribute('aria-labelledby','blendTitle');
 d.innerHTML=`<div class="blend-title"><div><small>INNERWORLD　 /　 STUDIO</small><h2 id="blendTitle">Combine variations</h2></div><button aria-label="Close comparison">×</button></div>
 <p>Pick what to keep from each work. Add a detail in your own words.</p>
 <div class="blend-grid"></div><div class="blend-review" aria-live="polite"></div>
 <label for="blendWords">Your direction</label>
 <textarea id="blendWords" rows="3" placeholder="Describe what should change…"></textarea>
 <div class="iw-ghost"></div>
 <div class="blend-bottom"><div><label><input type="checkbox"> Ask which details to remember after creating</label>
 <details><summary>Remembered details</summary><div></div></details></div>
 <button class="blend-apply">${offline?'Build prompt':'Use in Studio'} →</button></div>
 <p class="blend-error" role="alert"></p>`;
 const q=s=>d.querySelector(s),field=q('textarea'),remember=q('input');
 field.maxLength=limit;remember.checked=personal;remember.disabled=!personal;
 q('.blend-title button').onclick=()=>d.close();
 d.onclose=()=>d.remove();
 const selected=items.map(()=>new Set());
 const picks=()=>selected.flatMap(set=>[...set]);
 const details=q('details div');
 function memory(){
  details.replaceChildren();
  if(!history.length)details.textContent='No saved details yet.';
  for(const entry of history){
   const b=document.createElement('button');b.textContent=entry.label+' ×';
   b.setAttribute('aria-label','Forget '+entry.label);
   b.onclick=()=>{history=history.filter(x=>x!==entry);forget(history);memory();refresh()};
   details.append(b);
  }
 }
 memory();
 document.body.append(d);d.showModal();
 const reset=ghost(field,q('.iw-ghost'),signal=>load(picks(),signal),initial);
 if(offline){q('.mb-cost').hidden=true;q('.iw-ghost button:nth-child(2)').textContent='Another suggestion'}
 function refresh(){
  q('.blend-review').textContent=[keep,...picks()].filter(Boolean).join('  ·  ')||'Choose at least one detail';
  reset(offline?initial:picks().length?'':initial);
  if(offline)q('.iw-ghost button:nth-child(2)').textContent='Another suggestion';
  q('.blend-error').textContent='';
 }
 items.forEach(({title,image,text,parts},i)=>{
  const card=document.createElement('section');
  card.innerHTML='<h3></h3><div></div><input type="text" maxlength="100" placeholder="Add a detail">';
  card.querySelector('h3').textContent='0'+(i+1)+'　'+title;
  if(image){const img=new Image();img.src=image;img.alt=title;card.prepend(img)}
  else {const p=document.createElement('p');p.textContent=text;card.querySelector('h3').after(p)}
  const box=card.querySelector('div'),custom=card.querySelector('input');
  custom.setAttribute('aria-label','Detail for '+title);
  for(const label of parts||fragments(text)){
   const b=document.createElement('button');b.textContent=label;b.setAttribute('aria-pressed','false');
   b.onclick=()=>{const set=selected[i];if(set.has(label))set.delete(label);else set.add(label);
    b.setAttribute('aria-pressed',String(set.has(label)));refresh()};
   box.append(b);
  }
  let previous='';
  custom.oninput=()=>{selected[i].delete(previous);previous=custom.value.trim();if(previous)selected[i].add(previous);refresh()};
  q('.blend-grid').append(card);
 });
 refresh();
 const submit=q('.blend-apply');
 submit.onclick=async()=>{
  const choices=picks();
  if(!choices.length){q('.blend-error').textContent='Pick a detail first.';return}
  const words=[keep,...choices,field.value.trim()].filter(Boolean);
  const draft=[...new Set(words)].join('. ');
  if(draft.length>limit){q('.blend-error').textContent='Shorten your direction by '+(draft.length-limit)+' characters.';return}
  submit.disabled=true;
  try{
   await apply(draft,remember.checked?choices:[],items.flatMap((item,i)=>item.image&&selected[i].size?[{image:item.image,details:[...selected[i]]}]:[]));
   d.close();
  }catch(e){q('.blend-error').textContent=e.message}
  finally{submit.disabled=false}
 };
 return d;
}

import {steps,visualChoices,visualIds,firstBrief} from './visual.js';
import {art} from './engine.js';

const swatches=c=>c.colors.map(hex=>`<i style="background:${hex}"></i>`).join('');
const sample=c=>c.colors?swatches(c):`<img src="${art[c.image].image}" alt="">`;
export function visualView({root,data,save,go,canDraft}){
 const original=visualIds(data.atlas?.visual);
 const before=data.atlas,wasEnabled=!!before?.enabled;
 const blocked=data.variations?.enabled===false||data.variations?.exclude?.includes('atlas');
 let ids=original.slice(),step=original.length?steps.length:0,guide=wasEnabled,editing=false;
 const selected=i=>visualChoices(ids).find(c=>c.step===i);
 const end=steps.length;
 function draw(focus=false){
  const review=step===end,group=steps[step],current=selected(step),total=ids.length;
  root.innerHTML=`<section class="vs">
    <div class="vs-head"><span>Artistic DNA Atlas</span><a href="#studio">${original.length?'Cancel':'Skip to Studio'} ↗</a></div>
    <div class="vs-page">
     <div class="vs-body">
      <small>${review?'Review your choices':String(step+1).padStart(2,'0')+' / 06 &nbsp; · &nbsp; '+group.name}</small>
      <h1 tabindex="-1">${review?'Your visual direction':group.question}</h1>
      <p>${review?'Choose any row to change it. Your other Atlas influences stay in place.':'Pick one or skip. You can build your Atlas without typing a prompt.'}</p>
      ${review?`<div class="vs-list">${steps.map(({name},i)=>{
        const c=selected(i);
        return `<button data-step="${i}"><span>${name}</span><b>${c?.label||'Add'}</b><span aria-hidden="true">↗</span></button>`;
      }).join('')}</div>`:`<div class="vs-grid" role="group" aria-label="${group.name}">${group.items.map(c=>`
        <button data-pick="${c.id}" aria-pressed="${current?.id===c.id}" aria-label="${c.label}" aria-describedby="why-${c.id}">
         <span class="vs-tile">${sample(c)}</span>
         <span class="vs-label">${c.label}<i aria-hidden="true"></i></span>
         <span id="why-${c.id}" hidden>${c.phrase}</span>
        </button>`).join('')}</div>
        <p role="status">${current?.phrase||'Select a tile to see how it shapes your brief.'}</p>`}
     </div>
     <aside class="vs-book" aria-label="Visual choices">
      <div><small>Your choices</small><span data-count>${total} / 6</span></div>
      <div class="vs-sheet">${steps.map(({name},i)=>{
       const c=selected(i);
       return `<button data-step="${i}" aria-label="Edit ${name}${c?', '+c.label:''}" ${i===step?'aria-current="step"':''}>${c?sample(c):`<span>0${i+1}</span>`}</button>`;
      }).join('')}</div>
      <div class="vs-copy"><small>${total?'Your first brief':'A blank page'}</small>
       <p>${firstBrief(ids)||'Follow your eye. Each choice adds a piece to your portrait.'}</p>
      </div>
     </aside>
     <div class="vs-foot">
      ${review?`
       ${total?`<label><input id="vs-live" type="checkbox" ${guide&&!blocked?'checked':''} ${blocked?'disabled':''}> Guide discovery and future AI requests with my Atlas</label>
        <p>${blocked?'Personalization is paused in Prompt Variations.':'When active, the visual descriptions can join your AI requests.'} ${data.link?'Your choices sync encrypted to linked devices, including your feeling selection.':'Saved in this browser.'} Opening a draft creates no image.</p>`
        :`<p>${original.length?'Saving will remove your visual choices'+(data.link?' across linked devices':'')+'.':'Choose at least one tile or skip to Studio.'}</p>`}
       <div class="vs-actions">
        <button class="plain" data-back>← Back</button>
        ${total&&canDraft()?`<button class="soft" data-save="draft">Save & open draft</button>`:''}
        <button class="primary" data-save="atlas" ${!total&&!original.length?'disabled':''}>${total?'Save to Atlas':'Remove choices'}</button>
       </div><p role="alert"></p>`:`
       <div class="vs-actions">
        ${step?'<button class="plain" data-back>← Back</button>':''}
        ${total&&!editing&&step!==end-1?'<button class="plain" data-review>Review now</button>':''}
        <button class="primary" data-next>${editing||step===end-1?'Review choices':current?'Continue →':'Skip step →'}</button>
       </div>`}
     </div>
    </div>
  </section>`;
  const view=root.querySelector('.vs');
  if(focus){window.scrollTo(0,0);view.querySelector('h1').focus({preventScroll:true})}
  const check=view.querySelector('#vs-live');
  if(check)check.onchange=()=>guide=check.checked;
  view.onclick=async e=>{
   const b=e.target.closest('button');if(!b)return;
   const d=b.dataset;
   if(d.pick){
    ids=ids.filter(id=>id!==current?.id);
    if(d.pick!==current?.id)ids.push(d.pick);
    draw();root.querySelector('[data-pick="'+d.pick+'"]').focus({preventScroll:true});return;
   }
   if(d.save){
    const draft=d.save==='draft'?firstBrief(ids):'';
    const alert=view.querySelector('[role=alert]');
    if(data.atlas!==before||wasEnabled!==!!before?.enabled||String(original)!==String(visualIds(before?.visual))||draft&&!canDraft()){
     alert.textContent='Your workspace changed. Reopen visual choices to review the latest version.';return;
    }
    const state=data.atlas??={keys:[],stretch:false,enabled:false};
    const oldVisual=state.visual;
    if(ids.length){state.visual=visualIds(ids);if(!blocked)state.enabled=guide}
    else{
     delete state.visual;
     if(!state.keys?.length&&!state.useModel&&!state.useCollections&&!state.useEvolution&&!data.language?.some(r=>r.use))state.enabled=false;
    }
    view.inert=true;
    if(!await save()){
     state.visual=oldVisual;state.enabled=wasEnabled;
     view.inert=false;alert.textContent='Could not save. Check storage or reload this tab if your account changed.';return;
    }
    if(view.isConnected)go(draft);
    return;
   }
   if(d.step!==undefined){editing=review||editing;step=+d.step}
   else if('back' in d){step--;editing=false}
   else if('review' in d||editing)step=end;
   else step++;
   draw(true);
  };
 }
 draw();
}

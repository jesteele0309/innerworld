import {resize} from './engine.js';
import {assess,capacity,describeImage,limit,proposal,signature} from './curator.js';
import {parseReview} from './curator-vision.js';

const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const num=i=>String(i+1).padStart(2,'0');
const tag={keep:'Include',hold:'Set aside',review:'Review'};
const numbers=ids=>ids.map(num).join(', ');

export function collection(view,here,task){
 const works=[];
 let anchor=-1,review=null,previous=null,rows=[],selected=[],focus=[],batch=null;
 const byId=id=>view.querySelector('#'+id);
 const chosen=()=>works.filter(w=>w.included).map(w=>w.src);
 const notify=text=>{if(here()&&byId('curator-note'))byId('curator-note').textContent=text};
 function changed(){
  review=null;focus=[];previous=null;rows=assess(works,anchor);
 }
 function add(src,im){
  const canvas=document.createElement('canvas');
  const scale=Math.min(1,520/Math.max(im.width,im.height));
  canvas.width=Math.round(im.width*scale);canvas.height=Math.round(im.height*scale);
  canvas.getContext('2d').drawImage(im,0,0,canvas.width,canvas.height);
  works.push({src,thumb:canvas.toDataURL('image/jpeg',.88),stats:describeImage(im),included:chosen().length<limit});
  changed();
 }
 function resetConsent(){
  for(const id of ['im-rights','im-consent','curator-consent'])if(byId(id))byId(id).checked=false;
 }
 function update(message='',target=''){
  if(!here())return;
  const area=byId('curator');
  const old=target&&area.querySelector(target);
  const top=old?.getBoundingClientRect?.().top;
  selected=rows.filter(r=>works[r.index].included);
  const count=selected.length;
  const summary=signature(selected);
  batch=proposal(rows,anchor,review);
  const stale=review&&(review.ids.length!==count||selected.some(r=>!review.ids.includes(r.index)));
  const hasNew=review&&selected.some(r=>!review.ids.includes(r.index));
  const changes=rows.some(r=>works[r.index].included!==batch.has(r.index));
  const evidence=(label,ids)=>`<button class="cu-evidence" data-cue-list="${ids.join(',')}" aria-pressed="${focus.length>0&&ids.join()===focus.join()}">${esc(label)} <span>${numbers(ids)}</span></button>`;
  const chips=review?review.traits.map(t=>evidence(t.name,t.works.map(id=>review.ids[id-1]))):summary.traits.map(([label,ids])=>evidence(label,ids));
  area.innerHTML=`<div class="cu-top row between wrap"><h2>Collection curator</h2>
   <small>${works.length} / ${capacity} on board</small>
   ${works.length?'<button class="soft" id="im-add">+ Add artwork</button>':''}</div>
   ${!works.length?`<button id="im-add" class="im-add">+ Add artwork</button>
    <p>Drop JPEG, PNG or WebP images here. Aim for at least 512 pixels on the short side. Compare up to 24 works, then train on up to 12. Previews clear when you leave this page.</p>`:`
   <div class="cu-report">
    <section><small>${review?'AI review · works '+numbers(review.ids):'On this device · selected works'}</small>
     <h2>${review?'Your emerging signature':'What repeats?'}</h2>
     ${review?`<p>${esc(review.signature)}</p>`:!chips.length?`<p>${count<2?'Include two or more pieces to look for common ground.':'No dominant pattern yet. Choose an anchor to explore one direction.'}</p>`:''}
     <div class="cu-evidence-list">${chips.join('')}</div>
     ${chips.length?'<p>Choose a technique to highlight the works behind it.</p>':''}
     ${review?`<p><b>Try next</b> · ${esc(review.next)}</p>`:''}
     ${stale?'<p class="cu-warning">Your selection has changed since this AI review. Review again to update the observations.</p>':''}
     ${summary.colors.length?`<div class="cu-spectrum" aria-label="Colors in the selected works">${summary.colors.map(c=>`<span style="background:${c}" title="${c}" role="img" aria-label="${c}"></span>`).join('')}</div>`:''}
    </section>
    <section><small>Optional · Studio vision</small><h2>${review?'Revisit the set':'Ask the AI curator'}</h2>
     <p>Study brushwork, framing and light across different subjects. Choose an anchor below to guide the review.</p>
     ${count>=2?`<label><input id="curator-consent" type="checkbox">Send only the ${count} included previews to Studio AI for this review. I have permission to share them.</label>
      <button class="primary" id="curator-ai">${review?'Review again':'Review with AI'}</button>`:'<p>Include at least two works to use AI review.</p>'}
     ${review?'<button class="soft" id="curator-local">Return to local review</button>':''}
     <p>Review is separate from training. This board and its notes clear when you leave.</p>
    </section>
   </div>
   <div class="cu-toolbar row wrap between">
    <button id="cu-jump" class="soft">Go to training ↓</button>
    <strong id="cu-count"  aria-live="polite">${count} of ${works.length} included</strong>
    ${!hasNew&&changes&&batch.size?`<button class="soft" id="curator-apply">Use ${review?'AI':'local'} picks (${batch.size})</button>`:''}
    ${previous?'<button class="soft" id="curator-undo">Undo picks</button>':''}
    ${focus.length?'<button class="soft" id="cu-reset">Clear highlights</button>':''}
   </div>
   <p>${review?'AI suggestions apply to the reviewed pieces.':'Local suggestions compare color, values and edges across the board.'} Uncheck a work to set it aside. You can bring it back at any time.</p>
   <div id="curator-note" role="status"></div>
   <div class="cu-board">${rows.map(r=>{
    const i=r.index,w=works[i],ai=review?.pieces.find(p=>p.index===i);
    const pinned=anchor===i,choice=pinned?'keep':ai?.choice||r.choice;
    return `<article class="cu-piece ${w.included?'':'cu-out'} ${focus.includes(i)?'cu-highlight':''}">
     <div class="cu-art">
      <button class="cu-zoom" data-zoom="${i}" aria-label="Inspect work ${i+1}"><img alt="Work ${i+1}" src="${w.thumb}"></button>
      <button class="cu-remove" data-remove-work="${i}" aria-label="Remove work ${i+1} from board">×</button>
     </div>
     <label><input type="checkbox" data-include="${i}" ${w.included?'checked':''} aria-label="Include work ${i+1}">${num(i)} · ${w.included?'Included':'Set aside'}</label>
     <small class="cu-${choice}">${ai?'AI':'Local'} · ${tag[choice]}</small>
     <p>${esc(ai?.reason||r.reason)}</p>
     ${ai&&r.twin!=null?`<p>Possible duplicate of work ${r.twin+1}.</p>`:''}
     ${r.stats.shortSide<512?'<p class="cu-warning">Small image. A larger source may show finer marks.</p>':''}
     <button class="cu-anchor" data-anchor="${i}" aria-pressed="${pinned}" aria-label="${pinned?'Unpin':'Anchor'} work ${i+1}">${pinned?'◆ Anchor':'◇ Set as anchor'}</button>
    </article>`;
   }).join('')}</div>
   <div class="cu-final"><strong>Training set · ${count} / ${limit}</strong>
   <p>${count?'Works '+numbers(selected.map(r=>r.index))+' included.':'Choose at least one work for the color model.'} ${count<4?'FLUX needs '+(4-count)+' more.':'Enough for FLUX training.'}</p></div>`}`;
  byId('im-add').disabled=works.length>=capacity;
  if(byId('im-add').disabled)byId('im-add').textContent='Board full';
  const restore=target&&area.querySelector(target);
  if(restore){
   if(top!=null)window.scrollBy(0,restore.getBoundingClientRect().top-top);
   restore.focus({preventScroll:true});
  }
  notify(message);
 }
 async function analyze(){
  if(!byId('curator-consent')?.checked){notify('Confirm which previews to send first.');return}
  const ids=selected.map(r=>r.index);
  if(ids.length<2||ids.length>limit)return;
  byId('curator-consent').checked=false;
  const button=byId('curator-ai'),label=button.textContent;
  button.textContent='Studying your artwork…';
  notify('Studying your selected artwork…');
  try{
   const refs=[];
   for(const i of ids){
    if(!here())return;
    refs.push({image:await resize(works[i].src,512,150000)});
   }
   if(!here())return;
   const pin=ids.indexOf(anchor)+1;
   const response=await fetch('/api/paint',{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',redirect:'error',
    body:JSON.stringify({action:'curate',refs,anchor:pin,consent:true}),signal:AbortSignal.timeout(110000)});
   if(!here())return;
   if(!response.ok){notify(response.status===429?'Studio limit reached. Review locally or try later.':'AI review unavailable. Your selection is unchanged.');return}
   const result=parseReview(JSON.stringify(await response.json()),ids.length,pin);
   if(!result)throw Error();
   review={...result,ids,pieces:result.pieces.map(p=>({...p,index:ids[p.work-1]}))};
   previous=null;focus=[];
   update('Review complete. Your training set is unchanged.');
   if(here())byId('curator').scrollIntoView({block:'start'});
  }catch{notify('AI review could not finish. Your choices are intact. Try again or use local suggestions.')}
  finally{button.textContent=label}
 }
 function include(t){
  const index=+t.dataset.include;
  if(!t.checked&&index===anchor){t.checked=true;notify('Unpin your anchor before setting it aside.');return}
  if(t.checked&&selected.length>=limit){t.checked=false;notify('Set aside another work first. Training uses up to 12.');return}
  works[index].included=t.checked;
  resetConsent();previous=null;focus=[];
  update('Training selection updated.','[data-include="'+index+'"]');
 }
 function click(b){
  const d=b.dataset;
  if(b.id==='cu-jump'){
   byId('im-rights').scrollIntoView({block:'center'});byId('im-rights').focus({preventScroll:true});return;
  }
  if(b.id==='curator-ai')return task(analyze);
  if('zoom' in d){
   const dialog=document.createElement('dialog');
   dialog.className='cu-lightbox';
   dialog.innerHTML=`<button class="soft" autofocus>Close work ${+d.zoom+1}</button><img src="${works[+d.zoom].src}" alt="Work ${+d.zoom+1}">`;
   view.append(dialog);dialog.querySelector('button').onclick=()=>dialog.close();
   dialog.onclose=()=>dialog.remove();dialog.showModal();return;
  }
  if('cueList' in d||b.id==='cu-reset'){
   focus=d.cueList&&focus.join()!==d.cueList?d.cueList.split(',').map(Number):[];
   return update(focus.length?'Highlighted works '+numbers(focus):'Highlights cleared.',d.cueList?'[data-cue-list="'+d.cueList+'"]':'');
  }
  if('removeWork' in d){
   const i=+d.removeWork;
   works.splice(i,1);if(anchor===i)anchor=-1;else if(anchor>i)anchor--;
   changed();resetConsent();return update('Work removed from this board.');
  }
  if('anchor' in d){
   const i=+d.anchor;
   if(!works[i].included&&selected.length>=limit)return notify('Set aside another piece before adding this anchor.');
   anchor=anchor===i?-1:i;works[i].included=true;changed();resetConsent();
   return update('Local suggestions updated.','[data-anchor="'+i+'"]');
  }
  if(b.id==='curator-local'){changed();return update('Showing local suggestions.')}
  if(b.id==='curator-apply'){
   previous=works.map(w=>w.included);
   works.forEach((w,i)=>w.included=batch.has(i));
  }else if(b.id==='curator-undo'){
   works.forEach((w,i)=>w.included=previous[i]);previous=null;
  }else return;
  resetConsent();focus=[];update('Training set updated. No originals were removed.');
 }
 return {works,add,chosen,update,include,click};
}

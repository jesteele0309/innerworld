import {assessChange} from './retraining.js';

export function changeCard(data,inModel=false){
 const change=assessChange(data);
 if(!change)return '';
 const {state,title,note,moves}=change,b=data.atlas.adapter.baseline;
 const evidence=moves?.map(m=>`<div class="rt-measure"><strong>${m.term}</strong>
  <span>${m.from} → ${m.to}</span>
  <div class="rt-line" aria-hidden="true"><i style="left:${m.from}%"></i><i style="left:${m.to}%"></i></div></div>`).join('')||'';
 return `<section class="cu-history rt-card" aria-label="FLUX signature check">
  <div><small>FLUX · Signature check</small><h2>${title}</h2><p>${note}</p>
  ${!inModel?'<a href="#model">'+(state==='staged'?'Review replacement':'Open training collection')+' →</a>':
   state==='legacy'?'<button class="soft" id="rt-point">Save included works as starting point</button>':
   state==='staged'?'<button class="soft" id="rt-jump">Review job ↓</button>':
   state==='recommend'||state==='later'?'<button class="soft" id="rt-later">'+(state==='later'?'Show recommendation':'Revisit after a board changes')+'</button>':''}
  </div>
  <div>${evidence}
  ${b?`<p>Comparison set · ${b.count} works · ${new Date(b.at).toLocaleDateString()}</p>`:''}
  <details><summary>How is this measured?</summary>
  <p>We compare the included pieces on each of your two latest eligible boards with the original set. A shift of at least 22 points in the same direction on both boards prompts a review. The scales run from 0 to 100 for color temperature, saturation, contrast, brightness, edges and placement of detail.</p>
  <p>Only boards saved after the comparison date with two or more pieces and visual measurements count. The numbers show the original and recent averages. They describe your choices, not model quality. A change of subject can also shift the readings.</p></details>
  </div></section>`;
}
export function folioSources(data){
 return (data.projects||[]).map(p=>p.versions?.find(v=>v.id===p.active)?.image)
  .filter(src=>typeof src==='string'&&/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(src));
}
export function folioPicker(sources){
 if(!sources.length)return '';
 return `<details class="rt-picker"><summary>Choose from Folio · ${sources.length} on this device</summary>
  <p>Add only work you have permission to train on. The original stays in Folio.</p>
  <div class="rt-strip">${sources.map((src,i)=>`<button data-folio="${i}"><img loading="lazy" src="${src}" alt="Folio work ${i+1}">+ Add</button>`).join('')}</div>
 </details>`;
}
export function reviewSet(works,picks){
 const included=works.map((w,i)=>i).filter(i=>works[i].included);
 const matches=included.length===picks.size&&included.every(i=>picks.has(i));
 const strip=(ids,roles)=>`<div class="rt-strip">${ids.map(i=>`<button data-zoom="${i}"><img src="${works[i].thumb}" alt="Enlarge work ${i+1}">${String(i+1).padStart(2,'0')} ${roles?picks.get(i):''}</button>`).join('')}</div>`;
 return `<section class="rt-review">
  <small>FLUX · Local shortlist</small><h2>${picks.size} proposed for retraining</h2>
  ${strip([...picks.keys()],true)}
  <p>We look for shared traits, keep your anchor and skip likely duplicates. You can change any pick above.</p>
  ${picks.size<4?'<p>Add more distinct examples or handpick at least four works.</p>':
   matches?'<p>Your selection matches the shortlist.</p>':'<button class="soft" id="rt-apply">Use shortlist</button>'}
  ${matches?'':`<h3>Currently included · ${included.length}</h3>${strip(included,false)}`}
 </section>`;
}

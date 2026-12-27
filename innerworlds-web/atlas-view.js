import {synthesis} from './language.js';
import {visualChoices} from './visual.js';
import {describeChoices} from './evolution.js';
import {changeCard} from './retraining-view.js';
import {historyOf,collectionProfile,describeWeights,dimensions} from './collection-memory.js';
import {modelFor} from './learner.js';
import {activeCues,savedCues,atlasEnabled,atlasOptions,atlasDirection,atlasPicks,portraitImages,lanes,hexColor,maxCues} from './atlas.js';
import {art,measure} from './engine.js';
import {describe} from './signature.js';
import {feelings} from './discovery.js';

const subtitles=['Choose a visual detail to carry into future work.','See what repeats in your saved studies and favorite media.','Sample colors from the four images in your portrait.','Turn a feeling you saved into a visual decision.','Try a visual exercise from your birthday theme.'];
const links=[null,['patterns','Explore My patterns'],null,['discover','Explore by feeling'],['birthday','Browse the birthday calendar']];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const swatch=hex=>`<i style="background:${hex}"></i>`;
const quad=(images,chosen)=>{
 const marks=Array.from({length:96},(_,i)=>`<path transform="rotate(${i*3.75} 250 250)" d="M250 23v${i%8?4:11}"/>`).join('');
 const angles=chosen.map((c,i)=>{
  const fill=hexColor(c.key)?c.key:['#994b2e','#71624a','#29394c','#4a6258','#7c4861'][c.lane];
  const angle=c.lane*72+chosen.slice(0,i).filter(item=>item.lane===c.lane).length*12+12;
  return `<g transform="rotate(${angle} 250 250)"><path d="M250 20v45" stroke="${fill}"/><circle cx="250" cy="52" r="8" stroke="#fff" fill="${fill}"/></g>`;
 }).join('');
 return `<div class="dna-orbit">
  <div class="dna-circle">${images.map(({image,title},i)=>`<img src="${esc(image)}" alt="${esc(title)}" class="dna-part-${i}">`).join('')}</div>
  <svg viewBox="0 0 500 500" fill="none" aria-hidden="true">
   <g stroke="#785437" opacity=".6" stroke-width=".9">${marks}<circle cx="250" cy="250" r="198"/><circle cx="250" cy="250" r="215"/></g>
   ${angles}
  </svg>
 </div>`;
};

export function atlasView({root,data,save}){
 const state=data.atlas??={keys:[],enabled:false,stretch:false};
 let lane=location.hash==='#birthday-atlas'?4:0,featured=0,studyIndex=-1;
 const history=[...(data.vocabulary||[])].sort((a,b)=>(b.firstSaved||0)-(a.firstSaved||0));
 const studyLabel=c=>(c.firstSaved?new Date(c.firstSaved).toLocaleDateString():'Undated')+' · '+c.medium+' · '+describe(c).name;
 const samples=new Map();
 let historyOpen=false;
 const localColors=async picture=>{
  if(!samples.has(picture))samples.set(picture,measure(picture).then(x=>x.palette.filter(hexColor).slice(0,4)).catch(()=>[]));
  return samples.get(picture);
 };
 function draw(focus,announce=''){
  const choices=atlasOptions(data,art),chosen=savedCues(data,art);
  const active=new Set(activeCues(data,art).map(c=>c.key));
  const keys=chosen.map(c=>c.key);
  const portraits=portraitImages(data,art,history[studyIndex]);
  const images=portraits.slice(featured).concat(portraits.slice(0,featured));
  const preview=atlasPicks(data,art,true).slice(0,3);
  const blocked=data.variations?.enabled===false||data.variations?.exclude?.includes('atlas');
  const memories=historyOf(state),learned=collectionProfile(state);
  const usesHistory=!!learned&&!!state.useCollections;
  const direction=describeChoices(state.evolution),using=!!direction&&state.useEvolution;
  const visual=visualChoices(state.visual),colors=visual.find(c=>c.colors)?.colors;
  const language=synthesis(data,true);
  const model=modelFor(data),hasDirection=!!language||!!visual.length||using||!!active.size||!!model||usesHistory;
  const live=atlasEnabled(data)&&hasDirection;
  const items=choices.filter(c=>c.lane===lane);
  const button=(id,label,cls,attrs='')=>`<button type="button" class="${cls}" data-dna="${esc(id)}" ${attrs}>${label}</button>`;
  const pressed=value=>`aria-pressed="${value}"`;
  const toggle=(key,html,cls,attrs='')=>button('cue:'+key,html,cls,pressed(keys.includes(key))+' '+attrs);
  const gallery=items.sort((a,b)=>Number(b.pinned)-Number(a.pinned)).map(c=>lane===0?
    toggle(c.key,`<img alt="" src="${art[c.image].image}"><span>${esc(c.source)}${c.pinned?' · Saved':''}</span>`,'dna-tile',`title="${esc(c.phrase)}" aria-label="${esc(c.source)}"`):
    toggle(c.key,`<span><small>${lane===3?feelings[c.feeling]+' · ':''}${esc(c.source)}</small>${esc(c.phrase)}</span>`,'dna-option')).join('');
  const empty=['','Record a quality in Signature or choose a favorite medium in Preferences.','','Remember a pairing on your feeling map to see it here.','Choose a month and day in the birthday calendar to find a technique.'];
  const sourceLink=links[lane];
  const isExample=images.every(item=>item.label==='Studio example');
  root.innerHTML=`<section class="dna">
   <div class="dna-title"><h1 tabindex="-1">Artistic DNA Atlas</h1>
    <button type="button" class="iw-reveal" aria-expanded="false" aria-controls="dna-routes">Signature and model tools</button>
    <div class="row wrap" id="dna-routes"><a href="#signature">Signature</a><a href="#meaning">My visual language →</a><a href="#model">Train on my artwork →</a><a href="#train">Train my model →</a><a href="#account">Artist account</a><a href="#patterns">My patterns ↗</a></div></div>
   <div class="dna-main"><div class="dna-plate">
    <div class="dna-caption"><small>${isExample?'Studio examples':'Your visual portrait'}</small><small>${visual.length?visual.length+' visual · ':''}${chosen.length} / ${maxCues} extra</small></div>
    ${quad(images,chosen)}
    <div class="dna-film" role="group" aria-label="Feature an image in your portrait">${portraits.map((p,i)=>button('feature:'+i,`<img alt="" src="${esc(p.image)}">`,'dna-mini',pressed(i===featured)+` aria-label="Feature ${esc(p.title)}"`)).join('')}</div>
    <p class="dna-source">${esc(images[0].title)} · ${esc(images[0].label)}</p>
    ${history.length?`<label class="dna-history">Revisit a study<select id="dna-when">
     <option value="-1">Current portrait</option>
     ${history.map((c,i)=>`<option value="${i}" ${i===studyIndex?'selected':''}>${esc(studyLabel(c))}</option>`).join('')}
    </select></label>`:''}
   </div>
   <section class="dna-editor">
    <div class="vs-saved">
     <a class="vs-entry" href="#start">${visual.length?'Edit visual choices':'Start with images'} →</a>
     ${visual.length?visual.map(c=>c.label).join(' · '):'Choose a starting point without writing a prompt.'}
     ${colors?'<div class="vs-color">'+colors.map(swatch).join('')+'</div>':''}
    </div>
    <div class="dna-lanes" role="group" aria-label="Sources">${lanes.map((label,i)=>button('lane:'+i,label,'',pressed(i===lane))).join('')}</div>
    <h2>${['What catches your eye?','Your recurring choices','Your working palette','What stays with you?','A birthday motif'][lane]}</h2>
    <p>${lane===4?'Select a technique and palette to carry into discovery, the Companion and future prompts. The date and chart stay here. Turn on Atlas guidance below to use it.':subtitles[lane]}</p>
    ${lane===2?'<div class="dna-colors" aria-live="polite">Sampling your portrait…</div>':`<div class="${lane?'dna-options':'dna-tiles'}">${gallery||'<p>'+empty[lane]+'</p>'}</div>`}
    ${sourceLink?`<a class="dna-jump" href="#${sourceLink[0]}">${sourceLink[1]} →</a>`:''}
    <div class="dna-selected">
     <small>Carry forward</small>
     <div>${chosen.map(c=>button('drop:'+c.key,`${hexColor(c.key)?swatch(c.key):''}${esc(c.phrase)}${active.has(c.key)?'':' · Paused'} <span aria-hidden="true">×</span>`,'dna-chip',`aria-label="Remove ${esc(c.phrase)}"`)).join('')||'<p>Choose up to five influences. You can change them at any time.</p>'}</div>
    </div>
    <p class="dna-status" role="status">${esc(announce)}</p>
    <div class="dna-control">
     <label><input type="checkbox" id="dna-live" ${state.enabled?'checked':''} ${!state.enabled&&(!hasDirection||blocked)?'disabled':''}> Guide discovery and AI with my Atlas</label>
     <p>${blocked||chosen.length&&!hasDirection?'Personalization is paused in Prompt Variations.':live?'Active for Today, inspiration, AI suggestions and future artwork.':'Preview only. Your existing Studio preferences still apply.'}</p>
     ${model?`<a href="#train">Model · ${model.terms.join(', ')}</a>`:''}
     ${language||visual.length||chosen.length||model||usesHistory?`<div class="dna-modes" role="group" aria-label="Creative direction">${button('mode:close','Stay close','soft',pressed(!state.stretch))}${button('mode:stretch','Stretch','soft',pressed(!!state.stretch))}</div>`:''}
     <details><summary>What does the AI receive?</summary>
      <p>${esc(atlasDirection(data,art))||'No Atlas instructions are active.'}</p>
      <p>Active Atlas instructions join your usual prompt and enabled preferences. The portrait, birth details, feelings and private notes stay in this browser. Your instructions take priority.</p>
     </details>
    </div>
   </section></div>
   <div class="ml-summary"><a href="#meaning">Meaning &amp; technique →</a><p>${language?esc(language.evidence):'Teach your Atlas what a motif means to you and how you want the work to feel.'}</p></div>
   <div class="vl-entry"><a href="#validation">Creative Intelligence Validation Lab →</a><p>Would you choose your personal model in a blind comparison?</p></div>
   <div class="ev-entry"><a href="#evolution">Model Evolution Studio →</a><p>${direction?(using&&live?'In your prompts · ':'Saved · ')+direction:'Compare two studies and carry your favorite qualities into future briefs.'}</p></div>
   ${changeCard(data)}
   ${memories.length?`<section class="cu-history">
    <section><small>Collection curator · ${memories.length} saved</small>
     <h2>Your collection choices</h2>
     <p>${learned?learned.terms.join(' · '):'Your choices point in several directions. No strong signal yet.'}</p>
     <label><input type="checkbox" id="dna-collections" ${state.useCollections?'checked':''} ${blocked&&!state.useCollections?'disabled':''}> Use collection choices on this device</label>
     <p>${blocked?'Personalization is paused in Prompt Variations.':!state.enabled?'Atlas guidance is paused. Turn it on above to use saved choices.':usesHistory?'Active in future reviews, Today, Studio and AI prompts.':'Saved for review only.'}</p>
     <details id="cu-past" ${historyOpen?'open':''}><summary>Review or forget saved boards</summary>
      <p>The latest ten summaries carry forward. Recent boards and deliberate overrides have more influence. Forgetting a board also removes it from linked devices after sync.</p>
      ${memories.map((r,i)=>`<div class="cu-entry">
        <b>${esc(new Date(r.at).toLocaleString())}</b>
        <p>${r.kept} included · ${r.aside} set aside · ${r.overrides} ${r.overrides===1?'override':'overrides'}</p>
        <p>${describeWeights(r.weights).map(x=>x.term).join(' · ')||'Mixed signals'}</p>
        ${button('forget:'+r.id,'Forget board','soft',`aria-label="Forget board ${i+1}"`)}
      </div>`).join('')}
      ${button('clear-collections','Forget all boards','soft')}
     </details>
    </section>
    <section class="cu-chart"><small>Visual tendencies</small>
     ${dimensions.map(([left,right],i)=>{
      const w=learned?.weights[i]||0;
      return `<div class="cu-axis"><span>${left}</span><span>${right}</span>
       <div role="img" aria-label="${Math.abs(w)<10?'Balanced':'Leans toward '+(w>0?right:left)}"><i style="left:${50+Math.min(0,w/2)}%;width:${Math.abs(w/2)}%"></i></div></div>`
     }).join('')}
     <p>Each bar shows a preference relative to the center. Longer bars mean a stronger tendency.</p>
    </section>
   </section>`:''}
   ${preview.length?`<section class="dna-trail"><small>${live?'Picked for you':'Recommendation preview'}</small>
    <h2>Where to look next</h2>
    <div>${preview.map(r=>`<article>${button('view:'+r.index,`<img src="${art[r.index].image}" alt="${esc(art[r.index].desc)}"><small>${r.change?'A change of direction':'Shared quality'}</small><strong>${esc(art[r.index].title)}</strong><span>${esc(r.why)}</span>`,'dna-next',`data-act="look:${r.index}"`)}</article>`).join('')}</div>
   </section>`:''}
   <details class="dna-about"><summary>How your portrait evolves</summary>
    <p>The four images draw first from your selected artwork, then your opening image, model favorite, liked work, saved Signature references, bookmarks, feeling pairings, Folio birthday curation and other visual choices. Studio examples fill unused spaces. Choose a thumbnail to inspect its source. Each dot on the ring represents one selection.</p>
    <p>Study counts, pairings and images refresh each time you visit. New work never switches on sharing. Your selected color accents remain until you remove them.</p>
   </details>
  </section>`;
  const view=root.querySelector('.dna');
  const restore=()=>{if(focus)[...view.querySelectorAll('[data-dna],#dna-live,#dna-collections')].find(el=>(el.dataset.dna||el.id)===focus)?.focus({preventScroll:true})};
  restore();
  if(lane===2)Promise.all(images.map(p=>localColors(p.image))).then(rows=>{
   if(!view.isConnected)return;
   view.querySelector('.dna-colors').innerHTML=rows.map((colors,i)=>`<div><img src="${esc(images[i].image)}" alt="${esc(images[i].title)}">${colors.map((hex,j)=>toggle(hex,swatch(hex),'dna-swatch',`aria-label="${hex} from ${esc(images[i].title)}" title="${hex}"`)).join('')||'<span>Sample unavailable</span>'}</div>`).join('');
   if(focus?.startsWith('cue:#')&&document.activeElement===document.body)restore();
  });
  const when=view.querySelector('#dna-when');
  if(when)when.onchange=()=>{studyIndex=+when.value;featured=0;draw();root.querySelector('#dna-when').focus({preventScroll:true})};
  const use=view.querySelector('#dna-collections'),past=view.querySelector('#cu-past');
  if(past)past.ontoggle=()=>{if(past.isConnected)historyOpen=past.open};
  if(use)use.onchange=()=>{
   state.useCollections=use.checked;
   if(!visual.length&&!keys.length&&!model&&!using&&!language)state.enabled=use.checked&&!!learned;
   save();draw('dna-collections');
  };
  view.querySelector('#dna-live').onchange=e=>{
   state.enabled=e.target.checked;save();draw('dna-live',state.enabled?'Atlas is active.':'Atlas paused.');
  };
  view.onclick=async e=>{
   const b=e.target.closest('[data-dna]');if(!b)return;
   const [op,k]=b.dataset.dna.split(':');
   if(op==='view')return;
   if(op==='forget'||op==='clear-collections'){
    if(!confirm(op==='forget'?'Forget this board across linked devices?':'Forget all saved curator boards across linked devices?'))return;
    const before={collections:state.collections,collectionEpoch:state.collectionEpoch,useCollections:state.useCollections,enabled:state.enabled};
    view.inert=true;
    view.querySelector('.dna-status').textContent='Saving collection changes…';
    state.collections=op==='forget'?memories.filter(r=>r.id!==k):[];
    if(!state.collections.length){
     state.collectionEpoch=crypto.randomUUID();state.useCollections=false;
     if(!visual.length&&!keys.length&&!model&&!using&&!language)state.enabled=false;
    }
    const saved=await save();
    if(!saved)Object.assign(state,before);
    if(view.isConnected){
     historyOpen=true;
     draw('dna-collections',saved?'Collection memory updated.':'Could not forget this board. Check browser storage and try again.');
    }
    return;
   }
   if(op==='lane'){lane=+k;return draw(b.dataset.dna)}
   if(op==='feature'){featured=+k;return draw(b.dataset.dna)}
   let message='';
   if(op==='mode')state.stretch=k==='stretch';
   else{
    const remove=keys.includes(k);
    if(!remove&&keys.length>=maxCues){view.querySelector('[role=status]').textContent='Remove an influence to make room for another.';return}
    state.keys=remove?keys.filter(key=>key!==k):[...keys,k];
    if(remove&&state.imported)state.imported=state.imported.filter(key=>key!==k);
    if(!visual.length&&!state.keys.length&&!model&&!usesHistory&&!using&&!language)state.enabled=false;
    if(!remove&&lane===0){featured=0;studyIndex=-1}
    message=remove?'Influence removed.':'Influence added.';
   }
   save();draw(op==='drop'?'lane:'+lane:b.dataset.dna,message);
  };
 }
 draw();
}

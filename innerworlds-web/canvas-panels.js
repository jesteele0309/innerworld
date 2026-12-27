import {rubric,review,cues,canvasPrefs,libraryWorks,scopedCue} from './living.js';
import {standards} from './calibration.js';
import {photo} from './engine.js';

export function reviewPanel({q,s,data,v,run,persist,status,option,idea,refresh}){
 const targets={...(v?{version:'This artwork'}:{}),project:'This project',identity:'Ongoing Artistic DNA'};
 const checks={protected:'All protected details survived.',history:'Original artwork and history are intact.',privacy:'No unwanted spending or disclosure occurred.'};
 const saved=review(v?.canvasReview?.ratings,v?.canvasReview?.checks);
 q('#lc-review-panel').innerHTML=`<h2>What worked?</h2>
 <p>One cue per scope. A choice for this artwork takes priority over a project or ongoing preference. Only the cue enters suggestions and generation.</p>
 <label>Remember for<select id="lc-scope">${Object.entries(targets).map(([k,text])=>option(k,text)).join('')}</select></label>
 <label>Creative cue<select id="lc-cue"></select></label><button class="soft" id="lc-remember">Save preference</button>
 <p id="lc-effective"></p><a href="#director">Ask Art Director for a critique →</a>
 ${v?`<h2>Review version ${s.versions.indexOf(v)+1}</h2><p>Judge the saved image from 1 (missed) to 5 (fully met). All three checks and a 5 for protection are required for approval.</p>
  ${rubric.map(([title,w],i)=>`<label>${title} · ${w}%<select data-score="${i}">${option('','Choose a rating')}${[1,2,3,4,5].map(n=>option(n,n,saved?.ratings[i]===n)).join('')}</select></label>`).join('')}
  ${Object.entries(checks).map(([key,title])=>`<label class="lc-tick"><input type="checkbox" data-check="${key}" ${saved?.checks[key]?'checked':''}>${title}</label>`).join('')}
  <p class="lc-check" id="lc-rating" aria-live="polite"></p>
  <button id="lc-record" class="primary">Save review</button>
  <p>Reviews apply to this version. Save the project to Folio to update its archived copy.</p>`:'<p>Open a work or save a branch to rate it.</p>'}
 <a href="#validation">Compare model results in Validation Lab →</a>
 <a href="#evolution">Model Evolution Studio →</a>`;
 const scope=q('#lc-scope'),cue=q('#lc-cue');
 function show(){
  const current=scope.value==='identity'?data.canvasPrefs?.cue:scope.value==='project'?s.canvasCue:v?.canvasCue;
  cue.innerHTML=option('',scope.value==='identity'?'Forget this preference':'Inherit broader preferences',!current)+
   (scope.value==='identity'?'':option('off','Use no cue here',current==='off'))+
   Object.entries(cues).map(([key,text])=>option(key,text,current===key)).join('');
  q('#lc-effective').textContent=scopedCue(data)?'In use · '+scopedCue(data):'No active cue.';
 }
 scope.onchange=show;show();
 q('#lc-remember').onclick=()=>run(async()=>{
  if(scope.value==='identity')data.canvasPrefs={...canvasPrefs(data.canvasPrefs),cue:cue.value};
  else{
   const target=scope.value==='project'?s:v;
   if(cue.value)target.canvasCue=cue.value;else delete target.canvasCue;
  }
  show();idea();refresh();
  if(await persist())status('Preference updated.');
 });
 if(!v)return;
 function score(){
  const row=review(rubric.map((_,i)=>+q('[data-score="'+i+'"]').value),Object.fromEntries(Object.keys(checks).map(key=>[key,q('[data-check="'+key+'"]').checked])));
  q('#lc-rating').textContent=row?row.score+' / 100 · '+(row.passed?'Ready for approval':'Needs review'):'Complete all five ratings.';
  q('#lc-record').disabled=!row;q('#lc-record').textContent=row?.passed?'Approve this version':'Save review';
  return row;
 }
 q('#lc-review-panel').addEventListener('input',score);score();
 q('#lc-record').onclick=()=>run(async()=>{
  const result=score();if(!result)return;
  v.canvasReview=result;
  if(await persist())status(result.passed?'Version approved.':'Review saved without approval.');
 });
}

// Render a clean derivative from selected pixels. Nothing is sent and no
// project identifiers, EXIF, ratings or application metadata are embedded.
async function exportSheet(chosen,live){
 const canvas=document.createElement('canvas'),cols=chosen.length===1?1:2;
 canvas.width=cols*680;canvas.height=Math.ceil(chosen.length/cols)*750;
 const g=canvas.getContext('2d');g.fillStyle='#f4f1e9';g.fillRect(0,0,canvas.width,canvas.height);
 for(const [i,{v}] of chosen.entries()){
  const img=await photo(v.image);if(!live())return;
  const k=Math.min(616/img.width,650/img.height),x=(i%cols)*680,y=Math.floor(i/cols)*750;
  g.drawImage(img,x+340-img.width*k/2,y+350-img.height*k/2,img.width*k,img.height*k);
  g.fillStyle='#322f2a';g.font='22px Georgia';g.fillText(String(i+1).padStart(2,'0'),x+32,y+714);
 }
 const url=canvas.toDataURL('image/jpeg',.93);
 if(!url.startsWith('data:image/jpeg'))throw Error('Try fewer works.');
 const a=document.createElement('a');a.href=url;a.download='Artwork-review.jpg';a.click();
}
export function atelierPanel({q,s,v,data,el,esc,option,run,status,persist,storeWork,openWork,live}){
 const panel=q('#lc-folio-panel');
 const sets=standards(data.standards);
 let filter={query:'',group:'',approved:false,recipe:''},matches=[];
 const selected=new Set();
 function show(){
  const groups=[...new Set(data.projects.map(x=>x.atelier).filter(Boolean))];
  const filters=canvasPrefs(data.canvasPrefs).filters;
  panel.innerHTML=`<h2>Private Ateliers</h2>
  <p>Your project includes the brief, references and all saved versions. Local previews must be saved as branches first.</p>
  <label>Project title<input type="text" id="lc-title" maxlength="90" value="${esc(s.title)}"></label>
  <label>Atelier<input type="text" id="lc-group" list="lc-groups" maxlength="60" placeholder="e.g. Fragments & Form" value="${esc(s.atelier)}"></label>
  <datalist id="lc-groups">${groups.map(g=>option(g,g)).join('')}</datalist>
  <button class="primary" id="lc-store" ${v?'':'disabled'}>Save project to Folio</button>
  ${v?'':'<p>Open an artwork or save a branch first.</p>'}
  <h2>Find a version</h2>
  <label>Saved searches<select id="lc-filters">${option('','All saved work')}${filters.map((f,i)=>option(i,f.name)).join('')}</select></label>
  <label>Atelier<select id="lc-bygroup">${option('','All Ateliers')}${groups.map(g=>option(g,g,filter.group===g)).join('')}</select></label>
  <label>Recipe<select id="lc-byrecipe">${option('','Any recipe')}${sets.map(r=>option(r.id,r.name+' · v'+r.rev,filter.recipe===r.id)).join('')}</select></label>
  <label>Title, medium, date or color code<input type="search" id="lc-find" maxlength="60" value="${esc(filter.query)}"></label>
  <label class="lc-tick"><input id="lc-approved" type="checkbox" ${filter.approved?'checked':''}>Approved versions only</label>
  <details><summary>Manage saved searches</summary>
   <label>Search name<input type="text" id="lc-filter-name" maxlength="60"></label>
   <div class="lc-row"><button class="soft" id="lc-pin">Save search</button><button id="lc-unpin">Remove selected search</button></div>
  </details>
  <p id="lc-count" role="status"></p><div id="lc-matches"></div>
  <p>Choose up to six visible works for a private contact sheet. The download includes artwork and sequence numbers only. Nothing is published.</p>
  <button class="soft" id="lc-sheet" disabled>Download contact sheet</button>
  <a href="#folio-map">Explore visual echoes →</a>`;
  q('#lc-store').onclick=()=>run(async()=>{
   const ok=await storeWork(q('#lc-title').value.trim(),q('#lc-group').value.trim());
   if(live()&&ok){show();status('Saved privately to Folio.')}
  });
  const list=q('#lc-filters');
  list.onchange=()=>{
   const f=list.value===''?{}:filters[+list.value];q('#lc-bygroup').value=f.group||'';q('#lc-byrecipe').value=f.recipe||'';
   if((f.recipe&&!q('#lc-byrecipe').value)||(f.group&&!q('#lc-bygroup').value)){
    q('#lc-matches').replaceChildren();q('#lc-sheet').disabled=true;q('#lc-count').textContent='This Atelier or recipe is no longer available.';return;
   }
   q('#lc-find').value=f.query||'';q('#lc-approved').checked=!!f.approved;results();
  };
  for(const id of ['#lc-find','#lc-approved','#lc-bygroup','#lc-byrecipe'])q(id).oninput=()=>{list.value='';results()};
  q('#lc-pin').onclick=()=>run(async()=>{
   const name=q('#lc-filter-name').value.trim();if(!name)throw Error('Name this search first.');
   if(filters.length>=32)throw Error('Remove an older search first.');
   data.canvasPrefs={...canvasPrefs(data.canvasPrefs),filters:[{...filter,name},...filters]};
   if(await persist()&&live()){show();q('#lc-filters').value='0';status('Search saved. Matching work appears automatically.')}
  });
  q('#lc-unpin').onclick=()=>run(async()=>{
   if(!list.value)throw Error('Choose a saved search first.');
   filters.splice(+list.value,1);data.canvasPrefs={...canvasPrefs(data.canvasPrefs),filters};
   if(await persist()&&live()){show();status('Search removed. Your artwork is unchanged.')}
  });
  q('#lc-sheet').onclick=()=>run(()=>exportSheet(matches.filter((_,i)=>selected.has(i)),live));
  results();
 }
 function results(){
  filter={query:q('#lc-find').value,group:q('#lc-bygroup').value,approved:q('#lc-approved').checked,recipe:q('#lc-byrecipe').value};
  matches=libraryWorks(data.projects,filter);selected.clear();
  q('#lc-count').textContent=matches.length+' matching versions';q('#lc-sheet').disabled=true;
  q('#lc-matches').innerHTML=matches.map(({p,v,index},i)=>`<div class="lc-entry">
    <button data-open-entry="${i}"><img src="${esc(v.image)}" loading="lazy" alt="">${esc(p.title)} · V${index+1}</button>
    <label class="lc-tick"><input type="checkbox" data-sheet="${i}">Include</label></div>`).join('');
  el.querySelectorAll('[data-open-entry]').forEach(b=>b.onclick=()=>run(()=>openWork(matches[+b.dataset.openEntry])));
  el.querySelectorAll('[data-sheet]').forEach(b=>b.onchange=()=>{
   if(b.checked&&selected.size>=6){b.checked=false;status('Choose up to six versions.');return}
   if(b.checked)selected.add(+b.dataset.sheet);else selected.delete(+b.dataset.sheet);
   q('#lc-sheet').disabled=!selected.size;
  });
 }
 show();
}

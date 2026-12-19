import {art,photo,readImage} from './engine.js';
import {studyImage,differences} from './director.js';
import {studies} from './validation.js';
import {styles,pigments,blankMix,qualities,titles,proportions,evidence,standards,record,guidance,clause} from './calibration.js';

const modes={mix:'Blend',horse:'Ivory',form:'Editorial',own:'My words',off:'None'};
const decisions={draft:'Recipe only',accept:'Keep this result',refine:'Refine this result',reject:'Reject this result'};
const controls={'':'Unrated',keep:'Keep',revise:'Refine',skip:'Leave out'};
const options=(map,key)=>Object.entries(map).map(([k,v])=>`<option value="${k}" ${k===key?'selected':''}>${v}</option>`).join('');
const fraction=x=>Math.round(x*100)+'%';

// A five-value map from a real local source. No prompt or remote renderer.
function proof(canvas,im,row,aspect){
 const [a]=proportions(row),p=row.power/100;
 const color=clause(row,1)&&row.roles[1]!=='own';
 const swatches=pigments[row.roles[1]==='horse'?'horse':row.left||'horse'];
 const textile=pigments[row.roles[1]==='form'?'form':row.right||'form'];
 const tint=row.roles[1]==='horse'?1:row.roles[1]==='form'?0:a/100;
 const w=canvas.width=270,h=canvas.height=aspect==='portrait'?405:aspect==='landscape'?180:270;
 const g=canvas.getContext('2d'),scale=Math.max(w/im.width,h/im.height);
 g.drawImage(im,(w-im.width*scale)/2,(h-im.height*scale)/2,im.width*scale,im.height*scale);
 const result=g.getImageData(0,0,w,h),d=result.data;
 const colors=swatches.map((hex,i)=>[1,3,5].map(k=>tint*parseInt(hex.slice(k,k+2),16)+(1-tint)*parseInt(textile[i].slice(k,k+2),16)));
 for(let i=0;i<d.length;i+=4){
  const band=Math.min(4,Math.floor((.299*d[i]+.587*d[i+1]+.114*d[i+2])/51.2));
  for(let k=0;k<3;k++)d[i+k]=color?colors[band][k]*p+(1-p)*band*63:band*63;
 }
 g.putImageData(result,0,0);
}
export function calibrationView({root,data,manager,save,go,esc}){
 const page=document.createElement('section'),s=data.s,link=data.link;
 root.replaceChildren(page);page.className='dna adr cq';
 const q=selector=>page.querySelector(selector);
 const live=()=>page.isConnected&&data.s===s&&data.link===link&&location.hash==='#calibration';
 const v=s.versions.find(item=>item.id===s.active);
 const sources=[...(v?[['Current canvas',v.image]]:[]),...s.refs.map((r,i)=>['Reference '+(i+1),r.image]),
  ...s.versions.filter(item=>item!==v).reverse().map(item=>['Version '+(s.versions.indexOf(item)+1),item.image]),
  ['Sample · Ivory Horse',art[0].image],['Sample · In Her Wake',art[11].image]];
 let source=0,base=1,study,comparison,im,token=0,saving=false;
 let current=standards(data.standards).find(r=>r.id===s.standard);
 const defaults=()=>({...blankMix(),name:'Ivory & indigo'});
 let draft=current?structuredClone(current):defaults();
 const dirty=()=>page.dataset.editing='true';
 const list=i=>sources.map(([label],j)=>`<option value="${j}" ${i===j?'selected':''}>${label}</option>`).join('');
 const message=t=>q('#cq-status').textContent=t;
 async function inspect(){
  const n=++token;im=study=comparison=null;
  page.querySelectorAll('[data-copy]').forEach(el=>el.disabled=true);
  q('#cq-map').hidden=true;q('#cq-reading').textContent='Reading light and edges…';
  q('#cq-image').src=sources[source][1];q('#cq-before').src=sources[base][1];
  try{
   const images=await Promise.all([photo(sources[source][1]),studyImage(sources[source][1]),studyImage(sources[base][1])]);
   if(!live()||token!==n)return;
   [im,study,comparison]=images;
   q('#cq-reading').textContent=study.rows.values[0]+' '+(source===base?'Choose a different comparison.':differences(study,comparison));
   q('#cq-palette').innerHTML=study.palette.map(c=>`<i style="background:${c}" title="${c}"></i>`).join('');
   page.querySelectorAll('[data-copy]').forEach(el=>el.disabled=false);
   q('#cq-map').hidden=false;update();
  }catch{if(live()&&token===n)q('#cq-reading').textContent='Image unavailable. Choose another artwork.'}
 }
 function update(){
  const [a,b]=proportions(draft);
  q('#cq-ratio').textContent=a+b?`${a}% ${styles[draft.left||'horse']} · ${b}% ${styles[draft.right||'form']}`:'No blend';
  q('#cq-power').textContent=draft.power+'%';
  if(im)proof(q('#cq-map'),im,draft,s.aspect);
  const info=evidence(data,draft);
  const guide=guidance(draft);
  q('#cq-text').textContent=guide||'No influence. Raise a weight and the strength, or enable a quality.';
  q('#cq-idea').textContent=info.idea||'No suggested change.';
  q('#cq-lab').textContent=info.lab?info.total+' Lab pairs · '+info.lab:'No matching Lab comparisons yet. A visual difference alone cannot tell you which work feels right.';
  q('#cq-total').textContent=info.reviews+' saved reviews in this series';
  titles.forEach((_,i)=>{
   const c=info.counts[i];
   q('#cq-row'+i).textContent=clause(draft,i)||'Excluded';
   q('#cq-evidence'+i).textContent=info.reviews?`${c.keep} kept · ${c.revise} to refine · ${c.skip} left out`:'';
   q('#cq-own'+i).hidden=draft.roles[i]!=='own';
  });
  q('#cq-apply').disabled=!guide||data.variations?.enabled===false;
 }
 function draw(){
  ++token;im=null;
  const rows=standards(data.standards);
  page.dataset.editing=sources.some(([label])=>label.startsWith('Private file'))?'true':'false';
  page.innerHTML=`<div class="dna-title"><a href="#studio">← Studio</a><a href="#validation">Validation Lab →</a></div>
   <div class="adr-heading"><div><small>Artist calibration · On device</small><h1>Your standard</h1></div>
    <p>Compare two works. Decide what belongs in the next one. Your choices stay in this recipe until you apply it.</p></div>
   <div class="adr-layout"><div class="cq-left">
    <div class="cq-pair"><label>Review<select id="cq-art">${list(source)}</select><img id="cq-image" alt="Work under review"></label>
     <label>Compare to<select id="cq-base">${list(base)}</select><img id="cq-before" alt="Comparison work"></label></div>
    <label class="cq-import">Compare your own files<input type="file" id="cq-import" multiple accept="image/jpeg,image/webp,image/png"></label>
    <p>Choose one or two images. Files added here clear when you leave. They stay out of sync and AI requests.</p>
    <div class="cq-proof"><canvas id="cq-map" aria-label="Five-value composition study"></canvas>
     <div><small>Local composition study</small><p>Five values in the Studio frame. Color previews the recipe palette only. No image generation.</p>
     <div class="adr-swatches" id="cq-palette"></div><p id="cq-reading"></p></div></div>
    <p class="cq-sub">Swatches and percentages describe the first image. Changes compare 64 × 64 samples.</p>
    <div class="cq-call"><small>What to check next</small><p id="cq-idea"></p><p id="cq-lab"></p></div>
   </div><div>
    <div class="adr-line"><small>${current?'Revision '+current.rev:'New style recipe'}</small>
     <button class="soft" id="cq-new">New recipe</button></div>
    <label>Saved recipes and earlier versions<select id="cq-history"><option value="">Select a revision</option>${rows.map(x=>`<option value="${x.id}" ${current?.id===x.id?'selected':''}>${esc(x.name)} · v${x.rev} · ${decisions[x.result]}${s.standard===x.id?' (active)':''}</option>`).join('')}</select></label>
    <div class="adr-line">${s.standard?'<button class="soft" id="cq-pause">Pause for this project</button>':''}
     ${current?'<button class="soft" id="cq-delete">Forget this revision</button>':''}</div>
    <label>Recipe name<input id="cq-name" type="text" maxlength="48" value="${esc(draft.name)}"></label>
    <label>Study<select id="cq-study" ${current?'disabled':''}>${options(Object.fromEntries(Object.entries(studies).map(([k,v])=>[k,v.name])),draft.study)}</select></label>
    <div class="adr-line"><h2>Influences</h2><button class="soft" id="cq-reset">Reset mix</button></div>
    <small id="cq-ratio"></small>
    ${[['a',styles[draft.left||'horse']],['b',styles[draft.right||'form']],['power','Overall strength']].map(([key,name])=>`<label>${name} <output id="cq-${key}">${draft[key]}${key==='power'?'%':''}</output><input type="range" min="0" max="100" value="${draft[key]}" data-weight="${key}"></label>`).join('')}
    <p>Weights express your intent. They don’t guarantee proportions in the result. Set both weights to zero to silence all roles.</p>
    <h2>What carries forward?</h2><p id="cq-total"></p>
    ${titles.map((label,i)=>`<div class="cq-role"><div class="adr-line"><b>${label}</b><button class="soft" data-copy="${i}">Use reading from first image</button></div><div class="cq-pair">
     <select aria-label="${label} source" data-cq-role="${i}">${options(modes,draft.roles[i])}</select>
     <select aria-label="${label} feedback" data-mark="${i}">${options(controls,draft.marks[i])}</select></div>
     <input type="text" maxlength="145" placeholder="Describe the quality to carry forward" aria-label="${label} direction" data-word="${i}" id="cq-own${i}" value="${esc(draft.words[i])}">
     <p id="cq-row${i}"></p><span id="cq-evidence${i}"></span></div>`).join('')}
    <button id="cq-another" class="soft">Start a fresh review</button>
    <label>How did this result feel?<select id="cq-result">${options(decisions,draft.result)}</select></label>
    <p>Only marked qualities count as feedback when you save a review. Rejecting a work doesn’t reject every detail.</p>
    <details><summary>Review the exact style guidance</summary><pre id="cq-text"></pre></details>
    <p>Saved revisions sync with your linked Studio. Applying sends the style instructions with future AI briefs and enabled suggestions for this project. Prior images and prompts stay intact.</p>
    ${data.variations?.enabled===false?'<p>Personalization is off. Enable it in your preferences to apply.</p>':''}
    <div class="adr-line"><button class="soft" id="cq-save">Save only</button><button class="primary" id="cq-apply">Apply in Studio →</button></div>
    <p id="cq-status" role="status"></p>
   </div></div>`;
  inspect();update();
  q('#cq-art').onchange=e=>{source=+e.target.value;inspect()};
  q('#cq-base').onchange=e=>{base=+e.target.value;inspect()};
  q('#cq-import').onchange=async e=>{
   const files=[...e.target.files];if(!files.length)return;
   if(files.length>2)return message('Choose up to two images.');
   const n=++token;dirty();
   try{
    const images=await Promise.all(files.map(f=>readImage(f,1400)));
    if(!live()||token!==n)return;
    source=sources.length;images.forEach(src=>sources.push(['Private file '+(sources.length+1),src]));
    if(images.length===2)base=source+1;
    q('#cq-art').innerHTML=list(source);q('#cq-base').innerHTML=list(base);message('');inspect();
   }catch(e){if(live()&&token===n)message(e.message)}
  };
  page.oninput=e=>{
   const t=e.target,d=t.dataset;
   if(d.weight){draft[d.weight]=+t.value;q('#cq-'+d.weight).textContent=t.value}
   else if(d.cqRole!==undefined)draft.roles[d.cqRole]=t.value;
   else if(d.mark!==undefined)draft.marks[d.mark]=t.value;
   else if(d.word!==undefined)draft.words[d.word]=t.value;
   else if(t.id==='cq-name')draft.name=t.value;
   else if(t.id==='cq-result')draft.result=t.value;
   else if(t.id==='cq-study'){
    const name=['Ivory & indigo','Sculptural editorial','My blend'].includes(draft.name)?
     ({horse:'Ivory & indigo',form:'Sculptural editorial',custom:'My blend'})[t.value]:draft.name;
    draft={...blankMix(t.value),name};draw();
   }else return;
   dirty();update();
  };
  page.querySelectorAll('[data-copy]').forEach(el=>el.onclick=()=>{
   if(!study)return;
   const i=+el.dataset.copy;
   draft.roles[i]='own';draft.words[i]=study.rows[qualities[i]][1];
   q('[data-cq-role="'+i+'"]').value='own';q('#cq-own'+i).value=draft.words[i];
   dirty();update();q('#cq-own'+i).focus();
  });
  q('#cq-reset').onclick=()=>{draft={...draft,...blankMix(draft.study)};delete draft.left;delete draft.right;draw();dirty()};
  q('#cq-history').onchange=e=>{
   current=rows.find(x=>x.id===e.target.value);
   draft=current?structuredClone(current):defaults();draw();
  };
  q('#cq-new').onclick=()=>{current=null;draft=defaults();draw()};
  q('#cq-another').onclick=()=>{
   draft.roles=draft.roles.map((r,i)=>draft.marks[i]==='skip'?'off':r);
   draft.result='draft';draft.marks.fill('');delete draft.vote;draw();dirty();
   q('#cq-art').focus();
  };
  q('#cq-save').onclick=()=>persist('save');
  q('#cq-apply').onclick=()=>persist('apply');
  if(current)q('#cq-delete').onclick=()=>persist('delete');
  if(s.standard)q('#cq-pause').onclick=()=>persist('pause');
 }
 async function persist(action){
  if(saving||!live())return;
  if(manager.busy||manager.conflict||manager.collision)return message('Resolve Studio sync before saving.');
  saving=true;page.inert=true;
  try{
   if(action==='delete'){
    if(!confirm('Forget this revision and its votes across linked Studio devices? Past artwork and saved prompts remain.'))return;
    data.standards=standards(data.standards).filter(r=>r.id!==current.id);
    for(const work of [s,...data.projects])if(work.standard===current.id)delete work.standard;
    current=undefined;draft=defaults();
   }else if(action==='pause')delete s.standard;
   else{
    if(!current||JSON.stringify(draft)!==JSON.stringify(current)){
     data.standards=record(data.standards,draft,current);
     current=data.standards[0];draft=structuredClone(current);
    }
    if(action==='apply')s.standard=current.id;
   }
   message('Saving…');
   const saved=await save();
   if(!live())return;
   if(saved&&action==='apply'){go('studio');return}
   draw();message(saved?(action==='delete'?'Revision forgotten.':action==='pause'?'Recipe paused.':'Changes saved.'):'Changes are only in this tab. Check storage before leaving.');
  }catch(e){message(e.message)}
  finally{saving=false;page.inert=false}
 }
 draw();
}

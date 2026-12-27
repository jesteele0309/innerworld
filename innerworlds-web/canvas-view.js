import {draftEntry,draftRoom} from './draft-view.js';
import {art,readImage,photo,measure,reading,palette} from './engine.js';
import {roles,buildPrompt} from './atelier-state.js';
import {studyImage} from './director.js';
import {areaEditor} from './director-area.js';
import {styles,pigments,standards,blankMix,activeStandard,guidance,proportions,record,qualities,titles,clause} from './calibration.js';
import {controls,frames,tuning,hasEdit,renderProof,presets,mixColors,checkBrief,scopedCue} from './living.js';
import {reviewPanel,atelierPanel} from './canvas-panels.js';

const ivory=pigments.horse;
const tabs={direct:'Direct',mix:'Mix',protect:'Protect',review:'Review',folio:'Ateliers'};
const range=(key,label,min,max,n)=>`<div class="lc-range"><label for="lc-${key}">${label}</label>
 <input id="lc-${key}" type="range" min="${min}" max="${max}" value="${n}" data-slider="${key}">
 <input type="number" aria-label="${label} value" min="${min}" max="${max}" value="${n}" data-numeric="${key}"></div>`;
const optical=t=>controls.filter(([k])=>t[k]).map(([k,label])=>label+' '+t[k]).join(' · ');

export function livingCanvas({root,data,save,esc,go,request,valid,signal,commit,pick,attach,importWork,compare,storeWork,openWork,dirty}){
 const s=data.s,v=s.versions.find(x=>x.id===s.active),idx=s.versions.indexOf(v),field=v?'change':'draft';
 const demo=!v&&!s.refs.length,src=v?.image||s.refs[0]?.image||art[0].image;
 const el=document.createElement('section');el.className='lc adr';root.replaceChildren(el);
 const q=sel=>el.querySelector(sel),each=(sel,fn)=>el.querySelectorAll(sel).forEach(fn);
 const live=()=>!signal.aborted&&valid()&&el.isConnected;
 const option=(key,label,on)=>`<option value="${esc(key)}" ${on?'selected':''}>${esc(label)}</option>`;
 const options=(map,key)=>Object.entries(map).map(([k,name])=>option(k,name,key===k)).join('');
 const status=t=>{if(live())q('#lc-status').textContent=t};
 const changed=()=>{el.dataset.editing='true';dirty()};
 const persist=async()=>{const ok=await save();if(live()&&ok)el.dataset.editing=String(previewMix);return ok};
 let busy=false;
 async function run(fn){
  if(!live()||busy)return;
  busy=true;el.inert=true;status('');
  try{await fn()}catch(e){status(e.message||'Please try again.')}
  finally{busy=false;el.inert=false}
 }
 const versions=s.versions.map((x,i)=>({x,i,parent:s.versions.findIndex(y=>y.id===x.parent)}));
 const t=tuning((v||s).canvasSettings);
 const active=activeStandard(data);
 const saved=standards(data.standards);
 let recipe=active,work=structuredClone(active||{...blankMix('custom'),name:'Studio mix'});
 const tag=v?'V'+(idx+1)+(v.draftRecipe?' · Final':''):demo?'Example · Ivory Horse':'Reference 1';
 const steps=Object.entries(tabs).map(([key,label])=>`<button type="button" data-tab="${key}" aria-pressed="false" aria-controls="lc-${key}-panel">${label}</button>`).join('');
 el.innerHTML=`<div class="lc-head"><div><small>Studio &nbsp; / &nbsp; ${tag}</small><h1>Living Canvas</h1></div>
  <div class="lc-row"><a href="#studio">Studio</a>${v?.draftRecipe?'<button class="soft" data-act="download">Download PNG</button>':''}<button id="lc-focus" class="soft" aria-pressed="false">Focus</button>
  <button class="primary" id="lc-save">Save to Folio</button></div></div>
 <div class="lc-space">
  <div class="lc-work">
   <div class="lc-tools"><span class="lc-tag">On-device study</span><div class="lc-row">
    <button id="lc-out" aria-label="Zoom out">−</button><button id="lc-fit" aria-label="Fit artwork">Fit</button>
    <button id="lc-in" aria-label="Zoom in">+</button><button id="lc-compare" aria-pressed="false">Compare</button></div></div>
   <div class="lc-port" tabindex="0" aria-label="Artwork. Zoom in and scroll to inspect the surface.">
    <div class="lc-plane"><div class="lc-paper">
     <canvas id="lc-art" aria-label="Local treatment of the selected image">Use Studio to view the original.</canvas>
     <img id="lc-old" alt="Comparison" hidden><div class="lc-line" hidden></div><div class="adr-layer"></div>
    </div></div>
   </div>
   <div class="lc-reveal" hidden><select id="lc-peer" aria-label="Compare against">
    <option value="">Untreated original</option>${versions.filter(o=>o.x!==v).map(({i})=>option(i,'Version '+(i+1))).join('')}</select>
    <input id="lc-split" type="range" aria-label="Comparison divider" min="0" max="100" value="50"></div>
   <div class="lc-caption"><span id="lc-meta">Preparing study…</span><div id="lc-chips"></div></div>
   <div class="lc-track" aria-label="Versions">
   ${versions.map(({x,i,parent})=>`<button data-branch="${i}" aria-pressed="${x===v}" title="${esc(x.label)}"><img alt="" src="${esc(x.image)}"><span>V${i+1}${parent>=0?' ← V'+(parent+1):''}</span></button>`).join('')}
   <label class="lc-upload">＋ Open image<input id="lc-open" type="file" accept="image/png,image/jpeg,image/webp"></label>
   ${s.versions.length>1?'<button class="soft" id="lc-combine">Combine versions</button>':''}</div>
   <p role="status" id="lc-status"></p>
  </div>
  <aside class="lc-panel"><div class="lc-tabs" aria-label="Creative tools">${steps}</div>
  <div id="lc-direct-panel" data-panel="direct">
   <label>${v?'What should change?':'Creative brief'}<textarea id="lc-words" maxlength="${v?800:1650}" rows="3">${esc(s[field])}</textarea></label>
   <div class="lc-row" id="lc-ideas"><button id="lc-use" class="soft">Use suggestion</button><button id="lc-next">Another idea ↻</button></div>
   <label>Keep intact<textarea id="lc-keep" maxlength="800" rows="2" placeholder="The gaze, the angle of the head…">${esc(s.keep)}</textarea></label>
   <div class="lc-check" id="lc-check" aria-live="polite"></div>
   ${draftEntry}
   <h2>Light & surface</h2>
   <div class="lc-presets">${Object.keys(presets).map((key,i)=>`<button data-preset="${i}">${key}</button>`).join('')}</div>
   <label>Framing<select id="lc-frame">${options(frames,t.frame)}</select></label>
   ${controls.map(([k,label,min,max])=>range(k,label,min,max,t[k])).join('')}
   <p>These controls adjust the image locally. Words guide generation. Save a branch to carry these pixels into an edit.</p>
   <button id="lc-branch" class="primary" disabled>Save study as a branch</button>
   <details><summary>Review the generation brief</summary><pre id="lc-prompt"></pre></details>
   <a href="#studio" class="soft" id="lc-handoff">Review in Studio →</a>
   <p>Cloud generation is a separate action. Standard images and edits cost 2 credits. Personal FLUX has separate billing.</p>
  </div>
  <div id="gd-panel" data-panel="drafts" hidden></div>
  <div id="lc-mix-panel" data-panel="mix" hidden>
   <h2>Reference board</h2><div id="lc-refs"></div>
   <label class="lc-upload">＋ Add references<input type="file" id="lc-add" multiple accept="image/png,image/jpeg,image/webp"></label>
   <button id="lc-refmix" class="soft">Combine references</button>
   <h2>Artistic DNA Mixer</h2><p>Start with a recipe or select a different source for each quality. Weights describe your intent.</p>
   <label>Starting recipe<select id="lc-recipe">${option('','New blend',!active)}${saved.map(r=>option(r.id,r.name+' · v'+r.rev,active?.id===r.id)).join('')}</select></label>
   <label>Name<input type="text" id="lc-recipe-name" maxlength="48"></label>
   <div class="lc-drivers"><label>Influence A<select id="lc-left">${options(styles,'horse')}</select></label>
   <label>Influence B<select id="lc-right">${options(styles,'form')}</select></label></div>
   ${[['a','Weight A'],['b','Weight B'],['power','Overall strength']].map(([k,label])=>range(k,label,0,100,work[k])).join('')}
   <p id="lc-weight"></p><div id="lc-roles"></div>
   <details><summary>Inspect the mix</summary><pre id="lc-guide"></pre></details>
   <button class="primary" id="lc-apply">Apply recipe to project</button>
   <button class="soft" id="lc-discard" hidden>Discard unapplied mix</button>
   <a href="#calibration">Review or forget recipes →</a>
  </div>
  <div id="lc-protect-panel" data-panel="protect" hidden>
   ${v?'<div id="adr-area"></div>':'<p>Keep this original as a version to mark exact areas.</p><button id="gd-original" class="soft">Keep original for protection</button>'}
   <a href="#director">Open Art Director →</a>
  </div>
  <div id="lc-review-panel" data-panel="review" hidden></div>
  <div id="lc-folio-panel" data-panel="folio" hidden></div>
  </aside>
 </div>`;
 const c=q('#lc-art'),port=q('.lc-port'),paper=q('.lc-paper'),plane=q('.lc-plane'),words=q('#lc-words');
 let im,study,zoom=1,scheduled,currentTab='direct',ideaIndex=0,previewMix=false,colors=ivory;
 const readArea=v?areaEditor(el,v.area,()=>{
  try{const area=readArea();if(area){t.frame='original';v.area=area}else delete v.area;
   q('#lc-frame').value=t.frame;update()}catch(e){status(e.message);q('#lc-branch').disabled=true}
 }):()=>null;
 const suggestions=()=>[scopedCue(data)||study?.revision||'Leave a quiet field around the subject.',
  'Let one warm highlight meet a cool, connected shadow. Keep the other planes quiet.',
  'Break the surface with a dry mark. Keep one crisp edge in the focal area.'];
 function idea(){words.placeholder=suggestions()[ideaIndex];q('#lc-ideas').hidden=!!words.value}
 q('#lc-next').onclick=()=>{ideaIndex=(ideaIndex+1)%3;idea()};
 q('#lc-use').onclick=()=>{if(!words.value){words.value=words.placeholder;words.dispatchEvent(new Event('input'));words.focus()}};
 words.oninput=()=>{s[field]=words.value;idea();update()};
 q('#lc-keep').oninput=e=>{s.keep=e.target.value;update()};
 function layout(){
  if(!c.width||!port.clientWidth)return;
  const w=port.clientWidth,h=port.clientHeight;
  const scale=Math.min((w-32)/c.width,(h-32)/c.height)*zoom;
  paper.style.width=c.width*scale+'px';paper.style.height=c.height*scale+'px';
  plane.style.width=Math.max(w,c.width*scale+32)+'px';plane.style.height=Math.max(h,c.height*scale+32)+'px';
  q('#lc-fit').textContent=zoom===1?'Fit':Math.round(zoom*100)+'%';
 }
 function magnify(value){
  zoom=Math.min(4,Math.max(1,value));layout();
  port.scrollLeft=(port.scrollWidth-port.clientWidth)/2;port.scrollTop=(port.scrollHeight-port.clientHeight)/2;
 }
 const observer=new ResizeObserver(layout);observer.observe(port);
 signal.addEventListener('abort',()=>{observer.disconnect();clearTimeout(scheduled)},{once:true});
 q('#lc-in').onclick=()=>magnify(zoom+.5);q('#lc-out').onclick=()=>magnify(zoom-.5);q('#lc-fit').onclick=()=>magnify(1);
 let drag;
 port.onpointerdown=e=>{
  if(zoom===1||e.button!==0||e.target.closest('.adr-layer'))return;
  port.setPointerCapture(e.pointerId);drag={x:e.clientX+port.scrollLeft,y:e.clientY+port.scrollTop};
 };
 port.onpointermove=e=>{if(drag){port.scrollLeft=drag.x-e.clientX;port.scrollTop=drag.y-e.clientY}};
 port.onlostpointercapture=()=>{drag=null};
 function compareMode(on){
  q('#lc-compare').setAttribute('aria-pressed',on);q('.lc-reveal').hidden=!on;
  q('.lc-line').hidden=q('#lc-old').hidden=!on;
  if(on)q('#lc-peer').onchange();
 }
 q('#lc-compare').onclick=()=>{if(currentTab==='protect')tab('direct');compareMode(q('#lc-old').hidden)};
 q('#lc-peer').onchange=()=>{
  const key=q('#lc-peer').value;q('#lc-old').src=key===''?src:s.versions[+key].image;
  q('#lc-split').oninput();
 };
 q('#lc-split').oninput=()=>paper.style.setProperty('--split',q('#lc-split').value+'%');
 q('#lc-focus').onclick=e=>{const on=el.classList.toggle('lc-focus');e.currentTarget.textContent=on?'Exit focus':'Focus';e.currentTarget.setAttribute('aria-pressed',on)};
 const clearDrafts=draftRoom({q,tab,live,run,commit,readArea,s,src,demo,field,settings:t,
  context:()=>({image:im,colors,recipe:active?.name,pending:previewMix}),status,layout,esc,compareMode});
 if(!v)q('#gd-original').onclick=()=>run(async()=>{
  if(!allowReplacement())return;
  await importWork(src);
 });
 signal.addEventListener('abort',clearDrafts,{once:true});
 function tab(key){
  if(currentTab==='drafts'&&key!=='drafts'){clearDrafts();compareMode(false)}
  if(key==='drafts'){
   clearTimeout(scheduled);
   currentTab=key;
   each('[data-tab]',b=>b.setAttribute('aria-pressed','false'));
   each('[data-panel]',p=>p.hidden=p.dataset.panel!==key);
   q('.lc-panel').scrollTop=0;
   return;
  }
  currentTab=key;each('[data-tab]',b=>b.setAttribute('aria-pressed',b.dataset.tab===key));
  each('[data-panel]',p=>p.hidden=p.dataset.panel!==key);
  el.classList.toggle('lc-mark',key==='protect');if(['protect','review','folio'].includes(key)){compareMode(false);magnify(1)}
  q('.lc-panel').scrollTop=0;refresh();
 }
 each('[data-tab]',b=>b.onclick=()=>tab(b.dataset.tab));
 function referenceList(){
  q('#lc-refs').innerHTML=s.refs.map((r,i)=>`<div class="lc-ref"><img src="${esc(r.image)}" alt="Reference ${i+1}"><select aria-label="Role of reference ${i+1}" data-ref="${i}">${roles.map(role=>option(role,role,r.role===role)).join('')}</select><button data-remove="${i}" aria-label="Remove reference ${i+1}">×</button></div>`).join('');
  each('[data-ref]',x=>x.onchange=()=>{s.refs[+x.dataset.ref].role=x.value;attach();update()});
  each('[data-remove]',x=>x.onclick=()=>run(async()=>{if(!allowReplacement())return;s.refs.splice(+x.dataset.remove,1);attach();await persist();if(live())go('canvas')}));
  q('#lc-refmix').hidden=s.refs.length<2;
 }
 q('#lc-add').onchange=e=>run(async()=>{
  const files=[...e.target.files];if(!files.length||!allowReplacement())return;
  if(s.refs.length+files.length>7)throw Error('Select up to seven references in total.');
  const incoming=await Promise.all(files.map(async f=>{const image=await readImage(f,1080);return {image,role:'visual language',stats:await measure(image)}}));
  if(!live())return;s.refs.push(...incoming);attach();await persist();if(live())go('canvas');
 });
 q('#lc-open').onchange=e=>run(async()=>{
  const file=e.target.files[0];if(!file||!allowReplacement())return;
  const image=await readImage(file);if(live())await importWork(image);
 });
 each('[data-branch]',b=>b.onclick=()=>run(()=>allowReplacement()&&pick(s.versions[+b.dataset.branch])));
 if(q('#lc-combine'))q('#lc-combine').onclick=()=>compare(s.versions);
 q('#lc-refmix').onclick=()=>compare(s.refs);
 function markMix(){
  previewMix=true;el.dataset.editing='true';q('#lc-discard').hidden=false;
 }
 function allowReplacement(){
  return !previewMix||confirm('Discard this unapplied mix? Cancel to apply it first.');
 }
 q('#lc-discard').onclick=()=>run(async()=>{
  recipe=active;work=structuredClone(active||{...blankMix('custom'),name:'Studio mix'});
  q('#lc-recipe').value=active?.id||'';previewMix=false;q('#lc-discard').hidden=true;
  mixer();refresh();await persist();
 });
 for(const side of ['left','right'])q('#lc-'+side).onchange=e=>{work[side]=e.target.value;markMix();refresh()};
 function setValue(k,n){
  q('[data-slider="'+k+'"]').value=n;q('[data-numeric="'+k+'"]').value=n;
 }
 function adjust(k,n){
  setValue(k,n);
  if(['a','b','power'].includes(k)){work[k]=n;markMix();refresh()}
  else{t[k]=n;update()}
 }
 each('[data-slider]',a=>a.oninput=()=>adjust(a.dataset.slider,+a.value));
 each('[data-numeric]',a=>a.onchange=()=>adjust(a.dataset.numeric,Math.max(+a.min,Math.min(+a.max,Math.round(+a.value)))));
 each('[data-preset]',b=>b.onclick=()=>{
  const values=Object.values(presets)[+b.dataset.preset];
  controls.forEach(([k],i)=>{t[k]=values[i];setValue(k,t[k])});update();
 });
 q('#lc-frame').onchange=e=>{t.frame=e.target.value;update()};
 function mixer(){
  q('#lc-left').value=work.left||'horse';q('#lc-right').value=work.right||'form';
  q('#lc-recipe-name').value=work.name;
  for(const k of ['a','b','power'])setValue(k,work[k]);
  const choices={mix:'Blend',horse:'Ivory',form:'Editorial',own:'My words',off:'Leave out'};
  q('#lc-roles').innerHTML=qualities.map((k,i)=>`<label>${titles[i]}<select data-lens-choice="${i}">${options(choices,work.marks[i]==='skip'?'off':work.roles[i])}
   ${s.refs.map((r,j)=>option('r'+j,'Reference '+(j+1))).join('')}
   ${saved.map((r,j)=>option('s'+j,r.name+' · v'+r.rev)).join('')}</select>
   <textarea rows="2" data-own="${i}" maxlength="145" ${work.roles[i]==='own'?'':'hidden'}>${esc(work.words[i])}</textarea></label>`).join('');
  each('[data-lens-choice]',x=>x.onchange=()=>run(async()=>{
   el.dataset.editing='true';const i=+x.dataset.lensChoice,code=x.value;let value='';
   if(/^r\d+$/.test(code))value=(await studyImage(s.refs[+code.slice(1)].image)).rows[qualities[i]][1];
   if(/^s\d+$/.test(code))value=clause(saved[+code.slice(1)],i);
   if(!live())return;
   if(!Object.hasOwn(choices,code)&&!value){x.value=work.roles[i];throw Error('This source excludes that quality. Choose another.')}
   const own=q('[data-own="'+i+'"]');
   work.roles[i]=value?'own':code;work.marks[i]='';own.hidden=work.roles[i]!=='own';
   if(value)work.words[i]=own.value=value.slice(0,145);
   markMix();refresh();
  }));
  each('[data-own]',x=>x.oninput=()=>{work.words[x.dataset.own]=x.value;markMix();refresh()});
 }
 q('#lc-recipe').onchange=e=>{
  if(!allowReplacement()){e.target.value=recipe?.id||'';return}
  recipe=saved.find(r=>r.id===e.target.value);
  work=structuredClone(recipe||{...blankMix('custom'),name:'Studio mix'});
  markMix();mixer();refresh();
 };
 q('#lc-recipe-name').oninput=e=>{work.name=e.target.value;markMix();refresh()};
 q('#lc-apply').onclick=()=>run(async()=>{
  if(data.variations?.enabled===false)throw Error('Enable personalization before applying a recipe.');
  if(!guidance(work))throw Error('Enable at least one quality and raise the strength.');
  if(!recipe||JSON.stringify(recipe)!==JSON.stringify(work)){
   data.standards=record(saved,{...work,result:'draft'},recipe);recipe=data.standards[0];
  }
  s.standard=recipe.id;
  if(await persist()&&live())go('canvas');
 });
 function refresh(){
  if(!live())return;
  const [a,b]=proportions(work);
  q('#lc-weight').textContent=`${a}% ${styles[work.left||'horse']} · ${b}% ${styles[work.right||'form']} · ${work.power}% strength. ${previewMix?'Preview only. Apply before leaving this tool.':''}`;
  q('#lc-guide').textContent=guidance(work)||'No optional style.';
  q('#lc-frame').disabled=!!v?.area;
  const issues=checkBrief({words:words.value,keep:s.keep,refs:s.refs,area:v?.area,frame:t.frame});
  q('#lc-check').textContent=issues.join(' ')||(v?.area?'Pixel protection active · '+v.area.boxes.length+' areas':'No obvious conflict. Review the brief before generation.');
  q('#lc-prompt').textContent=buildPrompt(request(v?'edit':'generate'));
  clearTimeout(scheduled);q('#lc-branch').disabled=true;q('#gd-start').disabled=true;
  scheduled=setTimeout(paint,65);
 }
 function update(){(v||s).canvasSettings={...t};changed();refresh()}
 function paint(){
  if(!live()||!im||currentTab==='drafts')return;
  try{
   const base=s.refs.length?palette(s.refs):study.palette;
   const r=currentTab==='mix'?work:active;
   const influence=r&&clause(r,1)&&['mix','horse','form'].includes(r.roles[1])?r.power:0;
   const ratio=r?.roles[1]==='form'?0:r?.roles[1]==='horse'?100:r?proportions(r)[0]:50;
   const left=pigments[r?.roles[1]==='horse'?'horse':r?.left||'horse'];
   const right=pigments[r?.roles[1]==='form'?'form':r?.right||'form'];
   const four=list=>[list[0],list[1],list[3],list[4]];
   colors=mixColors(mixColors(four(left),four(right),ratio),base,influence);
   q('#lc-chips').innerHTML=colors.map(hex=>`<i style="background:${hex}" title="${hex}"></i>`).join('');
   const reviewing=currentTab==='review'||currentTab==='folio';
   const sample=reviewing?tuning():currentTab==='mix'?{...t,tone:Math.max(t.tone,55)}:t;
   renderProof(im,c,sample,colors,readArea());
   q('#lc-meta').textContent=tag+' · '+(currentTab==='mix'?'Palette preview · no generation':reviewing?'Saved pixels':hasEdit(t)?'Local preview · unsaved pixels':'Original pixels');
   q('#lc-branch').disabled=!hasEdit(t);
   q('#gd-start').disabled=false;
   q('#gd-start').textContent=previewMix?'Review unapplied mix →':'Explore 3 drafts →';
   layout();
  }catch(e){status(e.message);q('#lc-branch').disabled=true}
 }
 q('#lc-branch').onclick=()=>run(async()=>{
  if(!allowReplacement())return;
  const canvas=document.createElement('canvas'),area=readArea();
  const preserved=renderProof(im,canvas,t,colors,area,Infinity);
  const image=canvas.toDataURL('image/png');
  if(!image.startsWith('data:image/png;base64,'))throw Error('Unable to create the image. Your original is unchanged.');
  await commit({src,image,area,preserved,colors,settings:{...t},label:[frames[t.frame],optical(t)].filter(Boolean).join(' · '),demo});
 });
 const shared={q,el,data,s,v,esc,live,run,persist,status,changed,idea,refresh,option,storeWork,openWork:item=>allowReplacement()&&openWork(item),tab};
 reviewPanel(shared);atelierPanel(shared);
 el.addEventListener('click',e=>{if(e.target.closest('a[href]')&&!allowReplacement())e.preventDefault()});
 q('#lc-save').onclick=()=>{tab('folio');q('#lc-title').focus()};
 referenceList();mixer();idea();tab('direct');
 Promise.all([photo(src),studyImage(src)]).then(([image,stats])=>{
  if(!live())return;im=image;study=stats;idea();paint();
 }).catch(()=>status('Could not load this artwork. Open another image or return to Studio.'));
}

import {canvasState,directions,groups,proposal} from './journey.js';
import {art,photo} from './engine.js';
import {describeImage} from './curator.js';
import {projectImage} from './workspace.js';
import {profileFor,recommend} from './blend.js';
import {atlasEnabled} from './atlas.js';

export function directory(modal,esc){
 const sections=groups.map(([name,links])=>`<section><h3>${name}</h3>
  ${links.map(([id,title,task])=>`<a href="#${id}"><span>${esc(title)}<small>${esc(task)}</small></span><span aria-hidden="true">↗</span></a>`).join('')}</section>`);
 modal('All tools',`<div class="iw-directory">
  <input type="search" aria-label="Find a tool" placeholder="Try “signature”, “train” or “map”…">
  <p role="status" hidden>No matches. Try “art”, “model” or “study”.</p>
  <div>${sections.join('')}</div>
  <footer><button class="soft" data-act="comfort">Studio comfort</button>
  <button class="soft" data-act="settings">Preferences</button>
  <button class="soft" data-act="membership">Membership & credits</button></footer></div>`,true);
 const menu=document.querySelector('.iw-directory'),field=menu.querySelector('input');
 field.oninput=()=>{
  const words=field.value.toLowerCase().trim().split(/\s+/);
  for(const link of menu.querySelectorAll('a')){
   const text=link.textContent.toLowerCase();
   link.hidden=!words.every(w=>text.includes(w));
  }
  for(const group of menu.querySelectorAll('section'))group.hidden=!group.querySelector('a:not([hidden])');
  menu.querySelector('p').hidden=!!menu.querySelector('a:not([hidden])');
 };
 field.onkeydown=e=>{
  if(e.key==='Enter'&&!e.isComposing){e.preventDefault();menu.querySelector('a:not([hidden])')?.click()}
 };
 menu.onclick=e=>{if(e.target.closest('a,button'))menu.closest('dialog').close()};
 field.focus();
}

const notes=new WeakMap();
export function homeView({root,data,day,comfort,esc,apply,valid,signal,working}){
 const s=data.s,ctx=canvasState(s),{ongoing,version}=ctx;
 const active=atlasEnabled(data);
 const quiet=comfort.simple||comfort.focus;
 const fresh=!ongoing&&!data.projects.length&&!data.atlas?.visual?.length;
 const draftKey=s.active||'new';
 if(!notes.has(s))notes.set(s,new Map());
 const drafts=notes.get(s),note=drafts.get(draftKey)||{text:'',mode:0,round:0};
 drafts.set(draftKey,note);
 const recent=data.projects.filter(p=>p.id!==s.id&&projectImage(p)).slice(0,3);
 const current=ongoing?(version?'Editing · V'+ctx.index:'In progress'):'Today’s starting point';
 const date=new Date(day.date+'T12:00:00').toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'});
 const home=document.createElement('section');
 home.className='iw-home';home.dataset.day=day.date;root.replaceChildren(home);
 const q=sel=>home.querySelector(sel);
 const entry=(hash,title,description)=>`<a href="#${hash}"><span>${title}<small>${esc(description)}</small></span><span aria-hidden="true">↗</span></a>`;
 const practice=`<div class="ih-links">
  ${entry('today','Today',day.pick.title+' · '+day.pick.theme)}
  ${entry('discover','Explore by feeling','Choose the emotion that draws you in')}
  ${active?entry('atlas','Artistic DNA Atlas','Review the influences you’ve enabled'):entry('start','Visual choices','Build a direction with images')}
  ${entry(version?'meaning':'signature',version?'Read this work':'Find your signature',version?'Explore a motif, technique or intention':'Name what draws you to an image')}
  ${entry('folio-map','Folio map',data.projects.length?'See connections across your saved works':'Explore how works are grouped')}
  ${entry('almanac','Creative Almanac','Find a ten-minute exercise')}</div>`;
 home.innerHTML=`<div class="ih-date"><span>${esc(date)}</span><span>${active?'Atlas on':data.variations?.enabled===false?'Personalization paused':'Your creative space'}</span></div>
  <div class="ih-spread">
   <figure class="ih-plate"><div class="ih-mat"><img id="ih-image" alt=""></div>
    <figcaption><div><span class="ih-label" id="ih-caption"></span><h2></h2></div>
     <div id="ih-swatches" aria-label="Sampled palette"></div></figcaption>
    <div class="ih-actions" id="ih-photo-tools"></div>
   </figure>
   <section class="ih-work"><div class="ih-label">${current} · Creative Companion</div>
    <h1>${ongoing?'Pick up the thread.':fresh?'Begin with what <em>draws you in.</em>':'What will you <em>explore today?</em>'}</h1>
    ${ongoing?`<div class="ih-resume"><span>${esc(ctx.title)} · ${s.refs.length} reference${s.refs.length===1?'':'s'}${s.keep?' · Details protected':''}</span>
     <a class="primary" id="ih-resume" href="#studio">Resume ${version?'editing':'brief'} →</a></div>`:''}
    ${comfort.mode==='guided'?`<p class="ih-guide">${ongoing?'Resume your work as it is, or try one change below.':'Choose a direction. Use the suggestion or write a few words of your own. You can edit everything in Studio.'}</p>`:''}
    <div class="ih-tabs" role="group" aria-label="Creative direction">
     ${directions.map((label,i)=>`<button type="button" data-ih-mode="${i}">${label}</button>`).join('')}
    </div>
    <div class="ih-pad"><label for="ih-input">${ongoing?'A possible next step':'Your starting idea'}</label>
     <textarea id="ih-input" maxlength="${version?800:1650}" rows="4" aria-describedby="ih-help"></textarea>
     <div class="ih-actions">
      <button id="ih-use">Use suggestion</button><button id="ih-next">Another idea ↻</button>
      <button id="ih-clear" hidden>Clear</button><span id="ih-origin"></span>
     </div>
    </div>
    <p id="ih-help"></p>
    <div class="ih-actions ih-start">
     <button id="ih-apply" class="primary" hidden>${ctx.text?'Add to '+(version?'edit':'brief'):'Use in Studio'} →</button>
     ${!ongoing?'<a class="primary" id="ih-visual" href="#start">Start with images →</a>':''}
     <button class="soft" data-act="companion:idea" title="Ask the Companion about this idea">Ask Companion</button>
     ${!ongoing?'<a class="plain" href="#studio">Open Studio</a>':''}
    </div>
    <p role="status" id="ih-status"></p>
    <details class="ih-reason"><summary>Why this suggestion?</summary><p id="ih-why"></p>
     <p id="ih-exercise"></p><a href="#atlas">Review my Atlas →</a></details>
    <details id="ih-ai"><summary>Suggest with AI · 1 credit</summary>
     <p>Send this direction and enabled preferences for three alternatives. Your images, journal and birth details stay here. Only the suggestion changes.</p>
     <button id="ih-request" class="soft">Request ideas · 1 credit</button></details>
   </section>
  </div>
  ${quiet?`<details class="ih-more"><summary>Explore your practice</summary>${practice}</details>`:`<section class="ih-more"><h2>Explore your practice</h2>${practice}</section>`}
  ${recent.length&&!quiet?`<section class="ih-more"><div class="row between"><h2>From your Folio</h2><a href="#folio">View all →</a></div>
   <div class="ih-recent">${recent.map(p=>`<button data-act="open:${esc(p.id)}"><img alt="" loading="lazy" src="${esc(projectImage(p))}"><span>${esc(p.title||'Untitled study')} ↗</span></button>`).join('')}</div></section>`:''}`;
 const field=q('#ih-input'),status=q('#ih-status');
 let model,ideas=[],index=0,request,plate=0,palette=[];
 const ready=()=>!signal.aborted&&home.isConnected&&valid();
 const suggestion=()=>ideas[index]||model.idea;
 const fit=()=>{
  field.style.height='auto';
  field.style.height=Math.min(238,Math.max(108,field.scrollHeight+5))+'px';
 };
 function update(){
  const typing=!!field.value;
  note.text=field.value;home.dataset.editing=String(typing);
  field.placeholder=suggestion();
  q('#ih-use').hidden=q('#ih-next').hidden=q('#ih-ai').hidden=typing;
  q('#ih-clear').hidden=!typing;
  q('#ih-apply').hidden=!typing;q('#ih-apply').disabled=!field.value.trim()||working;
  if(q('#ih-visual'))q('#ih-visual').hidden=typing;
  const reference=q('[data-act^="ref:"]');
  if(reference)reference.hidden=typing;
  q('#ih-origin').textContent=typing?'Your draft':ideas.length?'AI · '+(index+1)+' of 3':'On device';
  q('#ih-help').textContent=typing?'Kept in this tab until reload. Review in Studio before creating.':
   'Type your own words or use the suggestion. Nothing is added automatically.';
  fit();
 }
 function cancel(){request?.abort();request=null;q('#ih-request').disabled=false}
 async function plateView(){
  const ticket=++plate;
  const {pick}=model,src=ctx.image||pick.image;
  q('#ih-image').src=src;
  q('#ih-image').alt=ctx.image?ctx.title:pick.desc;
  q('#ih-caption').textContent=ctx.image?(version?'Current canvas':'Your reference'):pick.type+' · '+pick.theme;
  q('.ih-plate h2').textContent=ctx.image?ctx.title:pick.title;
  q('#ih-photo-tools').innerHTML=(ctx.image?
   (version?'<button data-act="keep">Save to Folio</button>':'<a href="#studio">Review references →</a>'):
   `<button data-act="ref:${pick.i}">+ Use as reference</button>`)+
   '<button id="ih-palette" hidden>Use palette</button>';
  q('#ih-swatches').replaceChildren();palette=[];
  const reference=q('[data-act^="ref:"]');if(reference)reference.hidden=!!field.value;
  try{
   const image=await photo(src);
   if(ticket!==plate||!ready())return;
   palette=describeImage(image).palette.filter(c=>/^#[a-f0-9]{6}$/i.test(c));
   q('#ih-swatches').innerHTML=palette.slice(0,5).map(c=>`<i style="background:${c}" title="${c}"></i>`).join('');
   q('#ih-palette').hidden=!palette.length;
   q('#ih-palette').onclick=()=>{
    const next=[field.value,'Palette · '+palette.slice(0,5).join(', ')+'.'].filter(Boolean).join('\n');
    if(next.length>field.maxLength){status.textContent='Shorten the direction to make room for a palette.';return}
    field.value=next;field.dispatchEvent(new Event('input'));field.focus();
   };
  }catch{/* The brief remains available when an image cannot be sampled. */}
 }
 function refresh(){
  cancel();ideas=[];index=0;
  model=proposal(data,day,note.mode,note.round);
  for(const b of home.querySelectorAll('[data-ih-mode]'))b.setAttribute('aria-pressed',String(+b.dataset.ihMode===note.mode));
  q('#ih-why').textContent=model.why;
  q('#ih-exercise').textContent=note.mode===0?model.exercise:'Try this change in a second version and compare it with your starting point.';
  status.textContent='';update();plateView();
 }
 field.oninput=()=>{cancel();status.textContent='';update()};
 field.value=note.text;refresh();
 signal.addEventListener('abort',cancel,{once:true});
 for(const b of home.querySelectorAll('[data-ih-mode]'))b.onclick=()=>{
  note.mode=+b.dataset.ihMode;note.round=0;refresh();
  if(field.value)status.textContent='Your draft is unchanged. Clear it to see the new suggestion.';
 };
 q('#ih-use').onclick=()=>{if(!field.value){field.value=suggestion();field.dispatchEvent(new Event('input'));field.focus()}};
 q('#ih-clear').onclick=()=>{field.value='';update();status.textContent='';field.focus()};
 q('#ih-next').onclick=()=>{
  if(ideas.length){index=(index+1)%ideas.length;update()}
  else{note.round++;refresh()}
  status.textContent='New suggestion ready.';
 };
 q('#ih-apply').onclick=()=>{
  if(!field.value.trim()||!ready())return;
  try{apply(field.value.trim());drafts.delete(draftKey)}catch(e){status.textContent=e.message}
 };
 q('#ih-request').onclick=async()=>{
  if(request||!ready()||field.value)return;
  const job=request=new AbortController(),timer=setTimeout(()=>job.abort(),33000);
  const profile=profileFor(data,art);
  q('#ih-request').disabled=true;status.textContent='Finding alternatives…';
  try{
   const options=await recommend(model.idea.slice(0,1600),'',profile,!!version,job.signal);
   if(!ready()||job.signal.aborted||field.value)return;
   if(JSON.stringify(profile)!==JSON.stringify(profileFor(data,art))){status.textContent='Preferences changed. Request a new idea.';return}
   ideas=options;index=0;update();q('#ih-ai').open=false;
   status.textContent='Three suggestions ready. Use Another idea to compare them.';
   field.focus();
  }catch(e){if(request===job)status.textContent=e.limit||'AI unavailable. You can still explore ideas on this device.'}
  finally{clearTimeout(timer);if(request===job)cancel()}
 };
}

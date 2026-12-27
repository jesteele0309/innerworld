import {studioRequest,limitMessage} from './membership.js';
import {signals,chooseMove,questionFor,localStudy,protectedText,modes} from './companion.js';
import {readAnswer} from './companion-ai.js';
import {photo,resize} from './engine.js';
import {describeImage} from './curator.js';

export function openCompanion({data,session,version,valid,apply,remember,esc,thread,onLeave,locationInfo,startingIdea}){
 const existing=document.querySelector('.cp-dialog');
 if(existing?.open)return;
 const editing=!!version,brief=editing?session.change:session.draft;
 const keep=session.keep||'',medium=session.medium||'Automatic';
 const images=[...(editing?[{image:version.image,role:'current',label:'Artwork'}]:[]),
  ...session.refs.map((r,i)=>({...r,label:'Ref '+(i+1)}))];
 const profile=signals(data);let fingerprint=JSON.stringify(profile);
 const allowed=()=>data.variations?.enabled!==false&&!data.variations?.exclude?.includes('elements');
 const d=document.createElement('dialog');
 d.className='cp-dialog';d.setAttribute('aria-labelledby','cp-title');
 const q=sel=>d.querySelector(sel);
 const saved=thread.read(session,version,data.link,fingerprint);
 const [,place,task,mode]=locationInfo;
 let goal=saved?.goal||mode,offset=saved?.offset||0,move,job,latest=null,generation=0;
 const turns=saved?.turns.slice()||[];
 const canvas=session.title||(editing?'Current study':brief?'Working brief':'New canvas');
 const usable=()=>d.open&&valid()&&JSON.stringify(signals(data))===fingerprint;
 const note=text=>{q('#cp-status').textContent=text};
 const selected=()=>[...d.querySelectorAll('[data-cp-image]:checked')].map(el=>images[+el.dataset.cpImage]);
 const tip=()=>q('#cp-personal').checked?profile:{};
 const protectedNow=()=>protectedText(keep,q('#cp-protect').value);
 d.innerHTML=`<div class="cp-head"><div><small>INNERWORLDS · ${editing?'Editing V'+(session.versions.indexOf(version)+1):'New work'}</small>
  <h2 id="cp-title">Creative Companion</h2></div>
  <button class="icon" id="cp-close" aria-label="Close Creative Companion" autofocus>×</button></div>
 <section class="cp-body">
  <div class="cp-context"><small>${esc(place)} · ${esc(canvas)}</small>
   <p>${esc(task)}. Suggestions apply to your ${editing?'canvas edit':'Studio brief'}.</p>
   <label><input type="checkbox" id="cp-pin" ${saved?'checked':''}> Keep this conversation as I explore</label>
   <p class="cp-hint">Only in this tab, for this canvas version. Reopening resets attachments and sharing of the previous exchange.</p>
  </div>
  <div class="cp-modes" role="group" aria-label="What kind of help would you like?">${Object.entries(modes).map(([id,name])=>`<button data-goal="${id}">${name}</button>`).join('')}</div>
  <div class="cp-lead"><div class="row between wrap"><small>On this device</small>
   <button id="cp-another">Another idea ↻</button></div>
   <h3 id="cp-title-move"></h3><p id="cp-why"></p><p id="cp-practice"></p>
   <details><summary>Look with an artist</summary><div id="cp-museum"></div></details>
   <button id="cp-local" class="soft">Try this direction</button>
  </div>
  <div id="cp-turns" aria-label="Conversation"></div>
  <section id="cp-result" hidden>
   <small id="cp-origin"></small>
   <h3 id="cp-quality"></h3><p id="cp-observation"></p><p id="cp-exercise"></p>
   <label for="cp-draft">${editing?'Suggested edit':'Suggested direction'} · editable</label>
   <textarea id="cp-draft" rows="4" maxlength="${editing?800:1650}"></textarea>
   <div class="row wrap"><button id="cp-add" class="primary">${brief?'Add to brief':'Use in Studio'}</button>
    ${brief?'<button id="cp-replace" class="soft">Replace draft</button>':''}</div>
   <p class="cp-hint">Review in Studio before generating. Restore draft undoes this change.</p>
   <button id="cp-remember" hidden class="soft"></button><p id="cp-memory" role="status"></p>
  </section>
  <div class="cp-compose">
   <label for="cp-question">Ask your companion</label>
   <textarea id="cp-question" rows="3" maxlength="900"></textarea>
   <div class="row between wrap"><button id="cp-use">Use suggested question</button>
   <button id="cp-next">Another question ↻</button></div>
   <details class="cp-settings"><summary>What to keep and share</summary>
    ${keep?`<p><b>Already protected</b></p><p>${esc(keep)}</p>`:''}
    <label for="cp-protect">Protect a detail when applying this direction</label>
    <textarea rows="2" maxlength="800" id="cp-protect" placeholder="Keep the horse’s gaze and the texture of the linen."></textarea>
    <p class="cp-hint">The AI receives your question, medium and protected details. Choose any additional context below.</p>
    <label ${brief?'':'hidden'}><input type="checkbox" id="cp-brief" ${brief?'checked':''}> Include my current brief</label>
    ${brief?`<p>${esc(brief)}</p>`:''}
    <label ${Object.keys(profile.taste).length?'':'hidden'}><input type="checkbox" id="cp-personal" ${Object.keys(profile.taste).length?'checked':''}> Include enabled preferences</label>
    <div class="cp-taste">${Object.values(profile.taste).map(t=>`<p>${esc(t)}</p>`).join('')}${profile.evidence?`<p>${esc(profile.evidence)}</p>`:''}</div>
   </details>
   ${images.length?`<p class="cp-hint">Optional · Choose up to three images from this canvas.</p>
    <div class="cp-images">${images.map((r,i)=>`<label><img src="${esc(r.image)}" alt=""><span><input type="checkbox" data-cp-image="${i}">${r.label}</span></label>`).join('')}</div>`:''}
   <label id="cp-history" hidden><input type="checkbox" id="cp-follow"> Include previous question and answer</label>
   <div class="row between wrap"><button id="cp-send" class="primary">Ask AI</button>
    <button id="cp-stop" class="soft" hidden>Stop</button>
    <button id="cp-reset" hidden>Clear conversation</button></div>
   <div id="cp-status" role="status"></div>
   <p class="cp-hint" id="cp-sharing"></p>
   <p class="cp-hint">Each Ask AI reply uses 1 credit and sends the selected context through Vercel. Journal entries and birth details stay private. Unpinned conversations clear when closed.</p>
  </div>
 </section>`;
 document.body.append(d);
 const field=q('#cp-question');
 function history(){
  q('#cp-turns').innerHTML=turns.map(t=>`<details><summary>${esc(t.question)}</summary><p>${esc(t.observation)}</p><p>${esc(t.exercise)}</p><p>${esc(t.draft)}</p></details>`).join('');
  q('#cp-history').hidden=!turns.length;
  q('#cp-reset').hidden=!(turns.length||q('#cp-pin').checked);
 }
 if(saved){
  field.value=saved.question;history();
  q('#cp-follow').checked=false;
 }
 function disclosure(){
  const shares=['question'];
  if(medium!=='Automatic')shares.push(medium);
  if(keep||q('#cp-protect').value.trim())shares.push('protected details');
  if(q('#cp-brief').checked)shares.push('brief');
  if(q('#cp-personal').checked)shares.push('preferences');
  if(q('#cp-follow').checked)shares.push('last exchange');
  const n=selected().length;
  q('#cp-sharing').textContent='To AI · '+shares.join(' · ')+' · '+n+' image'+(n===1?'':'s');
 }
 async function suggest(){
  const id=++generation;
  const {detail,evidence,language,method}=tip(),refs=selected();
  const text=startingIdea||(q('#cp-brief').checked?brief:'');
  move=chooseMove({goal,offset,brief:text,detail,language,method,ref:refs[0]});
  const {work}=move;
  field.placeholder=language?.now.meaning&&offset===0&&goal==='words'?
   'How could I suggest “'+language.now.meaning+'” through '+move.quality.toLowerCase()+' without repeating the literal motif of '+language.now.motif+'?':
   questionFor(goal,move,detail,editing);
  if(language?.now.meaning&&goal==='signature'&&offset===0){
   field.placeholder='Which details in my work suggest “'+language.now.meaning+'”? How could I carry that meaning into a different subject?';
  }
  if(startingIdea&&goal==='words'&&offset===0){
   const ask='How can I develop this idea into a visual direction? ';
   field.placeholder=ask+(startingIdea.length+ask.length>900?startingIdea.slice(0,899-ask.length)+'…':startingIdea);
  }
  q('#cp-next').hidden=q('#cp-use').hidden=!!field.value;
  q('#cp-title-move').textContent=move.quality;
  q('#cp-museum').innerHTML=`<a rel="noreferrer" target="_blank" href="${work.url}">${esc(work.artist)} · ${esc(work.title)} ↗</a><p>${esc(work.look)}</p>`;
  for(const b of d.querySelectorAll('[data-goal]'))b.setAttribute('aria-pressed',String(b.dataset.goal===goal));
  const draw=traits=>{
   const suggestion=localStudy(move,{goal,medium,detail,evidence,traits});
   q('#cp-why').textContent=suggestion.observation;
   q('#cp-practice').textContent=suggestion.exercise;
  };
  draw([]);disclosure();
  if(refs.length){
   try{
    const stats=describeImage(await photo(refs[0].image));
    if(d.open&&generation===id)draw(stats.traits.slice(0,2));
   }catch{if(generation===id)note('Could not read this image locally. Choose another reference.')}
  }
 }
 function display(answer,ai){
  latest=answer;
  q('#cp-origin').textContent=ai?'AI suggestion':'On-device exercise';
  for(const k of ['quality','observation','exercise'])q('#cp-'+k).textContent=answer[k];
  q('#cp-draft').value=answer.draft;
  q('#cp-result').hidden=false;
  q('#cp-remember').hidden=!allowed();
  q('#cp-remember').textContent='Remember “'+answer.quality+'”';
  q('#cp-memory').textContent=allowed()?'Optional · Save this quality in Preferences on this device.':'';
  q('#cp-result').scrollIntoView({block:'start'});
 }
 function lock(on){
  for(const el of d.querySelectorAll('textarea,button,input'))if(!['cp-stop','cp-close'].includes(el.id))el.disabled=on;
  q('#cp-stop').hidden=!on;
  q('#cp-send').textContent=on?'Looking…':'Ask AI';
 }
 async function ask(){
  if(job)return;
  if(!usable())throw Error('Your canvas or preferences changed. Close and reopen the companion.');
  const question=field.value.trim();
  if(!question){field.focus();throw Error('Type a question or use the suggested one first.')}
  const chosen=selected(),useTaste=q('#cp-personal').checked;
  const body={action:'companion',goal,question,editing,consent:true,refs:[],imageConsent:!!chosen.length,
   protect:protectedNow(),medium:medium==='Automatic'?'':medium,brief:q('#cp-brief').checked?brief:'',
   useTaste,...(useTaste?{taste:profile.taste,evidence:profile.evidence}:{}),
   ...(q('#cp-follow').checked&&turns.length?{followUp:true,last:turns.at(-1)}:{})};
  const controller=job=new AbortController();
  const timer=setTimeout(()=>controller.abort(),85000);
  lock(true);note('Considering your question…');
  try{
   for(const r of chosen)body.refs.push({role:r.role,image:await resize(r.image,640,160000)});
   if(controller.signal.aborted||!usable())throw Error('Context changed or request stopped.');
   const response=await studioRequest('/api/paint',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify(body),cache:'no-store',redirect:'error',signal:controller.signal});
   const answer=response.ok?readAnswer(JSON.stringify(await response.json())):null;
   if(!usable()||controller.signal.aborted)throw Error('Your canvas changed. Reopen the companion.');
   if(!answer)throw Error(limitMessage(response)||(response.status===429?'AI limit reached. Try the on-device exercise.':'AI unavailable. Your question is still here. Try the on-device exercise.'));
   turns.push({question,...answer});
   history();
   q('#cp-follow').checked=true;
   field.value='';q('#cp-next').hidden=q('#cp-use').hidden=false;
   field.placeholder='How would I try '+answer.quality+' in another medium?';
   note('');display(answer,true);disclosure();
  }catch(e){
   if(d.open)note(controller.signal.aborted?'Stopped. Your brief is unchanged.':e.message||'Unable to connect. Try the on-device exercise.');
  }finally{clearTimeout(timer);job=null;if(d.open)lock(false)}
 }


 d.onchange=e=>{
  const t=e.target;
  if(t.id==='cp-pin'){
   if(!t.checked)thread.clear();
   q('#cp-reset').hidden=!(turns.length||t.checked);
  }
  if(t.hasAttribute('data-cp-image')&&selected().length>3){t.checked=false;note('Select up to three images.');return}
  if(['cp-brief','cp-personal'].includes(t.id)||t.hasAttribute('data-cp-image')){
   q('#cp-follow').checked=false;
   suggest();
  }
  disclosure();
 };
 d.oninput=e=>{
  if(e.target===field)q('#cp-next').hidden=q('#cp-use').hidden=!!field.value;
  if(e.target.id==='cp-protect')disclosure();
 };
 d.onclick=async e=>{
  const button=e.target.closest('button');if(!button)return;
  const id=button.id;
  if(id==='cp-close'){d.close();return}
  if(id==='cp-stop'){job?.abort();return}
  if(job)return;
  note('');
  try{
   if(button.dataset.goal){
    goal=button.dataset.goal;offset=0;suggest();
   }else if(id==='cp-another'||id==='cp-next'){
    offset++;suggest();
   }else if(id==='cp-use'){
    field.value=field.placeholder;field.dispatchEvent(new Event('input',{bubbles:true}));field.focus();
   }else if(id==='cp-local'){
    display({quality:move.quality,draft:move.draft,observation:q('#cp-why').textContent,exercise:q('#cp-practice').textContent},false);
   }else if(id==='cp-send')await ask();
   else if(id==='cp-reset'){
    thread.clear();q('#cp-pin').checked=false;turns.length=0;latest=null;q('#cp-turns').replaceChildren();
    q('#cp-follow').checked=false;q('#cp-history').hidden=q('#cp-result').hidden=q('#cp-reset').hidden=true;
    field.value='';q('#cp-draft').value='';suggest();note('Conversation cleared.');
   }else if(id==='cp-remember'){
    if(!usable()||!allowed())throw Error('Preferences changed. Reopen the companion.');
    lock(true);
    try{
     if(!await remember(latest.quality))throw Error('Could not save. Check browser storage.');
     q('#cp-remember').hidden=true;q('#cp-memory').textContent='Saved. Remove this detail in Preferences at any time.';
     fingerprint=JSON.stringify(signals(data));
    }finally{lock(false)}
   }else if(id==='cp-add'||id==='cp-replace'){
    if(!usable())throw Error('Canvas or preferences changed. Reopen the companion.');
    const text=q('#cp-draft').value.trim();
    if(!text)throw Error('Enter a direction first.');
    if(apply(text,protectedNow(),id==='cp-replace'))d.close();
   }
  }catch(err){
   note(err.message);q('#cp-status').scrollIntoView({block:'nearest'});
  }
 };
 const leave=()=>d.close();
 window.addEventListener('hashchange',leave);
 d.onclose=()=>{
  job?.abort();window.removeEventListener('hashchange',leave);
  if(valid()&&q('#cp-pin').checked&&JSON.stringify(signals(data))===fingerprint){
   thread.write(session,version,data.link,fingerprint,{turns:turns.slice(-8),question:field.value,goal,offset});
  }else thread.clear();
  d.remove();onLeave();
 };
 d.showModal();suggest();
}

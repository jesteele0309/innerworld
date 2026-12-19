import {preferences,guidance} from './comfort.js';

export function applyReading(p){
 const html=document.documentElement;
 html.dataset.reading=p.size;
 html.classList.toggle('iw-simple',p.simple);
 html.classList.toggle('iw-contrast',p.contrast);
 html.classList.toggle('iw-still',p.motion);
}

export function updateGuide(root,session,local){
 const guide=root.querySelector('.iw-guide');
 if(!guide)return;
 const editing=!!session.active;
 const [title,hint,link,action]=guidance({editing,attached:session.refs.length,
  ready:(editing?session.change:session.draft).trim().length>=3,
  protectedDetails:!!session.keep?.trim(),local});
 if(guide.dataset.step===action)return;
 guide.dataset.step=action;
 guide.innerHTML=`<div><strong>${title}</strong><p>${hint}</p></div>
  <button type="button" class="plain" data-act="guide:${action}">${link} →</button>`;
}

const rows={
 simple:['Fewer controls','Fold secondary tools in Studio, Today, Atlas and Folio. Simplify Home.'],
 focus:['Focus on the canvas','Hide the Studio library and pause automatic AI suggestions. Use Show library to leave Focus.'],
 contrast:['Stronger contrast','Darken supporting text, borders and focus indicators. Artwork colors stay intact.'],
 motion:['Reduce motion','Remove transitions and animations. Your device’s reduced motion setting always applies.'],
 keys:['Typing only','In Studio, Enter adds a line and T no longer opens prompts. Use the buttons to create or edit.']
};
const toggle=key=>`<label class="comfort-switch"><input type="checkbox" name="${key}">
 <span><b>${rows[key][0]}</b><span>${rows[key][1]}</span></span></label>`;

export function openComfort(current,commit){
 if(document.querySelector('.comfort-panel'))return;
 const panel=document.createElement('dialog');
 panel.className='comfort-panel';
 panel.setAttribute('aria-labelledby','comfort-title');
 panel.innerHTML=`<form>
  <div class="comfort-title"><div><small>On this device</small>
   <h2 id="comfort-title" tabindex="-1" autofocus>Studio comfort</h2></div>
   <button type="button" class="icon" aria-label="Cancel changes" data-cancel>×</button></div>
  <div class="comfort-body">
   <div class="iw-quiet"><button type="button" class="soft" data-quiet aria-describedby="quiet-hint"></button>
    <p id="quiet-hint"></p></div>
   <fieldset><legend>How would you like to work?</legend>
    <div class="comfort-modes">
     <label><input type="radio" name="mode" value="independent"><b>Independent</b>
      <span>Work at your own pace without tips.</span></label>
     <label><input type="radio" name="mode" value="guided"><b>Guided</b>
      <span>See one next step as your canvas changes.</span></label>
    </div>
    ${toggle('simple')}${toggle('focus')}
   </fieldset>
   <fieldset><legend>Reading and interaction</legend>
    <label class="comfort-size">Text size<select name="size">
      <option value="normal">Standard</option><option value="large">Large · 112%</option>
      <option value="larger">Larger · 125%</option>
    </select></label>
    ${toggle('contrast')}${toggle('motion')}${toggle('keys')}
   </fieldset>
   <p>These settings stay in this browser. They don’t change your Artistic DNA Atlas or train your model.</p>
  </div>
  <div class="comfort-foot"><button type="button" class="plain" data-defaults>Reset to defaults</button>
   <button type="submit" class="primary">Apply settings</button></div>
 </form>`;
 document.body.append(panel);
 const form=panel.querySelector('form');
 const read=()=>preferences(Object.fromEntries([...new FormData(form)].map(([k,v])=>[k,v==='on'?true:v])));
 const fill=value=>{
  for(const el of form.elements){
   if(el.type==='radio')el.checked=el.value===value.mode;
   else if(el.type==='checkbox')el.checked=value[el.name];
   else if(el.name==='size')el.value=value.size;
  }
 };
 let applied=false;
 fill(current);
 const quick=form.querySelector('[data-quiet]'),hint=form.querySelector('#quiet-hint');
 let before;
 function updateQuick(){
  const {simple,focus,motion}=read();
  quick.textContent=before?'Undo preset':simple&&focus?'Show more controls':'Try quiet workspace';
  hint.textContent=before?'Review the settings below. Apply to keep them on this device.':
   simple&&focus?'Show the Studio library and extra tools again. Your motion setting stays the same.':
   'Fewer controls, reduced motion and Studio Focus. Automatic suggestions pause in Focus.';
 }
 quick.onclick=()=>{
  if(before){fill(before);before=null}
  else{
   before=read();
   fill(before.simple&&before.focus?{...before,simple:false,focus:false}:{...before,simple:true,focus:true,motion:true});
  }
  applyReading(read());updateQuick();
 };
 updateQuick();
 form.onchange=()=>{before=null;applyReading(read());updateQuick()};
 form.querySelector('[data-defaults]').onclick=()=>{fill(preferences());before=null;applyReading(read());updateQuick();form.querySelector('input').focus()};
 form.querySelector('[data-cancel]').onclick=()=>panel.close();
 form.onsubmit=e=>{
  e.preventDefault();
  const next=read();applied=true;panel.close();commit(next);
 };
 panel.onclose=()=>{
  if(!applied)applyReading(current);
  panel.remove();
 };
 panel.showModal();
}

import {roles,createSession,restoreSession,selectVersion,addVersion,cropRect,draftEdit,buildPrompt} from './atelier-state.js';
const el=id=>document.getElementById(id);
const fields=['direction','intent','keep','change','reflection'];
let live=false, session=createSession(), saved=null, comparing=false, busy=false, cropSequence=0, comparisonId=null;
const current=()=>session.versions.find(v=>v.id===session.active);
const message=s=>{el('status').textContent=s;};
const saveDb=()=>new Promise((resolve,reject)=>{
  const open=indexedDB.open('innerworld-reference-studio',1);
  open.onupgradeneeded=()=>open.result.createObjectStore('folios');
  open.onsuccess=()=>resolve(open.result);open.onerror=()=>reject(open.error);
});
async function disk(mode,value){
  const db=await saveDb();
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('folios',mode);
    const store=tx.objectStore('folios');
    const op=mode==='readonly'?store.get('working'):store.put(value,'working');
    tx.oncomplete=()=>{db.close();resolve(op.result);};
    tx.onerror=()=>{db.close();reject(tx.error);};tx.onabort=tx.onerror;
  });
}
const capture=()=>{for(const f of fields)session[f]=el(f).value;};
const fill=()=>{for(const f of fields)el(f).value=session[f];};
const button=(label,action)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.addEventListener('click',action);return b;};
function panel(id,image,caption,v) {
  el(id).hidden=!v;
  if(v){el(image).src=v.image;el(image).alt=v.label;el(caption).textContent=v.label+(v.model?' · '+v.model:'');}
  else el(image).removeAttribute('src');
}
function renderArt(){
  const active=current(), base=active&&(session.versions.find(v=>v.id===comparisonId&&v.id!==active.id)||session.versions.find(v=>v.id===active.parent)||session.versions.find(v=>v.id!==active.id));
  panel('active','active-img','active-caption',active);
  panel('before','before-img','before-caption',comparing?base:null);
  el('empty').hidden=Boolean(active);
  el('compare').disabled=!base||busy;
  el('compare').setAttribute('aria-pressed',String(Boolean(comparing&&base)));
  for(const id of ['refine','reframe','save','plan','apply','edit-ai'])el(id).disabled=!active||busy;
  el('download').hidden=!active;
  if(active)el('download').href=active.image;
  if(active)el('download').download='innerworld-artwork.'+(active.image.startsWith('data:image/png')?'png':active.image.startsWith('data:image/webp')?'webp':'jpg');
  el('history').replaceChildren(...session.versions.map(v=>{
    const li=document.createElement('li');
    const ctrl=button(v.label,()=>{
      capture();
      if(comparing&&v.id!==session.active){comparisonId=v.id;renderArt();return;}
      session=selectVersion(session,v.id);
      el('crop').hidden=true;renderArt();
    });
    ctrl.setAttribute('aria-current',String(v.id===session.active));
    ctrl.disabled=busy;
    const parent=session.versions.find(p=>p.id===v.parent);
    ctrl.title=parent?'From '+parent.label:v.kind;
    li.append(ctrl);return li;
  }));
  el('analyze').disabled=!live||!session.refs.length||busy;
  el('generate').disabled=!live||busy;
  el('edit-ai').disabled=!live||!active||busy;
  el('import').disabled=busy;
  el('references').disabled=busy;
}
function renderRefs() {
  el('refs').replaceChildren(...session.refs.map((ref,i)=>{
    const li=document.createElement('li'), img=document.createElement('img'), name=document.createElement('span'), select=document.createElement('select');
    img.src=ref.image;img.alt='Reference '+(i+1);name.textContent=ref.name;name.title=ref.name;
    select.setAttribute('aria-label','Role for reference '+(i+1));select.disabled=busy;
    for(const v of roles){const o=document.createElement('option');o.value=v;o.textContent=v;select.append(o);}
    select.value=ref.role;
    select.onchange=()=>{ref.role=select.value;};
    const remove=button('Remove',()=>{session.refs=session.refs.filter(r=>r.id!==ref.id);renderRefs();renderArt();});
    remove.setAttribute('aria-label','Remove reference '+(i+1));remove.disabled=busy;
    li.append(img,name,select,remove);return li;
  }));renderArt();
}
function decodeImg(src){
  return new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=()=>reject(Error('This image could not be opened.'));i.src=src;});
}
async function readImage(f,edge=600,q=.76){
  if(!['image/jpeg','image/png','image/webp'].includes(f.type)||f.size>20*1024*1024)throw Error('Choose a JPG, PNG, or WebP under 20 MB.');
  const url=URL.createObjectURL(f);
  try{
    const i=await decodeImg(url), canvas=document.createElement('canvas'), fit=Math.min(1,edge/Math.max(i.naturalWidth,i.naturalHeight));
    canvas.width=Math.max(1,Math.round(i.naturalWidth*fit));canvas.height=Math.max(1,Math.round(i.naturalHeight*fit));
    const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(i,0,0,canvas.width,canvas.height);
    return canvas.toDataURL('image/jpeg',q);
  }finally{URL.revokeObjectURL(url);}
}
function add(kind,label,image,model){
  session=addVersion(session,{id:crypto.randomUUID(),image,kind,label,model});comparing=false;comparisonId=null;el('crop').hidden=true;renderArt();
}
async function work(fn,waiting){
  if(busy)return;
  busy=true;renderRefs();message(waiting);
  try{await fn();}catch(e){message(e.message||'Couldn’t finish. Your artwork hasn’t changed.');}
  finally{busy=false;renderRefs();}
}
el('references').onchange=e=>{
  const chosen=Array.from(e.target.files);e.target.value='';
  work(async()=>{
    if(session.refs.length+chosen.length>7)throw Error('There is room for '+(7-session.refs.length)+' more references.');
    const loaded=await Promise.all(chosen.map(async f=>({id:crypto.randomUUID(),name:f.name.slice(0,110),image:await readImage(f),role:roles[0]})));
    session.refs.push(...loaded);message(session.refs.length+' references ready.');
  },'Opening references…');
};
el('import').onchange=e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  work(async()=>{add('import','Imported artwork',await readImage(f,1536,.9),el('mj-version').value.trim()||'External · model unrecorded');message('Imported locally. Save to Folio to keep the session.');},'Importing…');
};
async function call(action){
  if(!live)throw Error('Live AI is off in this preview.');
  const access=el('access').value;
  if(!access){el('access').closest('details').open=true;el('access').focus();throw Error('Enter your private pilot access code to use AI. Local crop and import still work.');}
  const body={action,refs:session.refs.map(({role,image})=>({role,image})),direction:session.direction,intent:session.intent,keep:session.keep,change:session.change,taste:el('taste').value,aspect:el('aspect').value,quality:el('quality').value};
  if(action==='edit') body.parent=current()?.editInput||current()?.image;
  const r=await fetch('/api/atelier',{method:'POST',headers:{'content-type':'application/json','x-atelier-access':access},body:JSON.stringify(body)});
  const v=await r.json().catch(()=>({}));
  if(!r.ok)throw Error({pilot_unavailable:'The AI pilot isn’t configured on this deployment. Local tools are still available.',pilot_access:'That pilot code was not accepted.',limit:'The pilot limit was reached. Try again later.',size:'The images are too large for this request. Make a smaller selection.',provider:'The AI provider couldn’t finish this request. Your previous artwork is intact.',empty:'The model returned no usable result.'}[v.error]||'Couldn’t finish. Your previous artwork is intact.');
  return v;
}
el('analyze').onclick=()=>work(async()=>{capture();const v=await call('analyze');el('direction').value=session.direction=v.direction;message('Read ' +session.refs.length+' references. Edit the art direction before generating.');},'Reading color, framing, light and surface…');
el('generate').onclick=()=>work(async()=>{capture();if(session.intent.trim().length<3)throw Error('Describe what you want to make first.');const v=await call('generate');add('generate',session.versions.length?'New artwork':'Original',v.image,v.model);message('New artwork ready. Your references are still attached.');},'Making one artwork…');
el('edit-ai').onclick=()=>work(async()=>{capture();if(!current()||session.change.trim().length<3)throw Error('Choose a version and describe the change.');const v=await call('edit');add('edit',session.change.trim().slice(0,50),v.image,v.model);message('Edit added. Compare it before saving.');},'Editing the selected artwork…');
function openCrop(){el('edit').open=true;el('crop').hidden=false;el('edit-mode').textContent='Suggested: reframe the existing image. Adjust the crop below.';previewCrop();}
el('refine').onclick=()=>{el('edit').open=true;el('change').focus();};
el('reframe').onclick=()=>{openCrop();el('zoom').focus();};
el('plan').onclick=()=>{
  capture();
  if(!session.change.trim()){message('Describe the change first.');el('change').focus();return;}
  if(draftEdit(session.change).mode==='crop')openCrop();
  else {el('crop').hidden=true;renderArt();el('edit-mode').textContent='Suggested: AI edit anchored to the selected artwork.';}
};
function cropSpec(i){return cropRect(i.naturalWidth,i.naturalHeight,...['zoom','x','y'].map(id=>Number(el(id).value)));}
async function crop(toImage){
  const version=current(), seq=++cropSequence;
  if(!version)return;
  const i=await decodeImg(version.image);
  if(seq!==cropSequence||current()?.id!==version.id||el('crop').hidden)return;
  const c=cropSpec(i), canvas=document.createElement('canvas');canvas.width=c.w;canvas.height=c.h;
  canvas.getContext('2d').drawImage(i,c.x,c.y,c.w,c.h,0,0,c.w,c.h);
  // PNG output avoids another lossy encode on a pixel-preserving crop.
  const image=canvas.toDataURL(toImage?'image/png':'image/jpeg',.82);
  if(toImage){
    const encoded=canvas.toDataURL('image/jpeg',.92);
    add('crop','Closer framing',image,null);
    current().editInput=encoded;
    message('Crop saved as a child version. The earlier version is unchanged.');
  }
  else{el('active-img').src=image;el('active-caption').textContent='Crop preview · not yet a version';}
}
function previewCrop(){crop(false).catch(e=>message(e.message));}
for(const id of ['zoom','x','y'])el(id).oninput=previewCrop;
el('apply').onclick=()=>work(()=>crop(true),'Saving crop…');
el('compare').onclick=()=>{comparing=!comparing;comparisonId=null;el('crop').hidden=true;renderArt();};
el('save').onclick=()=>work(async()=>{capture();if(!current())throw Error('Choose an artwork first.');await disk('readwrite',session);saved=structuredClone(session);message('Saved to Folio on this device.');},'Saving to Folio…');
el('folio').onclick=()=>{
  if(busy)return;el('folio-view').hidden=false;el('studio').hidden=true;
  el('folio-summary').textContent=saved?saved.versions.length+' saved versions and '+saved.refs.length+' references.':'Nothing saved yet. Use Save to Folio when you want to keep the current session.';
  el('export').disabled=!saved;el('folio-heading').focus();
};
el('return').onclick=()=>{el('folio-view').hidden=true;el('studio').hidden=false;el('folio').focus();};
el('export').onclick=()=>{
  if(!saved)return;
  const url=URL.createObjectURL(new Blob([JSON.stringify(saved)],{type:'application/json'})),a=document.createElement('a');
  a.href=url;a.download='innerworld-folio.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),5000);
};
el('copy').onclick=async()=>{capture();try{await navigator.clipboard.writeText(buildPrompt({...session,action:'generate',taste:el('taste').value}));message('Brief copied. Attach your reference images manually in Midjourney.');}catch{message('Clipboard is unavailable. Your editable brief is still in Art direction.');}};
el('taste-save').onclick=()=>{try{localStorage.setItem('innerworld-atelier-taste',el('taste').value.trim());message('Taste saved on this device.');}catch{message('This browser did not save your preferences.');}};
try{el('taste').value=localStorage.getItem('innerworld-atelier-taste')||'';}catch{}
busy=true;renderRefs();
try{const old=await disk('readonly');if(old){session=restoreSession(old);saved=structuredClone(session);fill();message('Reopened your saved Folio session.');}}
catch{message('Browser storage is unavailable. Export your session before closing this tab.');}
finally{busy=false;renderRefs();}

try{
  const status=await fetch('/api/atelier',{cache:'no-store'});
  if(status.ok)live=(await status.json()).live===true;
}catch{}
el('access-wrap').hidden=!live;
el('offline-tip').hidden=live;
if(live)el('ai-state').textContent='Private AI preview is available. Enter the pilot access code to use it.';
renderRefs();

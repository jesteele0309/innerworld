import {extract,blend} from './portrait.js';

export const detailPanel=`<details id="dt" class="sf" hidden>
 <summary>Inspect & repair a face</summary>
 <p>Tap the face to center the square. Include hair and chin. Use the sliders for precise placement.</p>
 <canvas id="dt-map" aria-label="Selected crop on the current proof"></canvas>
 <div class="dt-grid">
  <label>Horizontal<input id="dt-x" type="range" min="0"></label>
  <label>Vertical<input id="dt-y" type="range" min="0"></label>
 </div>
 <label>Crop · <output id="dt-size"></output><input id="dt-s" type="range" min="16"></label>
 <label>Face study<select id="dt-method">
  <option value="study">Rebuild features</option>
  <option value="preserve">Use more of the original detail</option>
 </select></label>
 <p>For fictional faces with both eyes visible. Skip profiles or hidden eyes. Rebuilding softens fine details first. Both options can change identity.</p>
 <div class="dt-grid">
  <div>Before<canvas id="dt-before" aria-label="Original detail"></canvas></div>
  <div id="dt-after" hidden>Preview<canvas aria-label="Blended detail"></canvas></div>
 </div>
 <p>Private evaluation only · The square, including any protected parts, goes only to GFPGAN on this Mac. Protected pixels stay unchanged in the result.</p>
 <label class="sf-clean"><input type="checkbox" id="dt-ready"> Both eyes are visible in this fictional face</label>
 <button type="button" id="dt-run">Preview on this Mac</button>
 <button type="button" id="dt-stop" hidden>Cancel preview</button>
 <p role="status" id="dt-status"></p>
 <div id="dt-save" hidden>
  <label>Blend · <output id="dt-weight"></output><input type="range" min="0" max="100" id="dt-mix" value="100"></label>
  <img alt="Full study with preview blended into the selected detail">
  <label class="sf-clean"><input type="checkbox" id="dt-accept"> I checked the eyes, expression and edges</label>
  <a hidden download="INNERWORLDS-detail-study.png">Save a separate PNG</a>
  <button type="button" id="dt-discard">Discard preview</button>
 </div>
</details>`;

const binary='application/octet-stream';
async function read(response){
 if(!response.ok||response.headers.get('content-type')!==binary)throw Error();
 const blob=await response.blob();
 if(blob.size!==512*512*3)throw Error();
 return new Uint8Array(await blob.arrayBuffer());
}

export function detailView({pane,valid,signal,request,edited,paired}){
 const q=s=>pane.querySelector('#dt'+s),panel=q(''),map=q('-map');
 const x=q('-x'),y=q('-y'),size=q('-s'),method=q('-method'),mix=q('-mix');
 const run=q('-run'),stop=q('-stop'),accept=q('-accept'),save=q('-save a');
 const say=s=>q('-status').textContent=s;
 const canvas=document.createElement('canvas'),g=canvas.getContext('2d',{willReadFrequently:true});
 let proof,source,box,controller,edit;
 function reset(){
  controller?.abort();controller=edit=null;
  run.hidden=false;stop.hidden=true;
  q('-save').hidden=q('-after').hidden=save.hidden=true;
  accept.checked=false;save.removeAttribute('href');q('-save img').removeAttribute('src');say('');
  q('-after canvas').width=0;
 }
 function crop(target){
  target.width=target.height=box.size;
  target.getContext('2d').drawImage(canvas,box.x,box.y,box.size,box.size,0,0,box.size,box.size);
 }
 function locate(){
  reset();q('-ready').checked=false;if(!source)return;
  const n=+size.value;
  const center=(control,limit)=>Math.min(limit-n,Math.max(0,Math.round(+control.value-n/2)));
  box={x:center(x,source.width),y:center(y,source.height),size:n};
  q('-size').textContent=n+' × '+n+' px';
  g.putImageData(source,0,0);
  const ctx=map.getContext('2d');
  ctx.clearRect(0,0,map.width,map.height);ctx.drawImage(canvas,0,0);
  ctx.fillStyle='rgba(0,0,0,.44)';ctx.fillRect(0,0,map.width,map.height);
  crop(q('-before'));
  ctx.clearRect(box.x,box.y,n,n);ctx.drawImage(q('-before'),box.x,box.y);
  ctx.strokeStyle='white';ctx.lineWidth=Math.max(1,map.width/190);ctx.strokeRect(box.x,box.y,n,n);
 }
 async function load(){
  const current=proof;
  if(!current||!panel.open||source)return;
  try{
   const im=new Image();im.src=current.image;await im.decode();
   if(current!==proof||!valid())return;
   const w=im.naturalWidth,h=im.naturalHeight;
   canvas.width=map.width=w;canvas.height=map.height=h;
   if(Math.min(w,h)<16){say('Choose a larger image to inspect a face.');return}
   g.drawImage(im,0,0);source=g.getImageData(0,0,w,h);
   x.max=w;y.max=h;x.value=w/2;y.value=h*.28;
   size.max=Math.min(w,h);size.value=Math.round(+size.max*.2);
   locate();
  }catch{if(valid()&&proof===current)say('Could not read this image.')}
 }
 function refresh(next){
  reset();proof=next;source=box=null;
  panel.hidden=!next;
  if(!next){map.width=canvas.width=q('-before').width=0;return}
  load();
 }
 panel.ontoggle=load;
 for(const control of [x,y,size,method])control.oninput=locate;
 map.onclick=e=>{
  if(!source||run.disabled)return;
  const r=map.getBoundingClientRect();
  x.value=(e.clientX-r.left)*map.width/r.width;y.value=(e.clientY-r.top)*map.height/r.height;
  locate();
 };
 function compose(){
  const {data,width:w,height:h}=source;
  const pixels=blend(data,w,h,box,edit,+mix.value,proof.area);
  g.putImageData(new ImageData(pixels,w,h),0,0);
  crop(q('-after canvas'));q('-after').hidden=false;
  q('-weight').textContent=mix.value+'%';
  q('-save img').src=canvas.toDataURL();
  q('-save').hidden=false;accept.checked=false;save.hidden=true;save.removeAttribute('href');
  accept.disabled=!pixels.some((value,i)=>value!==data[i]);
  say(accept.disabled?'No visible change. Check the blend or protected areas.':'Check both details and the full image. Your original is unchanged.');
 }
 mix.oninput=compose;
 accept.onchange=()=>{
  save.hidden=!accept.checked;
  if(accept.checked)save.href=q('-save img').src;else save.removeAttribute('href');
 };
 q('-discard').onclick=()=>{reset();run.focus()};
 stop.onclick=()=>{reset();say('Preview cancelled. The Mac may finish the current job.');run.focus()};
 run.onclick=async()=>{
  if(!source||!valid()||controller)return;
  const mode=method.value;
  if(!q('-ready').checked)return say('Check that both eyes are visible first. Avoid profiles.');
  if(!paired())return say('Enter the temporary Mac pairing code first.');
  reset();edited();
  const active=controller=new AbortController();
  run.hidden=true;stop.hidden=false;
  say('Making one local preview…');
  try{
   const crop=extract(source.data,source.width,source.height,box,mode);
   const response=await request('/api/local-face',crop,binary,active.signal);
   if(!valid()||active!==controller)return;
   if(response.status===409)return say('Mac busy. Wait for the current image to finish.');
   if(response.status===403)return say('Check your Mac pairing code.');
   const result=await read(response);
   if(!valid()||active!==controller)return;
   edit=result;mix.value=100;compose();
  }catch{
   if(valid()&&active===controller)say('Preview unavailable. Check the updated Mac launcher and local model. No cloud fallback.');
  }finally{
   if(controller===active){controller=null;stop.hidden=true;run.hidden=false}
  }
 };
 q('-ready').onchange=()=>{if(!q('-ready').checked)reset()};
 signal.addEventListener('abort',()=>refresh(null),{once:true});
 return {refresh,pending:()=>!!controller};
}

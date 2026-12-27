import {regionLimit,regions} from './regions.js';
import {checkedArea} from './director.js';

// The overlay is a sibling of the displayed image and shares its exact bounds.
export function areaEditor(view,initial,change){
 const q=selector=>view.querySelector(selector);
 const layer=q('.adr-layer'),panel=q('#adr-area');
 const saved=regions(initial);
 let boxes=saved?.boxes||[],active=boxes.length-1,start=null;
 panel.innerHTML=`<div class="adr-line"><h3>Protect pixels</h3>
  <button class="soft" id="adr-add">+ Mark area</button></div>
  <p>Mark the exact parts of this version to preserve, such as an eye, a seam or a signature. Text instructions alone can’t lock pixels.</p>
  <div id="adr-options">
   <label>Where can the edit happen?<select id="adr-mode">
    <option value="hold">Outside marked areas</option>
    <option value="inside">Only inside marked areas</option></select></label>
   <div class="adr-line" id="adr-list"></div>
   <div class="adr-coords">${['Left','Top','Width','Height'].map((title,i)=>`<label>${title} %<input type="number" step="1" data-coord="${'xywh'[i]}"></label>`).join('')}</div>
   <p id="adr-help"></p><button id="adr-delete" class="soft">Remove this area</button>
   <p>The app restores protected pixels from this canvas after AI edits. Check the joins before using a result. The model still sees the entire image.</p>
  </div>`;
 const mode=q('#adr-mode');mode.value=saved?.mode||'hold';
 const read=()=>boxes.length?checkedArea({mode:mode.value,boxes}):null;
 const coords=[...panel.querySelectorAll('[data-coord]')];
 function draw(){
  const b=boxes[active];
  layer.innerHTML=boxes.map(({x,y,w,h},i)=>`<span class="${active===i?'current':''}" style="left:${x}%;top:${y}%;width:${w}%;height:${h}%"><b>${i+1}</b></span>`).join('');
  if(!b)return;
  for(const input of coords){
   const key=input.dataset.coord;
   input.value=b[key];input.min='xy'.includes(key)?0:1;
   input.max=100-({x:b.w,y:b.h,w:b.x,h:b.y})[key];
  }
 }
 function render(){
  const on=boxes.length>0;
  q('#adr-add').disabled=boxes.length>=regionLimit;
  q('#adr-options').hidden=!on;layer.classList.toggle('drawing',on);
  layer.classList.toggle('inside',mode.value==='inside');
  q('#adr-list').innerHTML=boxes.map((_,i)=>`<button class="soft" aria-pressed="${i===active}" data-box="${i}">Area ${i+1}</button>`).join('');
  q('#adr-help').textContent='Drag across the artwork to redraw the selected rectangle, or adjust the percentages. '+
   (mode.value==='inside'?'Everything outside the rectangles stays fixed.':'Everything inside the rectangles stays fixed.');
  draw();
 }
 q('#adr-add').onclick=()=>{
  if(boxes.length>=regionLimit)return;
  active=boxes.length;boxes.push({x:35+active*3,y:35+active*3,w:30,h:30});render();change();
 };
 mode.onchange=()=>{render();change()};
 q('#adr-list').onclick=e=>{const el=e.target.closest('[data-box]');if(el){active=+el.dataset.box;render();q('[data-box="'+active+'"]').focus()}};
 q('#adr-delete').onclick=()=>{boxes.splice(active,1);active=boxes.length-1;render();change()};
 for(const input of coords)input.onchange=()=>{
  const n=input.valueAsNumber;
  if(Number.isInteger(n)&&n>=+input.min&&n<=+input.max)boxes[active][input.dataset.coord]=n;
  draw();change();
 };
 const point=e=>{
  const r=layer.getBoundingClientRect();
  const clip=x=>Math.max(0,Math.min(100,Math.round(x*100)));
  return [clip((e.clientX-r.left)/r.width),clip((e.clientY-r.top)/r.height)];
 };
 layer.onpointerdown=e=>{
  if(active<0||e.button!==0||start)return;
  layer.setPointerCapture(e.pointerId);start={point:point(e),id:e.pointerId,old:boxes[active]};
 };
 layer.onpointermove=e=>{
  if(start?.id!==e.pointerId)return;
  const [x,y]=point(e),[a,b]=start.point;
  if(x!==a&&y!==b){boxes[active]={x:Math.min(a,x),y:Math.min(b,y),w:Math.abs(x-a),h:Math.abs(y-b)};draw()}
 };
 layer.onlostpointercapture=e=>{if(e.pointerId===start?.id){start=null;change()}};
 layer.onpointercancel=()=>{if(start){boxes[active]=start.old;start=null;draw()}};
 render();
 return read;
}

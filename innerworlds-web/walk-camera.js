import {cameraAt,clamp,frameFor} from './masterpieces.js';
import {relief} from './relief.js';

export function walkCamera({root,image,stops,surface,signal,still,quiet}){
 const q=s=>root.querySelector(s);
 const stage=q('.lm-stage'),canvas=q('canvas'),play=q('#lm-play'),last=stops.length-1;
 const preference=matchMedia('(prefers-reduced-motion: reduce)');
 const reduced=()=>still||preference.matches;
 let scene,frame,raf,playing=false,position=0,previous=0,manual=false,index=-1;
 let view=cameraAt(stops,0);
 const pointers=new Map();
 function fallback(){scene=null;canvas.hidden=true;image.style.opacity='1'}
 if(!reduced()&&surface){
  try{scene=relief(canvas,image,surface.depth,fallback)}catch{fallback()}
 }

 // Ease the camera above the magnifier so Fit leaves the whole work visible.
 function cameraHeight(h,z){
  const controls=q('.lm-zoom');
  return !controls.getClientRects().length?h:h-Math.min(70,h*.3)*clamp(1-(z-1)/.35,0,1);
 }
 function draw(){
  const w=stage.clientWidth,h=stage.clientHeight;
  if(!w||!h)return;
  frame=frameFor(w,cameraHeight(h,view.z),image.naturalWidth,image.naturalHeight,view);
  const {width,height,left,top}=frame;
  image.style.transform='translate3d('+left+'px,'+top+'px,0) scale('+width/image.naturalWidth+')';
  // Always show the actual image at Fit or during manual pixel inspection.
  const depth=scene&&!reduced()&&!manual&&view.z>1.001;
  canvas.hidden=!depth;image.style.opacity=depth?'0':'1';
  if(depth){
   const swing=Math.min(1,view.z-1)*Math.min(w,h)*.048;
   scene.draw(frame,w,h,swing*Math.sin(position*1.8),swing*.62*Math.sin(position*2.1));
  }
  q('#lm-in').disabled=view.z>=6;
  q('#lm-out').disabled=view.z<=1;
  const next=Math.round(position);
  q('.lm-timeline').style.setProperty('--progress',(position/last)*100+'%');
  if(next!==index){
   index=next;
   q('.lm-reading').scrollTop=0;
   q('#lm-heading').textContent=stops[index].title;
   q('#lm-copy').textContent=stops[index].copy;
   q('#lm-step').textContent=(index+1)+' / '+stops.length;
   const prev=q('#lm-prev'),nextButton=q('#lm-next');
   const leaving=(index===0&&document.activeElement===prev)||(index===last&&document.activeElement===nextButton);
   prev.disabled=index===0;nextButton.disabled=index===last;
   for(const [n,b] of dots.entries())b.setAttribute('aria-pressed',String(n===index));
   if(leaving)dots[index].focus({preventScroll:true});
  }
 }
 function update(){
  root.dataset.playing=String(playing);
  play.hidden=reduced();
  play.textContent=playing?'Pause':position===last?'Replay':'Play';
  play.setAttribute('aria-label',play.textContent+' walk');
 }
 function pause(){cancelAnimationFrame(raf);playing=false;update()}
 function seek(n){
  pause();manual=false;position=clamp(n,0,last);view=cameraAt(stops,position);
  draw();update();
 }
 function tick(time){
  if(!playing||signal.aborted)return;
  const delta=clamp(time-previous,0,120);
  previous=time;
  position=Math.min(last,position+delta/9400);
  view=cameraAt(stops,position);draw();
  if(position===last)pause();
  else raf=requestAnimationFrame(tick);
 }
 function start(){
  if(reduced()||document.hidden||signal.aborted)return;
  if(position===last)seek(0);
  manual=false;playing=true;previous=performance.now();update();raf=requestAnimationFrame(tick);
 }
 const dots=stops.map(({title},i)=>{
  const b=document.createElement('button');
  b.type='button';b.title=title;b.setAttribute('aria-label','View '+(i+1)+' · '+title);
  b.onclick=()=>seek(i);q('.lm-timeline').append(b);return b;
 });
 const toggle=()=>playing?pause():start();
 play.onclick=toggle;
 q('#lm-fit').onclick=()=>seek(last);
 q('#lm-prev').onclick=()=>seek(index-1);
 q('#lm-next').onclick=()=>seek(index+1);

 // Preserve the image coordinate under the fingers when dragging or pinching.
 function move(dx,dy,ratio=1,x=stage.clientWidth/2,y=stage.clientHeight/2){
  if(!frame)return;
  pause();manual=true;
  const z=clamp(view.z*ratio,1,6);
  const w=stage.clientWidth,h=cameraHeight(stage.clientHeight,z);
  if(!w||!h)return;
  const next=frameFor(w,h,image.naturalWidth,image.naturalHeight,{...view,z});
  const center=(size,start,length,nextLength,pixel,delta)=>
   clamp((pixel-start)/length+(size/2-pixel-delta)/nextLength,0,1);
  view={x:center(w,frame.left,frame.width,next.width,x,dx),
   y:center(h,frame.top,frame.height,next.height,y,dy),z};
  draw();
 }
 q('#lm-in').onclick=()=>move(0,0,1.35);
 q('#lm-out').onclick=()=>move(0,0,1/1.35);
 stage.onwheel=e=>{
  if(e.ctrlKey||e.metaKey)return;
  e.preventDefault();
  const r=stage.getBoundingClientRect();
  move(0,0,Math.exp(-clamp(e.deltaY,-120,120)*.0025),e.clientX-r.left,e.clientY-r.top);
 };
 const gesture=()=>{
  const [a,b=a]=pointers.values(),r=stage.getBoundingClientRect();
  return {x:(a.x+b.x)/2-r.left,y:(a.y+b.y)/2-r.top,d:Math.hypot(a.x-b.x,a.y-b.y)};
 };
 stage.onpointerdown=e=>{
  if(e.button!==0||pointers.size>=2)return;
  pause();stage.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 };
 stage.onpointermove=e=>{
  if(!pointers.has(e.pointerId))return;
  const was=gesture();
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  const now=gesture();
  move(now.x-was.x,now.y-was.y,was.d>2?now.d/was.d:1,was.x,was.y);
 };
 stage.onpointerup=stage.onpointercancel=stage.onlostpointercapture=e=>pointers.delete(e.pointerId);
 root.onkeydown=e=>{
  if(e.target.closest('textarea,input,select,a,.lm-writing')||e.ctrlKey||e.metaKey||e.altKey)return;
  const pan={ArrowUp:[0,55],ArrowDown:[0,-55],ArrowLeft:[55,0],ArrowRight:[-55,0]};
  if(e.target===stage&&pan[e.key])move(...pan[e.key]);
  else if(e.key==='ArrowRight'||e.key==='ArrowLeft')seek(index+(e.key==='ArrowRight'?1:-1));
  else if(e.key==='+'||e.key==='=')move(0,0,1.35);
  else if(e.key==='-')move(0,0,1/1.35);
  else if(e.key==='0'||e.key==='End')seek(last);
  else if(e.key==='Home')seek(0);
  else if(e.key===' '&&e.target===stage)toggle();
  else return;
  e.preventDefault();
 };
 const observer=new ResizeObserver(draw);observer.observe(stage);
 preference.addEventListener('change',()=>seek(index),{signal});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()},{signal});
 signal.addEventListener('abort',()=>{
  pause();observer.disconnect();scene?.dispose();pointers.clear();
 },{once:true});
 seek(0);if(!quiet)start();
 return pause;
}

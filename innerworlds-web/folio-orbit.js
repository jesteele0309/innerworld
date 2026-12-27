import {clusterWorks} from './folio-map-layout.js';

const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
const initialYaw=-.32, initialPitch=.15;
function leaves(node) {
  return node.children?node.children.flatMap(leaves):[node.items];
}
function groupName(works) {
  const counts=new Map();
  for(const w of works)for(const t of w.stats.traits)counts.set(t,(counts.get(t)||0)+1);
  return [...counts].sort((a,b)=>b[1]-a[1])[0]?.[0] || 'Mixed palette';
}

function layoutInWorker(features,signal) {
  return new Promise((resolve,reject)=>{
    const worker=new Worker(new URL('./folio-tsne-worker.js',import.meta.url),{type:'module'});
    function dispose(){worker.terminate();signal.removeEventListener('abort',abort)}
    function abort(){dispose();reject(new DOMException('Closed','AbortError'))}
    signal.addEventListener('abort',abort,{once:true});
    worker.onmessage=event=>{dispose();resolve(event.data)};
    worker.onerror=()=>{dispose();reject(Error('Layout unavailable'))};
    worker.postMessage(features);
  });
}

export async function orbitView({page,ready,signal,selectPiece}) {
  const stage=page.querySelector('.fm-window'),plane=page.querySelector('.fm-plane');
  const select=page.querySelector('.fm-choose'),help=page.querySelector('#fm-help');
  const zoomBar=page.querySelector('.fm-zoom'),frame=page.querySelector('.fm-frame');
  const controls=page.querySelector('.fo-gestures');
  const status=page.querySelector('.fm-count'),countText=status.textContent;
  status.textContent='Placing artwork in 3D…';
  zoomBar.inert=true;controls.inert=true;
  let embedded;
  try{embedded=await layoutInWorker(ready.map(w=>w.features),signal)}
  catch{
    if(!signal.aborted){status.textContent='3D layout unavailable';help.textContent='Choose 2D to explore these works.'}
    return;
  }
  if(signal.aborted)return;
  status.textContent=countText;
  zoomBar.inert=false;controls.inert=false;
  const {points,landmarks}=embedded;
  const groups=leaves(clusterWorks(ready));
  const menu=document.createDocumentFragment();
  groups.forEach((group,i)=>{
    const category=document.createElement('optgroup');
    category.label=groupName(group)+' · '+group.length;
    category.append(new Option('Move to '+groupName(group),'g'+i));
    for(const work of group)category.append(new Option(work.title+' · '+work.source,String(work.index)));
    menu.append(category);
  });
  select.append(menu);select.disabled=false;
  const hint=frame.querySelector('.fo-method');
  hint.textContent=ready.length<3?'Small Folios use a simple starting layout.':
    landmarks<ready.length?'3D t-SNE on '+landmarks+' representative images. Other works sit near their closest representatives.':
    '3D t-SNE groups nearby works by color placement, light and edges.';

  // Billboard each artwork in world space. Perspective controls its size;
  // depth ordering and near-plane clipping keep picking and drawing consistent.
  const tiles=ready.map(work=>{
    const el=document.createElement('button');
    el.type='button';el.className='fo-work';el.dataset.piece=String(work.index);
    el.setAttribute('aria-label','Visual echoes for '+work.title+' · '+work.source);
    const img=new Image();img.alt='';img.draggable=false;img.src=work.thumbnail;
    const title=document.createElement('span');title.textContent=work.title;
    el.append(img,title);return el;
  });
  plane.replaceChildren(...tiles);
  let w=0,h=0,lens=1, yaw=initialYaw,pitch=initialPitch,range=3,center=[0,0,0];
  let mode='orbit',redraw=0;
  const tileSize=clamp(1.45/Math.sqrt(ready.length),.055,.69);
  const guide=stage.querySelector('canvas'),context=guide.getContext('2d');
  let basis;
  function axes(){
    const c=Math.cos(yaw),s=Math.sin(yaw),u=Math.cos(pitch),v=Math.sin(pitch);
    basis=[[c,0,-s],[-s*v,u,-c*v],[s*u,v,c*u]];
  }
  function project(point){
    const a=point[0]-center[0],b=point[1]-center[1],c=point[2]-center[2];
    const [right,up,front]=basis;
    const dot=axis=>a*axis[0]+b*axis[1]+c*axis[2];
    const depth=range-dot(front);
    const scale=lens/Math.max(.02,depth);
    return {x:w/2+dot(right)*scale,y:h/2-dot(up)*scale,depth,scale};
  }
  function guideLine(a,b){
    const from=project(a),to=project(b);
    if(from.depth<.09 || to.depth<.09)return;
    context.moveTo(from.x,from.y);context.lineTo(to.x,to.y);
  }
  function draw(){
    redraw=0;axes();
    if(context){
      context.clearRect(0,0,w,h);context.beginPath();
      for(let i=-6;i<=6;i++){
        guideLine([i/4,-1.18,-1.5],[i/4,-1.18,1.5]);
        guideLine([-1.5,-1.18,i/4],[1.5,-1.18,i/4]);
      }
      context.strokeStyle='rgba(185,175,151,.15)';context.lineWidth=.8;context.stroke();
    }
    points.forEach((pt,i)=>{
      const p=project(pt),el=tiles[i],size=Math.min(1.2*Math.max(w,h),tileSize*p.scale);
      const hidden=p.depth<.07 || p.x < -size || p.x>w+size || p.y < -size || p.y>h+size;
      el.hidden=hidden;if(hidden)return;
      el.style.width=size+'px';el.style.height=size+'px';
      el.style.transform=`translate(${p.x-size/2}px,${p.y-size/2}px)`;
      el.style.zIndex=String(clamp(Math.round(100000-p.depth*2000),1,100000));
      el.classList.toggle('fo-caption',size>112);
    });
    zoomBar.querySelector('[data-map=in]').disabled=range<=.16;
    zoomBar.querySelector('[data-map=out]').disabled=range>=6;
  }
  function invalidate(){if(!redraw)redraw=requestAnimationFrame(draw)}
  function resize(){
    w=stage.clientWidth;h=stage.clientHeight;lens=Math.min(w,h)*1.18;
    const dpi=Math.min(devicePixelRatio||1,2);
    guide.width=Math.round(w*dpi);guide.height=Math.round(h*dpi);
    context?.setTransform(dpi,0,0,dpi,0,0);draw();
  }
  function reset(){center=[0,0,0];range=3;yaw=initialYaw;pitch=initialPitch;invalidate()}
  function dolly(ratio){range=clamp(range*ratio,.16,6);invalidate()}
  function pan(dx,dy){
    const units=range/lens;
    center=center.map((v,d)=>clamp(v+units*(-dx*basis[0][d]+dy*basis[1][d]),-4,4));
    invalidate();
  }
  function orbit(dx,dy){yaw-=dx*.009;pitch=clamp(pitch+dy*.009,-1.48,1.48);invalidate()}
  function frameGroup(group){
    center=[0,1,2].map(d=>group.reduce((sum,w)=>sum+points[w.index][d],0)/group.length);
    let extent=0;
    for(const w of group)extent=Math.max(extent,Math.hypot(...points[w.index].map((v,d)=>v-center[d])));
    range=clamp(extent*2.9+tileSize*1.7,.4,3);invalidate();
  }
  select.onchange=()=>{
    const value=select.value;select.value='';
    if(value.startsWith('g')){frameGroup(groups[Number(value.slice(1))]);stage.focus({preventScroll:true})}
    else if(value!=='')selectPiece(Number(value));
  };
  zoomBar.onclick=e=>{
    const op=e.target.closest('[data-map]')?.dataset.map;
    if(op==='fit')reset();else if(op==='in'||op==='out')dolly(op==='in'?1/1.45:1.45);
  };
  controls.onclick=e=>{
    const b=e.target.closest('[data-gesture]');if(!b)return;
    mode=b.dataset.gesture;
    for(const button of controls.querySelectorAll('button'))button.setAttribute('aria-pressed',String(button===b));
    help.textContent=mode==='pan'?'Drag to pan. Pinch or scroll to zoom. Tap a work for echoes.':'Drag to orbit. Pinch or scroll to zoom. Tap a work for echoes.';
  };
  stage.onkeydown=e=>{
    const amount=16;
    const step={ArrowLeft:[-amount,0],ArrowRight:[amount,0],ArrowUp:[0,-amount],ArrowDown:[0,amount]}[e.key];
    if(step){(mode==='pan'||e.shiftKey?pan:orbit)(...step)}
    else if(e.key==='Home')reset();
    else if(['+','=','-'].includes(e.key))dolly(e.key==='-'?1.4:1/1.4);
    else return;
    e.preventDefault();
  };
  stage.addEventListener('wheel',e=>{
    e.preventDefault();
    const units=e.deltaMode===1?16:e.deltaMode===2?h:1;
    dolly(Math.exp(clamp(e.deltaY*units,-180,180)*.003));
  },{passive:false,signal});
  const pointers=new Map();
  let dragged=false;
  function pose(){
    const [a,b]=pointers.values();
    return b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2,span:Math.hypot(a.x-b.x,a.y-b.y)}:{...a,span:0};
  }
  stage.onpointerdown=e=>{
    if(e.button!==0 || pointers.size>=2)return;
    dragged=pointers.size>0;
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY});
    (e.target.closest('button')||stage).setPointerCapture(e.pointerId);
  };
  stage.onpointermove=e=>{
    const p=pointers.get(e.pointerId);
    if(!p || (!dragged && Math.hypot(e.clientX-p.startX,e.clientY-p.startY)<5))return;
    dragged=true;
    const before=pose();p.x=e.clientX;p.y=e.clientY;
    const after=pose(),dx=after.x-before.x,dy=after.y-before.y;
    if(before.span && after.span){dolly(before.span/after.span);pan(dx,dy)}
    else (mode==='pan'||e.shiftKey?pan:orbit)(dx,dy);
  };
  stage.onpointerup=stage.onpointercancel=stage.onlostpointercapture=e=>pointers.delete(e.pointerId);
  stage.onclick=e=>{
    const button=e.target.closest('[data-piece]');
    if(button && (!dragged||e.detail===0))selectPiece(Number(button.dataset.piece));
  };
  const observer=new ResizeObserver(resize);
  resize();observer.observe(stage);
  signal.addEventListener('abort',()=>{observer.disconnect();cancelAnimationFrame(redraw)},{once:true});
}

import {clusterWorks, collectMapWorks, mapFeatures, placeGroups} from './folio-map-layout.js';
import {describeImage} from './curator.js';
import {orbitView} from './folio-orbit.js';
import {photo} from './engine.js';
import {localImage, showEchoes} from './visual-echoes.js';

function thumbnail(image) {
  const canvas = document.createElement('canvas');
  const ratio = Math.min(1, 200 / Math.max(image.width,image.height));
  canvas.width = Math.max(1,Math.round(image.width*ratio));
  canvas.height = Math.max(1,Math.round(image.height*ratio));
  canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
  return canvas.toDataURL('image/webp',.84);
}

export async function folioMap({root,data,legacy,art,esc,modal,dialog,journal,signal,orbit=false}) {
  const works = collectMapWorks(data,legacy,art);
  const sample = works.length === 0;
  const collection = sample ? art.map(a=>({title:a.title,image:a.image,source:'Sample artwork'})) : works;
  root.innerHTML = `<section class="fm-page ${orbit?'fo-page':''}">
    <a class="fm-back" href="#folio">← Folio</a>
    <div class="fm-heading"><h1>${orbit?'Folio in orbit':'Folio map'}</h1><p>${sample?'Explore the sample collection. Your saved images will appear here.':'Explore your collection by color, light, and composition.'}</p></div>
    <div class="fo-views" role="group" aria-label="Map view"><a href="#folio-map" ${orbit?'':'aria-current="page"'}>2D map</a><a href="#folio-orbit" ${orbit?'aria-current="page"':''}>3D orbit</a></div>
    <div class="fm-frame">
      <div class="fm-controls"><span class="fm-count" role="status">Arranging artwork…</span>
        <label><span class="fm-sr">Jump to a visual group or artwork</span><select class="fm-choose" disabled><option value="">Jump to…</option></select></label></div>
      <div class="fm-window" tabindex="0" role="region" aria-label="Interactive artwork map" aria-describedby="fm-help">${orbit?'<canvas class="fo-guide" aria-hidden="true"></canvas>':''}<div class="fm-plane"></div></div>
      <div class="fm-controls fm-bottom">${orbit?'<div class="fo-gestures" role="group" aria-label="Drag mode"><button type="button" data-gesture="orbit" aria-pressed="true">Orbit</button><button type="button" data-gesture="pan" aria-pressed="false">Pan</button></div>':''}<span id="fm-help">${orbit?'Drag to orbit. Pinch or scroll to zoom. Tap a work for echoes.':'Drag to pan. Zoom into a group. Select art for echoes.'}</span>
      <div class="fm-zoom"><button type="button" aria-label="Zoom out" data-map="out">−</button><button type="button" aria-label="Fit whole map" data-map="fit">Fit</button><button type="button" aria-label="Zoom in" data-map="in">+</button></div></div>
    ${orbit?'<p class="fo-method"></p>':''}</div></section>`;
  const page = root.querySelector('.fm-page');
  const count = page.querySelector('.fm-count'), select = page.querySelector('select');
  const stage = page.querySelector('.fm-window'), plane = page.querySelector('.fm-plane');
  const ready = [];
  for (const work of collection) {
    if (signal.aborted) return;
    if (!localImage(work.image)) continue;
    try {
      const image = await photo(work.image);
      if (signal.aborted) return;
      const stats = describeImage(image);
      ready.push({...work,index:ready.length,stats,features:mapFeatures(stats),thumbnail:thumbnail(image)});
    } catch { /* A damaged image should not hide the rest of the Folio. */ }
  }
  if (signal.aborted) return;
  const missing = collection.length-ready.length;
  if (!ready.length) {
    count.textContent = 'No readable images';
    stage.textContent = 'The saved images could not be opened on this device.';
    page.querySelector('.fm-bottom').hidden = true;
    return;
  }
  count.textContent = (sample?'Sample collection · ':'')+ready.length+(ready.length===1?' work':' works')+
    (missing?' · '+missing+' unavailable':'');
  if(orbit)return orbitView({page,ready,signal,selectPiece});
  const tree = clusterWorks(ready);
  let scene, scale, fitScale, x=0, y=0;
  const maxScale = () => Math.max(3,fitScale*3);
  const clamp = (value,min,max) => Math.max(min,Math.min(max,value));
  function draw() {
    // Keep at least the near edge of the collection inside the viewport.
    x = clamp(x,Math.min(30,stage.clientWidth-30-scene.width*scale),Math.max(30,stage.clientWidth-30));
    y = clamp(y,Math.min(30,stage.clientHeight-30-scene.height*scale),Math.max(30,stage.clientHeight-30));
    plane.classList.toggle('fm-near', scale>1.25);
    plane.style.setProperty('--fm-label-scale',String(clamp(1/scale,1,1.8)));
    plane.style.transform = `translate(${x}px,${y}px) scale(${scale})`;
    page.querySelector('[data-map=out]').disabled = scale<=fitScale+.0001;
    page.querySelector('[data-map=in]').disabled = scale>=maxScale()-.0001;
  }
  function center(cx,cy,newScale) {
    scale = clamp(newScale,fitScale,maxScale());
    x = stage.clientWidth/2-cx*scale;
    y = stage.clientHeight/2-cy*scale;
    draw();
  }
  function fit() { center(scene.width/2,scene.height/2,fitScale); }
  function zoom(factor,originX=stage.clientWidth/2,originY=stage.clientHeight/2) {
    const next = clamp(scale*factor,fitScale,maxScale());
    x = originX-(originX-x)*next/scale;
    y = originY-(originY-y)*next/scale;
    scale=next;draw();
  }
  function focusGroup(group) {
    center(group.x+group.width/2,group.y+group.height/2,
      Math.min((stage.clientWidth-32)/group.width,(stage.clientHeight-32)/group.height,maxScale()));
  }
  function arrange() {
    const w=stage.clientWidth,h=stage.clientHeight;
    if (!w || !h) return;
    scene=placeGroups(tree,w/h);
    fitScale=Math.min((w-28)/scene.width,(h-32)/scene.height,1.8);
    plane.innerHTML=scene.groups.map((g,i)=>`<div class="fm-island" style="--fm-tint:${g.positions[0].work.stats.palette[0]};left:${g.x}px;top:${g.y}px;width:${g.width}px;height:${g.height}px">
      <button type="button" class="fm-tag" data-group="${i}" title="Zoom into this group" aria-label="Zoom into ${esc(g.label)}, ${g.positions.length} works">${esc(g.label)} <span>${g.positions.length}</span></button>
      ${g.positions.map(({work,x,y})=>`<button type="button" class="fm-piece" style="left:${x}px;top:${y}px" data-piece="${work.index}" title="${esc(work.title)}" aria-label="Visual echoes for ${esc(work.title)} · ${esc(work.source)}"><img src="${work.thumbnail}" alt="" draggable="false"><span>${esc(work.title)}</span></button>`).join('')}</div>`).join('');
    select.replaceChildren(select.options[0]);
    scene.groups.forEach((group,i)=>{
      const optgroup=document.createElement('optgroup');
      optgroup.label=group.label+' · '+group.positions.length;
      optgroup.append(new Option('Zoom into '+group.label,'g'+i));
      for (const {work} of group.positions) optgroup.append(new Option(work.title+' · '+work.source,String(work.index)));
      select.append(optgroup);
    });
    fit();
  }
  select.disabled=false;
  arrange();
  const observer=new ResizeObserver(([entry])=>{
    // Native dialogs can move the scrollbar. Keep the camera and keyboard
    // focus in place across that small viewport change.
    if (Math.abs(entry.contentRect.width-width)>32 || Math.abs(entry.contentRect.height-height)>32) {
      width=entry.contentRect.width;height=entry.contentRect.height;arrange();
    }
  });
  let width=stage.clientWidth,height=stage.clientHeight;
  observer.observe(stage);
  signal.addEventListener('abort',()=>observer.disconnect(),{once:true});
  function selectPiece(index) {
    const work=ready[index];
    return showEchoes({work,earlier:ready.filter(item=>item!==work),wholeMap:true,
      modal,dialog,esc,journal:sample?null:journal});
  }
  select.onchange=()=>{
    if(select.value.startsWith('g'))focusGroup(scene.groups[Number(select.value.slice(1))]);
    else if(select.value!=='')selectPiece(Number(select.value));
    select.value='';
  };
  page.querySelector('.fm-zoom').onclick=e=>{
    const op=e.target.closest('[data-map]')?.dataset.map;
    if(op==='fit')fit();
    if(op==='in'||op==='out')zoom(op==='in'?1.5:1/1.5);
  };
  let moved=false;
  stage.onclick=e=>{
    if(moved && e.detail!==0)return;
    const button=e.target.closest('button');
    if(button?.hasAttribute('data-group'))focusGroup(scene.groups[Number(button.dataset.group)]);
    if(button?.hasAttribute('data-piece'))selectPiece(Number(button.dataset.piece));
  };
  stage.onwheel=e=>{
    e.preventDefault();
    const rect=stage.getBoundingClientRect();
    const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?stage.clientHeight:1);
    zoom(Math.exp(-clamp(delta,-250,250)*.003),e.clientX-rect.left,e.clientY-rect.top);
  };
  stage.onkeydown=e=>{
    const step=48;
    switch(e.key){
      case 'ArrowLeft': x+=step;break;
      case 'ArrowRight': x-=step;break;
      case 'ArrowUp': y+=step;break;
      case 'ArrowDown': y-=step;break;
      case '+':case '=': zoom(1.5);break;
      case '-':zoom(1/1.5);break;
      case 'Home':fit();break;
      default:return;
    }
    e.preventDefault();draw();
  };
  stage.onfocusin=e=>{
    const button=e.target.closest('button');
    if(!button || !button.matches(':focus-visible'))return;
    const rect=button.getBoundingClientRect(),box=stage.getBoundingClientRect();
    if(rect.left<box.left || rect.right>box.right || rect.top<box.top || rect.bottom>box.bottom){
      x+=box.left+box.width/2-rect.left-rect.width/2;y+=box.top+box.height/2-rect.top-rect.height/2;draw();
    }
  };
  const pointers=new Map();
  function gesture() {
    const [a,b]=pointers.values();
    return b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(b.x-a.x,b.y-a.y)}:{...a,d:0};
  }
  stage.onpointerdown=e=>{
    if(e.button!==0 || pointers.size>=2)return;
    if(!pointers.size)moved=false;
    else moved=true;
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,originX:e.clientX,originY:e.clientY});
    e.target.closest('button, .fm-window').setPointerCapture(e.pointerId);
  };
  stage.onpointermove=e=>{
    const point=pointers.get(e.pointerId);
    if(!point)return;
    const before=gesture();
    if(!moved && Math.hypot(e.clientX-point.originX,e.clientY-point.originY)<5)return;
    moved=true;point.x=e.clientX;point.y=e.clientY;
    const after=gesture(),rect=stage.getBoundingClientRect();
    if(before.d && after.d)zoom(after.d/before.d,before.x-rect.left,before.y-rect.top);
    x+=after.x-before.x;y+=after.y-before.y;draw();
  };
  stage.onpointerup=stage.onpointercancel=stage.onlostpointercapture=e=>pointers.delete(e.pointerId);
}

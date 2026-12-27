// Display only. Never resample the source or write zoom to the artist's workspace.
export function frame(width,height,iw,ih,zoom){
 const factor=Math.min(width/iw,height/ih)*zoom;
 return [Math.max(1,Math.floor(iw*factor)),Math.max(1,Math.floor(ih*factor))];
}

export function inspectArt({modal,dialog,esc},title,src,alt){
 modal(title,`<div class="iw-window" role="region" aria-label="Artwork" aria-describedby="iw-pan">
  <img class="iw-full-art" alt="${esc(alt)}" src="${esc(src)}">
 </div>
 <div class="iw-scale" role="group" aria-label="Artwork magnification">
  <span id="iw-pan">Full composition</span>
  <div class="row">${[1,2,3].map(n=>`<button type="button" data-scale="${n}" aria-pressed="${n===1}">${n===1?'Fit':n+'×'}</button>`).join('')}</div>
 </div>`,true);
 dialog.classList.add('iw-viewer');
 const area=dialog.querySelector('.iw-window'),image=area.querySelector('img');
 const controls=dialog.querySelectorAll('[data-scale]');
 let zoom=1;
 function layout(){
  if(!image.naturalWidth||!area.clientWidth||!area.clientHeight)return;
  const [w,h]=frame(area.clientWidth,area.clientHeight,image.naturalWidth,image.naturalHeight,zoom);
  image.style.width=w+'px';image.style.height=h+'px';
  area.scrollLeft=(w-area.clientWidth)/2;
  area.scrollTop=(h-area.clientHeight)/2;
 }
 for(const button of controls)button.onclick=()=>{
  zoom=Number(button.dataset.scale);
  for(const b of controls)b.setAttribute('aria-pressed',String(b===button));
  area.tabIndex=zoom===1?-1:0;
  dialog.querySelector('#iw-pan').textContent=zoom===1?'Full composition':'Scroll or swipe to explore';
  layout();
  if(zoom>1)area.focus({preventScroll:true});
 };
 const observer=new ResizeObserver(layout);
 observer.observe(area);
 image.onload=layout;
 layout();
 dialog.addEventListener('close',()=>{observer.disconnect();image.onload=null},{once:true});
}

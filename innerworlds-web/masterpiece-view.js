import {localSource,personalStops} from './masterpieces.js';
import {surfaceOf} from './relief.js';
import {walkCamera} from './walk-camera.js';

// An independent dialog keeps native focus return and leaves the saved project
// and any working canvas alone. Nothing received here is sent to a provider.
export function openWalk({walk,still,quiet,signal,journal,apply,editing,atlas,onClose}){
 if(signal.aborted||document.querySelector('dialog[open]'))return;
 const root=document.createElement('dialog');
 root.id='lm-view';root.setAttribute('aria-labelledby','lm-title');
 root.innerHTML=`
 <div class="lm-top">
  <div><span>Living Masterpieces</span><h2 id="lm-title"></h2></div>
  <button id="lm-clean" type="button" aria-pressed="false">Just art</button>
  <button id="lm-close" type="button" aria-label="Close walk" autofocus>×</button>
 </div>
 <div class="lm-gallery">
  <div class="lm-stage" role="region" tabindex="0" aria-label="Artwork. Drag or use arrow keys to pan. Pinch or use plus and minus to zoom. Zero fits the work.">
   <img alt="" draggable="false"><canvas hidden aria-hidden="true"></canvas>
  </div>
  <div class="lm-zoom" role="group" aria-label="Magnification">
   <button id="lm-out" aria-label="Zoom out">−</button><button id="lm-fit" aria-label="Fit full artwork">Fit</button><button id="lm-in" aria-label="Zoom in">+</button>
  </div>
 </div>
 <div class="lm-loading" role="status">Opening the artwork…</div>
 <div id="lm-error" role="alert" hidden><p></p><button type="button">Try again</button></div>
 <section class="lm-guide">
  <div class="lm-reading">
   <span class="lm-line"><span id="lm-credit"></span><span id="lm-step"></span></span>
   <div aria-live="polite" aria-atomic="true"><h3 id="lm-heading"></h3><p id="lm-copy"></p></div>
  </div>
  <div class="lm-timeline" role="group" aria-label="Walk stops"></div>
  <div class="lm-actions">
   <button id="lm-prev" aria-label="Previous stop">←</button>
   <button id="lm-play">Play</button>
   <button id="lm-next" aria-label="Next stop">→</button>
   <button id="lm-reflect">Reflect ↗</button>
  </div>
 </section>
 <section class="lm-writing" hidden>
  <button id="lm-back">← Back to the art</button>
  <label for="lm-note"></label>
  <textarea id="lm-note" rows="3" maxlength="4000" aria-describedby="lm-private" placeholder="Write privately…"></textarea>
  <small id="lm-private"></small>
  <label for="lm-direction">Visual direction</label>
  <textarea id="lm-direction" rows="4" maxlength="800" aria-describedby="lm-send-help"></textarea>
  <small id="lm-send-help"></small>
  <button type="button" id="lm-send"></button>
  <p id="lm-message" role="status"></p>
 </section>`;
 const q=s=>root.querySelector(s);
 const control=new AbortController(),scope=control.signal;
 const image=q('img'),guide=q('.lm-guide'),writing=q('.lm-writing'),clean=q('#lm-clean');
 const close=()=>{
  if(scope.aborted)return;
  control.abort();image.onload=image.onerror=null;image.removeAttribute('src');
  root.close();root.remove();signal.removeEventListener('abort',close);
  if(!signal.aborted)onClose();
 };
 root.oncancel=e=>{e.preventDefault();close()};
 root.onclose=close;
 q('#lm-close').onclick=close;
 signal.addEventListener('abort',close,{once:true});
 root.addEventListener('drop',e=>{e.preventDefault();e.stopPropagation()});
 root.addEventListener('paste',e=>{if(e.clipboardData.files.length)e.preventDefault();e.stopPropagation()});
 q('#lm-title').textContent=walk.title;
 image.alt=walk.alt;
 const credit=walk.url?document.createElement('a'):document.createElement('span');
 if(walk.url){credit.href=walk.url;credit.rel='noreferrer noopener';credit.target='_blank';credit.title=walk.source}
 credit.textContent=walk.credit+(walk.url?' ↗':'');q('#lm-credit').append(credit);
 document.body.append(root);root.showModal();
 // Isolate writing from the Studio's delegated form handling.
 const note=q('#lm-note'),direction=q('#lm-direction'),send=q('#lm-send');
 q('[for="lm-note"]').textContent=walk.question;
 direction.value=walk.direction;
 q('#lm-private').textContent='Today’s journal · '+journal.label+' · saves in this browser only.';
 q('#lm-send-help').textContent='Only this direction is added to your '+(editing?'current edit':'Studio brief')+'. It can sync and be sent when you generate. Your journal stays here.'+(atlas?' Your enabled Atlas guides creation in Studio.':'');
 send.textContent=editing?'Add to current edit →':'Add to Studio brief →';
 direction.oninput=()=>{send.disabled=!direction.value.trim();q('#lm-message').textContent=''};
 note.oninput=()=>journal.write(note.value);
 note.onchange=async()=>{
  if(!await journal.save()&&!scope.aborted)q('#lm-private').textContent='Could not save. Copy these words before leaving this tab.';
 };
 send.onclick=()=>{
  if(!direction.value.trim()||scope.aborted)return;
  try{apply(direction.value.trim())}catch(e){q('#lm-message').textContent=e.message}
 };
 function immersive(on){
  root.classList.toggle('lm-art-only',on);
  clean.setAttribute('aria-pressed',String(on));clean.textContent=on?'Show guide':'Just art';
  guide.hidden=on;q('.lm-zoom').hidden=on;
 }
 clean.onclick=()=>immersive(!root.classList.contains('lm-art-only'));
 const error=q('#lm-error'),loading=q('.lm-loading');
 function failed(){
  if(scope.aborted)return;
  loading.hidden=true;error.hidden=false;
  error.querySelector('p').textContent='This image couldn’t open. Your original is unchanged.';
 }
 function load(){
  loading.hidden=false;error.hidden=true;
  if(!localSource(walk.src,location.origin)){failed();return}
  image.onerror=failed;
  image.onload=()=>{
   if(scope.aborted)return;
   image.onload=image.onerror=null;
   let surface;
   try{surface=surfaceOf(image,walk.road)}catch{/* Native image and fixed stops remain usable. */}
   const stops=walk.stops||personalStops(surface?.points||[{x:.3,y:.35},{x:.71,y:.58},{x:.43,y:.76}]);
   loading.hidden=true;root.dataset.ready='true';
   const pause=walkCamera({root,image,stops,surface,signal:scope,still,quiet});
   if(quiet)immersive(true);
   q('#lm-reflect').onclick=()=>{
    pause();guide.hidden=clean.hidden=true;writing.hidden=false;
    root.classList.add('lm-reflecting');note.value=journal.read();
    writing.scrollTop=0;q('#lm-back').focus({preventScroll:true});
   };
   q('#lm-back').onclick=()=>{
    writing.hidden=true;guide.hidden=clean.hidden=false;
    root.classList.remove('lm-reflecting');q('#lm-reflect').focus({preventScroll:true});
   };
  };
  image.src=walk.src;
 }
 error.querySelector('button').onclick=load;
 load();
}

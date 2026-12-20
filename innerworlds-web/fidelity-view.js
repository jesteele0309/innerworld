import {readImage,photo,sample} from './engine.js';
import {tones,notes,compose,borrow,matchColor,cleanDraft} from './fidelity.js';
import {areaEditor} from './director-area.js';
import {combinePixels} from './regions.js';
import {validationView} from './validation-view.js';

export const studyPanel=`<details class="sf">
 <summary>Study a reference</summary>
 <p>Pick one artwork to guide this study. The file stays in this tab. Only words you apply enter the prompt.</p>
 <label>Reference image<input id="sf-file" type="file" accept="image/jpeg,image/png,image/webp"></label>
 <div id="sf-controls" hidden>
  <div class="sf-row"><img id="sf-ref" alt="Selected reference"><div><div id="sf-tones" aria-hidden="true"></div>
   <button type="button" id="sf-clear">Remove reference</button></div></div>
  <label>What should stay true?<input id="sf-keep" maxlength="180" placeholder="Subject color, gesture or silhouette"></label>
  <label>Direction from light and color<textarea id="sf-words" rows="3" maxlength="360"></textarea></label>
  <p>Add your own notes on edges, material and crop. Wording guides a new generation. Use Art Director for exact pixel protection.</p>
  <div class="og-ideas"><button type="button" id="sf-apply">Apply to description</button>
   <button type="button" id="sf-undo" hidden>Undo direction</button></div>
 </div>
</details>
 <label>Or inspect an existing PNG<input type="file" id="sf-draft" accept="image/png"></label>
 <p id="sf-note" role="status"></p>`;

export const colorPanel=`<div id="sf-proof" class="sf" hidden>
 <div data-color><label>Color treatment<select id="sf-mode"><option value="all">Borrow color & light</option><option value="one">Replace one color</option></select></label>
 <div id="sf-colors" hidden>
  <fieldset><legend>From this study</legend><div class="sf-options" id="sf-from"></div></fieldset>
  <fieldset><legend>From the reference</legend><div class="sf-options" id="sf-to"></div></fieldset>
  <p>Similar colors anywhere in the image may change. Check the edges before keeping it.</p>
 </div>
 </div><details id="sf-lock"><summary>Protect part of this image</summary>
 <div class="sf-mask"><img alt="Mark protected areas on this draft"><div class="adr-layer"></div></div>
 <div id="adr-area"></div></details>
 <div data-color><label for="sf-amount">Influence · <output id="sf-value">0%</output></label>
 <input type="range" min="0" max="100" step="5" value="0" id="sf-amount">
 <label class="sf-clean"><input type="checkbox" id="sf-clean"> Soften isolated speckles</label>
 <p>Reversible preview. Reset to see the untouched image.</p>
 <div class="og-ideas"><button type="button" id="sf-reset">Reset color</button>
 <button type="button" id="sf-review" hidden>Blind review</button></div></div>
 <p id="sf-pair" role="status"></p>
</div>`;

function canvasFor(im,small=false){
 const canvas=document.createElement('canvas');
 canvas.width=small?96:im.naturalWidth;canvas.height=small?96:im.naturalHeight;
 const g=canvas.getContext('2d');
 g.drawImage(im,0,0,canvas.width,canvas.height);
 return {canvas,g,frame:g.getImageData(0,0,canvas.width,canvas.height)};
}

export function fidelityView({pane,valid,edited,signal,importDraft,refreshDetail}){
 const q=s=>pane.querySelector(s);
 const words=q('#og-prompt'),amount=q('#sf-amount'),note=q('#sf-note'),file=q('#sf-file');
 const pair=q('#sf-pair'),review=q('#sf-review'),undo=q('#sf-undo');
 let readArea=()=>null;
 let ref,bands,original,prior,rendered,source,applied,revision=0,loading=false;
 const method=q('#sf-mode'),clean=q('#sf-clean');
 const hex=row=>'#'+row.map(v=>v.toString(16).padStart(2,'0')).join('');
 function swatches(id,colors){
  const host=q('#'+id);host.replaceChildren();
  for(const color of colors){
   const label=document.createElement('label'),radio=document.createElement('input');
   radio.type='radio';radio.name=id;radio.value=color;radio.checked=!host.childElementCount;
   radio.setAttribute('aria-label',color);radio.onchange=show;
   label.style.background=color;label.title=color;
   label.append(radio);host.append(label);
  }
 }
 function show(){
  q('#sf-proof').hidden=!original;
  for(const group of pane.querySelectorAll('[data-color]'))group.hidden=!ref;
  refreshDetail(null);
  if(!original)return;
  const {canvas,g,frame}=source;
  const value=ref?Number(amount.value):0;
  let image=original.image,area=null;
  const single=method.value==='one',adjusted=ref&&(value||clean.checked);
  try{
   area=readArea();
   q('#sf-colors').hidden=!single;
   if(adjusted){
    const {width:w,height:h}=canvas;
    if(clean.checked&&!source.clean)source.clean=cleanDraft(frame.data,w,h).pixels;
    const input=clean.checked?source.clean:frame.data;
    const layer=g.createImageData(w,h);
    const selected=id=>q(id+' input:checked').value;
    layer.data.set(!value?input:single?
     matchColor(input,w,h,selected('#sf-from'),selected('#sf-to'),value).pixels:
     borrow(input,w,h,bands,value).pixels);
    if(area)layer.data.set(combinePixels(frame.data,layer.data,w,h,area,.1).pixels);
    g.putImageData(layer,0,0);image=canvas.toDataURL('image/png');
   }
  }catch(error){
   pair.textContent=error.message;review.hidden=true;
   q('#og-image').src=original.image;
   q('#og-actions a').removeAttribute('href');rendered=null;
   q('figcaption').textContent='Original · Check the marked areas before continuing.';
   return;
  }
  rendered={...original,image,amount:value,cleaned:clean.checked,area};
  q('#og-image').src=image;
  refreshDetail(rendered);
  const download=q('#og-actions a');
  download.href=image;download.download='INNERWORLDS-'+(original.job.seed??'import')+(adjusted?'-proof':'')+'.png';
  q('#sf-value').textContent=value+'%';
  q('figcaption').textContent=(adjusted?'Adjusted proof':original.imported?'Imported draft':'Local study')+' · '+canvas.width+' × '+canvas.height+(original.imported?'':' · Seed '+original.job.seed);
  review.hidden=!adjusted&&!prior;
  pair.textContent=adjusted?'Compare the original and its color proof.':prior?'Compare both generations with the same seed and format.':original.imported?'This draft stays in your tab until you download it or open it in Canvas.':'Reuse this seed and format with a new description to compare generations.';
 }
 function setupArea(){
  const host=q('#sf-lock');
  host.open=false;
  const layer=host.querySelector('.adr-layer');
  layer.replaceWith(layer.cloneNode(false));
  host.querySelector('img').src=original.image;
  readArea=areaEditor(host,null,show);
  host.querySelector('#adr-options p:last-child').textContent='Applies only to this local proof and its Canvas handoff. A new generation starts with no marked areas.';
 }
 function reset(){amount.value='0';clean.checked=false;show()}
 method.onchange=show;clean.onchange=show;
 function revert(){
  if(applied&&words.value===applied.next)words.value=applied.before;
  applied=null;undo.hidden=true;
 }
 function forget(){
  revision++;loading=false;ref=bands=null;
  q('#sf-controls').hidden=true;q('#sf-ref').removeAttribute('src');
  q('#sf-tones').replaceChildren();q('#sf-to').replaceChildren();q('#sf-words').value=q('#sf-keep').value='';
  revert();reset();
 }
 q('#sf-clear').onclick=()=>{forget();file.value='';note.textContent='Reference removed. Review any words you edited.';file.focus()};
 file.onchange=async()=>{
  const selected=file.files[0];if(!selected)return;
  forget();edited();loading=true;const current=revision;
  note.textContent='Reading light and color here…';
  try{
   const src=await readImage(selected,900),im=await photo(src);
   if(!valid()||revision!==current)return;
   bands=tones(canvasFor(im,true).frame.data);
   swatches('sf-to',Array.from(new Set([...bands.map(hex),...sample(canvasFor(im,true).frame.data).palette])));
   ref=src;q('#sf-ref').src=src;
   for(const rgb of bands){
    const swatch=document.createElement('i');swatch.style.background='rgb('+rgb.join(',')+')';q('#sf-tones').append(swatch);
   }
   q('#sf-words').value=notes(bands);
   q('#sf-controls').hidden=false;
   note.textContent='Check the suggested direction before applying it.';
   reset();
  }catch(error){if(valid()&&revision===current)note.textContent=error.message}
  finally{if(current===revision){loading=false;file.value=''}}
 };
 words.addEventListener('input',()=>{applied=null;undo.hidden=true});
 q('#sf-apply').onclick=()=>{
  try{
   const before=applied?.before??words.value;
   const next=compose(before,q('#sf-keep').value,q('#sf-words').value);
   applied={before,next,keep:q('#sf-keep').value.trim()};words.value=next;undo.hidden=false;edited();words.focus();
   note.textContent='Direction added. You can edit the description before generating.';
  }catch(error){note.textContent=error.message}
 };
 undo.onclick=()=>{revert();words.focus();note.textContent='Direction undone.'};
 amount.oninput=show;q('#sf-reset').onclick=reset;
 review.onclick=async()=>{
  const tint=rendered.amount>0||rendered.cleaned;
  const left=tint?original:prior;
  if(!left||!ref||!valid())return;
  if(left.image===rendered.image){pair.textContent='These versions are identical.';return}
  const host=document.createElement('div');
  pane.after(host);pane.hidden=true;
  const close=()=>{host.remove();if(valid()){pane.hidden=false;review.focus()}};
  try{
   await validationView({root:host,data:{},session:{
    close,valid,images:[ref,left.image,rendered.image],
    brief:left.job.prompt,keep:left.keep||original.keep||'Check the subject and its proportions.',
    labels:tint?['Original','Color proof']:['Earlier render','Later render']
   }});
  }catch{close();if(valid())pair.textContent='Could not open the review. Your result is still here.'}
 };
 q('#sf-draft').onchange=async event=>{
  const input=event.target,draft=input.files[0];input.value='';
  if(!draft)return;
  if(loading){note.textContent='Finish reading the current image first.';return}
  if(original&&!confirm('Replace the current preview? Download it first if you want to keep it.'))return;
  const current=++revision;loading=true;
  try{
   if(draft.type!=='image/png'||draft.size>12000000)throw Error();
   const bytes=new Uint8Array(await draft.slice(0,8).arrayBuffer());
   if(bytes.join(',')!=='137,80,78,71,13,10,26,10')throw Error();
   const url=URL.createObjectURL(draft);
   let im;
   try{im=await photo(url)}finally{URL.revokeObjectURL(url)}
   if(!valid()||revision!==current)return;
   if(Math.max(im.width,im.height)>1536)throw Error();
   const image=canvasFor(im).canvas.toDataURL('image/png');
   const shape=im.width===im.height?'square':im.width>im.height?'landscape':'portrait';
   importDraft({image,imported:true,job:{prompt:'Imported study',shape},keep:''},im);
   note.textContent='Draft ready. Inspect a detail below the image.';
   q('.og-proof').scrollIntoView({block:'start'});
  }catch{if(valid()&&current===revision)note.textContent='Use a PNG draft up to 1536 pixels per side and 12 MB.'}
  finally{if(current===revision)loading=false}
 };
 signal.addEventListener('abort',()=>{revision++;ref=bands=original=prior=rendered=source=applied=null},{once:true});
 return {
  ready:()=>!loading,
  keep:()=>applied&&words.value===applied.next?applied.keep:'',
  result(proof,im){
   prior=original&&original.job.seed===proof.job.seed&&original.job.shape===proof.job.shape&&
    original.job.prompt!==proof.job.prompt?original:null;
   source=canvasFor(im);original=proof;setupArea();
   swatches('sf-from',sample(canvasFor(im,true).frame.data).palette);
   reset();
  },
  current:()=>rendered
 };
}

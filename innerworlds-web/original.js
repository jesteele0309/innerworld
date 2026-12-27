import {studyPanel,colorPanel,fidelityView} from './fidelity-view.js';
import {detailPanel,detailView} from './detail-view.js';
const host='http://127.0.0.1:17861';
const formats={portrait:[384,512],square:[512,512],landscape:[512,384]};
const example='An ivory ceramic horse in profile on cobalt linen, burnt sienna plaster wall, hard afternoon light, a single indigo shadow.';
const asURL=blob=>new Promise((resolve,reject)=>{
 const reader=new FileReader();
 reader.onload=()=>resolve(reader.result);
 reader.onerror=reject;
 reader.readAsDataURL(blob);
});

export function originalView({root,signal,valid,open,recipe}){
 const local=location.origin===host;
 root.innerHTML=`<section class="original" aria-labelledby="og-title">
 <div class="og-compose">
  <small>Studio &nbsp; / &nbsp; On this Mac</small>
  <h1 id="og-title">From words</h1>
  <p>Start an image with a description. No reference or credits needed.</p>
  <form autocomplete="off">
   <label for="og-prompt">Describe the image</label>
   <textarea required minlength="3" maxlength="720" id="og-prompt" rows="5" placeholder="${example}"></textarea>
   <div class="og-ideas"><button type="button" id="og-sample">Try the horse study</button>
   <button type="button" id="og-portrait">Frame a close portrait</button>
   ${recipe?'<button type="button" id="og-style">Add my visual direction</button>':''}</div>
   ${studyPanel}
   <div class="og-settings"><label>Format<select id="og-format">
    <option value="portrait">Portrait · 3:4</option><option value="square">Square · 1:1</option><option value="landscape">Landscape · 4:3</option>
   </select></label><label>Seed <input id="og-seed" type="text" inputmode="numeric" maxlength="10" placeholder="Random" pattern="[0-9]{1,10}"></label></div>
   ${local?'<p>This local workspace has a separate Folio. Download the PNG to take it with you.</p>':
   '<label for="og-key">Mac pairing code</label><input type="password" id="og-key" required autocomplete="off" maxlength="64" spellcheck="false"><p>Open INNERWORLDS-Local.command on your Mac. Use the code from Terminal in this Mac’s browser, or use the local window it opens.</p>'}
   <button type="submit" id="og-make">Create on this Mac</button>
   <p role="status" id="og-status">Only the words, format and seed go to the local model. No cloud fallback.</p>
  </form>
 </div>
 <div class="og-proof"><figure><img src="art/study-0.webp" alt="" id="og-image"><figcaption>Studio collection · Example only</figcaption></figure>
  <div id="og-actions" hidden><a download>Download PNG</a><button type="button" id="og-repeat">Reuse seed</button><button type="button" id="og-open">Open in Living Canvas →</button></div>
  ${colorPanel}
  ${detailPanel}
 </div></section>`;
 const q=s=>root.querySelector(s),pane=q('.original'),form=q('form'),words=q('#og-prompt'),seed=q('#og-seed');
 const say=message=>q('#og-status').textContent=message;
 let proof,busy=false;
 const edited=()=>pane.dataset.editing='true';
 form.oninput=edited;
 function present(result,im){
  proof=result;
  const img=q('#og-image');
  img.alt=proof.job.prompt;img.style.objectFit='contain';
  study.result(proof,im);
  q('#og-actions').hidden=false;
  q('#og-repeat').hidden=!!proof.imported;
 }
 async function request(path,body,media,abort=signal){
  const options={signal:abort,credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer'};
  let key=q('#og-key')?.value.trim();
  if(local){
   const session=await fetch('/api/local-session',{...options,headers:{'X-IW-Session':'1'}});
   if(!session.ok)throw Error();
   key=await session.text();
  }
  if(!key||!valid())throw Error();
  return fetch(host+path,{...options,method:'POST',headers:{'Content-Type':media,'X-IW-Pair':key},body});
 }
 const detail=detailView({pane,valid,signal,request,edited,paired:()=>local||!!q('#og-key').value.trim()});
 const study=fidelityView({pane,valid,edited,signal,importDraft:present,refreshDetail:detail.refresh});
 function insert(text){
  const next=[words.value.trim(),text].filter(Boolean).join('\n');
  if(next.length>720)return say('Shorten the description to fit this direction within 720 characters.');
  words.value=next;words.dispatchEvent(new Event('input'));edited();words.focus();
 }
 q('#og-sample').onclick=()=>insert(example);
 q('#og-portrait').onclick=()=>insert('Tight editorial head and shoulders portrait. One adult subject, eyes clearly visible, natural skin texture, a single soft side light, quiet background.');
 if(recipe)q('#og-style').onclick=()=>insert(recipe);
 q('#og-repeat').onclick=()=>{seed.value=proof.job.seed;seed.focus()};
 q('#og-open').onclick=()=>{if(valid()&&!busy&&proof&&study.ready()){
  const result=study.current();
  if(!result)return say('Check the protected area before opening this study.');
  if((result.imported||result.keep||result.amount||result.cleaned)&&!confirm('Open this version in your workspace? The image and description can sync if you enabled encrypted Studio sync. The reference stays in this tab.'))return;
  open(result);
 }};
 form.onsubmit=async event=>{
  event.preventDefault();
  if(!valid()||busy)return;
  if(detail.pending())return say('Finish or cancel the detail preview first.');
  if(!study.ready())return say('Finish reading the reference first.');
  const keep=study.keep();
  const job={prompt:words.value.trim(),shape:q('#og-format').value,seed:seed.value===''?crypto.getRandomValues(new Uint32Array(1))[0]:Number(seed.value)};
  if(job.prompt.includes('<'))return say('Use plain text without angle brackets.');
  if(job.prompt.length<3)return say('Add a few more words first.');
  if(!Number.isInteger(job.seed)||job.seed<0||job.seed>4294967295)return say('Choose a seed from 0 to 4294967295 or leave it blank.');
  if(proof&&(!study.current()||study.current().area)&&!confirm('A new generation will replace this preview and its marked areas. Download it first if you want to keep it. Continue?'))return;
  busy=true;edited();
  const controls=pane.querySelectorAll('button:enabled,input:enabled,textarea:enabled,select:enabled');
  controls.forEach(el=>el.disabled=true);
  say('Creating one image locally. This may take several minutes. Stay on this page.');
  const start=Date.now(),button=q('#og-make');
  const clock=setInterval(()=>{
   const seconds=Math.floor((Date.now()-start)/1000);
   button.textContent='Creating · '+Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
  },1000);
  const stop=()=>clearInterval(clock);
  signal.addEventListener('abort',stop,{once:true});
  if(matchMedia('(max-width: 760px)').matches)q('#og-status').scrollIntoView({block:'center'});
  try{
   const response=await request('/api/local-original',JSON.stringify(job),'application/json');
   if(!valid())return;
   if(response.status===403)return say('Check the code in Terminal and use the main INNERWORLDS site or its local window.');
   if(response.status===409)return say('Your Mac is still making an image. Try again after it finishes.');
   if(!response.ok||response.headers.get('content-type')!=='image/png')throw Error();
   const blob=await response.blob();
   if(blob.size>3000000)throw Error();
   const image=await asURL(blob),test=new Image();
   test.src=image;await test.decode();
   const [w,h]=formats[job.shape];
   if(test.naturalWidth!==w||test.naturalHeight!==h)throw Error();
   if(!valid())return;
   present({image,job,keep},test);
   say('Draft ready. Inspect faces and hands below before keeping this version.');
   if(matchMedia('(max-width: 760px)').matches)q('.og-proof').scrollIntoView({block:'center'});
  }catch{
   if(valid())say('Couldn’t create the image. Check that the Mac launcher is running and local connections are allowed, or use the window it opens. No credits used.');
  }finally{
   stop();signal.removeEventListener('abort',stop);
   button.textContent='Create on this Mac';
   busy=false;controls.forEach(el=>el.disabled=false);
  }
 };
 signal.addEventListener('abort',()=>{const key=pane.querySelector('#og-key');if(key)key.value='';proof=null},{once:true});
}

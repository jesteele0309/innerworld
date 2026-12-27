import {weightedLab} from './living.js';
import {art,photo,readImage} from './engine.js';
import {describeImage} from './curator.js';
import {amount,activeAdapter,fal,keyField,priceLink} from './image-model.js';
import {studies,practice,axes,score,advice,requests,cards,trend,fingerprint} from './validation.js';

const sign=n=>(n>0?'+':'')+n;
const modelLabel=x=>x.source==='files'?'Imported · v'+x.version:'FLUX · '+x.version.slice(0,6)+' · '+x.strength+'%';
const picked=x=>x.choice==='tie'?'Tie':x.choice==='personal'?'Personal preferred':'Standard preferred';
const change=(row,older)=>{
 const t=trend(row,older);
 return t?'Personal score '+sign(t.change)+' vs '+modelLabel(t.previous)+' under matching conditions.':'First review with these settings.';
};
const results=row=>`<div class="vl-totals"><div>Standard <strong>${score(row.standard)}</strong></div><div>Personal <strong>${score(row.personal)}</strong></div></div>
 <p>${picked(row)} · Personal minus standard ${sign(score(row.personal)-score(row.standard))} points.</p>
 <p>${row.personal.at(-1)<4?'Check protected details before using the personal result.':'Personal result meets your protected-detail threshold (4/5).'}</p>
 <div class="vl-note"><small>Next experiment</small><p>${advice(row.personal)}</p></div>
 <table><caption>Your ratings · 1 to 5</caption><thead><tr><th>Quality</th><th>Standard</th><th>Personal</th></tr></thead>
 <tbody>${axes.map(([label],i)=>`<tr><th scope="row">${label}</th><td>${row.standard[i]}</td><td>${row.personal[i]}</td></tr>`).join('')}</tbody></table>
 <p>Weighted review · Standard ${weightedLab(row.standard)}/100 · Personal ${weightedLab(row.personal)}/100. Intent and protection each count for 25%, signature and material with lighting each count for 20%, and originality counts for 10%. Confirm preservation separately on the Living Canvas.</p>
 <p>In the original totals above, each quality counts equally. An average of 1 scores 0, 3 scores 50 and 5 scores 100. Your preference is separate.</p>`;
const input=(id,title)=>`<label class="vl-file">${title}<input type="file" accept="image/jpeg,image/webp,image/png" id="vl-${id}" required></label>`;
const inspect=async src=>{
 const image=await photo(src);
 return {src,stats:describeImage(image),ratio:image.width/image.height};
};
const palette=({stats})=>`<span class="vl-swatches">${stats.palette.filter(c=>/^#[a-f0-9]{6}$/i.test(c)).map(c=>`<i style="background:${c}" title="${c}"></i>`).join('')}</span>${stats.traits.join(' · ')}`;

export function validationView({root,data,manager,save,session}){
 const view=document.createElement('section');
 view.className='dna vl';root.replaceChildren(view);
 const $=query=>view.querySelector(query);
 const here=()=>view.isConnected&&(session?session.valid():location.hash==='#validation');
 const blocked=()=>manager.busy||manager.conflict||manager.collision;
 const nav=`<div class="dna-title"><a href="#atlas">← Artistic DNA Atlas</a><a href="#calibration">Your standard →</a><a href="#evolution">Model Evolution Studio →</a></div>`;
 const message=s=>{if(here())$('#vl-status').textContent=s};
 const focus=()=>{const el=$('h1');el.tabIndex=-1;el.focus({preventScroll:true});view.scrollIntoView()};
 let busy=false;
 async function task(fn){
  if(busy)return;
  busy=true;message('');
  const controls=$('#vl-controls');
  if(controls)controls.disabled=true;
  try{await fn()}catch(error){message(error.message||'Check the images and try again.')}
  finally{busy=false;if(controls)controls.disabled=false}
 }
 function history(){
  const rows=cards(data.validation);
  $('#vl-history').innerHTML=`<h2>Review history</h2>
   <p>${rows.length?'Newest first. Changes compare the same reference, brief, protected details, source, seed and strength across versions. Imported settings are self-reported.':'Your finished reviews will appear here. Practice rounds stay separate.'}</p>
   ${rows.map((x,i)=>`<details><summary>${new Date(x.at).toLocaleDateString()} · ${studies[x.study].name} · ${modelLabel(x)} · ${score(x.personal)}/100 personal</summary>
    <p>Seed ${x.seed} · ${change(x,rows.slice(i+1))}</p>${results(x)}
    <button type="button" class="soft" data-delete="${x.pair}">Delete review</button></details>`).join('')}`;
  $('#vl-history').onclick=e=>{
   const pair=e.target.closest('[data-delete]')?.dataset.delete;
   if(!pair||busy||!confirm('Delete this scorecard from your Studio and any linked Studio sync?'))return;
   task(async()=>{
    if(blocked())throw Error('Finish syncing before deleting a review.');
    data.validation=cards(data.validation).filter(x=>x.pair!==pair);
    const ok=await save();
    if(here()){history();message(ok?'Review deleted.':'Storage unavailable. Deletion only applies to this tab.')}
   });
  };
 }
 function setup(){
  view.classList.remove('vl-blind');
  view.dataset.editing='false';
  const adapter=activeAdapter(data.atlas),strength=amount(data.atlas);
  view.innerHTML=nav+`<div class="vl-hero"><div><small>Creative Intelligence · Validation Lab</small>
    <h1>Which feels like you?</h1><p>Compare a standard result with your personal model. Rate the work before you see which is which.</p>
    <button class="primary" id="vl-demo" type="button">Try a practice round</button>
    <p>Three sample artworks · Free · No scores saved</p></div>
    <img src="art/study-0.webp" alt="Ivory horse study with cool shadows"></div>
   <form><fieldset id="vl-controls"><div class="vl-grid"><div>
    <small>01 / The intention</small><h2>Choose your study</h2>
    <label>Benchmark<select id="vl-study">${Object.entries(studies).map(([id,x])=>`<option value="${id}">${x.name}</option>`).join('')}</select></label>
    <label>Shared creative brief<textarea rows="5" required maxlength="2400" id="vl-brief"></textarea></label>
    <label>What must stay intact?<textarea rows="3" required maxlength="800" id="vl-keep"></textarea></label>
    ${input('ref','Reference artwork')}<p>Choose a work outside your training collection. The reference stays on this device.</p>
   </div><div><small>02 / The comparison</small><h2>Prepare a pair</h2>
    <label>Source<select id="vl-source"><option value="files">Import two results · Free</option><option value="flux">Generate with fal · Paid</option></select></label>
    <label>Shared seed<input id="vl-seed" type="number" required min="1" max="2147483647" placeholder="From your generation settings"></label>
    <fieldset id="vl-files"><label>Personal model version<input required type="number" min="1" max="9999" value="1" id="vl-version"></label>
     ${input('standard','Standard result')}${input('personal','Personal result')}
     <label class="vl-check"><input required type="checkbox">I used the same brief, seed, base model and image settings for both results.</label>
     <p>Imports stay here. You may recognize files you selected, even with their labels hidden.</p>
    </fieldset>
    <fieldset id="vl-flux" disabled hidden>${adapter?`<p>Two 960 × 960 FLUX images. Both get the same text, Studio style trigger and seed. Only one uses your active adapter at ${strength}%.</p>
     <p>fal receives the brief, protected details and generation settings. Your separate fal account will be billed even if only one image succeeds. ${priceLink}</p>
     ${keyField}<label class="vl-check"><input type="checkbox" required>I authorize two paid fal requests.</label>`:
     '<p>Enable a trained model in <a href="#model">Image models</a> first, or import a pair for free.</p>'}</fieldset>
    <button class="primary" id="vl-start">Start blind review</button>
    <p>Only ratings, preferences, settings and comparison identifiers enter your review history and optional encrypted Studio sync. Images, text and keys are cleared when you leave.</p>
   </div></div></fieldset></form><p role="status" id="vl-status"></p><div id="vl-history"></div>`;
  const preset=()=>{
   const x=studies[$('#vl-study').value];
   $('#vl-brief').value=x.brief;$('#vl-keep').value=x.keep;
  };
  preset();history();
  $('#vl-study').onchange=preset;
  $('form').oninput=()=>view.dataset.editing='true';
  $('#vl-source').onchange=()=>{
   const paid=$('#vl-source').value==='flux';
   $('#vl-flux').disabled=$('#vl-flux').hidden=!paid;
   $('#vl-files').disabled=$('#vl-files').hidden=paid;
   $('#vl-start').disabled=paid&&!adapter;
   $('#vl-start').textContent=paid?'Generate two paid images':'Start blind review';
   if($('.fal-key')){$('.fal-key').value='';$('#vl-flux input[type=checkbox]').checked=false}
   message('');
  };
  $('#vl-demo').onclick=()=>task(async()=>{
   if(view.dataset.editing==='true'&&!confirm('Clear this setup to try the sample artworks?'))return;
   const images=await Promise.all([0,10,11].map(i=>inspect(art[i].image)));
   if(here())review(practice,images,null);
  });
  $('form').onsubmit=e=>{
   e.preventDefault();
   task(async()=>{
    const source=$('#vl-source').value,study=$('#vl-study').value,seed=$('#vl-seed').valueAsNumber;
    const brief=$('#vl-brief').value.trim(),keep=$('#vl-keep').value.trim();
    if(!brief||!keep)throw Error('Enter your brief and the details to protect.');
    const read=id=>readImage($('#vl-'+id).files[0],1920);
    const ref=await read('ref');
    if(!here())return;
    let outputs,version=$('#vl-version').valueAsNumber;
    if(source==='files')outputs=await Promise.all(['standard','personal'].map(read));
    else{
     const valid=()=>here()&&!blocked()&&adapter&&activeAdapter(data.atlas)===adapter&&amount(data.atlas)===strength;
     if(!valid())throw Error('Check Studio sync and reload to verify the active model.');
     const calls=requests(adapter,brief+'\nPreserve these details. '+keep,seed,strength);
     const key=$('.fal-key').value.trim();
     $('.fal-key').value='';$('#vl-flux input[type=checkbox]').checked=false;
     if(!confirm('Send the text to fal and pay for two generations? Keep this page open. No automatic retries.'))return;
     version=await fingerprint(adapter.id);outputs=[];
     try{
      for(const call of calls){
       if(!valid())throw Error('Studio or model changed. Comparison stopped.');
       message('Generating image '+(outputs.length+1)+' of 2. Stay on this page.');
       const {image}=await fal(key,call);
       if(typeof image!=='string'||!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(image))throw Error('Invalid output.');
       outputs.push(image);
      }
     }catch(error){
      if(here()&&outputs.length){
       const download=document.createElement('a');
       download.download='standard-study.jpg';download.href=outputs[0];
       download.textContent='Save the completed standard image';
       $('#vl-status').after(download);
      }
      throw Error(error.message+' Check fal history for any charges. Starting over requests a new pair.');
     }
    }
    if(!here())return;
    if(new Set([ref,...outputs]).size!==3)throw Error('Use three different images for the reference and both results.');
    const images=await Promise.all([ref,...outputs].map(inspect));
    if(Math.abs(images[1].ratio-images[2].ratio)>.005)throw Error('Choose results with the same aspect ratio.');
    const pair=await fingerprint((await Promise.all(outputs.map(fingerprint))).sort());
    if(cards(data.validation).some(row=>row.pair===pair))throw Error('This pair is already in your history.');
    const control=await fingerprint([study,brief,keep,ref]);
    if(here())review({brief,keep,name:studies[study].name},images,{source,study,version,control,pair,seed,strength:source==='flux'?strength:0});
   });
  };
 }

 function review(study,images,metadata){
  view.dataset.editing='true';
  const swap=crypto.getRandomValues(new Uint8Array(1))[0]%2;
  const ordered=[images[0],images[1+swap],images[2-swap]];
  const names=['Reference','A','B'],ratings=[[],[]];
  let step=0;
  view.innerHTML=`<div class="row between wrap"><small>${study.name} · Blind review</small><button class="soft" id="vl-exit">End review</button></div>
   <h1>Look before you decide</h1>
   <div class="vl-board"><div class="vl-images">${names.map((label,i)=>`<figure><button type="button" class="vl-zoom" aria-label="Enlarge ${label}"><img alt="${label}" src="${ordered[i].src}"></button><figcaption>${label}</figcaption></figure>`).join('')}</div>
   <div class="vl-panel"><details><summary>Revisit the brief</summary><p id="vl-intent"></p></details><p id="vl-details"></p>
   <div id="vl-question"></div></div></div><p id="vl-status" role="status"></p>
   <dialog aria-label="Artwork detail"><button class="soft">Close</button><img alt=""></dialog>`;
  $('#vl-intent').textContent=study.brief;$('#vl-details').textContent='Protect · '+study.keep;
  view.classList.add('vl-blind');
  const dialog=$('dialog');
  view.querySelectorAll('.vl-zoom').forEach((b,i)=>b.onclick=()=>{
   $('dialog img').src=ordered[i].src;$('dialog img').alt=names[i];dialog.showModal();
  });
  $('dialog button').onclick=()=>dialog.close();
  if(session)$('#vl-exit').textContent='Back to study';
  $('#vl-exit').onclick=session?session.close:()=>{if(!busy&&confirm('End this review and discard the images and ratings?')){setup();focus()}};
  const q=$('#vl-question');
  function question(move=false){
   const last=step===axes.length;
   q.innerHTML=`<small>${last?'Final choice':(step+1)+' / '+axes.length}</small>
    <h2 tabindex="-1">${last?'Which would you keep?':axes[step][0]}</h2>
    ${last?`<p>Lock your ratings and reveal the labels. ${session?'Ratings stay here until you leave this review.':metadata?'This saves a scorecard.':'These are sample works, unrelated to any trained model.'}</p>
     <div class="row wrap">${['A','Tie','B'].map(x=>`<button class="primary" data-choice="${x}">${x}</button>`).join('')}</div>`:
     `<p>${axes[step][1]}</p><p>1 · Misses it &nbsp; 3 · Partly &nbsp; 5 · Fully</p>
      ${ratings.map((a,i)=>`<fieldset class="vl-scale"><legend>${names[i+1]} · ${axes[step][0]}</legend>
        ${[1,2,3,4,5].map(n=>`<label><input type="radio" name="side${i}" value="${n}" ${a[step]===n?'checked':''}><span>${n}</span></label>`).join('')}</fieldset>`).join('')}`}
    <div class="row between"><button class="soft" id="vl-back" ${step===0?'disabled':''}>Back</button>
    ${last?'':'<button class="primary" id="vl-next">Continue →</button>'}</div>`;
   const update=()=>$('#vl-next').disabled=!ratings.every(a=>a[step]);
   if(!last){
    update();
    q.onchange=e=>{ratings[Number(e.target.name.slice(-1))][step]=Number(e.target.value);update()};
    $('#vl-next').onclick=()=>{step++;question(true)};
   }else q.querySelectorAll('[data-choice]').forEach(b=>b.onclick=()=>task(()=>finish(b.dataset.choice)));
   $('#vl-back').onclick=()=>{if(step>0&&!busy){step--;question(true)}};
   if(move)q.querySelector('h2').focus({preventScroll:true});
  }
  async function finish(choice){
   if(metadata&&blocked())throw Error('Finish syncing before saving the review.');
   const row={...metadata,at:Date.now(),standard:ratings[swap],personal:ratings[1-swap],
    choice:choice==='Tie'?'tie':choice===names[1+swap]?'standard':'personal'};
   const older=cards(data.validation);
   let saved=false;
   if(metadata){
    const next=cards([row,...older]);
    if(next.length!==older.length+1)throw Error('Unable to add this review. Check for a duplicate.');
    data.validation=next;
    saved=await save();
    if(!here())return;
   }
   view.classList.remove('vl-blind');
   const labels=session?session.labels:metadata?['Standard','Personal']:['Updraft','In Her Wake'];
   $('h1').textContent=session?'Your comparison':metadata?picked(row):'Practice complete';
   $('small').textContent=study.name+' · Reveal';
   const captions=view.querySelectorAll('figcaption');
   ordered.forEach((image,i)=>{
    if(i){
     const label=labels[i===swap+1?0:1];
     captions[i].textContent=names[i]+' · '+label;
     if(metadata?.source==='flux'){
      const link=document.createElement('a');
      link.download=label+'-'+metadata.seed+'.jpg';link.href=image.src;
      link.textContent='Save '+label.toLowerCase()+' image';
      captions[i].append(document.createElement('br'),link);
     }
    }
    captions[i].insertAdjacentHTML('beforeend','<div class="vl-palette">'+palette(image)+'</div>');
   });
   if(!session){$('#vl-exit').textContent='New review';$('#vl-exit').onclick=()=>{setup();focus()}}
   if(session){
    const winner=choice==='Tie'?'Tie':labels[row.choice==='standard'?0:1]+' preferred';
    $('.vl-panel').innerHTML=`<h2>${winner}</h2>
     <p>${labels[0]} · ${score(row.standard)}/100<br>${labels[1]} · ${score(row.personal)}/100</p>
     <table><caption>Your ratings · 1 to 5</caption><thead><tr><th>Quality</th><th>A</th><th>B</th></tr></thead>
     <tbody>${axes.map(([axis],i)=>`<tr><th scope="row">${axis}</th><td>${ratings[0][i]}</td><td>${ratings[1][i]}</td></tr>`).join('')}</tbody></table>
     <p>${row.personal.at(-1)<4?'Review protected details before keeping the second treatment. ':''}This comparison changes no preferences. Ratings clear on exit.</p>
     <button class="primary" id="vl-return">Back to study</button>`;
    $('#vl-return').onclick=session.close;
    focus();return;
   }
   $('.vl-panel').innerHTML=(metadata?
    `<small>${modelLabel(row)} · Seed ${row.seed}</small><p>${saved?'Scorecard saved.':'Could not save to this device. Scores are in this tab only.'} ${change(row,older)}</p>${results(row)}
     <p>A single pair can’t establish consistency. Repeat with new seeds before retraining.</p>
     <a href="#calibration">Use these ratings in Your standard →</a><br><a href="#model">Review the training collection →</a>`:
    `<p>These examples are existing artworks. Your choice was ${choice}. No models were tested and nothing was saved.</p>
     <h2>How you rated them</h2><p>A · ${score(ratings[0])}/100 &nbsp; B · ${score(ratings[1])}/100</p>`)+
    `<p>Palette, light and edge descriptions come from a small local image sample. Only your ratings count toward scores.</p>
     <button class="primary" id="vl-again">Set up another review</button>`;
   $('#vl-again').onclick=$('#vl-exit').onclick;
   message('');focus();
  }
  question();focus();
 }
 if(session){
  view.dataset.editing='true';
  return Promise.all(session.images.map(inspect)).then(images=>{
   if(here())review({brief:session.brief,keep:session.keep,name:'Local study'},images,null);
  });
 }
 setup();
}

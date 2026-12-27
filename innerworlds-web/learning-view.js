import {loginPanel,cloudPanel,connectLogin} from './cloud-view.js';
import {collectionProfile} from './collection-memory.js';
import {art} from './engine.js';
import {fit,nextPair,pairs,minimum} from './learner.js';
import {newKey,same,snapshot} from './account-data.js';
import {visualChoices} from './visual.js';
import {atlasEnabled,savedCues} from './atlas.js';

const status='<span role="status" data-sync-status></span>';
const back='<a href="#atlas">← Artistic DNA Atlas</a>';
export function trainerView({root,data,manager,save}){
 const a=data.atlas??={keys:[],enabled:false,stretch:false};
 a.votes??={};
 let skip=0,last;
 function draw(focus){
  const model=fit(a.votes),next=nextPair(a.votes,skip);
  const ready=model.count>=minimum&&model.terms.length>0;
  const blocked=data.variations?.enabled===false||data.variations?.exclude?.includes('atlas');
  const ranking=art.slice().sort((x,y)=>model.scores[y.i]-model.scores[x.i]).slice(0,3);
  root.innerHTML=`<section class="dna learning">
   <div class="dna-title">${back}<a href="#account">Artist account · ${status}</a></div>
   <div class="learn-layout"><section>
    <small>Train my model · ${model.count} of ${pairs.length} pairs</small>
    <h1>${next?'Which draws you in?':'All pairs explored'}</h1>
    <p>${next?'Pick the image you’d like to borrow something from. You can skip any pair.':'Review your choices or return to the Atlas to explore.'}</p>
    <div class="learn-pair">${next?next.pair.map((id,index)=>`<button class="learn-pick" data-pick="${id}" aria-label="Prefer ${art[id].title}" aria-describedby="art-${id}">
     <img src="${art[id].image}" alt="${art[id].desc}" id="art-${id}"><span><small>0${index+1}</small>${art[id].title}</span></button>`).join(''):''}</div>
    <div class="row between wrap">${next?'<button class="soft" id="skip">Skip pair</button>':''}${last!=null?'<button class="soft" id="undo">Undo last choice</button>':''}</div>
   </section><aside>
    <a href="#model">Train on my artwork →</a>
    <small>Your preference model</small>
    <div aria-live="polite"><h2>${ready?model.terms.join(' · '):model.count<minimum?'Choose '+(minimum-model.count)+' more':'Keep exploring'}</h2></div>
    <p>${ready?'These qualities stand out so far. Each new choice can change the balance.':'Your first three comparisons help reveal what you return to.'}</p>
    ${ready?`<div class="learn-strip">${ranking.map(r=>`<button data-act="look:${r.i}" aria-label="Open ${r.title}"><img src="${r.image}" alt="${r.desc}"></button>`).join('')}</div>
    <label><input id="apply-model" type="checkbox" ${a.useModel&&atlasEnabled(data)?'checked':''} ${blocked?'disabled':''}> Use my model on this device</label>
    <p>${blocked?'Personalization is paused in Prompt Variations.':'Switching this on activates your Atlas for Today, Studio inspiration, AI suggestions and future images. Only visual phrases from your model go to the generator.'}</p>`:''}
    <details><summary>How training works</summary><p>Your browser compares eight qualities across twelve collection images, including framing, texture, light and movement. It learns which combinations you prefer and offers pairs that can refine its predictions. Comparison training never sends your artwork to a generator.</p></details>
    ${model.count?`<details id="history"><summary>Review ${model.count} ${model.count===1?'choice':'choices'}</summary>
     ${Object.entries(a.votes).map(([i,v])=>`<div class="learn-vote"><span>${art[v].title} over ${art[pairs[i].find(j=>j!==v)].title}</span><button class="soft" data-remove="${i}">Forget</button></div>`).join('')}
     <button class="soft" id="reset-model">Reset training</button></details>`:''}
    <a href="#account">${data.link?'Manage sync':'Continue on another device'} →</a>
   </aside></div></section>`;
  const el=root.querySelector('.learning');
  el.querySelector('[data-sync-status]').textContent=manager.statusText();
  if(focus==='history'&&el.querySelector('#history'))el.querySelector('#history').open=true;
  if(focus)el.querySelector(focus==='history'?'#history summary':focus)?.focus({preventScroll:true});
  el.onclick=e=>{
   const b=e.target.closest('button,input');if(!b)return;
   let focus='[data-pick]';
   if(b.id==='skip'){skip++;return draw('#skip')}
   if(b.hasAttribute('data-pick')){a.votes[next.i]=+b.dataset.pick;last=next.i;skip=0}
   else if(b.id==='undo'||b.hasAttribute('data-remove')){
    const id=b.id==='undo'?last:+b.dataset.remove;
    delete a.votes[id];if(id===last)last=null;
    if(b.id!=='undo')focus='history';
    skip=0;
   }else if(b.id==='reset-model'){
    if(!confirm('Erase all comparison choices and reset your model'+(data.link?' across linked devices':'')+'?'))return;
    a.votes={};a.epoch=crypto.randomUUID();skip=0;last=null;
   }else if(b.id==='apply-model'){
    a.useModel=b.checked;if(b.checked)a.enabled=true;focus='#apply-model';
   }else return;
   if(Object.keys(a.votes).length<minimum)a.useModel=false;
   if(!a.useModel&&!a.visual?.length&&!a.keys.length&&!a.useCollections&&!a.useEvolution&&!data.language?.some(r=>r.use))a.enabled=false;
   save();draw(focus);
  };
 }
 draw();
}

export function accountView({root,data,manager}){
 const link=data.link,other=manager.conflict?.profile;
 const summary=p=>(p.keys.length+visualChoices(p.visual).length)+' influences · '+Object.keys(p.votes).length+' comparisons · '+(p.collections?.length||0)+' curator boards'+(p.evolution?' · '+p.evolution.filter(Boolean).length+' comparison traits':'')+(p.adapter?' · FLUX job '+p.adapter.id+' ('+p.adapter.state+')':' · No FLUX model')+(p.replacement?' · Replacement '+p.replacement.id+' ('+p.replacement.state+')':'');
 const compare=p=>{
  const cues=[...savedCues({atlas:{...p,imported:p.keys}},art),...visualChoices(p.visual)];
  const changes=pairs.flatMap((pair,i)=>{
   if(other.votes[i]===data.atlas.votes?.[i])return [];
   const choice=p.votes[i];
   return [pair.includes(choice)?'Picked '+art[choice].title:'No choice between '+pair.map(id=>art[id].title).join(' and ')];
  });
  return `<p>${p.stretch?'Stretch':'Stay close'} · ${cues.map(c=>c.phrase).join(' · ')||'No influences'}</p>
   ${p.collections?.length?`<p>Curator · ${collectionProfile(p)?.terms.join(', ')||'Mixed signals'}</p>`:''}
   ${changes.length?`<ul>${changes.map(text=>`<li>${text}</li>`).join('')}</ul>`:''}`;
 };
 const display=`<label for="artist-key">Your private artist key</label><input id="artist-key" readonly spellcheck="false"><button class="soft" id="copy-key">Copy key</button>`;
 root.innerHTML=`<section class="dna learning account">
  <div class="dna-title">${back}<a href="#train">Train my model →</a></div>
  <h1>Artist account</h1><button class="soft" data-act="membership">Membership &amp; credits</button><div class="learn-state">${status}</div>
  ${link?cloudPanel(link,manager,data):''}
  ${loginPanel(!!link)}
  <details><summary>What syncs with my Atlas?</summary>
  <p>Encrypted Atlas sync includes visual choices, influences, exploration settings, comparisons, curator summaries, chosen traits, FLUX training averages, job IDs and model links. Motifs may suggest a birth month or feeling. Artwork sync is optional on each device.</p>
  <p>Only link a trusted browser. It remembers your key until sign-out. Paid training sends approved works to fal. Deleting your account leaves fal jobs and files intact.</p></details>
  ${link?`<section>
    <h2>${other?'Choose a version':'Linked on this browser'}</h2>
    <p>This device · ${summary(snapshot(data.atlas))}</p>
    ${other?`${compare(snapshot(data.atlas))}<b>Account · ${summary(other)}</b>
     ${compare(other)}
     <p>Choosing one version replaces the other’s selections and training.</p>
     <div class="row wrap"><button class="soft" data-account="remote">Keep account version</button><button class="soft" data-account="device">Keep this device’s version</button></div>`:
     '<button class="primary" data-account="sync">Sync now</button>'}
    <details id="reveal"><summary>Show artist key</summary><p>Anyone with this key can read, change or delete the account. Keep it in a password manager. Lost keys cannot be recovered.</p>${display}</details>
    <div class="row wrap"><button class="soft" data-account="leave">Sign out</button><button class="soft" data-account="delete">Delete synced account</button></div>
    <p>Signing out ${link.original?'restores the Atlas you had before linking':'removes this Atlas and training from this browser'}. ${link.vault?'Your earlier workspace returns.':'Other creative work remains in this browser.'}</p>
  </section>`:`<div class="learn-layout">
   <section><h2>Create an artist account</h2>
    <p>Start with this Atlas, then add email sign-in. Save this private key in a password manager. Anyone with the key can access or delete your account. There’s no email recovery.</p>
    ${display}
    <label><input type="checkbox" id="saved-key"> I saved my key</label>
    <button class="primary" data-account="create" disabled>Create account</button>
   </section>
   <section><h2>Already have a key?</h2>
    <p>Your existing Atlas will be set aside until you sign out. Enable personalization separately on this device.</p>
    <form><label for="join-key">Artist key</label><input id="join-key" type="password" required autocomplete="off" spellcheck="false" placeholder="iw1_…">
    <button class="primary">Link this device</button></form>
   </section></div>`}
 </section>`;
 const el=root.querySelector('.account'),key=el.querySelector('#artist-key'),state=el.querySelector('[data-sync-status]');
 state.textContent=manager.statusText();
 connectLogin(el,manager,link);
 if(link)el.querySelector('[data-cloud-status]').textContent=manager.cloudText();
 if(!link){
  key.value=newKey();
  el.querySelector('#saved-key').onchange=e=>el.querySelector('[data-account=create]').disabled=!e.target.checked;
  el.querySelector('#join-key').closest('form').onsubmit=e=>{e.preventDefault();manager.run('join',el.querySelector('#join-key').value.trim())};
 }else el.querySelector('#reveal').ontoggle=e=>key.value=e.target.open?link.code:'';
 el.querySelector('#copy-key').onclick=async e=>{
  try{await navigator.clipboard.writeText(key.value);e.target.textContent='Copied'}
  catch{key.select();state.textContent='Copy the selected key manually.'}
 };
 el.onclick=e=>{
  const action=e.target.closest('[data-account]')?.dataset.account;
  if(!action||manager.busy)return;
  if(action==='disable-cloud'&&!confirm('Restore this browser’s original Studio and stop syncing here?'))return;
  if(['use-cloud','use-device'].includes(action)&&!confirm(action==='use-cloud'?'Replace this device’s Studio with the cloud version?':'Replace the entire cloud Studio with the version on this device?'))return;
  if(action==='leave'&&!same(snapshot(data.atlas),link.base)&&!confirm('Sign out and discard unsynced changes?'))return;
  if(action==='delete'&&!confirm('Permanently delete the login, Atlas and entire cloud Studio and sign out here? Other devices may retain local copies.'))return;
  manager.run(action,action==='create'?key.value:undefined);
 };
}

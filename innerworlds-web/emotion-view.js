import {feelings,pathsFor} from './discovery.js';
import {art} from './engine.js';

export function emotionView({root,data,start,save,compare,esc}){
 const memory=data.resonance??={};
 let index=start,chosen=[...(memory[index]||[])];
 const trail=[];
 const action=(op,label,attrs='',css='soft')=>`<button type="button" class="${css}" data-feel="${op}" ${attrs}>${esc(label)}</button>`;
 const names=values=>values.map(k=>feelings[k]).join(' + ');
 const same=()=>!!chosen.length&&names(chosen)===names(memory[index]||[]);
 const flow=()=>pathsFor(index,chosen,memory,trail);
 function draw(focus){
  const a=art[index],saved=memory[index],links=chosen.length?flow():[];
  const remembered=Object.keys(memory).length;
  root.innerHTML=`<section class="signature emotion">
   <div class="sig-top"><span>Today &nbsp; / &nbsp; Explore by feeling</span>
   <div class="sig-row">${trail.length?action('back','← Previous work','aria-label="Previous work"'):''}<a href="#today">Return to Today</a></div></div>
   <div class="sig-layout">
    <figure><img class="em-main" src="${a.image}" alt="${esc(a.desc)}">
     <figcaption>${esc(a.title)} · ${a.type}</figcaption></figure>
    <section><h1 tabindex="-1">What do you feel?</h1>
     <p>Take a moment with ${esc(a.title)}. Choose up to two feelings, even if they seem to disagree.</p>
     <div class="sig-opts" role="group" aria-label="Feelings">${feelings.map((label,i)=>action('tag:'+i,label,`aria-pressed="${chosen.includes(i)}" ${!chosen.includes(i)&&chosen.length===2?'disabled':''}`)).join('')}</div>
     <div class="sig-row em-save">${chosen.length&&!same()?action('save','Remember this pairing'):''}${saved?action('forget','Forget pairing','','plain'):''}</div>
     <div class="hint" role="status">${same()?'Remembered here · '+names(chosen):chosen.length?'Your choices guide the two paths below. Save only if you want to revisit them.':'Only pairings you choose to remember stay in this browser.'}</div>
    </section>
   </div>
   ${links.length?`<div class="em-paths">${links.map(({a:next,own,tags,echo,shift},i)=>`<article>
     <button data-feel="go:${next.i}" aria-label="Explore ${esc(next.title)}">
      <img alt="${esc(next.desc)}" src="${next.image}"><span>
       <small>${i?(shift?'Shift the feeling':'Another direction'):(echo?'Stay with it':'Another direction')}</small>
       <strong>${esc(next.title)}</strong>
       <span>${own?'You felt':'Studio suggests'} · ${names(tags)}</span></span>
     </button>
     ${action('compare:'+next.i,'Compare in Signature →',`aria-label="Compare ${esc(a.title)} and ${esc(next.title)} in Signature"`,'plain')}
    </article>`).join('')}</div>`:''}
   <div class="em-atlas"><div class="row between wrap"><h2>Your feeling map</h2>${remembered?action('erase','Clear saved pairings','','plain'):''}</div>
   <p>${remembered?remembered+' of '+art.length+' works have your notes on how they feel.':'Start anywhere. A saved feeling replaces the Studio suggestion for that work.'} Choose a work to revisit it.</p>
   <div class="em-grid">${art.map(item=>`<button data-feel="go:${item.i}" aria-pressed="${index===item.i}">
    <img loading="lazy" alt="${esc(item.title)}" src="${item.image}"><span>${memory[item.i]?names(memory[item.i]):'Explore'}</span></button>`).join('')}</div>
   <details><summary>How are these works connected?</summary><p>Studio pairs works with possible feelings. When you remember a pairing, your words replace those suggestions for that work. One path looks for similar feelings, the other tries a contrast. These are private associations. There are no visitor totals or popularity scores.</p></details>
   </div></section>`;
  const area=root.querySelector('.emotion');
  const next=focus&&area.querySelector('[data-feel="'+focus+'"]');
  if(next)next.focus({preventScroll:true});
  else{area.querySelector('h1').focus({preventScroll:true});window.scrollTo(0,0)}
  const persist=async focus=>{
   area.inert=true;
   await save();
   if(area.isConnected)draw(focus);
  };
  area.onclick=async e=>{
   const b=e.target.closest('[data-feel]');if(!b)return;
   const [op,k]=b.dataset.feel.split(':'),i=+k;
   if(op==='tag'){
    if(chosen.includes(i))chosen=chosen.filter(x=>x!==i);
    else if(chosen.length<2)chosen.push(i);
    return draw(b.dataset.feel);
   }
   if(op==='compare')return compare([index,i]);
   if(op==='save'){memory[index]=[...chosen];return persist('forget')}
   if(op==='forget'){delete memory[index];chosen=[];return persist('tag:0')}
   if(op==='erase'){
    if(!confirm('Clear all saved feelings from this browser? Your studies and journal will stay.'))return;
    for(const key of Object.keys(memory))delete memory[key];
    chosen=[];trail.length=0;return persist();
   }
   if(op==='go'&&i!==index){trail.push(index);index=i}
   if(op==='back')index=trail.pop();
   chosen=[...(memory[index]||[])];draw();
  };
 }
 draw();
}

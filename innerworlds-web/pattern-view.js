import {patterns,experiments,variationsFor,forkStudy} from './patterns.js';
import {region} from './detail.js';

const date=new Intl.DateTimeFormat(undefined,{month:'short',day:'numeric',year:'numeric'});
const media=new Intl.ListFormat('en',{style:'long',type:'conjunction'});
const label=n=>n===1?'1 study':n+' studies';

export function showPatterns({root,cards,get,describe,freshStudy,esc,replace}){
 let byRole=false,groupIndex=0,rowIndex=0,trial=0;
 const examples=['light','edge','scale'].map((choice,index)=>({...freshStudy(index),choice}));
 const sample=!cards.length;
 const source=sample?examples:cards;
 const groups=()=>patterns(source,describe,byRole);
 const frame=(card,j)=>{
  const a=get(card.pair[j]),p=region(card.points[j]);
  return `<figure><div class="sig-art"><img src="${esc(a.image)}" alt="${esc(a.desc)}">
   ${p?`<i style="left:${p.x}%;top:${p.y}%;width:${p.size}%;height:${p.size}%"></i>`:''}</div>
   <figcaption>${esc(a.title)}</figcaption></figure>`;
 };
 const option=(key,i,text,active)=>`<button type="button" class="soft" data-${key}="${i}" aria-pressed="${active}">${esc(text)}</button>`;
 function render(focus){
  const all=groups(),g=all[groupIndex],row=g.rows[rowIndex],card=source[row.index],u=describe(card);
  const options=variationsFor(u.role),v=options[trial],experiment=experiments[v];
  const count=g.rows.length;
  const summary=sample?'Pick a starting point. These examples stay out of your history until you save a study.':
   count===1?`You saved this once in ${esc(card.medium)}. Try it again to see what carries over.`:
   `You returned to this in ${count} of ${cards.length} studies ${g.media.length>1?'across':'in'} ${esc(media.format(g.media))}.`;
  root.innerHTML=`<section class="signature sig-patterns">
   <div class="sig-top"><span>Signature &nbsp; / &nbsp; My patterns</span>
    <a href="#signature">${sample?'Go to Signature':'Resume study'} →</a></div>
   <div class="sp-title"><h1 tabindex="-1">${sample?'What draws you in?':'What keeps returning?'}</h1>
    ${sample?'':`<div class="sig-opts" role="group" aria-label="Group studies">
     ${option('mode',0,'By name',!byRole)}${option('mode',1,'By element',byRole)}</div>`}</div>
   <div class="sig-opts sp-list" role="group" aria-label="${sample?'Example qualities':'Saved patterns'}">
    ${all.map((a,i)=>option('group',i,a.label+(sample?'':' · '+a.rows.length),i===groupIndex)).join('')}
   </div>
   <div class="sig-layout">
    <div>
     <div class="sig-images">${frame(card,0)}${frame(card,1)}</div>
     <div class="sp-detail"><div><small>${sample?'Example study':row.time?esc(date.format(row.time)):'Undated study'} · ${esc(row.medium)}</small>
      <h2>${esc(u.name)}</h2></div>
      ${sample?'':'<button class="soft" data-open>Open study</button>'}</div>
     ${count>1?`<div class="sp-history" role="group" aria-label="Studies for this pattern">
       ${g.rows.map((r,i)=>{
        const study=source[r.index];
        return `<button type="button" data-row="${i}" aria-pressed="${rowIndex===i}" aria-label="Study ${i+1}, ${esc(r.name)}, ${esc(r.medium)}, ${r.time?esc(date.format(r.time)):'undated'}">
         <span>${study.pair.map(id=>`<img loading="lazy" alt="" src="${esc(get(id).image)}">`).join('')}</span>
         ${esc(r.medium)}<br>${r.time?esc(date.format(r.time)):'Undated'}</button>`
       }).join('')}</div>`:''}
    </div>
    <div class="sp-read">
     <small>${sample?'Preview':label(count)+' · '+esc(g.label)}</small>
     <p role="status">${summary}</p>
     ${g.trend?`<p class="sp-trend">Previous three <b>${g.trend[0]} of 3</b> &nbsp; → &nbsp; Latest three <b>${g.trend[1]} of 3</b></p>`:''}
     <div class="sig-note">
      <small>One change to try</small>
      <h2>Keep ${esc(u.name)}.</h2>
      <div class="sig-opts" role="group" aria-label="What to change">
       ${options.map((key,i)=>option('trial',i,experiments[key][0],i===trial)).join('')}
      </div>
      <p>${esc(experiment[2])}</p>
      <button class="primary" data-try>Try in a new study →</button>
     </div>
     ${sample?'<p>In Practice, choose <b>Record what worked</b> to start your history.</p>':`<details><summary>How are patterns counted?</summary>
      <p>Each saved study counts once. Match by name to group the same words, or by element to connect related techniques such as drybrush and broken edges. Unclassified words stay separate.</p>
      <p>After six dated studies, compare the three latest with the three before them by first save date. Undated studies count toward totals only. Editing updates a study in place.</p>
      <p>This view stays in this browser. Only names you explicitly enable can shape future AI suggestions.</p>
      </details>`}
    </div>
   </div></section>`;
  const area=root.querySelector('.sig-patterns');
  area.onclick=e=>{
   const button=e.target.closest('button');if(!button)return;
   const d=button.dataset;
   if('try' in d)return replace(forkStudy(card,freshStudy,v));
   if('open' in d)return replace(structuredClone(card));
   if('mode' in d){byRole=!!+d.mode;groupIndex=rowIndex=trial=0}
   if('group' in d){groupIndex=+d.group;rowIndex=trial=0}
   if('row' in d){rowIndex=+d.row;trial=0}
   if('trial' in d)trial=+d.trial;
   const [key,val]=Object.entries(d)[0];
   render(`[data-${key}="${val}"]`);
  };
  const target=area.querySelector(focus||'h1');
  target.focus({preventScroll:true});
  if(focus)target.scrollIntoView({block:'nearest',inline:'nearest'});
 }
 render();
}

import {edition,phases,signs,stepDay,validDay,yearInArt} from './almanac.js';
import {localDay} from './engine.js';
import {birthChart} from './sky.js';
import {evolution,history} from './language.js';
import {atlasEnabled} from './atlas.js';

const monthName=i=>new Date(Date.UTC(2000,i,1)).toLocaleString('en-US',{month:'long',timeZone:'UTC'});
const option=(value,label,current)=>`<option value="${value}" ${value===current?'selected':''}>${label}</option>`;
const number=n=>String(n).padStart(2,'0');
const count=(n,one,many=one+'s')=>n+' '+(n===1?one:many);
const dateLabel=day=>new Date(day+'T12:00:00Z').toLocaleString('en-US',{month:'long',day:'numeric',year:'numeric',timeZone:'UTC'});

// Use the existing journal and its storage rules. Never move private text to a draft.
function privateField(field,update,sync,save){
 field.oninput=()=>{update(field.value);sync()};
 field.onchange=()=>save();
}

export function almanacView({root,data,esc,apply,sync,save}){
 let day=localDay();
 const chart=data.sky?.on&&data.sky.discovery&&data.sky.date?birthChart(data.sky):null;
 const q=selector=>root.querySelector(selector);
 function draw(focus){
  const item=edition(data,day,chart);
  const {month,phase,sign,sun,reference,profile,practice,selected,atlas}=item;
  const signValue=sun&&data.sky.almanacSun?'sun':sign?.name||'';
  const monthKey=day.slice(0,7),today=localDay()===day;
  const monthIndex=Number(day.slice(5,7))-1;
  const why=selected?'Your Inner Weather theme · '+reference.theme:atlas?'A match from your Artistic DNA Atlas':sign?'A reference for the '+sign.name+' study':'From your daily art selection';
  root.innerHTML=`<section class="al" data-al-current="${today?day:''}">
   <div class="al-top"><a href="#today">← Today</a><a href="#year-in-art">Your year in art →</a></div>
   <div class="al-mast">
    <h1>Creative Almanac</h1>
    <div class="al-days">
     <button id="al-prev" aria-label="Previous day">←</button>
     <input aria-label="Choose a date" id="al-date" type="date" min="1970-01-01" max="9999-12-31" value="${day}">
     <button id="al-next" aria-label="Next day">→</button>
     ${today?'':'<button id="al-today">Today</button>'}
    </div>
   </div>
   <div class="al-spread">
    <figure>
     <button class="al-plate" data-act="look:${reference.i}" aria-label="View full study · ${esc(reference.title)}"><img src="${reference.image}" alt="${esc(reference.desc)}"><span aria-hidden="true">↗</span></button>
     <figcaption><span><em>${esc(reference.title)}</em> · ${esc(reference.type)}</span><span>Plate ${number(reference.i+1)}</span></figcaption>
     <div class="al-palette" role="group" aria-label="Suggested colors">${item.palette.map(hex=>`<button data-color="${hex}" aria-label="Copy ${hex}"><i style="background:${hex}"></i>${hex}</button>`).join('')}</div>
     <div class="al-small" id="al-copy" role="status">${sign?.name==='Pisces'?'Oxidized copper · Midnight indigo · Warm ivory':'Select a color to copy its hex code.'}</div>
    </figure>
    <article>
     <div class="al-choices">
      <label>Creative season<select id="al-phase">
       ${option('','Auto · '+phases[monthIndex%4].name,data.almanac?.phases?.[monthKey]||'')}
       ${phases.map(p=>option(p.name,p.name,data.almanac?.phases?.[monthKey])).join('')}
      </select></label>
      <label>Astrology · optional<select id="al-sign">
       ${option('','Off',signValue)}${sun?option('sun','My Sun · '+sun,signValue):''}
       ${signs.map(s=>option(s.name,s.name,signValue)).join('')}
      </select></label>
     </div>
     <div aria-live="polite" aria-atomic="true">
      <div class="al-kicker">${monthName(monthIndex)} · ${sign?sign.name+' · ':''}${phase.name}</div>
      <h2>${item.title}</h2>
      <p class="al-reading">${item.reading}</p>
     </div>
     <div class="al-ritual">
      <div class="al-kicker">${today?'Today’s':'Daily'} ritual · 10 minutes</div>
      <p class="al-exercise">${item.exercise}</p>
      <p>${sign?'<strong>Daily variation</strong> · ':''}${item.variation}</p>
      <p class="al-small">${item.medium}</p>
     </div>
     <div class="row wrap"><button class="primary" id="al-apply">${data.s.active?'Add to current edit':'Add to Studio'} →</button>
      <button class="plain" id="al-reflect">Reflect ↓</button></div>
     <p class="al-small">Adds visual instructions to your draft. This step is free. Drafts can sync and go to AI when you generate.</p>
     <p id="al-error" role="alert"></p>
     <details><summary>Preview the visual brief</summary><p id="al-brief">${esc(item.brief)}</p></details>
    </article>
   </div>
   <div class="al-notes">
    <section>
     <div class="al-kicker">Your season · ${phase.name}</div>
     <h2>${monthName(monthIndex)} in the studio</h2>
     ${sign?'<p><em>'+month.title+'.</em> '+month.reading+'</p>':''}
     <p>${phase.ritual}</p>
     <p><strong>One step this month</strong> · ${phase.action}</p>
     <details><summary>At the table · The Finer Things ART SALON</summary>
      <p>A 30-minute exercise for two or more. Take five minutes to gather supplies, then work together for twenty.</p>
      <p>${month.salon}</p><p>Spend the last five minutes on one question. ${item.question}</p>
     </details>
    </section>
    <section>
     <div class="al-kicker">Private journal · ${dateLabel(day)}</div>
     <h2><label for="al-note">${item.question}</label></h2>
     <textarea id="al-note" maxlength="4000" placeholder="Write a few words…" aria-describedby="al-local">${esc(data.days[day]?.note)}</textarea>
     <p id="al-local" class="al-small">This is the same journal as Today and Folio for this date. It saves as you type in this browser only.</p>
    </section>
   </div>
   <details class="al-about"><summary>What shaped this page?</summary>
    <p>${esc(why)}. ${profile?esc(profile.title)+' · '+esc(practice.why):'The calendar supplies a new study each day.'}
    ${practice?.season?esc(practice.season.name)+' · '+esc(practice.season.exercise):''}</p>
    <p>Choose a season for this month or let the four stages rotate. Your sign is an optional writing and art prompt. It makes no predictions. The sign choice and season settings stay in this browser.</p>
    <div class="row wrap"><a href="#birthday">Birthday calendar →</a><a href="#atlas">Artistic DNA Atlas →</a><a href="#today">Inner Weather →</a></div>
   </details>
  </section>`;
  if(focus)q(focus)?.focus({preventScroll:true});
  function move(to,selector){
   if(validDay(to))day=to;
   draw(selector);
  }
  q('#al-date').onchange=e=>move(e.target.value,'#al-date');
  q('#al-prev').onclick=()=>move(stepDay(day,-1),'#al-prev');
  q('#al-next').onclick=()=>move(stepDay(day,1),'#al-next');
  if(!today)q('#al-today').onclick=()=>move(localDay(),'#al-date');
  q('#al-sign').onchange=e=>{
   const value=e.target.value;
   if(value==='sun'&&sun)data.sky.almanacSun=true;
   else delete data.sky.almanacSun;
   const settings=data.almanac??={};
   if(value&&value!=='sun')settings.lens=value;
   else delete settings.lens;
   save();draw('#al-sign');
  };
  q('#al-phase').onchange=e=>{
   const choices=(data.almanac??={}).phases??={};
   if(e.target.value)choices[monthKey]=e.target.value;else delete choices[monthKey];
   save();draw('#al-phase');
  };
  for(const button of root.querySelectorAll('[data-color]'))button.onclick=async()=>{
   const status=q('#al-copy'),hex=button.dataset.color;
   try{await navigator.clipboard.writeText(hex);status.textContent=hex+' copied.'}
   catch{status.textContent='Copy this color manually · '+hex}
  };
  q('#al-reflect').onclick=()=>q('#al-note').focus();
  q('#al-apply').onclick=()=>{try{apply(item.brief)}catch(error){q('#al-error').textContent=error.message}};
  privateField(q('#al-note'),value=>{(data.days[day]??={}).note=value},sync,save);
 }
 draw();
}

export function yearView({root,data,esc,sync,save}){
 let year=Number(localDay().slice(0,4));
 function draw(focus){
  const collection=yearInArt(data,year);
  const works=collection.flatMap(m=>m.works),entries=collection.flatMap(m=>m.entries);
  const rows=atlasEnabled(data)?history(data).filter(row=>Number.isFinite(row.first)&&new Date(row.first).getFullYear()===year):[];
  const {change,story,recurring}=evolution(rows);
  const repeated=recurring[0];
  const observation=change||story||(repeated?'“'+repeated.label+'” appears in '+repeated.works.length+' of your enabled visual readings this year.':'');
  root.innerHTML=`<section class="al al-year">
   <div class="al-top"><a href="#almanac">← Creative Almanac</a><a href="#folio">Folio →</a></div>
   <div class="al-mast"><h1>Your year in art</h1>
    <div class="al-days"><button id="al-earlier" aria-label="Previous year" ${year===1970?'disabled':''}>←</button>
    <strong aria-live="polite">${year}</strong><button id="al-later" aria-label="Next year" ${year===9999?'disabled':''}>→</button></div>
   </div>
   <div class="al-intro"><div>
    <div class="al-kicker">${count(works.length,'work')} · ${count(entries.length,'journal entry','journal entries')}</div>
    <p class="al-exercise">${observation?esc(observation):works.length>1?'Look at your first and last pieces. Which detail made the journey between them?':works.length?'What would you like to carry from this piece into the next one?':'Which idea would you like to see on your wall this year?'}</p>
    <p class="al-small">Works appear by their latest Folio save. Journal entries stay in this browser.</p>
    ${observation?'<a href="#meaning">Review my visual language →</a>':''}
   </div>
   <div><label>My intention for ${year}<textarea id="al-intent" maxlength="800" placeholder="This year I want to make…" aria-describedby="al-private">${esc(data.almanac?.intentions?.[year])}</textarea></label>
    <p class="al-small" id="al-private">Private to this browser. Clear the text to remove it.</p></div></div>
   ${works.length||entries.length?collection.map(({works,entries},i)=>works.length||entries.length?`
    <section class="al-month"><h2>${monthName(i)}</h2>
     ${works.length?`<div class="shelf">${works.map(w=>`<div><button class="card" data-act="open:${esc(w.id)}"><img src="${esc(w.image)}" loading="lazy" alt=""><strong>${esc(w.title||'Untitled study')}</strong><span>${dateLabel(w.day)}</span></button>
      ${data.projects.at(-1)?.id!==w.id?`<button class="plain al-echo" data-act="echoes:${esc(w.id)}">Find visual echoes →</button>`:''}</div>`).join('')}</div>`:''}
     ${entries.length?`<div class="row wrap al-entries">${entries.map(day=>`<button class="soft" data-act="entry:${day}">Journal · ${dateLabel(day)}</button>`).join('')}</div>`:''}
    </section>`:'' ).join(''):'<div class="al-empty"><p>No works or journal entries for this year yet.</p><a class="primary" href="#almanac">Try a daily ritual →</a></div>'}
  </section>`;
  if(focus)root.querySelector(focus)?.focus({preventScroll:true});
  root.querySelector('#al-earlier').onclick=()=>{year--;draw('#al-earlier')};
  root.querySelector('#al-later').onclick=()=>{year++;draw('#al-later')};
  privateField(root.querySelector('#al-intent'),value=>{
   const intentions=(data.almanac??={}).intentions??={};
   if(value.trim())intentions[year]=value;else delete intentions[year];
  },sync,save);
 }
 draw();
}

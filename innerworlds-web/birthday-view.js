import {art,localDay} from './engine.js';
import {birthday,museum,personalBirthday} from './birthday.js';
import {calendar,monthDays} from './calendar.js';

const months=calendar.map((_,i)=>new Date(Date.UTC(2000,i,1)).toLocaleString('en-US',{timeZone:'UTC',month:'long'}));
export const swatches=method=>`<div class="bc-swatches" aria-label="Suggested palette">${method.palette.map(hex=>`<span><i style="background:${hex}"></i>${hex}</span>`).join('')}</div>`;
export const seasonControl=sky=>`<label>Seasonal exercises<select id="bc-season">
 <option value="">Off</option><option value="north" ${sky.hemisphere==='north'?'selected':''}>Northern Hemisphere</option>
 <option value="south" ${sky.hemisphere==='south'?'selected':''}>Southern Hemisphere</option></select></label>`;
export const leapControl=sky=>`<label>In years without February 29<select id="bc-leap">
 <option value="">Only celebrate on leap years</option>
 <option value="02-28" ${sky.leap==='02-28'?'selected':''}>Celebrate February 28</option>
 <option value="03-01" ${sky.leap==='03-01'?'selected':''}>Celebrate March 1</option></select></label>`;

// Explicit opt-out also retires imported copies of birthday-derived Atlas cues.
export function setBirthday(data,next){
 const key=sky=>sky?.date?.slice(5)||sky?.monthDay;
 const changed=key(data.sky)!==key(next);
 if(changed||!next.discovery){
  if(data.atlas){
   for(const field of ['keys','imported']){
    if(data.atlas[field])data.atlas[field]=data.atlas[field].filter(k=>!/^(birth|lens)\d+$/.test(k));
   }
  }
 }
 if(changed||!next.discovery){delete next.cycle;delete next.votes;delete next.almanacSun}
 data.sky=next;
}

export function calendarView({root,data,save,apply,go}){
 const personal=personalBirthday(data.sky);
 let key=personal?.key||data.sky?.date?.slice(5)||data.sky?.monthDay||localDay().slice(5);
 if(!monthDays.includes(key))key='01-01';
 function draw(focus){
  const p=birthday('2000-'+key),m=p.method,work=museum(m.index),a=art[m.index];
  const selected=personal?.key===key;
  root.innerHTML=`<section class="bc">
   <div class="row between wrap"><a href="#today">← Today</a><a href="#almanac">Creative Almanac →</a><a href="#birthday-atlas">Birthday in the Atlas →</a></div>
   <h1>Birthday calendar</h1>
   <p>366 original studies. Explore a date, borrow an idea, or choose one for your daily practice.</p>
   <div class="bc-spread">
    <section>
     <div class="bc-pager"><button class="soft" id="bc-prev" aria-label="Previous day">←</button>
      <select id="bc-month" aria-label="Month">${months.map((name,i)=>`<option value="${i}" ${p.month===i?'selected':''}>${name}</option>`).join('')}</select>
      <button class="soft" id="bc-next" aria-label="Next day">→</button></div>
     <div class="bc-grid" role="group" aria-label="Day of month">${calendar[p.month].map((_,i)=>`<button data-date="${i+1}" aria-pressed="${i+1===p.day}" aria-label="${months[p.month]} ${i+1}">${i+1}</button>`).join('')}</div>
     <div class="bc-settings">
      <strong>${selected?'Your daily practice':'Use this month and day'}</strong>
      <p>No birth year needed. Your date and choices stay in this browser. Browsing won’t change your profile.</p>
      ${seasonControl(data.sky)}
      ${key==='02-29'?leapControl(data.sky):''}
      <button id="bc-save" class="primary">${selected?'Save preferences':'Use in Today'}</button>
      ${personal?'<button id="bc-off" class="soft">Pause birthday guidance</button>':''}
      ${data.sky?.on?'<button class="plain" id="bc-remove">Remove birthday data</button>':''}
      <p role="status" id="bc-message"></p>
     </div>
    </section>
    <article>
     <div aria-live="polite" aria-atomic="true"><small>${months[p.month]} ${p.day} · ${p.theme}</small>
     <h2>${p.title}</h2><p class="bc-practice">${p.study}</p></div>
     <figure><img alt="${a.desc}" src="${a.image}"><figcaption>Studio reference · ${a.title}</figcaption></figure>
     ${swatches(m)}
     <h3>${m.name}</h3><p>${m.material}. ${m.lesson}</p>
     <p><b>${m.motif} · ${m.idea}</b> is one possible association. What would it mean in your work?</p>
     <details><summary>Strength &amp; creative stretch</summary><p>${p.strength}</p><p>Watch for ${p.friction.charAt(0).toLowerCase()+p.friction.slice(1)}</p><p>${p.question}</p><p>${p.partner}</p></details>
     <details><summary>Symbolic prompts</summary><p>${p.number} · ${p.card} · ${p.planet}</p><p>${p.symbol}</p><p>These original associations are optional prompts for art making.</p></details>
     <details><summary>Study with ${work.artist}</summary><p><em>${work.title}</em> · ${work.look}</p><a href="${work.url}" target="_blank" rel="noreferrer">View the work at The Met ↗</a></details>
     <details><summary>Preview the Studio brief</summary><p>${p.direction}</p></details>
     <button id="bc-try" class="soft">Add study to Studio</button>
     <p class="hint">Adds the visual brief to your draft. Your draft can sync and go to AI when you choose to generate.</p>
     <p role="status" id="bc-error"></p>
    </article>
   </div></section>`;
  const view=root.querySelector('.bc'),q=sel=>view.querySelector(sel);
  if(focus)q(focus)?.focus({preventScroll:true});
  const select=(month,day,focus)=>{
   key=String(month+1).padStart(2,'0')+'-'+String(Math.min(day,calendar[month].length)).padStart(2,'0');
   draw(focus);
  };
  q('#bc-month').onchange=e=>select(+e.target.value,p.day,'#bc-month');
  for(const b of view.querySelectorAll('[data-date]'))b.onclick=()=>select(p.month,+b.dataset.date,'[aria-pressed=true]');
  for(const [id,n] of [['prev',-1],['next',1]])q('#bc-'+id).onclick=()=>{
   key=monthDays[(monthDays.indexOf(key)+n+366)%366];draw('#bc-'+id);
  };
  q('#bc-try').onclick=()=>{try{apply(p.direction)}catch(e){q('#bc-error').textContent=e.message}};
  async function change(next){
   const before={sky:data.sky,atlas:structuredClone(data.atlas)};
   view.inert=true;
   setBirthday(data,next);
   const ok=await save();
   if(!ok)Object.assign(data,before);
   view.inert=false;
   if(!view.isConnected)return;
   if(ok)go('today');
   else q('#bc-message').textContent='Could not save to this browser. Check available storage.';
  }
  q('#bc-save').onclick=()=>{
   const keep=data.sky.date?.slice(5)===key;
   if(data.sky.date&&!keep&&!confirm('Replace the saved birth chart with this month and day? Your birth year, time and city will be removed.'))return;
   change({...keep?data.sky:{monthDay:key,votes:data.sky.votes},on:true,discovery:true,
    hemisphere:q('#bc-season').value,leap:q('#bc-leap')?.value||''});
  };
  if(q('#bc-off'))q('#bc-off').onclick=()=>change({...data.sky,discovery:false});
  if(q('#bc-remove'))q('#bc-remove').onclick=()=>{
   if(confirm('Remove the saved date, chart, exercise choices and birthday influences? Existing drafts stay intact.'))change({});
  };
 }
 draw();
}

export function practiceCard(practice,sky){
 const {method,season,why,subject}=practice;
 const voted=sky.votes?.[method.index];
 return `<section class="bc-daily">
 <small>Today’s experiment · ${method.name}</small>
 <p>${subject}</p><p>${method.material}. ${method.lesson}</p>
 ${season?`<p><b>${season.name}</b> · ${season.exercise}</p>`:''}
 <div class="row wrap"><button class="soft" data-act="bc-more" aria-pressed="${voted===1}">More like this</button>
 <button class="soft" data-act="bc-less" aria-pressed="${voted===-1}">Less like this</button>
 <button class="plain" data-act="bc-another">Another exercise</button></div>
 <p class="hint" role="status">${why} ${voted===1?'You favor this technique.':''}</p>
 <details><summary>Preview today’s brief</summary><p>${practice.brief}</p></details>
 <button class="primary" data-act="bc-draft">Add exercise to Studio</button>
 <a href="#birthday-atlas">Choose a birthday influence for the Atlas →</a>
 ${Object.keys(sky.votes||{}).length?'<button class="plain" data-act="bc-clear">Reset exercise preferences</button>':''}
 </section>`;
}

import {groups} from './journey.js';

export const navigation=[
 ['home','Home',[]],
 ['studio','Studio',['original','canvas','start','director','calibration']],
 ['today','Today',['discover','almanac','birthday','sky','masterpieces']],
 ['atlas','Atlas',['signature','patterns','meaning','train','model','evolution','validation','birthday-atlas','account']],
 ['folio','Folio',['folio-map','year-in-art','world','journal','bookmarks']]
];
export function currentSection(id){
 return navigation.find(([key,,sub])=>id===key||sub.includes(id))?.[0]||(!id?'home':'studio');
}
const aliases={
 original:'text to image text-to-image mac local prompt seed',
 studio:'make generate draw photos upload picture prompts',
 canvas:'drafts draft final finish neural surface texture protected preview branch collage variations palette mix sketchbook offline',
 start:'onboarding no words pictures inspiration',
 signature:'learn style vocabulary',
 director:'mask feedback critique protect details',
 today:'write reflection inner weather',
 masterpieces:'daily art moment guided tour van gogh',
 journal:'diary entries notes journal archive',
 bookmarks:'pinned favorites favourites bookmark',
 discover:'feelings emotion mood',
 almanac:'horoscope zodiac exercise',
 birthday:'astrology birthday date',
 atlas:'personalization memory preferences influences',
 folio:'gallery collection archive saved art',
 'folio-map':'similar artwork echoes',
 model:'fine tune training upload',
 account:'login log in sign in cloud storage sync password'
};
const normalize=s=>s.toLowerCase().replace(/[-_]/g,' ').trim();
export function findTools(query,category){
 const terms=normalize(query);
 return groups.flatMap(([group,tools])=>tools.filter(([id,title,task])=>{
  if(!terms)return !category||group===category;
  const haystack=normalize([id,title,task,aliases[id]].join(' '));
  return terms.split(/\s+/).every(term=>haystack.includes(term));
 }).map(([id])=>id));
}

export function directory(modal,esc){
 const active=location.hash.slice(1);
 let category=(groups.find(([,tools])=>tools.some(([id])=>id===active))||groups[0])[0];
 const sections=groups.map(([name,links])=>`<section aria-label="${name}">
  ${links.map(([id,title,task])=>`<a href="#${id}" ${id===active?'aria-current="page"':''}><span>${esc(title)}<small>${esc(task)}</small></span><span aria-hidden="true">${id===active?'Here':'↗'}</span></a>`).join('')}</section>`);
 modal('All tools',`<div class="iw-directory">
  <input type="search" aria-label="Find a tool" placeholder="Search all tools, e.g. “palette” or “journal”">
  <div class="iw-switch" role="group" aria-label="Browse tools">
   ${groups.map(([name])=>`<button type="button" data-category="${name}">${name}</button>`).join('')}
  </div>
  <p role="status"></p>
  <div class="iw-matches">${sections.join('')}</div>
  <footer><button class="soft" data-act="comfort">Studio comfort</button>
  <button class="soft" data-act="settings">Preferences</button>
  <button class="soft" data-act="membership">Membership & credits</button></footer></div>`,true);
 const menu=document.querySelector('.iw-directory'),field=menu.querySelector('input');
 const matches=()=>[...menu.querySelectorAll('a:not([hidden])')];
 function update(){
  const ids=findTools(field.value,category);
  for(const link of menu.querySelectorAll('a'))link.hidden=!ids.includes(link.hash.slice(1));
  for(const section of menu.querySelectorAll('section'))section.hidden=!section.querySelector('a:not([hidden])');
  for(const button of menu.querySelectorAll('[data-category]'))
   button.setAttribute('aria-pressed',String(!field.value.trim()&&button.dataset.category===category));
  const status=menu.querySelector('p');
  status.textContent=ids.length?ids.length+(ids.length===1?' tool':' tools')+(field.value.trim()?' across all categories':' in '+category):'No matches. Try “style”, “model” or “art”.';
 }
 field.oninput=update;
 menu.onkeydown=e=>{
  if(e.isComposing||e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.target===field&&e.key==='Enter'){e.preventDefault();matches()[0]?.click();return}
  const links=matches(),i=links.indexOf(e.target);
  if(i===-1&&e.target!==field)return;
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){
   e.preventDefault();
   (links[i+(e.key==='ArrowDown'?1:-1)]||field).focus();
  }
 };
 menu.onclick=e=>{
  const tab=e.target.closest('[data-category]');
  if(tab){category=tab.dataset.category;field.value='';update();return}
  if(e.target.closest('a,button'))menu.closest('dialog').close();
 };
 update();field.focus();
}

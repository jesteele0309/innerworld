import {art} from './engine.js';
import {atlasPicks,atlasDirection} from './atlas.js';
import {feelings,pathsFor} from './discovery.js';

export const sources={canvas:'Canvas',explore:'Explore',today:'Today',atlas:'Atlas',boards:'Boards',folio:'Folio'};
export function mergeReferences(existing,incoming){
 const refs=existing.slice();
 for(const ref of incoming){
  if(refs.some(r=>r.image===ref.image||ref.art!=null&&r.art===ref.art))continue;
  refs.push({...ref});
 }
 if(refs.length>7)throw Error('That would exceed seven references. Remove a reference first or add pieces individually.');
 return refs;
}
export function appendPhrase(draft,text,editing){
 const result=[draft,text].filter(Boolean).join('\n');
 if(result.length>(editing?800:1650))throw Error('Shorten your brief to make room. Your original text is intact.');
 return result;
}
// Branch edits stay in the local session. They never become reference metadata.
export function rememberBranch(session){
 if(!session.active)return;
 session.branchDrafts??={};
 session.branchDrafts[session.active]={change:session.change,keep:session.keep,direction:session.direction,
  refs:session.refs.map(r=>({...r})),medium:session.medium,aspect:session.aspect,source:session.source,
  pendingDetails:session.pendingDetails||[]};
}
export function restoreBranch(session){
 const draft=session.branchDrafts?.[session.active];
 if(draft)Object.assign(session,{...draft,refs:draft.refs.map(r=>({...r}))});
}
export function projectImage(project){
 return project?.versions?.find(v=>v.id===project.active)?.image;
}
export function inspiration(data,day,feeling){
 const {pick,profile}=day;
 const choices=feeling<0?[]:pathsFor(pick.i,[feeling],data.resonance);
 return [
  {image:pick,phrase:pick.desc+'.',label:'Today’s study'},
  ...(profile?[{image:pick,phrase:profile.direction,label:'Birthday exercise'}]:[]),
  ...choices.map(({a},i)=>({image:a,phrase:a.desc+'.',label:i?'Change the mood':'Echo the feeling'}))
 ];
}
export function workspaceLibrary({source,data,day,feeling,esc,btn,gallery,options,explore,session}){
 const entry=(image,heading,text,action)=>`<article class="ws-card">
  ${image?`<img src="${esc(image)}" alt="" loading="lazy">`:''}
  <div><h3>${esc(heading)}</h3><p>${esc(text)}</p><div class="row wrap">${action}</div></div></article>`;
 const add=a=>btn('ref:'+a.i,session.refs.some(r=>r.art===a.i)?'Added':'Add reference','plus','soft');
 if(source==='today'){
  const [first,...other]=inspiration(data,day,feeling);
  const a=first.image;
  return `<div class="ws-editorial">
   <div class="ws-feature"><img src="${a.image}" alt="${esc(a.desc)}">
    <div><small>${esc(a.theme)} · ${esc(a.type)}</small>
     <h2>${esc(a.title)}</h2><p class="ws-quote">${esc(a.line)}</p>
     <p>${esc(first.phrase)}</p>
     <div class="row wrap">${btn('wsPhrase:0','Add to brief','plus','primary')}${add(a)}</div>
     <details><summary>Why this study?</summary><p>${esc(day.reasons.join(' '))}</p></details>
    </div></div>
    <div class="ws-feeling row between wrap"><label for="ws-feel">Explore by feeling</label>
     <select id="ws-feel">${options(['Choose a feeling',...feelings],feelings[feeling]||'Choose a feeling')}</select></div>
    ${other.map(({image,label,phrase},i)=>entry(image.image,label,phrase,btn('wsPhrase:'+(i+1),'Add to brief','plus','soft')+(image!==a?add(image):''))).join('')}
    <div class="ws-lesson"><small>Look closer · The Met</small><h3>${esc(day.work.title)}</h3>
     <p>${esc(day.work.artist)}</p><p>${esc(day.work.look)}</p><a href="${esc(day.work.url)}" target="_blank" rel="noreferrer">View the work at The Met ↗</a></div>
    <p>Only the words or images you add enter your canvas. Your journal and feeling choice stay out of the brief.</p>
    <div class="row wrap"><a href="#today">Open daily reflection →</a><a href="#almanac">Creative Almanac →</a><a href="#discover">Follow a feeling →</a></div>
   </div>`;
 }
 if(source==='atlas'){
  const picks=atlasPicks(data,art),direction=atlasDirection(data,art);
  return `<div class="ws-editorial"><small>Artistic DNA Atlas</small>
   <h2>${direction?'Your current direction':'Find your visual language'}</h2>
   <p>${esc(direction||'Choose artwork, colors and qualities in your Atlas. Enable guidance to see suggestions here.')}</p>
   <div class="row wrap"><a href="#meaning">My visual language →</a><a href="#atlas">Review influences →</a><a href="#signature">Compare details →</a><a href="#patterns">See recurring choices →</a></div>
   ${picks.map(p=>{const a=art[p.index];return entry(a.image,(p.change?'Try a shift · ':'Stay close · ')+a.title,p.why,add(a)+btn('look:'+a.i,'Inspect','','plain'))}).join('')}
   <div class="ws-lesson"><small>Personal models</small><h3>Learn from your artwork</h3>
    <div class="row wrap"><a href="#train">Taste comparisons →</a><a href="#model">Collection curator &amp; training →</a><a href="#evolution">Compare models →</a></div></div></div>`;
 }
 if(source==='boards'){
  return `<div class="ws-editorial"><div class="row between wrap"><h2>Moodboards</h2>${btn('boards','Manage boards','folio','soft')}</div>
   <p>Bring in individual references or merge a whole board. Existing roles and custom art direction stay in place.</p>
   ${session.refs.length?btn('board','Save current board','save','soft'):''}
   ${data.boards.map((b,i)=>`<section class="ws-board"><div class="row between wrap"><h3>${esc(b.title)}</h3>
    ${btn('wsBoard:'+i,'Merge board','plus','soft')}</div>
    <div class="ws-pieces">${b.refs.map((r,j)=>`<button data-act="wsPiece:${i}:${j}" aria-label="Add ${esc(b.title)} reference ${j+1}"><img src="${esc(r.image)}" alt="">+ ${esc(r.role)}</button>`).join('')}</div></section>`).join('')||
    '<p>Attach references and save your first board here.</p>'}</div>`;
 }
 if(source==='folio'){
  return `<div class="ws-editorial"><div class="row between wrap"><h2>From your Folio</h2><a href="#folio">Full archive →</a></div>
   <p>Borrow an image from a saved work without opening the project. Only the image is attached.</p>
   ${data.projects.map((p,i)=>projectImage(p)?entry(projectImage(p),p.title,p.versions.length+' versions · '+p.day,
    btn('wsBorrow:'+i,'Borrow image','plus','soft')+btn('open:'+p.id,'Open project','','plain')):'').join('')||'<p>Save an artwork to Folio to see it here.</p>'}
   <h3>Bookmarks</h3>${data.pins.length?gallery(data.pins.map(i=>art[i])):'<p>Bookmark a study in Explore to keep it here.</p>'}</div>`;
 }
 return explore();
}

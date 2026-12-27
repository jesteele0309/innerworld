import {openWalk} from './masterpiece-view.js';
import {nightRoad,artworkWalk} from './masterpieces.js';
import {mountMoment} from './moment.js';
import {inspectArt} from './art-viewer.js';
import {livingCanvas} from './canvas-view.js';
import {scopedCue,checkBrief} from './living.js';
import {calibrationView} from './calibration-view.js';
import {activeStandard,guidance,evidence} from './calibration.js';
import {directorView} from './director-view.js';
import {checkedArea} from './director.js';
import {restorePixels} from './regions.js';
import {navigation,currentSection,directory} from './wayfinding.js';
import {homeView} from './home-view.js';
import {destination,companionMemory} from './journey.js';
import {almanacView,yearView} from './almanac-view.js';
import {calendarView,swatches,practiceCard,seasonControl,leapControl,setBirthday} from './birthday-view.js';
import {folioMap} from './folio-map.js';
import {earlierWorks,showEchoes} from './visual-echoes.js';
import {languageView} from './language-view.js';
import {studioRequest,limitMessage,creditLink,membershipContext,membershipView} from './membership.js';
import {readComfort,saveComfort} from './comfort.js';
import {applyReading,updateGuide,openComfort} from './comfort-view.js';
import {visualView} from './visual-view.js';
import {visualChoices} from './visual.js';
import {openCompanion} from './companion-view.js';
import {imageModelView,activeAdapter,fal,amount,keyField,priceLink} from './image-model.js';
import {applyPigment} from './pigment.js';
import {accountManager} from './account.js';
import {accountView,trainerView} from './learning-view.js';
import {validationView} from './validation-view.js';
import {evolutionView} from './evolution-view.js';
import {atlasView} from './atlas-view.js';
import {atlasPicks,atlasDirection,activeCues,savedCues,atlasEnabled} from './atlas.js';
import {sources,workspaceLibrary,appendPhrase,inspiration,projectImage,mergeReferences,rememberBranch,restoreBranch} from './workspace.js';
import {dailySelection} from './discovery.js';
import {emotionView} from './emotion-view.js';
import {region} from './detail.js';
import {createSession,restoreSession,addVersion,roles,buildPrompt,draftEdit} from './atelier-state.js';
import {art,localDay,measure,palette,reading,photo,frame,studies,readImage,resize} from './engine.js';
import {birthChart,skyForDay,skyRelation,PLACES} from './sky.js';
import * as disk from './storage.js';
import {appearanceVotes,sourceFor} from './variations.js';
import {signature} from './signature.js';
import {blend,ghost,learn,profileFor,recommend} from './blend.js';
import {openVariations} from './prompt-panel.js';
const $=s=>document.querySelector(s),main=$('main'),dialog=$('dialog');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let comfort=readComfort(),extras=false;
applyReading(comfort);
const thread=companionMemory();
const iconPaths={
 home:'M3 10L12 3L21 10V21H15V14H9V21H3Z',
 directory:'M3 3H10V10H3ZM14 3H21V10H14ZM3 14H10V21H3ZM14 14H21V21H14Z',
 comfort:'M3 12a9 9 0 1 1 18 0 9 9 0 0 1-18 0M8 10l4 1 4-1M12 11v3m-2 3 2-3 2 3M11 7.5a1 1 0 1 0 2 0 1 1 0 1 0-2 0',
 companion:'M12 2c0 6-4 10-10 10 6 0 10 4 10 10 0-6 4-10 10-10-6 0-10-4-10-10M19 2v5m-2.5-2.5h5',
 atlas:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 3c-6 5-6 13 0 18 6-5 6-13 0-18M3 12h18',
 plus:'M12 5v14M5 12h14',close:'M6 6l12 12M18 6L6 18',
 studio:'M12 3 3 8l9 5 9-5zM3 12l9 5 9-5M3 16l9 5 9-5',
 today:'M2 17h20M5 21h14M6 14a6 6 0 0 1 12 0M12 2v3M3 6l2 2M21 6l-2 2M2 12h1M21 12h1',
 folio:'M4 4v16M9 4v16M14 5l6 14',
 prefs:'M4 7h8m4 0h4M4 17h4m4 0h8M12 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0M8 17a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
 save:'M6 4q0-1 1-1h10q1 0 1 1v17l-6-4-6 4z',
 image:'M3 4h18v16H3zM3 16l5-5 4 4 4-4 5 5M14 8a1 1 0 1 0 2 0 1 1 0 1 0-2 0',
 edit:'M4 20l5-1L21 7l-4-4L5 15zM14 6l4 4',
 search:'M17 17l4 4M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0',
 frame:'M2 6h16v16M6 2v16h16',compare:'M3 5h6v14H3zM15 5h6v14h-6zM12 2v20',
 more:'M5 12v.1M12 12v.1M19 12v.1',expand:'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6',
 done:'M4 13l5 5L20 6',mix:'M3 5h3c6 0 6 14 12 14h3M3 19h3c2 0 3-1 4-3m4-8q2-3 4-3h3',
 person:'M4 21a8 8 0 0 1 16 0M8 8a4 4 0 1 0 8 0 4 4 0 1 0-8 0',
};
const icon=n=>n?`<svg viewBox="0 0 24 24" aria-hidden="true" class="ico ${n}"><path d="${iconPaths[n]}"/></svg>`:'';
const btn=(action,label,symbol='',cls='soft',att='')=>`<button type="button" data-act="${esc(action)}" class="${cls}" ${att}>${icon(symbol)}${esc(label)}</button>`;
const ib=(action,label,symbol,cls='')=>btn(action,'',symbol,'icon '+cls,`title="${esc(label)}" aria-label="${esc(label)}"`);
const options=(list,val)=>list.map(x=>`<option ${val===x?'selected':''}>${esc(x)}</option>`).join('');
const id=()=>crypto.randomUUID(),blank=()=>({...createSession(),id:id(),aspect:'square',mark:'wash',title:'',draft:'',revisions:{},medium:'Automatic'});
let data={s:blank(),projects:[],pins:[],boards:[],days:{},taste:[],sky:{},defaults:'',local:false};
let s=data.s,legacy=[],prior=null,filter='All',order=[0,9,3,2,1,5,7,8,4,11,6,10],showPins=false,search='',comparing=false,peer=null,frameImage,pan,inputs=[],saving,toastTimer,volatile=false,working=false,requestError='',readingOpen=false;
const active=()=>s.versions.find(v=>v.id===s.active);
const route=()=>({original:'original',canvas:'canvas',calibration:'calibration',director:'director',home:'home','':'home','folio-map':'folio-map','folio-orbit':'folio-map',almanac:'almanac','year-in-art':'year',birthday:'birthday','birthday-atlas':'atlas',meaning:'meaning',start:'start',validation:'validation',evolution:'evolution',model:'model',train:'train',account:'account',atlas:'atlas',discover:'today',masterpieces:'today',patterns:'signature',signature:'signature',today:'today',folio:'folio',bookmarks:'folio',journal:'folio',world:'folio',sky:'today'}[location.hash.slice(1)]||'studio');
const sync=()=>{data.s=s;clearTimeout(saving);if(!volatile)saving=setTimeout(flush,160)};
async function flush(internal=false){
 clearTimeout(saving);saving=undefined;data.s=s;
 // Discard an approved mapping when its underlying private source is removed.
 if(data.atlas?.keys?.length){
  const current=savedCues(data,art).map(c=>c.key);
  if(current.length!==data.atlas.keys.length){
   data.atlas.keys=current;if(!current.length&&!data.atlas.visual?.length&&!data.atlas.useModel&&!data.atlas.useCollections&&!data.atlas.useEvolution&&!data.language?.some(r=>r.use))data.atlas.enabled=false;
   lastIdea=null;
  }
 }
 try{await disk.save(data);manager?.schedule(internal!==true);return true}
 catch(e){
  volatile=true;warning();
  if(e?.message==='stale')$('#warn').textContent='Your account changed in another tab. Reload this tab to resume saving and sync.';
  return false;
 }
}
function warning(){
 if(!$('#warn'))$('header').insertAdjacentHTML('afterend','<p id="warn" role="alert">Storage unavailable or full. Changes are in this tab only. Download images before leaving.</p>');
}
function notice(str){
 clearTimeout(toastTimer);$('#toast').textContent=str;$('#toast').hidden=false;
 toastTimer=setTimeout(()=>$('#toast').hidden=true,3600);
}
function modal(title,body,wide=false){
 dialog.className=wide?'wide':'';
 dialog.innerHTML=`<div class="row between"><h2 id="dialogTitle">${esc(title)}</h2>${ib('close','Close','close')}</div>${body}`;
 if(!dialog.open)dialog.showModal();dialog.scrollTop=0;
}
const link=(hash,title)=>`<a class="soft" href="classic.html#${hash}">${title}</a>`;
function go(name){
 if(dialog.open)dialog.close();
 if(location.hash!=='#'+name)history.pushState(null,'','#'+name);
 render();window.scrollTo(0,0);
}
function header(){
 const section=route();
 const continued=thread.current(s,active(),data.link);
 const thumb=active()?.image||s.refs[0]?.image;
 const resume=section!=='home'&&section!=='studio'&&section!=='canvas'&&(thumb||s.draft||s.direction);
 $('#canvas-context').innerHTML=resume?`<a href="#studio">${thumb?`<img alt="" src="${esc(thumb)}">`:icon('studio')}
  <span>Return to canvas · ${esc(s.title||'Unfinished brief')}</span><small>${s.refs.length} refs${active()?' · V'+(s.versions.indexOf(active())+1):''} →</small></a>`:'';

 const id=location.hash.slice(1)||'home',parent=currentSection(id);
 document.body.dataset.view=section;
 const title=({journal:'Journal',bookmarks:'Bookmarks',today:'Today',signature:'Signature'})[id]||destination(id)[1];
 document.title='INNERWORLDS — '+(id==='studio'||section==='studio'?'Studio':title);
 $('nav').innerHTML=navigation.map(([key,name])=>`<a href="#${key}" ${parent===key?`aria-current="${id===key?'page':'location'}"`:''}>${icon(key)}${name}</a>`).join('');
 $('#utilities').innerHTML=`<button class="ih-tools" data-act="directory" aria-label="All tools" title="All tools">${icon('directory')}<span>All tools</span></button><button class="cp-open" data-act="companion" data-continued="${continued}" aria-label="${continued?'Resume Creative Companion':'Open Creative Companion'}" title="${continued?'Resume Creative Companion':'Creative Companion'}">${icon('companion')}<span>${continued?'Resume chat':'Companion'}</span></button>`+ib('comfort','Studio comfort','comfort')+ib('settings','Preferences','prefs')+ib('profile','Your space','person','profile');
}
const dots=colors=>`<span class="swatches">${colors.map(c=>`<i title="${esc(c)}" style="background:${/^#[a-f0-9]{6}$/i.test(c)?c:'#fff'}"></i>`).join('')}</span>`;
const label=(n,txt,placeholder='',max=1600)=>`<label>${txt}<textarea data-field="${n}" maxlength="${max}" placeholder="${esc(placeholder)}">${esc(s[n])}</textarea></label>`;
const selected=()=>s.refs.map(r=>r.art);
let previousDraft;
function promptKey(action,title){
 return ib('prompt:'+action,'View prompt for '+title,'','prompt-key');
}
function inspectPrompt(a){
 const v=active();
 const source=a?{label:'Study description',text:a.desc,title:a.title,image:a.image}:
  {...sourceFor(v),title:s.title||'Untitled study',image:v.image};
 if(!source.text)return;
 if(dialog.open)dialog.close();
 const session=s,field=v?'change':'draft';
 openVariations({
  source:{...source,edit:!!v},data,
  combine:(ideas,keep,profile,close)=>mix(ideas.map((text,i)=>({text,title:['Stay close','Shift the mood','Take a leap'][i]})),keep,profile,close),
  savePreferences:choices=>{data.variations=choices;lastIdea=null;sync()},
  use:text=>{
   if(session!==s||v!==active())return;
   previousDraft=s[field]&&s[field]!==text?{session:s,version:s.active,field,text:s[field]}:null;
   s[field]=text;requestError='';sync();go('studio');
   $('#prompt').focus();
  }
 });
}
function mix(items,keep='',profile=profileFor(data,art),close=()=>{}){
 const session=s,parent=active(),field=parent?'change':'draft';
 const panel=blend({
  items,keep,initial:items[0]?.text||'',limit:parent?800:1650,
  personal:data.variations?.enabled!==false,history:data.elements,
  forget:list=>{data.elements=list;delete profile.elements;sync()},
  load:(choices,signal)=>recommend([keep,...choices].filter(Boolean).join(', ')||items[0].text||'An original visual study',keep,profile,!!parent,signal),
  apply:async(draft,choices,images)=>{
   if(session!==s||active()!==parent||working)throw Error('Reopen the comparison for the current artwork.');
   const refs=s.refs.map(r=>({...r}));
   for(const {image,details} of images){
    let ref=refs.find(r=>r.image===image);
    if(!ref){
     if(refs.length>=7)throw Error('Remove a reference first. Seven are attached.');
     ref={image,stats:await measure(image)};refs.push(ref);
    }
    ref.role=roles.includes(details[0].toLowerCase())?details[0].toLowerCase():'visual language';
    ref.details=details.join(', ').slice(0,300);
   }
   if(!panel.open||session!==s||active()!==parent||working)return;
   previousDraft={session:s,version:s.active,field,text:s[field],refs:s.refs,pending:s.pendingDetails};
   lastIdea=null;
   s.refs=refs;s[field]=draft;
   s.pendingDetails=choices;
   close();sync();go('studio');$('#prompt').focus();
  }
 });
}
function compareArt(chosen){
 const refs=chosen||(s.refs.length>=2?s.refs:s.versions);
 if(refs.length>3){
  const referenceSet=refs===s.refs;
  modal('Choose two or three images',`<p>Combine a palette, light, framing or texture from your selection.</p>
   <div class="ws-mix">${refs.map((r,i)=>`<label><img src="${esc(r.image)}" alt=""><span><input type="checkbox" value="${i}" name="ws-choice">${referenceSet?'Reference':'Version'} ${i+1}</span></label>`).join('')}</div>
   <div class="row between">${btn('close','Cancel')}${btn('wsMix:'+(referenceSet?'refs':'versions'),'Compare selection','mix','primary','disabled')}</div>`);
  return;
 }
 const items=refs.slice(-3).map((v,i)=>({title:v.kind||'Reference '+(i+1),image:v.image,
  parts:['Composition','Light','Palette','Texture','Subject','Brushwork']}));
 if(items.length<2){notice('Attach two or three references, or make another version first.');return}
 mix(items);
}
function composer(){
 const v=active(),busy=working?'disabled':'';
 const prompt=v?'change':'draft';
 const local=data.local&&!v;
 const adapter=activeAdapter(data.atlas),pigment=data.atlas?.usePigment&&data.atlas.pigment;
 const canTrain=adapter&&!v&&!local&&!s.refs.length;
 const format={square:'1:1',landscape:'3:2',portrait:'2:3'}[s.aspect];
 return `${working?'':'<section class="iw-guide" aria-label="Suggested next step" hidden></section>'}
 ${creditLink(local?'Local studies · Free':canTrain?'Personal FLUX · Separate billing':v?'AI edit · 2 credits':'AI image · 2 credits')}
 <section class="composer" aria-label="Create artwork">
 <textarea id="prompt" data-field="${prompt}" aria-label="${v?'What would you like to change?':'What would you like to make?'}" maxlength="${v?800:1650}" placeholder="${v?'What would you like to change?':local?'A feeling or phrase for a local abstract study…':'Describe an image, a feeling, or a question…'}" ${busy}>${esc(s[prompt])}</textarea>
 ${!local&&!working?`<div class="iw-ghost"></div>`:''}
 <div class="row between actions"><div class="row">
 ${s.refs.length===7?btn('board','Save board','save','soft',busy):btn('upload',s.refs.length?'Add':'References','plus','soft',busy)}
 ${v?'':btn('controls',local?s.mark:format,'prefs','plain',busy+' aria-label="Format and art direction"')+ib('tools','More creative tools','more')}
 </div>${btn('make',working|| (v?'Apply edit':local?'Paint studies':canTrain?'Review cost':'Create'),working?'':'studio','primary',busy)}</div>
 ${!local&&!working?`<div class="row wrap blend-tools">
 ${btn('blend','Combine variations','mix','plain')}
 <label class="iw-auto"><input type="checkbox" id="autoIdea" ${data.creditAuto?'checked':''}> Auto-suggest with AI · 1 credit per request</label></div>`:''}
 ${previousDraft?.session===s&&previousDraft.version===s.active?`<div class="pv-undo">Prompt replaced ${btn('undoPrompt','Restore draft','','')}</div>`:''}
 ${requestError?`<div class="error" role="alert">${esc(requestError)} ${btn('local','Try local studies','','plain')}</div>`:''}
 </section>
 ${!working?`<div class="cp-anchor"><a class="lc-link" href="#original">From words ↗</a><a class="lc-link" href="#canvas">Living Canvas ↗</a><a class="lc-link" href="./atelier.html">Reference Studio ↗</a><a class="adr-open" href="#director">${v?.area?'Protected areas · '+v.area.boxes.length:v?'Critique & protect':'Art Director'} →</a>${btn('companion','Ask Creative Companion','companion','plain')}${s.keep?btn('direction','Protected details','done','plain'):''}</div>`:''}
 <button class="plain iw-expand" data-act="extras" hidden></button>
 ${tray()}
 <div class="ws-controls"><a href="#signature">Signature</a><a href="#patterns">My patterns →</a>
 ${btn('brief','View brief','edit','plain')}
 <a class="cq-link" href="#calibration">${activeStandard(data)?'Recipe · '+esc(activeStandard(data).name)+' v'+activeStandard(data).rev:'Your standard'} →</a>
 ${!v?btn('import','Edit an image','image','plain'):''}
 ${atlasDirection(data,art)?'<a class="dna-live-link" href="#atlas">Atlas active →</a>':''}
 ${!working?`<a href="#model" class="im-link">${canTrain?'Personal FLUX · '+amount(data.atlas)+'% · Paid':adapter?'FLUX paused · Use a new canvas without references':pigment&&!v?'My color model · '+amount(data.atlas)+'%':'Image models'} →</a>`:''}
 </div>
 ${!local?'<p class="ws-caption">AI suggestions use your words and enabled preferences. <span class="iw-auto">Auto-suggest runs once per new canvas or version.</span><span class="iw-paused">Auto-suggest is paused in Focus.</span></p>':''}`;
}
function gallery(list=art){
 return `<div class="wall">${list.map((a,k)=>`<article class="tile" data-study="${a.i}" style="--ar:${[.85,1.08,.78,1.07,.83,1.1,.83,1,.87,1,.93,.95][k%12]}">
 <button class="artwork" data-act="look:${a.i}" aria-label="Open ${esc(a.title)}"><img src="${a.image}" alt="${esc(a.desc)}" ${k>5?'loading="lazy"':''}></button>
 ${promptKey(a.i,a.title)}
 ${ib('pin:'+a.i,data.pins.includes(a.i)?'Remove bookmark':'Bookmark '+a.title,'save','tilepin '+(data.pins.includes(a.i)?'marked':''))}
 ${btn('ref:'+a.i,selected().includes(a.i)?'Added':'Reference',selected().includes(a.i)?'done':'plus','float',`aria-label="${selected().includes(a.i)?'Review':'Add'} ${esc(a.title)} reference"`)}
 </article>`).join('')}</div>`;
}
let atlasOffset=0;
function filtered(){
 const suggested=atlasPicks(data,art).slice(0,3).map(r=>r.index);
 const arranged=suggested.length?[...new Set([...suggested,...order])]:order;
 const start=suggested.length?atlasOffset%arranged.length:0;
 return arranged.slice(start).concat(arranged.slice(0,start)).map(i=>art[i]).filter(a=>(filter==='All'||filter===a.type||filter===a.color)&&(!showPins||data.pins.includes(a.i))&&[a.title,a.desc,a.theme,a.type,a.color].join(' ').toLowerCase().includes(search.toLowerCase().trim()));
}
function updateWall(){
 const list=filtered();
 $('#matches').innerHTML=list.length?gallery(list):`<div class="empty"><p>${showPins?'No matching bookmarks.':'No matching works. Try a color or subject.'}</p>${btn('clear','See all works')}</div>`;
}
let source='explore',feeling=-1,workspaceDay;
function tray(){
 return `<div class="ws-tray" data-tray>
  <div class="row between wrap"><small>References · ${s.refs.length} / 7</small>
   ${s.refs.length?btn('direction','Art direction','prefs','plain'):btn('wsPanel:boards','Moodboards','folio','plain')}</div>
  ${s.refs.length?`<div class="refbar">${s.refs.map((r,i)=>`<div class="ws-ref">
   <img src="${esc(r.image)}" alt="Reference ${i+1}">
   <select aria-label="Role for attached image ${i+1}" data-ws-role="${i}">${options(roles,r.role)}</select>
   ${ib('wsRemove:'+i,'Detach reference '+(i+1),'close')}</div>`).join('')}</div>
   <div class="row between wrap">${dots(palette(s.refs).slice(0,5))}${s.refs.length<7?btn('board','Save board','save','plain'):''}</div>`:
   '<p>Drop images here or pick a study from the library.</p>'}
  </div>`;
}
function libraryNav(){
 return `<div class="ws-nav" role="group" aria-label="Workspace views">${Object.entries(sources).filter(([k])=>active()||k!=='canvas')
 .map(([k,name])=>btn('wsPanel:'+k,name,'','ws-tab',`aria-pressed="${source===k}" aria-controls="ws-content"`)).join('')}</div>`;
}
function library(){
 if(!$('#ws-content'))return;
 workspaceDay=source==='today'?dailyContext(localDay()):null;
 $('#ws-content').innerHTML=workspaceLibrary({source,data,day:workspaceDay,feeling,esc,btn,gallery,options,explore,session:s});
 if(source==='explore')updateWall();
}
function studio(){
 if(active())return proof();
 if(source==='canvas')source='explore';
 main.innerHTML=`<div class="ws ws-start">
 <div class="ws-space"><div class="ws-directory">
  ${libraryNav()}<div id="ws-content"></div>
 </div>
 <aside class="ws-desk"><div class="row between wrap ws-heading"><small>New canvas</small>
 ${focusButton()}</div>
 <h1>Create a <em>study.</em></h1>
 <button class="iw-browse" data-act="jumpLibrary"><span>${[0,1,5].map(i=>`<img src="${art[i].image}" alt="">`).join('')}</span>Browse references ↓</button>
 <a class="vs-entry" href="#start">${data.atlas?.visual?.length?'Revisit visual choices':'Build a brief from images'} →</a>${composer()}
 </aside></div>${mobileReturn()}</div>`;
 library();
}
function mobileReturn(){
 return btn('wsJump','Brief · '+s.refs.length+'/7','edit','ws-return');
}
function explore(){
 return `
 <section class="discover"><div class="row between"><div class="row filter">
 <label class="find">${icon('search')}<input id="find" type="search" value="${esc(search)}" aria-label="Search inspiration" placeholder="Search by color or subject"></label>
 <select aria-label="Filter inspiration" id="filter">${options(['All','Painting','Photography','Collage','Print','Object','Architecture','Blue','Green','Pink','Warm','Neutral'],filter)}</select>
 ${ib('pins','Show bookmarks','save',showPins?'marked':'')}${ib('shuffle','Shuffle studies','mix')}</div></div>
 ${atlasPicks(data,art).length?'<p class="ws-led">Ordered by your Atlas · '+btn('wsPanel:atlas','See why','','plain')+'</p>':''}
 <div id="matches"></div><div class="bottom row">${link('explore','Explore the Met collection')}${btn('local','Paint four local studies','studio')}</div></section>`;
}
function proof(){
 const v=active(),others=s.versions.filter(a=>a.id!==s.active);
 const compare=others.find(a=>a.id===peer)||others.find(a=>a.id===v.parent)||others.at(-1);
 const caption=a=>'Version '+(s.versions.indexOf(a)+1)+' · '+({generate:'Original',edit:'AI edit',crop:'Reframed'}[a.kind]||a.kind);
 const show=a=>`<figure><button class="full" data-act="full:${a.id}" aria-label="Enlarge artwork"><img alt="${esc(a.label)}" src="${a.image}"></button><figcaption>${esc(caption(a))}</figcaption></figure>`;
 main.innerHTML=`<div class="work ws"><div class="row between worktop">${btn('reset','New work','plus','plain')}
 <div class="row">${ib('download','Download image','image') }${btn('share','Share','','soft')}${btn('keep','Save to Folio','save','primary')}</div></div>
 <div class="ws-space"><div class="ws-directory">${libraryNav()}<div id="ws-content">
 <section class="easel">
 <div class="stage ${comparing?'double':''}">${comparing&&compare?show(compare):''}${show(v)}</div>
 <div class="row between"><div class="thumbs">${s.versions.map((a,i)=>`<button data-act="version:${a.id}" aria-label="Version ${i+1}" aria-pressed="${a.id===v.id}"><img alt="${esc(a.label)}" src="${a.image}"></button>`).join('')}</div>
 ${others.length?btn('compare',comparing?'Done':'Compare','compare','soft'):''}</div>
 ${comparing&&compare?`<label>Compare with<select id="peer">${others.map(a=>`<option value="${a.id}" ${a.id===compare.id?'selected':''}>${esc(caption(a))}</option>`).join('')}</select></label>`:''}
 ${s.versions.length>1?versionMap():''}
 </section></div></div><aside class="panel ws-desk">
 <div class="row between wrap ws-heading"><small>Editing · V${s.versions.indexOf(v)+1}</small>${focusButton()}</div>
 ${source!=='canvas'?`<button class="ws-back" data-act="wsPanel:canvas"><img alt="" src="${v.image}">Editing version ${s.versions.indexOf(v)+1} · Back to canvas</button>`:''}
 <h2>${esc(s.title||'Untitled')}</h2>
 ${v.preserved?`<p class="adr-confirm">${v.preserved.toLocaleString()} pixels retained from the previous version. Compare to inspect the joins.</p>`:''}
 <div class="row wrap">${sourceFor(v)?promptKey('version','Version '+(s.versions.indexOf(v)+1)):''}${btn('crop','Reframe','frame')}${s.refs.length?'':btn('direction','Art direction','prefs')}${ib('tools','More creative tools','more')}</div>
 ${composer()}<p class="hint iw-extra">Reframe works on this device. AI edits use this version and the attached references.</p>
 ${v.reviewDetails?.length?`<div class="fields"><strong>Which details worked?</strong><p class="hint">Choose a detail to remember on this device for future AI prompts.</p><div class="row wrap">${v.reviewDetails.map((x,i)=>btn('rememberDetail:'+i,x)).join('')}${btn('dismissDetails','Done reviewing','','plain')}</div></div>`:''}
 ${data.projects.some(p=>p.id===s.id&&p.active===v.id)?btn('echoes:'+s.id,'Find visual echoes','compare'):''}
 <a href="#meaning" class="ml-entry">Explore meaning &amp; technique →</a>
 <details><summary>Why this image?</summary><p>${esc(v.prompt||v.label)}</p>
 ${v.parent?'Based on version '+(s.versions.findIndex(a=>a.id===v.parent)+1)+'. ':''}${esc(v.model||v.kind)} · ${new Date(v.created).toLocaleDateString()}</details>
 <details ${s.fit==='I see something different'?'open':''}><summary>Private reflection</summary>
 <p>Does this fit today?</p><div class="row wrap">${choices('fit',['Yes','Not really','I see something different'],s.fit)}</div>
 ${label('reflection','What do you see?','Only in this browser.',4000)}
 <p>Do you like how this looks?</p><div class="row">${choices('lookvote',Object.values(appearanceVotes),s.look)}</div>
 </details></aside></div>${mobileReturn()}</div>`;
 if(source!=='canvas')library();
}
function versionMap(){
 return `<details class="ws-branches"><summary>Version history · ${s.versions.length} studies</summary>
  <p>Choose any version and edit it to start another branch. Your other versions stay here.</p>
  ${s.versions.map((v,i)=>{
   const parent=s.versions.findIndex(p=>p.id===v.parent);
   return `<button data-act="version:${v.id}" aria-pressed="${v===active()}"><img alt="" src="${v.image}">
    <span><small>${parent<0?'Original':'From V'+(parent+1)+' →'} V${i+1} · ${esc(v.kind)}</small>
    ${esc(v.label||'Untitled')}</span></button>`;
  }).join('')}</details>`;
}
function choices(action,opts,current){return opts.map(c=>btn(action+':'+c,c,'',current===c?'primary':'soft',`aria-pressed="${current===c}"`)).join('')}
function dailyContext(date){
 const sky=skyForDay(date),chart=data.sky.on?birthChart(data.sky):null;
 return {...dailySelection(data,date,chart,sky),sky,chart};
}
function portrait(profile,chart,sky,anniversary,pick,practice){
 const date=new Date((data.sky.date||'2000-'+profile.key)+'T12:00:00Z');
 const label=date.toLocaleDateString(undefined,{month:'long',day:'numeric',timeZone:'UTC'});
 const placements=chart?[['Sun',chart.sun.name],['Moon',chart.moon.name+(chart.moonOther?' or '+chart.moonOther.name:'')],['Rising',chart.rising?.name],['Mercury',chart.mercury.name],['Venus',chart.venus.name],['Mars',chart.mars.name]]:[];
 return `<section class="bd-portrait">
  <div class="meta">${anniversary?'Happy birthday':'Birthday portrait'} · ${esc(label)}</div>
  <h2>${esc(profile.title)}</h2>
  <p>${esc(profile.practice)}</p><p class="bd-bridge">Today with <em>${esc(pick.title)}</em> · ${esc(profile.question)}</p>
  ${swatches(profile.method)}
  ${practiceCard(practice,data.sky)}
  <details><summary>Explore your birthday</summary>
   <p class="hint">An original creative exercise for your month and day. Take what feels useful. Use these symbols as starting points for making art.</p>
   <dl>${[['Strength to try',profile.strength],['Watch for',profile.friction],['Visual exercise',profile.gesture],['Work together',profile.partner]].map(([title,value])=>`<dt>${title}</dt><dd>${esc(value)}</dd>`).join('')}</dl>
   <p><b>${profile.number} · ${profile.planet} · ${profile.card}</b><br>${esc(profile.symbol)}</p>
   <p class="hint">Add the digits of your birth day until one remains. Each number has a planet and a tarot image in this studio exercise.</p>
   ${data.sky.date?`<p><b>${esc(date.toLocaleDateString(undefined,{weekday:'long',timeZone:'UTC'}))} at birth</b>${chart?' · '+esc(chart.birthPhase)+' moon at the chart time':''}</p>`:''}
   ${profile.artist?`<p><b>Birthday in common · ${profile.artist[0]}</b><br>${profile.artist[2]}</p><a class="bd-link" target="_blank" rel="noreferrer" href="https://www.arts.gov/honors/jazz/${profile.artist[1]}">Meet ${profile.artist[0]} at the NEA ↗</a>`:''}
   <a class="bd-link" target="_blank" rel="noreferrer" href="${profile.onThisDay}">Who shares this birthday? ↗</a>
   <p class="hint">Opening Wikipedia shares the month and day in the link. Your birth year stays here.</p>
   ${chart?`<p>${placements.filter(([,value])=>value).map(([name,value])=>esc(name+' in '+value)).join(' · ')}</p>`:''}
   ${sky&&chart?`<p>${esc(skyRelation(sky,chart))}</p>`:''}
   <p><b>Studio direction</b><br>${esc(profile.direction)}</p>
   ${btn('birthdayStudy','Try this in Studio','studio','primary')}
   <p class="hint">Only the artwork and visual direction move to Studio. Your draft can sync and go to AI when you generate.</p>
  </details></section>`;
}
let walkController,refreshShelf=false;
function enterWalk(walk,date=localDay()){
 if(working)return notice('Wait for the current request to finish.');
 const session=s,account=data.link;
 const valid=()=>session===s&&account===data.link;
 walkController?.abort();
 walkController=new AbortController();
 openWalk({walk,signal:walkController.signal,still:comfort.motion,quiet:comfort.focus,
  editing:!!active(),atlas:atlasEnabled(data),
  onClose:()=>{
   walkController=null;
   // A date or a legacy shelf can change while we are looking at the work.
   if((route()==='today'&&date!==localDay())||(route()==='folio'&&refreshShelf))render();
  },
  journal:{
   label:new Date(date+'T12:00:00').toLocaleDateString(undefined,{month:'short',day:'numeric'}),
   read:()=>data.days[date]?.note||'',
   write:value=>{
    if(!valid())return;
    (data.days[date]??={}).note=value;
    if($('#journal')?.dataset.day===date)$('#journal').value=value;
    sync();
   },
   save:()=>valid()&&flush()
  },
  apply:text=>{
   if(!valid())throw Error('Your workspace changed. Reopen this walk.');
   addExperiment(text);
  }
 });
}
function today(){
 const date=localDay(),entry=data.days[date]||{};
 const {pick:a,profile,chart,sky,anniversary,reasons,work,practice}=dailyContext(date);
 if(location.hash==='#discover'){
  emotionView({root:main,data,start:a.i,save:flush,esc,compare:pair=>signaturePage(pair)});
  return;
 }
 main.innerHTML=`<div class="workgrid daily bd-daily"><div>
 <figure><button data-act="viewPlate" class="iw-enlarge" aria-label="View artwork full screen"><img src="${a.image}" alt="${esc(a.desc)}"><span aria-hidden="true">⤢</span></button><figcaption>${esc(a.title)} · ${a.type}</figcaption></figure>
 <div class="lm-invite">
  <button type="button" class="lm-feature lm-enter"><img src="moments/road.jpg" alt="" width="52" height="60">
   <span><small>Living Masterpieces</small>Walk with Van Gogh</span><span aria-hidden="true">↗</span></button>
  <button type="button" class="am-jump" aria-controls="art-moment">Daily Art Moment ↓</button>
 </div>
 <a class="bd-explore" href="#discover">Explore by feeling →</a>
 </div><section class="panel"><span class="meta">${new Date().toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'})}</span>
 <h1>Inner weather</h1><div class="row between wrap"><select aria-label="Theme for today" id="theme">${options(['Daily pick',...art.map(a=>a.theme)],entry.theme||'Daily pick')}</select>${btn('sky',chart?chart.sun.name+' Sun':'Add a birth chart','today','plain')}</div>
 <p class="line">${a.line}</p><label>${a.question}<textarea id="journal" data-day="${date}" maxlength="4000" placeholder="Write privately…">${esc(entry.note)}</textarea></label>
 <div class="row wrap">${promptKey(a.i,a.title)}${btn('paintday','Make from today','studio','primary')}${btn('saveDay','Save in Folio','save')}</div>
 <p class="hint">Your words stay here. Only the visual theme and image move into the studio.</p>
 <details><summary>Why this?</summary><p>${esc(reasons.join(' '))} ${a.desc}. Journal and chart data stay out of AI requests.</p></details>
 <button class="iw-reveal" aria-expanded="false" aria-controls="daily-tools">Almanac and birthday tools</button>
 <div class="iw-further" id="daily-tools"><h2>Daily practice</h2>
 <a class="al-link" href="#almanac"><span>Creative Almanac</span><span aria-hidden="true">→</span></a>
 <a class="bc-link" href="#birthday">Explore the 366-day calendar →</a>
 ${profile?portrait(profile,chart,sky,anniversary,a,practice):chart&&sky?`<p>${esc(skyRelation(sky,chart))}</p>${btn('sky','Explore birthday curation')}`:'<p class="hint">Add a birthday for a creative portrait and daily art picks, or explore without one.</p>'}
 </div>
 <div class="row wrap"><a href="#journal" class="soft">Your journal</a>${link('sky','Full sky chart')}</div></section>
 <section id="art-moment"></section>
 <section class="bd-museum"><div><span class="meta">A minute at The Met</span><h2>${esc(work.title)}</h2><p>${esc(work.artist)}</p></div>
 <div><p>${esc(work.look)}</p><a href="${work.url}" rel="noreferrer" target="_blank">View at The Met ↗</a></div></section></div>`;
 const moment=main.querySelector('#art-moment');
 const feature=main.querySelector('.lm-feature');
 feature.onclick=()=>enterWalk(nightRoad(date,data.sky?.hemisphere),date);
 if(location.hash==='#masterpieces'){
  history.replaceState(null,'','#today');header();
  feature.focus({preventScroll:true});feature.click();
 }
 const journal=main.querySelector('#journal');
 const original=journal.parentNode.firstChild;
 const question=original.textContent;
 mountMoment(moment,{date,hemisphere:data.sky?.hemisphere,study:a,onEnter:(slide,issue)=>enterWalk(artworkWalk(slide,issue),date),onReflect:prompt=>{
  original.textContent=prompt;
  if(!main.querySelector('.am-return')){
   const undo=document.createElement('button');
   undo.type='button';undo.className='am-return';undo.textContent='Return to the Inner weather question';
   undo.onclick=()=>{original.textContent=question;undo.remove();journal.focus()};
   journal.parentNode.after(undo);
  }
  journal.focus({preventScroll:true});
  journal.scrollIntoView({block:'center'});
 }});
 main.querySelector('.am-jump').onclick=()=>{
  moment.querySelector('.am-next').focus({preventScroll:true});
  moment.scrollIntoView({block:'start'});
 };
}
function folio(){
 refreshShelf=false;
 const saved=data.projects.map(p=>({p,v:p.versions.find(v=>v.id===p.active)}));
 const card=(img,title,action,detail,remove='',echo='',walk='')=>`<article><button class="card" data-act="${esc(action)}">${img?`<img src="${esc(img)}" loading="lazy" alt="">`:''}<strong>${esc(title)}</strong><span>${esc(detail)}</span></button>${img&&walk?btn(walk,'Living Masterpieces','expand','lm-folio'):''}${echo?btn(echo,'Find visual echoes','compare'):''}${remove?btn(remove,'Remove','','plain'):''}</article>`;
 const entries=Object.entries(data.days).filter(([,e])=>e.note||e.saved).sort(([a],[b])=>b.localeCompare(a));
 const artworks=saved.filter(x=>x.v),total=artworks.length+legacy.length;
 const view=location.hash==='#journal'?'journal':location.hash==='#bookmarks'?'bookmarks':'folio';
 const sections=[['folio','Artworks',total],['journal','Journal',entries.length],['bookmarks','Bookmarks',data.pins.length]];
 const empty=(title,copy,action)=>`<div class="iw-empty">
  <div class="iw-samples" aria-hidden="true">${[5,0,2].map(i=>`<img src="${art[i].image}" alt="">`).join('')}</div>
  <div><small>Studio examples</small><h2>${title}</h2><p>${copy}</p>${action}</div></div>`;
 function collection(){
  if(view==='bookmarks')return data.pins.length?gallery(data.pins.map(i=>art[i])):empty('Keep what catches your eye.','Bookmark images in the Studio library to revisit them here.',btn('start','Browse inspiration'));
  if(view==='journal')return entries.length?`<div class="shelf iw-notes">${entries.map(([date,e])=>card('',date,'entry:'+date,e.note||e.theme||'Today’s work','forget:'+date)).join('')}</div>`:empty('A place for your words.','Write a private reflection in Today. Your entries will appear here.',btn('day','Write about today','today'));
  return `${total?`<div class="shelf">${artworks.map(({p,v})=>card(v.image,p.title,'open:'+p.id,p.versions.length+' versions · '+p.day,'remove:'+p.id,'echoes:'+p.id,'walk:'+p.id)).join('')}
   ${legacy.map(p=>card(p.image,p.title,'legacy:'+p.id,p.day,'',p.image?'legacyEchoes:'+p.id:'','walkLegacy:'+p.id)).join('')}</div>`:
   empty('Your first piece starts in Studio.','Save a study to keep the artwork, its references and every revision together.',btn('start','Open Studio'))}
   ${prior?.versions?.length?btn('prior','Import earlier reference session'):''}
   ${!artworks.length&&!legacy.some(p=>p.image)?btn('walkDemo','Try Living Masterpieces with sample art','expand','lm-demo')+btn('echoDemo','Preview visual echoes with sample art','compare','plain'):''}`;
 }
 const count=sections.find(([key])=>key===view)[2];
 main.innerHTML=`<section class="archive">
  <div class="row between wrap"><h1>Folio</h1>${btn('reset','New work','plus','primary')}</div>
  <p>${data.link?.vault?'Encrypted Studio sync is on.':'Private to this browser until you enable Studio sync.'} Download pieces you want to keep elsewhere.</p>
  <div class="iw-collection-bar">
   <div class="iw-switch" role="group" aria-label="Folio collections">
    ${sections.map(([key,name,n])=>`<a href="#${key}" ${key===view?'aria-current="page"':''}>${name} <span>${n}</span></a>`).join('')}
   </div>
   ${count?`<input type="search" aria-label="Search this collection" placeholder="Search ${view==='folio'?'artworks':view}">`:''}
  </div>
  <div class="iw-collection">${collection()}</div>
  <p class="iw-found" role="status"></p>
  <button class="iw-reveal" aria-expanded="false" aria-controls="folio-tools">Map, year and moodboards</button>
  <div class="iw-related" id="folio-tools">
   <a href="#folio-map">Explore Folio map</a><a href="#folio-orbit">Open 3D orbit</a><a href="#year-in-art">Your year in art →</a>
   <a href="#canvas">Living Canvas & Ateliers →</a>${btn('boards','Moodboards','folio')}
  </div>
  <details><summary>Printing, earlier chapters and style studies</summary>
   <div class="row wrap">${btn('print','Print chapter')}${link('world','Earlier chapters')}${link('journal','Journal archive')}
   <a class="soft" href="#signature">Signature · ${data.vocabulary?.length||0} saved studies →</a><a class="soft" href="#patterns">My patterns →</a><a class="soft" href="#meaning">My visual language →</a></div>
  </details></section>`;
 const search=main.querySelector('.iw-collection-bar input');
 if(search)search.oninput=()=>{
  const terms=search.value.trim().toLowerCase().split(/\s+/);
  let n=0;
  for(const article of main.querySelectorAll('.iw-collection article')){
   const sample=art[article.dataset.study];
   const text=(sample?[sample.desc,sample.title,sample.type,sample.theme]:[...article.querySelectorAll('.card strong,.card span')].map(el=>el.textContent)).join(' ').toLowerCase();
   article.hidden=!terms.every(word=>text.includes(word));
   if(!article.hidden)n++;
  }
  main.querySelector('.iw-found').textContent=search.value.trim()?(n?n+' of '+count+' shown':'No matches. Try a different word or clear the search.'):'';
 };
}
async function detailImage({image,point}){
 const box=region(point);
 if(!box)return image;
 const im=await photo(image),canvas=document.createElement('canvas');
 const w=im.width*box.size/100,h=im.height*box.size/100;
 canvas.width=Math.max(1,Math.round(w));canvas.height=Math.max(1,Math.round(h));
 canvas.getContext('2d').drawImage(im,(box.x-box.size/2)*im.width/100,(box.y-box.size/2)*im.height/100,w,h,0,0,canvas.width,canvas.height);
 return canvas.toDataURL('image/png');
}
async function sampleReference(input,info){
 const image=await detailImage(input);
 return {image,role:info.role,details:info.name,stats:await measure(image)};
}
function signaturePage(startPair){
 const parent=active(),session=s;
 signature({root:main,data,art,readImage,startPair,personal:data.variations?.enabled!==false,
  editing:!!parent,save:()=>{lastIdea=null;sync()},commit:()=>{lastIdea=null;return flush()},
  compareImages:async(inputs,signal)=>{
   const refs=await Promise.all(inputs.map(async input=>({image:await resize(await detailImage(input),900,315000)})));
   const response=await studioRequest('/api/paint',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({action:'compare',refs}),signal});
   if(!response.ok)throw Error(limitMessage(response)||(response.status===429?'limit':'unavailable'));
   const {qualities}=await response.json();
   if(!Array.isArray(qualities)||qualities.length!==3)throw Error('unavailable');
   return qualities;
  },
  request:(text,signal)=>recommend(text,'',profileFor(data,art),!!parent,signal),
  send:async(text,inputs,info,area)=>{
   if(working)throw Error('Finish the current artwork first.');
   if(s.refs.length+inputs.length>7)throw Error('Remove references in Studio or uncheck Attach both references.');
   const refs=await Promise.all(inputs.map(r=>sampleReference(r,info)));
   if(!area.isConnected||session!==s||parent!==active()||working)return;
   const field=parent?'change':'draft';
   previousDraft={session:s,version:s.active,field,text:s[field],refs:s.refs,pending:s.pendingDetails};s.pendingDetails=[];
   s.refs=[...s.refs,...refs];s[field]=text;requestError='';sync();go('studio');$('#prompt').focus();
  }
 });
}
let lastIdea,manager,canvasObserver;
function observeBrief(){
 canvasObserver?.disconnect();
 const root=main.querySelector('.ws'),field=main.querySelector('#prompt');
 if(!root||!field||!window.IntersectionObserver)return;
 canvasObserver=new IntersectionObserver(([item])=>root.classList.toggle('ws-away',!item.isIntersecting),{rootMargin:'0px 0px -90px 0px'});
 canvasObserver.observe(field);
}
function focusButton(){
 return btn('wsFocus',comfort.focus?'Show library':'Focus','frame','plain',`aria-pressed="${comfort.focus}"`);
}
function layout(){
 const ws=main.querySelector('.ws');if(!ws)return;
 ws.classList.toggle('ws-focus',comfort.focus&&!active());
 ws.classList.toggle('iw-easel',comfort.focus&&!!active());
 const toggle=ws.querySelector('[data-act="wsFocus"]');
 toggle.setAttribute('aria-pressed',String(comfort.focus));
 toggle.lastChild.textContent=comfort.focus?'Show library':'Focus';
 const expand=ws.querySelector('.iw-expand');
 const compact=comfort.simple||comfort.focus;
 ws.classList.toggle('iw-folded',compact&&!extras);
 const tools=ws.querySelector('.blend-tools');
 if(tools){
  if(compact)expand.after(tools);
  else ws.querySelector('.actions').after(tools);
 }
 expand.hidden=!compact;
 expand.textContent=extras?'Hide extra tools':'Show extra tools';
 expand.setAttribute('aria-expanded',String(extras));
 const guide=ws.querySelector('.iw-guide');
 if(guide){
  guide.hidden=comfort.mode!=='guided';
  if(!guide.hidden)updateGuide(main,s,data.local);
 }
}
function configure(next){
 const changedFocus=next.focus!==comfort.focus;
 if(changedFocus||next.simple!==comfort.simple)extras=false;
 comfort=next;applyReading(next);
 const saved=saveComfort(next);
 if(route()==='home')render();
 else if(route()==='studio'&&active()&&next.focus&&source!=='canvas'){
  source='canvas';render();
 }else layout();
 if(!saved)notice('Comfort settings apply in this tab only. Browser storage is unavailable.');
}
function comfortPanel(){
 openComfort(comfort,next=>{
  configure(next);
  if(!document.querySelector('dialog[open]'))$('#utilities [data-act="comfort"]')?.focus({preventScroll:true});
 });
}
function addExperiment(text){
 const v=active(),field=v?'change':'draft';
 if(working)throw Error('Wait for Studio to finish.');
 const next=appendPhrase(s[field],text,!!v);
 previousDraft={session:s,version:s.active,field,text:s[field]};
 s[field]=next;lastIdea=null;requestError='';sync();go('studio');$('#prompt')?.focus();
}
let mapController,homeController,directorController,canvasController;
import {originalView} from './original.js';
function render(){
 walkController?.abort();walkController=null;
 canvasController?.abort();canvasController=null;
 directorController?.abort();directorController=null;
 homeController?.abort();homeController=null;
 mapController?.abort();
 mapController=null;
 const openMap=()=>{
  mapController=new AbortController();
  folioMap({root:main,data,legacy,art,esc,modal,dialog,orbit:location.hash==='#folio-orbit',journal:()=>data.days[localDay()]?.note||'',signal:mapController.signal}).catch(fail);
 };
 const props={root:main,data,manager,save:()=>{lastIdea=null;atlasOffset=0;return flush()}};
 const home=()=>{
  const session=s,link=data.link,date=localDay();
  homeController=new AbortController();
  homeView({...props,day:{date,...dailyContext(date)},comfort,esc,working,signal:homeController.signal,
   valid:()=>route()==='home'&&session===s&&link===data.link,
   apply:text=>{if(active())source='canvas';addExperiment(text)}});
 };
 const canvas=()=>{
  if(working){main.innerHTML='<p class="dna" role="status">Finishing the current Studio request…</p>';return}
  const controller=canvasController=new AbortController(),session=s,link=data.link,parent=active();
  const valid=()=>route()==='canvas'&&session===s&&link===data.link&&parent===active()&&!working;
  const storeWork=async(title,atelier)=>{
   if(!active()||!valid())return false;
   s.title=title||'Untitled study';s.atelier=atelier;s.day=localDay();
   data.projects=[structuredClone(s),...data.projects.filter(p=>p.id!==s.id)];
   return flush();
  };
  const finish=async()=>{
   const current=s,ok=await flush();
   if(controller.signal.aborted||current!==s||link!==data.link||route()!=='canvas')return;
   render();if(!ok)notice('Storage is full or unavailable. Keep this tab open and download your work.');
  };
  livingCanvas({...props,go,esc,request,valid,signal:controller.signal,
   dirty:()=>{lastIdea=null;sync()},attach:updateDirection,compare:compareArt,storeWork,
   pick:async target=>{if(valid()&&target!==active())selectVersion(target)},
   importWork:async image=>{
    if(!valid())return;
    if(!parent)s.intent=s.draft;
    version(image,'Import','Imported artwork','Imported');await finish();
   },
   commit:async({src,image,area,preserved,settings,colors,label,demo,draft})=>{
    if(!valid())return;
    const words=parent?s.change:s.draft;
    if(!parent){
     s.intent=words;
     version(src,'Import',demo?'Ivory Horse':'Reference study',demo?'Studio collection':'Reference');
    }
    const prior=active();rememberBranch(s);
    const originalDraft=s.branchDrafts[prior.id];
    if(settings.frame!=='original')s.aspect=settings.frame;
    version(image,'edit',label,draft?'Local · Neural surface':'Local · Living Canvas',{canvasColors:colors,canvasLabel:label,
     ...(draft?{draftRecipe:draft}:{}),treatment:settings,requestedChange:words,prompt:(draft?'Local draft · ':'Local treatment · ')+label,...(area?{area,preserved}:{})});
    s.branchDrafts[prior.id]=originalDraft;
    if(prior.canvasSettings)delete prior.canvasSettings;
    s.change=parent?words:'';await finish();
   },
   openWork:async({p,v})=>{
    if(!valid())return;
    if(p.id===s.id&&s.versions.some(item=>item.id===v.id)){
     selectVersion(s.versions.find(item=>item.id===v.id));return;
    }
    if((active()||s.draft||s.refs.length||s.direction||s.keep)&&!confirm('Open this project? Save changes to your current project in Folio first if you want to keep them.'))return;
    s=structuredClone(p);source='canvas';previousDraft=null;lastIdea=null;requestError='';peer=null;comparing=false;
    if(s.active!==v.id)selectVersion(s.versions.find(item=>item.id===v.id));
    else await finish();
   }
  });
 };
 const director=()=>{
  const session=s,link=data.link,parent=active(),field=parent?'change':'draft',date=localDay();
  if(working){main.innerHTML='<p class="dna" role="status">Finishing the current Studio request…</p>';return}
  const controller=directorController=new AbortController();
  const valid=()=>route()==='director'&&session===s&&link===data.link&&parent===active()&&!working;
  const setDirection=next=>{
   if(!valid())throw Error('Canvas changed. Reopen Art Director.');
   s.keep=next.keep;s.direction=next.direction;s.source='Artist direction';
   lastIdea=null;requestError='';
   if(parent)source='canvas';
  };
  directorView({...props,esc,signal:directorController.signal,day:{date,...dailyContext(date)},valid,request,
   apply:async(next,choices)=>{
    const undo={session,version:s.active,field,text:s[field],keep:s.keep,pending:s.pendingDetails,
     directed:true,direction:s.direction,source:s.source,area:parent?.area};
    setDirection(next);previousDraft=undo;
    if(parent){if(next.area)parent.area=next.area;else delete parent.area}
    s[field]=next.words;
    s.pendingDetails=[...new Set([...(s.pendingDetails||[]),...choices])].filter(x=>x.length<=100&&(s.direction.includes(x)||s[field].includes(x))).slice(0,8);
    await flush();
    if(valid()&&!controller.signal.aborted){go('studio');$('#prompt')?.focus()}
   },
   commit:async(preview,next)=>{
    setDirection(next);
    version(preview.image,'edit',preview.label,'On device · selective adjustment',
     {area:preview.area,preserved:preview.preserved,prompt:preview.label+' · locally adjusted pixels'});
    s.change=next.words;s.pendingDetails=[];
    const updated=s,saved=await flush();
    if(route()!=='director'||updated!==s||link!==data.link||controller.signal.aborted)return;
    go('studio');if(saved)notice('New version saved. The original is still in version history.');
   }
  });
 };
 const original=()=>{
  if(working){main.innerHTML='<p role="status">Finishing the current Studio request…</p>';return}
  const controller=canvasController=new AbortController(),session=s,link=data.link;
  const valid=()=>!controller.signal.aborted&&route()==='original'&&session===s&&link===data.link&&!working;
  originalView({root:main,signal:controller.signal,valid,recipe:guidance(activeStandard(data)),open:({image,job,keep,amount,imported,cleaned,area})=>{
   if(!valid())return;
   if(!active()&&!canDraft()){
    notice('Your Studio has an unfinished brief. Download this PNG to keep both.');return;
   }
   if(active()){
    if(!confirm('Save the current work to your Folio and open this image as a separate study?'))return;
    data.projects=[structuredClone(s),...data.projects.filter(p=>p.id!==s.id)];
   }
   reset();s.intent=job.prompt;s.aspect=job.shape;s.keep=keep;
   const model=(imported?'Imported PNG':'Local · SD 1.5')+(amount?' · Color proof '+amount+'%':'')+(cleaned?' · Speckle reduction':'');
   version(image,imported?'Study':'generate',job.prompt,model,{prompt:job.prompt,...(area?{area}:{}),...(imported?{}:{seed:job.seed})});
   go('canvas');
  }});
 };
 const canDraft=()=>!active()&&!working&&!s.draft&&!s.refs.length&&!s.direction&&!s.keep;
 const openVisual=()=>visualView({...props,canDraft,go:draft=>{
  if(!draft||!canDraft())return go('atlas');
  previousDraft={session:s,version:s.active,field:'draft',text:s.draft};
  s.draft=draft;requestError='';sync();go('studio');
  $('#prompt')?.focus();
 }});
 const meaning=()=>languageView({...props,apply:addExperiment});
 const birthday=()=>calendarView({...props,apply:addExperiment,go});
 const almanac=()=>almanacView({...props,esc,apply:addExperiment,sync});
 const year=()=>yearView({...props,esc,sync});
 header();({home,director,canvas,original,calibration:()=>working?main.innerHTML='<p class="dna">Finishing your Studio request…</p>':calibrationView({...props,go,esc}),'folio-map':openMap,studio,almanac,year,birthday,meaning,start:openVisual,validation:()=>validationView(props),evolution:()=>evolutionView(props),model:()=>imageModelView(props),account:()=>accountView(props),train:()=>trainerView(props),atlas:()=>atlasView(props),signature:signaturePage,today,folio}[route()])();
 layout();observeBrief();
 const bar=main.querySelector('.iw-ghost'),field=$('#prompt');
 if(!bar||!field)return;
 const v=active(),standard=activeStandard(data),key=s.id+':'+s.active+':'+(standard?.id||'');
 const initial=lastIdea?.key===key?lastIdea.text:scopedCue(data)||(standard?evidence(data,standard).idea:'');
 ghost(field,bar,async signal=>{
  const ideas=await recommend((v?.label||s.intent||'An original artwork inspired by my visual preferences').slice(0,1650),'',profileFor(data,art),!!v,signal);
  if(!signal.aborted&&field.isConnected)lastIdea={key,text:ideas[0]};
  return ideas;
 },initial);
 if(!standard&&!scopedCue(data)&&!['#comfort','#membership'].includes(location.hash)&&!comfort.focus&&data.creditAuto&&!field.value&&lastIdea?.key!==key){
  lastIdea={key,text:''};bar.querySelectorAll('button')[1].click();
 }
}
function companion(fromHome=false){
 if(working||document.querySelector('.cp-dialog[open]'))return;
 const session=s,v=active(),field=v?'change':'draft',atlas=data.atlas;
 const link=data.link;
 const valid=()=>s===session&&active()===v&&data.atlas===atlas&&data.link===link&&!working;
 const input=fromHome?main.querySelector('#ih-input'):null;
 const startingIdea=input?(input.value.trim()||input.placeholder):'';
 const onLeave=()=>{
  const button=$('.cp-open');
  if(!button)return;
  const resumed=thread.current(s,active(),data.link);
  button.dataset.continued=String(resumed);
  button.title=resumed?'Resume Creative Companion':'Creative Companion';
  button.setAttribute('aria-label',resumed?'Resume Creative Companion':'Open Creative Companion');
  button.querySelector('span').textContent=resumed?'Resume chat':'Companion';
 };
 openCompanion({data,session,version:v,valid,esc,thread,onLeave,startingIdea,locationInfo:destination(location.hash.slice(1)),
  remember:async quality=>{
   if(!valid())return false;
   const before=data.elements;
   data.elements=learn(before,[quality]);lastIdea=null;
   const ok=await flush();
   if(!ok)data.elements=before;
   return ok;
  },
  apply:(text,keep,replace)=>{
   if(!valid())throw Error('Your canvas changed. Reopen your companion.');
   const updated=replace?text:appendPhrase(s[field],text,!!v);
   if(['model','evolution','validation','calibration','canvas','director'].includes(route())&&!confirm('Open Studio? Temporary images and unsaved choices on this page will clear.'))return false;
   previousDraft={session,version:s.active,field,text:s[field],keep:s.keep,pending:s.pendingDetails};
   if(replace)s.pendingDetails=[];
   s[field]=updated;s.keep=keep;lastIdea=null;requestError='';
   if(v)source='canvas';
   sync();go('studio');requestAnimationFrame(()=>$('#prompt')?.focus());return true;
  }
 });
}
function controls(){
 modal('Art direction',`<div class="fields">${s.refs.map((r,i)=>`<div class="row"><img width="50" height="50" alt="Reference ${i+1}" src="${r.image}"><select data-role="${i}" aria-label="Reference ${i+1} role">${options(roles,r.role)}</select>${dots(r.stats.palette)}${ib('drop:'+i,'Remove reference '+(i+1),'close')}</div>`).join('')}
 <div class="row wrap">${s.refs.length<7?btn('upload','References','plus'):''}${s.refs.length?btn('analyze','Analyze with AI','image'):''}${s.refs.length?btn('board','Save board','save'):''}</div>
 ${s.refs.length?`<p class="hint">${esc(s.source||'Measured on device')}. Analyze uses 1 credit and sends the references and roles to AI for a closer reading.</p>`:''}
 <a class="adr-open" href="#director">Art Director · Study references and protect details →</a>
 ${label('direction','Visual language','Light, color, surface, movement…',3200)}
 ${label('keep','What should stay?','Identity, palette, marks…',800)}
 <div class="row wrap"><label>Format<select data-field="aspect">${options(['square','portrait','landscape'],s.aspect)}</select></label>
 <label>Medium<select data-field="medium">${options(['Automatic','Oil painting','Photography','Paper collage','Woodblock print','Watercolor','Ink drawing'],s.medium)}</select></label></div>
 <p class="hint">AI uses the art brief and selected images. Your journal and chart are excluded.</p>
 <div class="row between">${btn('brief','View brief')}${btn('close','Done','done','primary')}</div></div>`);
}
function reset(){
 source='explore';extras=false;previousDraft=null;
 s=blank();comparing=false;peer=null;requestError='';sync();
}
function updateDirection(){
 const old=s.base||'';const fresh=reading(s.refs);
 if(!s.direction||s.direction===old){s.direction=fresh;s.source='Measured on device'}
 else if(old!==fresh)s.source='Custom direction · review after changing references';
 s.base=fresh;sync();
}
async function reference(image,i,role='visual language'){
 if(s.refs.length>=7)throw Error('Seven references are attached. Remove one in Art direction first.');
 if(i!=null&&selected().includes(i))return;
 const session=s;
 const item={image,role,art:i,stats:await measure(image)};
 if(s!==session||working)return;
 if(i!=null)s.refs=mergeReferences(s.refs,[item]);
 else if(s.refs.length<7)s.refs.push(item);
 else throw Error('Seven references are already attached.');
 updateDirection();
}
function studyTitle(name){
 const phrase=name.split(/[.!?,;\n]/)[0].trim().replace(/^(?:please )?(?:create|make|paint|draw|generate|show me)\s+(?:(?:an?|the)\s+)?(?:new |original )?/i,'');
 const subject=phrase.split(/\s+(?:turning|standing|looking|running|against|using|under|beside|wearing|with|while|in front of)\s+/i)[0];
 return subject.length>0&&subject.length<=58?subject[0].toUpperCase()+subject.slice(1):'Untitled study';
}
function version(image,kind,name,model,extra={}){
 if(s.active&&s.branchDrafts)delete s.branchDrafts[s.active];
 source='canvas';extras=false;
 previousDraft=null;
 if(s.look&&active()&&!active().look)active().look=s.look;
 s.look='';
 s=addVersion(s,{id:id(),image,kind,label:name,model});
 Object.assign(active(),{...(activeStandard(data)?{standard:s.standard}:{}),brief:s.direction,source:s.source,medium:s.medium,aspect:s.aspect,keep:s.keep,original:s.intent,refs:s.refs.map(r=>({...r})),...extra});
 s.change='';if(!s.title)s.title=studyTitle(name);comparing=false;peer=null;requestError='';sync();
}
function request(action){
 const recipe=action==='analyze'?'':guidance(activeStandard(data));
 return {action,...(recipe?{recipe}:{}),...(action==='edit'&&active()?.area?{area:checkedArea(active().area)}:{}),...(action!=='analyze'&&atlasDirection(data,art)?{atlas:atlasDirection(data,art)}:{}),aspect:s.aspect,direction:s.direction,keep:s.keep,change:s.change,
 intent:active()?s.intent:s.draft,taste:[scopedCue(data),s.medium!=='Automatic'?s.medium:'',data.defaults,profileFor(data,art).elements].filter(Boolean).join('. '),
 refs:s.refs.map(({role,image,details})=>({role,image,details}))};
}
async function make(analyze=false,paid=null){
 if(working)return;
 const parent=active(),words=(parent?s.change:s.draft).trim();
 if(!analyze&&parent?.area&&checkBrief({words,keep:s.keep,refs:s.refs,area:parent.area,frame:'original'}).some(x=>x.startsWith('Reframing'))){notice('Review protected areas in Living Canvas before changing the frame.');return}
 if(!analyze&&words.length<3){$('#prompt').focus();notice('Add a few words about your idea.');return}
 if(!analyze&&parent&&!previousDraft?.refs&&draftEdit(words).mode==='crop')return crop(true);
 if(!analyze&&data.local&&!parent)return local();
 const adapter=!analyze&&!parent&&!s.refs.length&&activeAdapter(data.atlas);
 const tint=!analyze&&!parent&&data.atlas?.usePigment&&data.atlas.pigment;
 const strength=amount(data.atlas);
 if(paid&&(!adapter||adapter.id!==paid.id||strength!==paid.strength))throw Error('Your model changed. Review the new settings.');
 if(adapter&&!paid){
  modal('Generate with personal FLUX',`<p>Your prompt, active art direction, enabled visual preferences and LoRA link go to fal. One image at ${strength}% strength costs about $0.04 at current rates. fal bills your account.</p>
   ${priceLink}${keyField}<p>Your key is used for this request only.</p><button class="primary" id="im-pay">Generate one paid image</button>`);
  const field=dialog.querySelector('.fal-key');
  dialog.addEventListener('close',()=>field.value='',{once:true});
  dialog.querySelector('#im-pay').onclick=()=>{
   const key=field.value.trim();field.value='';
   make(false,{id:adapter.id,strength,key}).catch(fail);
  };
  return;
 }
 const action=analyze?'analyze':parent?'edit':'generate',body=request(action);
 if(dialog.open)dialog.close();requestError='';working=analyze?'Reading…':parent?'Editing…':'Creating…';render();
 try{
  body.refs=await Promise.all(body.refs.map(async r=>({...r,image:await resize(r.image,900,315000)})));
  if(parent)body.parent=await resize(parent.image,1536,1300000);
  if(body.area)body.aspect='auto';
  let result;
  if(adapter){
   result=await fal(paid.key,{action:'generate',path:adapter.path,prompt:buildPrompt(body),strength,aspect:s.aspect,paid:true});
  }else{
  const response=await studioRequest('/api/paint',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(112000)});
  if(!response.ok)throw Error(limitMessage(response)||({402:'The provider has no image credit.',413:'These images are too large together.',429:'The hourly studio limit was reached. Try later.',422:'The provider could not use that request. Try different wording or a different image.'})[response.status]||'The image service is unavailable. Your work is still here.');
  result=await response.json();
  }
  if(analyze){
   if(!result.direction)throw Error('No reading returned. The local reading is still available.');
   s.direction=result.direction.slice(0,3200).replace(/\s+([2-5]\) )/g,'\n$1');s.source='Read by '+result.model;sync();
  }else{
   const edited=await photo(result.image);
   let locked;
   if(parent&&body.area){
    if(active()!==parent)throw Error('Your canvas changed. No version was replaced.');
    locked=await restorePixels(await photo(parent.image),edited,body.area);
    result.image=locked.image;
   }
   if(!parent)s.intent=words;
   if(tint){
    result.image=await applyPigment(result.image,tint,strength);
    result.model+=' · color model';
   }
   version(result.image,action,words,result.model,{...(locked?{area:body.area,preserved:locked.preserved}:{}),prompt:buildPrompt(body),reviewDetails:s.pendingDetails||[],
    ...((adapter||tint)?{modelStrength:strength}:{})});
   s.pendingDetails=[];await flush();
  }
 }catch(e){requestError=e.name==='TimeoutError'?'Timed out. The provider may still finish. No automatic retry was sent.':e.name==='TypeError'?'Connection interrupted. Your work is still here.':e.message}
 finally{working=false;render();if(analyze&&!requestError)controls();else if(!requestError)window.scrollTo(0,0);else if(route()!=='studio')notice(requestError)}
}
async function local(){
 const colors=s.refs.length?palette(s.refs):active()?(await measure(active().image)).palette:(await measure(dailyContext(localDay()).pick.image)).palette;
 const accents=atlasEnabled(data)?activeCues(data,art).filter(c=>c.lane===2).map(c=>c.key):[];
 if(atlasEnabled(data))accents.push(...(visualChoices(data.atlas.visual).find(c=>c.colors)?.colors||[]));
 inputs=studies((active()?s.change:s.draft)||localDay(),[...new Set([...accents,...colors])],s.mark);
 if(!active()&&data.atlas?.usePigment&&data.atlas.pigment){
  for(const [i,img] of inputs.entries())inputs[i]=await applyPigment(img,data.atlas.pigment,amount(data.atlas));
 }
 modal('Local studies',`<p>Four abstract compositions from your palette and phrase. Made on this device.</p>${dots(colors)}
 <div class="row">${choices('mark',['wash','grain','line'],s.mark)}</div>
 <div class="choices">${inputs.map((img,i)=>`<button data-act="study:${i}"><img src="${img}" alt="Study ${i+1}"></button>`).join('')}</div>`);
}
async function crop(closeup=false){
 if(active()?.area&&!confirm('Reframing creates a new crop without area locks. The original version and its protected areas will remain available. Continue?'))return;
 frameImage=await photo(active().image);
 const position=closeup&&/left/i.test(s.change)?20:closeup&&/right/i.test(s.change)?80:50;
 modal('Reframe',`<canvas id="frame" aria-label="Crop preview"></canvas><p class="hint">Drag the image to position it. This saves a new crop without repainting.</p>
 ${[['Zoom',closeup?1.65:1.2,1,3,.01],['Horizontal',position,0,100,1],['Vertical',closeup?35:50,0,100,1]].map(([name,value,min,max,step])=>`<label class="range">${name}<input aria-label="${name}" type="range" min="${min}" max="${max}" step="${step}" value="${value}"></label>`).join('')}
 <div class="row between">${btn('close','Cancel')}${btn('applycrop','Keep crop','done','primary')}</div>`);
 redraw();
 const c=$('#frame'),[z,x,y]=sliders();
 c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);pan=[e.clientX,e.clientY,+x.value,+y.value]};
 c.onlostpointercapture=()=>pan=null;
 c.onpointermove=e=>{if(!pan||+z.value<=1)return;
 x.value=pan[2]-(e.clientX-pan[0])*100/(c.clientWidth*(z.value-1));
 y.value=pan[3]-(e.clientY-pan[1])*100/(c.clientHeight*(z.value-1));redraw()};
}
const sliders=()=>[...dialog.querySelectorAll('[type=range]')];
function redraw(){frame($('#frame'),frameImage,...sliders().map(i=>+i.value))}
function selectVersion(v){
 if(!v||active()===v)return;
 rememberBranch(s);source='canvas';
 if(s.look&&active()&&!active().look)active().look=s.look;
 s.look=v.look||'';
 previousDraft=null;
 requestError='';s.source=v.source||'Saved direction';s.aspect=v.aspect||s.aspect;s.medium=v.medium||s.medium;s.active=v.id;s.pendingDetails=[];s.change='';s.direction=v.brief??s.direction;s.keep=v.keep??s.keep;s.intent=v.original??s.intent;
 if(v.refs)s.refs=v.refs.map(r=>({...r}));restoreBranch(s);s.base=reading(s.refs);peer=null;sync();render();
}
function boardList(){
 modal('Moodboards',`<p>Keep up to seven references and their roles together, ready for another piece.</p><div class="fields">${data.boards.map((b,i)=>`<div class="row between"><button class="board" data-act="useboard:${i}"><span class="thumbs">${b.refs.slice(0,3).map(r=>`<img alt="" src="${r.image}">`).join('')}</span>${esc(b.title)}</button>${btn('unboard:'+i,'Delete','','plain')}</div>`).join('')}
 ${s.refs.length?btn('board','Save current references','save','primary'):btn('upload','Add references','plus','primary')}</div>`);
}
function namePrompt(title,initial,act){
 modal(title,`<label>Name<input id="name" value="${esc(initial)}" maxlength="95" autofocus></label><div class="row between">${btn('close','Cancel')}${btn(act,'Save','done','primary')}</div>`);
}
function settings(){
 modal('Preferences',`<button class="soft" data-act="comfort">Studio comfort &amp; accessibility →</button><label>Default creation mode<select id="mode"><option>AI image</option><option ${data.local?'selected':''}>Local abstract studies</option></select></label>
 <p class="hint">Create and Apply edit send the visual brief and attached images to the model through Vercel. Local studies and reframing run here. Optional Studio sync backs up the results.</p>
 <label>Recurring art direction<textarea id="taste" maxlength="400" placeholder="Soft grain, cobalt, afternoon light…">${esc(data.defaults)}</textarea></label>
 <details><summary>Learned details (${data.elements?.length||0})</summary>
 <p class="hint">Used in suggestions and artwork when taste is enabled. Select a detail to forget it.</p>
 <div class="row wrap">${(data.elements||[]).map((e,i)=>btn('removeDetail:'+i,e.label+' ×')).join('')}</div></details>
 <p>Pick the images you’d like to see more often in Today.</p>
 <div class="picks">${[0,1,5,8,6,10].map(i=>`<button data-act="taste:${i}" aria-pressed="${data.taste.includes(art[i].type)}"><img src="${art[i].image}" alt="">${art[i].type}</button>`).join('')}</div><div class="row between">${btn('sky','Birth chart','today')}${btn('close','Done','done','primary')}</div>`);
}
function skySettings(){
 const c=data.sky.on?birthChart(data.sky):null;
 modal('Birth chart',`<p>Optional and saved in this browser. With no time, we use noon. With no city, the time is UTC. You can remove this information here.</p>
 ${data.sky.monthDay?'<p>Month and day saved. Enter a full date only if you want a chart.</p>':''}
 <label>Birth date<input id="date" type="date" value="${esc(data.sky.date)}" max="${localDay()}" min="1900-01-01" ${data.sky.monthDay?'':'required'}></label>
 <label>Birth time (optional)<input type="time" id="time" value="${esc(data.sky.time)}"></label>
 <label>City (optional)<select id="place"><option value="">UTC</option>${Object.entries(PLACES).map(([k,p])=>`<option value="${k}" ${data.sky.place===k?'selected':''}>${p[0]}</option>`).join('')}</select></label>
 ${c?`<p>Sun in ${c.sun.name} · Moon in ${c.moon.name}${c.moonOther?' or '+c.moonOther.name:''}${c.rising?' · '+c.rising.name+' rising':''}</p>`:''}
 ${seasonControl(data.sky)}
 <div id="bc-leap-wrap" ${(data.sky.date?.slice(5)||data.sky.monthDay)==='02-29'?'':'hidden'}>${leapControl(data.sky)}</div>
 <label class="bd-check"><input id="bd-discovery"  type="checkbox" ${!data.sky.on||data.sky.discovery?'checked':''}> Use my birthday for a creative portrait and daily art picks</label>
 <p class="hint">The chart stays available if you turn curation off. Birth details, feelings and journal entries stay out of AI requests.</p>
 <div class="row between">${data.sky.on?btn('unsign','Remove data'):''}${btn('sign','Use in Today','today','primary')}</div>`);
 $('#date').oninput=e=>$('#bc-leap-wrap').hidden=(e.target.value.slice(5)||data.sky.monthDay)!=='02-29';
}
async function output(share){
 const image=active().image,blob=await (await fetch(image)).blob(),type=blob.type,filename='innerworld.'+type.split('/')[1];
 const files=[new File([blob],filename,{type})];
 if(share&&navigator.canShare?.({files})){await navigator.share({files});return}
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
 if(share)notice('Downloaded the image only, ready to share.');
}
function chapter(){
 if(!data.projects.length){notice('Save some work to make a chapter.');return}
 modal('Print a chapter',`<label>Chapter title<input id="name" maxlength="120" value="My inner world"></label><label>Introduction<textarea id="words" maxlength="1500"></textarea></label>
 ${data.projects.map((p,i)=>`<label class="row"><input type="checkbox" value="${i}" checked>${esc(p.title)}</label>`).join('')}${btn('book','Print selected work','','primary')}`);
}
function confirmDiscard(next){
 const saved=data.projects.find(p=>p.id===s.id);
 if(saved&&JSON.stringify(saved)===JSON.stringify(s))return false;
 if(!s.versions.length&&!s.refs.length&&!s.draft&&!s.direction&&!s.reflection)return false;
 modal('Leave this canvas?',`<p>Saved copies stay in Folio. Unsaved changes will be lost.</p><div class="row wrap">${active()?btn('keep','Save to Folio','save','primary'):btn('close','Cancel')}${btn('replace:'+next,'Continue without saving')}</div>`);
 return true;
}
async function act(command,force=false){
 const [op,key]=command.split(':'),a=art[+key],v=active(),day=localDay();
 if(working&&!['close','comfort','skip'].includes(op)){notice('Wait for the current request to finish.');return}
 if(op==='replace')return act(command.slice(8),true);
 if(['reset','open','paintday','birthdayStudy','edit','prior'].includes(op)&&!force&&confirmDiscard(command))return;
 if(op==='import'&&active()&&!force&&confirmDiscard(command))return;
 switch(op){
 case 'skip':{
  const target=$('#prompt')||main;target.focus();target.scrollIntoView({block:'center'});return;
 }
 case 'membership':if(dialog.open)dialog.close();return membershipView();
 case 'comfort':return comfortPanel();
 case 'extras':extras=!extras;layout();return;
 case 'guide':
  if(key==='visual')return go('start');
  if(key==='write')return $('#prompt').focus();
  if(key==='ready')return $('.ws [data-act="make"]').focus();
  if(key==='brief')return act('brief');
  controls();
  dialog.querySelector(key==='protect'?'[data-field="keep"]':'[data-role]')?.focus();return;
 case 'wsPanel':{
  if(!Object.hasOwn(sources,key)||key==='canvas'&&!active())return;
  const changeLayout=source==='canvas'||key==='canvas'||comfort.focus;
  if(comfort.focus)configure({...comfort,focus:false});
  source=key;
  if(changeLayout)render();
  else{
   for(const el of main.querySelectorAll('.ws-tab'))el.setAttribute('aria-pressed',String(el.dataset.act==='wsPanel:'+source));
   library();
  }
  const tab=main.querySelector('.ws-tab[aria-pressed=true]');
  tab.focus({preventScroll:true});tab.scrollIntoView({block:'nearest',inline:'nearest'});
  return;
 }
 case 'wsFocus':
  configure({...comfort,focus:!comfort.focus});
  $('.ws-heading button').focus();return;
 case 'wsJump':$('#prompt').focus({preventScroll:true});$('#prompt').scrollIntoView({block:'center'});return;
 case 'wsPhrase':{
  const phrase=inspiration(data,workspaceDay,feeling)[+key]?.phrase;
  if(!phrase)return;
  const field=v?'change':'draft',text=appendPhrase(s[field],phrase,!!v);
  previousDraft={session:s,version:s.active,field,text:s[field]};
  s[field]=text;sync();render();$('#prompt').focus();return;
 }
 case 'wsRemove':{
  s.refs.splice(+key,1);updateDirection();render();notice('Reference detached.');return;
 }
 case 'wsBorrow':case 'wsPiece':case 'wsBoard':{
  const session=s;
  let incoming;
  if(op==='wsBorrow'){
   const image=projectImage(data.projects[+key]);if(!image)return;
   incoming=[{image,role:'visual language',stats:await measure(image)}];
  }else{
   const board=data.boards[+key];if(!board)return;
   incoming=op==='wsPiece'?[board.refs[+command.split(':')[2]]]:board.refs;
  }
  if(session!==s||working||route()!=='studio')return;
  const refs=mergeReferences(s.refs,incoming),added=refs.length-s.refs.length;
  if(!added){notice('Already attached.');return}
  s.refs=refs;updateDirection();render();notice(added===1?'Reference attached.':added+' references attached.');return;
 }
 case 'close':dialog.close();return;
 case 'reset':reset();go('studio');return;
 case 'start':go('studio');return;
 case 'directory':return directory(modal,esc);
 case 'jumpLibrary':{
  const current=$('.ws-tab[aria-pressed=true]');
  current?.focus({preventScroll:true});current?.scrollIntoView({block:'start'});return}
 case 'walkDemo':return enterWalk(nightRoad(day,data.sky?.hemisphere));
 case 'walk':case 'walkLegacy':{
  const old=op==='walkLegacy';
  const project=(old?legacy:data.projects).find(p=>String(p.id)===key);
  const image=old?project?.image:project?.versions.find(item=>item.id===project.active)?.image;
  if(!image)return notice('This artwork is unavailable.');
  return enterWalk({src:image,title:project.title||'Untitled study',credit:'Private Folio · On device',
   alt:project.title||'Your saved artwork',question:'Which detail would you carry into a new work?',
   direction:'Build the composition around one small detail. Repeat its color once at the opposite edge, leaving a wide interval of quiet space.'});
 }
 case 'viewPlate':{
  const image=main.querySelector('.iw-enlarge img');
  if(!image)return;
  const caption=main.querySelector('.ih-plate h2,.daily figcaption').textContent;
  return inspectArt({modal,dialog,esc},caption,image.src,image.alt)}
 case 'companion':return companion(key==='idea');
 case 'day':go('today');return;
 case 'rememberDetail':{
  const choice=v.reviewDetails.splice(+key,1)[0];if(choice)data.elements=learn(data.elements,[choice]);lastIdea=null;break}
 case 'dismissDetails':v.reviewDetails=[];break;
 case 'wsMix':{
  const choices=[...dialog.querySelectorAll('[name="ws-choice"]:checked')].map(t=>s[key][+t.value]);
  if(choices.length<2||choices.length>3)return;
  dialog.close();return compareArt(choices);
 }
 case 'blend':return compareArt();
 case 'make':return make();
 case 'prompt':return inspectPrompt(a);
 case 'undoPrompt':
  if(previousDraft?.session!==s||previousDraft.version!==s.active)return;
  if(previousDraft.directed){
   s.direction=previousDraft.direction;s.source=previousDraft.source;
   if(v){if(previousDraft.area)v.area=previousDraft.area;else delete v.area}
  }
  if('keep' in previousDraft){s.keep=previousDraft.keep;s.pendingDetails=previousDraft.pending||[]}
  if(previousDraft.refs){s.refs=previousDraft.refs;s.pendingDetails=previousDraft.pending||[];}
  s[previousDraft.field]=previousDraft.text;previousDraft=null;sync();render();$('#prompt').focus();return;
 case 'removeDetail':data.elements.splice(+key,1);lastIdea=null;sync();settings();return;
 case 'settings':return settings();
 case 'profile':return modal('Your space',`<p>${data.projects.length} saved works · ${data.boards.length} moodboards</p><p>${data.link?.vault?'Encrypted Studio sync is on.':'Artwork stays here until you enable Studio sync.'} Sharing sends only the selected image.</p><button class="soft" data-act="membership">Membership &amp; credits</button><a class="soft" href="#account">Artist account &amp; sync</a><div class="fields">${btn('archive','Open Folio','folio')}${btn('settings','Preferences','prefs')}${btn('sky','Birth chart','today')}${link('world','Earlier artwork & backups')}${link('explore','Museum collection')}</div>`);
 case 'archive':go('folio');return;
 case 'controls':case 'direction':return controls();
 case 'brief':return modal('Visual brief',`<textarea id="brief" readonly>${esc(buildPrompt(request(v?'edit':'generate')))}</textarea><p class="hint">Copy this for Midjourney. Attach your images separately, then import a result to continue here.</p><div class="row">${btn('copy','Copy brief','','primary')}${btn('import','Import result','image')}</div>`);
 case 'copy':$('#brief').select();try{await navigator.clipboard.writeText($('#brief').value);dialog.close();notice('Brief copied.')}catch{ $('#brief').select() }return;
 case 'tools':return modal('Studio tools',`<div class="fields">${btn('direction','Art direction','prefs')}${btn('boards','Moodboards','folio')}${btn('local','Paint four local studies','studio')}${btn('brief','Midjourney brief','edit')}${btn('import','Import artwork','image')}${btn('settings','Preferences','prefs')}</div>`);
 case 'upload':if(s.refs.length===7)return controls();$('#upload').click();return;
 case 'import':$('#import').click();return;
 case 'drop':s.refs.splice(+key,1);updateDirection();render();controls();return;
 case 'analyze':return make(true);
 case 'local':return local();
 case 'mark':s.mark=key;return local();
 case 'study':{
  const parent=s.active;
  s.intent=s.draft||s.intent||'Abstract study';
  version(inputs[+key],'Local study',s.intent,'On device · '+s.mark,{parent});go('studio');return}
 case 'look':return modal(a.title,`<img class="feature" alt="${esc(a.desc)}" src="${a.image}"><p>${a.desc}</p><div class="row wrap">${promptKey(key,a.title)}${btn('ref:'+key,selected().includes(+key)?'View references':'Use as reference','plus','primary')}${btn('edit:'+key,'Edit image','frame')}${ib('pin:'+key,'Toggle bookmark','save',data.pins.includes(+key)?'marked':'')}</div>`);
 case 'edit':reset();s.intent=a.desc;version(await resize(a.image),'Study',a.title,'Studio collection');go('studio');return;
 case 'ref':if(selected().includes(+key))return controls();
 await reference(a.image,+key);
 if(route()==='studio'){dialog.close();render()}else go('studio');
 notice('Reference added. Choose its role in the brief.');return;
 case 'pin':data.pins=data.pins.includes(+key)?data.pins.filter(i=>i!==+key):[+key,...data.pins];if(dialog.open)act('look:'+key);break;
 case 'pins':showPins=!showPins;break;
 case 'clear':showPins=false;filter='All';search='';break;
 case 'shuffle':if(atlasDirection(data,art))atlasOffset+=5;else order=order.slice(5).concat(order.slice(0,5));break;
 case 'taste':data.taste=data.taste.includes(a.type)?data.taste.filter(x=>x!==a.type):[...data.taste,a.type];settings();break;
 case 'boards':return boardList();
 case 'board':return namePrompt('Name this board','Untitled board','saveboard');
 case 'saveboard':data.boards.unshift({title:$('#name').value.trim()||'Untitled board',refs:structuredClone(s.refs),direction:s.direction});boardList();break;
 case 'useboard':{
  const board=data.boards[+key];
  s.refs=structuredClone(board.refs);s.direction=board.direction;s.base=reading(s.refs);s.source='Saved board';sync();go('studio');return}
 case 'unboard':return modal('Delete board?',btn('delboard:'+key,'Delete board','','primary'));
 case 'delboard':data.boards.splice(+key,1);boardList();break;
 case 'crop':return crop();
 case 'applycrop':{
  const [z,x,y]=sliders().map(n=>+n.value);
  version($('#frame').toDataURL('image/png'),'crop',s.change||'Reframed ×'+z,'Original pixels',{crop:{z,x,y}});dialog.close();break}
 case 'compare':comparing=!comparing;break;
 case 'version':selectVersion(s.versions.find(v=>v.id===key));return;
 case 'full':{
  const work=s.versions.find(v=>v.id===key);
  if(work)return inspectArt({modal,dialog,esc},s.title||'Artwork',work.image,work.label||'Studio artwork');
  return}
 case 'echoDemo':
  return showEchoes({work:art[0],earlier:art.slice(1),modal,dialog,esc});
 case 'echoes':case 'legacyEchoes':{
  let work,earlier;
  if(op==='legacyEchoes'){
   work=legacy.find(p=>String(p.id)===key);
   if(!work)return;
   earlier=legacy.filter(p=>p.image&&p.day&&p.day<work.day).sort((a,b)=>b.day.localeCompare(a.day));
  }else{
   const project=data.projects.find(p=>p.id===key);
   if(!project)return;
   work={title:project.title,day:project.day,image:projectImage(project)};
   earlier=earlierWorks(data.projects,key);
  }
  return showEchoes({work,earlier,modal,dialog,esc,journal:()=>data.days[localDay()]?.note||''});
 }
 case 'keep':return namePrompt('Save to Folio',s.title,'saved');
 case 'saved':s.title=$('#name').value.trim()||'Untitled';s.day=day;
 data.projects=[structuredClone(s),...data.projects.filter(p=>p.id!==s.id)];dialog.close();if(await flush())notice('Saved to Folio in this browser.');render();return;
 case 'open':source='canvas';s=structuredClone(data.projects.find(p=>p.id===key));comparing=false;requestError='';sync();go('studio');return;
 case 'remove':return modal('Remove saved work?',`<p>This removes the saved copy and its versions from Folio.</p>${btn('delete:'+key,'Remove work','','primary')}`);
 case 'delete':data.projects=data.projects.filter(p=>p.id!==key);if(s.id===key)reset();dialog.close();break;
 case 'legacy':location.href='classic.html#piece/'+encodeURIComponent(key);return;
 case 'prior':reset();source='canvas';s={...s,...restoreSession(prior)};s.refs=await Promise.all(s.refs.map(async r=>({...r,stats:await measure(r.image)})));s.base=reading(s.refs);sync();go('studio');return;
 case 'fit':case 'lookvote':{
  if(op==='lookvote'&&v)v.look=key;
  s[op==='fit'?'fit':'look']=key;sync();render();$('.ws-desk details:last-child').open=true;
  if(op==='lookvote'&&v&&!v.tone){
   // Describe light locally, even for works created with the automatic medium.
   const stats=await measure(v.image).catch(()=>null);
   if(stats){v.tone=stats.light>.52?'Light tones':stats.dark>.52?'Dark tones':stats.edge>.2?'Crisp edges':'Soft edges';sync()}
  }
  return}
 case 'download':case 'share':return output(op==='share');
 case 'sky':return skySettings();
 case 'sign':if(!$('#date').reportValidity())return;
 {
 const date=$('#date').value;
 setBirthday(data,{on:true,discovery:$('#bd-discovery').checked,
  ...(date?{date,time:$('#time').value,place:$('#place').value}:{monthDay:data.sky.monthDay}),
  hemisphere:$('#bc-season').value,leap:$('#bc-leap').value,votes:data.sky.votes,cycle:data.sky.cycle,almanacSun:data.sky.almanacSun});
 lastIdea=null;await flush();go('today');return;
 }
 case 'unsign':setBirthday(data,{});lastIdea=null;await flush();dialog.close();break;
 case 'bc-another':case 'bc-less':case 'bc-more':case 'bc-clear':case 'bc-draft':{
  const {practice}=dailyContext(day);
  if(!practice)return;
  if(op==='bc-draft')return addExperiment(practice.brief);
  if(op==='bc-clear'){delete data.sky.votes;delete data.sky.cycle}
  else if(op==='bc-another'){
   const n=data.sky.cycle?.day===day?data.sky.cycle.value:0;
   data.sky.cycle={day,value:(n+1)%366,method:data.sky.cycle?.day===day?data.sky.cycle.method:undefined};
  }else{
   const index=practice.method.index,votes=data.sky.votes??={},value=op==='bc-more'?1:-1;
   if(votes[index]===value)delete votes[index];else votes[index]=value;
   if(Object.values(votes).filter(x=>x===-1).length>=12){
    delete votes[index];notice('Keep one technique available or reset your preferences.');return;
   }
   if(value===1)data.sky.cycle={day,value:0,method:index};else delete data.sky.cycle;
  }
  await flush();render();
  $('[data-act="'+op+'"]')?.focus({preventScroll:true});return;
 }
 case 'saveDay':(data.days[$('#journal')?.dataset.day||day]??={}).saved=true;if(await flush())notice('Saved privately in Folio.');return;
 case 'birthdayStudy':case 'paintday':{
 const {pick,profile}=dailyContext($('#journal')?.dataset.day||day);
 reset();await reference(pick.image,pick.i);s.draft=op==='birthdayStudy'&&profile?profile.direction:'A new scene about '+pick.theme.toLowerCase()+'. '+pick.desc+'.';sync();go('studio');return}
 case 'entry':return modal(key,`<p class="note">${esc(data.days[key].note||data.days[key].theme||'Today’s work')}</p>`);
 case 'forget':return modal('Delete journal entry?',btn('erase:'+key,'Delete entry','','primary'));
 case 'erase':delete data.days[key];dialog.close();break;
 case 'print':return chapter();
 case 'book':{
 const chosen=[...dialog.querySelectorAll('input:checked')].map(e=>data.projects[e.value]);if(!chosen.length)return;
 const section=document.createElement('section');section.id='print';
 section.innerHTML=`<h1>${esc($('#name').value)}</h1><p>${esc($('#words').value)}</p>`+chosen.map(p=>`<figure><img src="${p.versions.find(v=>v.id===p.active).image}"><figcaption>${esc(p.title)} · ${p.day}</figcaption></figure>`).join('');
 document.body.append(section);dialog.close();await Promise.all([...section.querySelectorAll('img')].map(im=>im.decode()));window.onafterprint=()=>section.remove();window.print();return}
 }
 sync();render();
}
function fail(e){if(e.name==='AbortError')return;if(dialog.open)dialog.close();notice(e.message||'Unable to complete this action.');render()}
document.addEventListener('click',e=>{
 const reveal=e.target.closest('.iw-reveal');
 if(reveal){reveal.setAttribute('aria-expanded',String(reveal.getAttribute('aria-expanded')!=='true'));return}
 const b=e.target.closest('[data-act]');
 if(b)act(b.dataset.act).catch(fail);
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!e.defaultPrevented&&comfort.focus&&route()==='studio'&&!working&&
  !document.querySelector('dialog[open]')&&!e.target.closest('input,textarea,select,[contenteditable]')){
  e.preventDefault();act('wsFocus').catch(fail);return;
 }
 if(!comfort.keys&&e.key==='/'&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.repeat&&!document.querySelector('dialog[open]')&&!e.target.closest('input,textarea,select,[contenteditable]')){
  e.preventDefault();act('directory').catch(fail);return;
 }
 if(!comfort.keys&&e.key.toLowerCase()==='t'&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.repeat&&!document.querySelector('dialog[open]')&&!e.target.closest('input,textarea,select,[contenteditable]')){
  const key=e.target.closest('.tile')?.querySelector('.prompt-key')||$('.tile:hover .prompt-key')||$('.panel .prompt-key');
  if(key){e.preventDefault();key.click();return}
 }
 if(!comfort.keys&&e.target.id==='prompt'&&e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();make().catch(fail)}
 if(e.target.id==='name'&&e.key==='Enter')dialog.querySelector('.primary')?.click();
});
document.addEventListener('input',({target:t})=>{
 const field=t.dataset.field;
 if(field){if(t.id==='prompt'&&s.pendingDetails?.length)s.pendingDetails=s.pendingDetails.filter(x=>t.value.includes(x)||s.direction.includes(x));s[field]=t.value;if(field==='direction')s.source='Custom direction';
  if(comfort.mode==='guided'&&(t.id==='prompt'||field==='keep'))updateGuide(main,s,data.local);
 }
 else if(t.id==='find'){search=t.value;updateWall();return}
 else if(t.id==='journal'||t.id==='echo-journal')(data.days[t.dataset.day||localDay()]??={}).note=t.value;
 else if(t.id==='taste')data.defaults=t.value;
 else if(t.type==='range'&&t.closest('dialog')){redraw();return}
 else return;
 sync();
});
async function upload(files,importing=false){
 if(!files.length||working)return;
 if(!importing&&files.length+s.refs.length>7)throw Error('Choose up to '+(7-s.refs.length)+' more references.');
 if(importing){
  const img=await readImage(files[0]);
  if(active())reset();
  version(img,'Import','Imported artwork','Imported');
 }else{
  const results=await Promise.all(files.map(f=>readImage(f,1080)));
  for(const image of results)await reference(image);
 }
 go('studio');if(!importing)controls();
}
// Keep the debounce while typing, but start the IndexedDB write as soon
// as a draft is committed. A pagehide transaction alone may be too late.
document.addEventListener('change',({target:t})=>{
 if(t.matches('textarea[data-field]')&&saving&&!volatile){flush();return}
 if(['upload','import'].includes(t.id)){upload([...t.files],t.id==='import').catch(fail);t.value='';return}
 if(t.name==='ws-choice'){
  const n=dialog.querySelectorAll('[name="ws-choice"]:checked').length;
  dialog.querySelector('[data-act^="wsMix:"]').disabled=n<2||n>3;
  for(const box of dialog.querySelectorAll('[name="ws-choice"]'))box.disabled=n===3&&!box.checked;
  return;
 }
 if(t.id==='ws-feel'){feeling=t.selectedIndex-1;library();$('#ws-feel').focus({preventScroll:true});return}
 if(t.dataset.wsRole!=null){
  const ref=s.refs[+t.dataset.wsRole];if(!ref||!roles.includes(t.value))return;
  ref.role=t.value;updateDirection();return;
 }
 if(t.id==='filter'){filter=t.value;updateWall();return}
 if(t.id==='theme')(data.days[$('#journal')?.dataset.day||localDay()]??={}).theme=t.value==='Daily pick'?'':t.value;
 else if(t.id==='autoIdea'){data.creditAuto=t.checked;lastIdea=null}
 else if(t.id==='mode')data.local=t.value!=='AI image';
 else if(t.id==='peer')peer=t.value;
 else if(t.dataset.role!=null){s.refs[t.dataset.role].role=t.value;updateDirection();controls()}
 else if(t.dataset.field&&t.tagName==='SELECT')s[t.dataset.field]=t.value;
 else return;
 sync();render();
});
// Only accept a drag that began on a collection tile in this document.
let draggedStudy=null;
main.addEventListener('dragstart',e=>{
 const tile=e.target.closest('.ws .tile[data-study]');if(!tile)return;
 draggedStudy=tile.dataset.study;e.dataTransfer.setData('application/x-innerworld-study',draggedStudy);
 e.dataTransfer.effectAllowed='copy';
});
function endDrag(){draggedStudy=null;$('.ws-tray')?.classList.remove('ws-over')}
main.addEventListener('dragend',endDrag);
main.addEventListener('dragover',e=>{
 const tray=e.target.closest('[data-tray]');
 if(tray&&(draggedStudy!==null||e.dataTransfer.types.includes('Files'))){
  e.preventDefault();tray.classList.add('ws-over');
 }
});
main.addEventListener('dragleave',e=>{
 const tray=e.target.closest('[data-tray]');if(tray&&!tray.contains(e.relatedTarget))tray.classList.remove('ws-over');
});
main.addEventListener('drop',e=>{
 const key=draggedStudy;endDrag();
 if(!e.target.closest('[data-tray]')||key===null||e.dataTransfer.getData('application/x-innerworld-study')!==key)return;
 e.preventDefault();act('ref:'+key).catch(fail);
});
document.addEventListener('dragover',e=>{if(e.dataTransfer.types.includes('Files'))e.preventDefault()});
document.addEventListener('drop',e=>{if(e.dataTransfer.files.length){e.preventDefault();if(['model','evolution','validation','calibration','canvas','original','director','meaning'].includes(route()))return;if(route()==='signature'){notice('Use Upload below a reference.');return}upload([...e.dataTransfer.files]).catch(fail)}});
document.addEventListener('paste',e=>{if(e.clipboardData.files.length){e.preventDefault();if(['model','evolution','validation','calibration','canvas','original','director','meaning'].includes(route()))return;if(route()==='signature'){notice('Use Upload below a reference.');return}upload([...e.clipboardData.files]).catch(fail)}});
window.addEventListener('hashchange',()=>{$('.mb-panel')?.close();$('.comfort-panel')?.close();dialog.close();$('.iw-blend')?.close();$('.pv-panel')?.close();render();window.scrollTo(0,0);
 if(location.hash==='#membership'){history.replaceState(null,'','#studio');membershipView()}
 if(location.hash==='#comfort'){history.replaceState(null,'','#studio');comfortPanel()}
 if(location.hash==='#companion'){history.replaceState(null,'','#studio');companion()}});
window.addEventListener('pagehide',()=>{walkController?.abort();thread.clear();if(!volatile)flush()});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){if(!volatile)flush();return}
 // Discovery is a live exploration. Only refresh date-dependent Today on return.
 const day=main.querySelector('[data-al-current]')?.dataset.alCurrent||main.querySelector('.iw-home')?.dataset.day;
 if($('#lm-view[open]'))return;
 if((route()==='today'&&location.hash!=='#discover'&&$('#journal')?.dataset.day!==localDay())||(day&&day!==localDay()))render();
});
async function start(){
 membershipContext(()=>data.link?.code||null);
 try{const stored=await disk.load();if(stored){Object.assign(data,stored);s=data.s}
 if(!location.hash)history.replaceState(null,'','#home');}catch{volatile=true;warning()}
 if(active())source='canvas';
 manager=accountManager({data,persist:()=>flush(true),
  empty:()=>!data.projects.length&&!data.pins.length&&!data.boards.length&&!data.taste.length&&!data.defaults&&
   !data.elements?.length&&!data.canvasPrefs?.cue&&!data.canvasPrefs?.filters?.length&&!data.standards?.length&&!data.validation?.length&&!data.language?.length&&!data.variations&&!data.signature&&!data.vocabulary?.length&&
   JSON.stringify({...blank(),id:s.id,reflection:s.reflection})===JSON.stringify(s),
  canInstall:()=>!working&&!main.querySelector('.lc[data-editing="true"],.cq[data-editing="true"],.ml[data-editing="true"],.vl[data-editing="true"],.iw-home[data-editing="true"],.adr[data-editing="true"],.original[data-editing="true"]')&&!document.querySelector('dialog[open]')&&!document.activeElement.closest('textarea,input,select'),
  installed:leaving=>{
   thread.clear();
   s=data.s;source=active()?'canvas':'explore';previousDraft=null;lastIdea=null;
   comparing=false;peer=null;inputs=[];frameImage=null;requestError='';readingOpen=false;
   if(leaving){dialog.close();dialog.replaceChildren()}
   render();
  },
  available:()=>!volatile,currentTab:disk.current,refresh:()=>{
  lastIdea=null;atlasOffset=0;
  if(route()==='evolution'){
   const current=main.querySelector('.ev-page');
   if(current?.ownerAtlas!==data.atlas)render();else current.refreshEvolution();
   return;
  }
  if(route()==='model'){
   const current=main.querySelector('.im-page');
   if(current?.ownerAtlas!==data.atlas)render();else current.refreshAdapter();
   return;
  }
  if(['train','atlas','account'].includes(route())||(!working&&!dialog.open&&!document.querySelector('dialog[open]')&&
   !document.activeElement.closest('textarea,input,select')&&['studio','today','home'].includes(route())&&location.hash!=='#discover'))render();
 }});
 render();manager.check();
 if(location.hash==='#membership'){history.replaceState(null,'','#studio');membershipView()}
 if(location.hash==='#comfort'){history.replaceState(null,'','#studio');comfortPanel()}
 if(location.hash==='#companion'){history.replaceState(null,'','#studio');companion()}
 if(location.hash==='#sky')skySettings();
 const old=await disk.earlier();legacy=old.legacy;prior=old.prior;
 if((legacy.length||prior)&&route()==='folio'){
  if($('#lm-view[open]'))refreshShelf=true;
  else render();
 }else if(route()==='folio-map'&&legacy.some(p=>p.image))render();
}
start().catch(fail);

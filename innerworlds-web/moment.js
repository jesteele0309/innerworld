import {works,stories} from './turn-of-year.js';
import {calendar,seasonFor} from './calendar.js';

// Only static, reviewed-by-date content can carry the historical label.
// The client supplies a civil date, a season preference and a public study.
const plates={
 ...Object.fromEntries(Object.entries(works).map(([id,[credit,alt]])=>[id,[id+'.jpg',credit,alt]])),
 pair:['chair.jpg','Vincent van Gogh, Van Gogh’s Chair and Gauguin’s Chair, 1888','Van Gogh’s plain yellow chair alongside Gauguin’s red armchair.'],
 chair:['chair.jpg','Vincent van Gogh, Van Gogh’s Chair, 1888','A yellow ladder-back chair on terracotta tiles. A pipe rests on its woven seat.'],
 house:['house.jpg','Vincent van Gogh, The Yellow House, 1888','Green shutters mark rooms in a butter-yellow house beneath a deep blue sky.'],
 gauguin:['gauguin.jpg','Vincent van Gogh, Gauguin’s Chair, 1888','A candle burns beside two books on a curved red armchair.'],
 room:['room.jpg','Vincent van Gogh, The Bedroom, 1889','Two chairs in a blue bedroom, one by the table and one beside the bed.'],
 earth:['earth.png','William Anders, Earthrise, 1968 · NASA','A blue and white Earth floats above the grey lunar horizon.'],
 earthset:['earthset.jpg','Artemis II crew, Earthset, 2026 · NASA','A sliver of Earth disappears behind the cratered surface of the Moon.'],
 cross:['cross.jpg','Emanuel Leutze, Washington Crossing the Delaware, 1851','A standing figure, a flag, and a crew pushing a wooden boat through broken ice.']
};
const archive={
 ...stories,
 '12-23':{
  links:[
   ['Van Gogh Museum · 23 December 1888','https://www.vangoghmuseum.nl/en/art-and-stories/stories/vincents-illness-and-the-healing-power-of-art?v=1'],
   ['Van Gogh Museum · The Yellow House','https://www.vangoghmuseum.nl/en/collection/s0032V1962'],
   ['National Gallery · The two chairs','https://www.nationalgallery.org.uk/paintings/vincent-van-gogh-van-gogh-s-chair'],
   ['Van Gogh Museum · Gauguin’s Chair','https://www.vangoghmuseum.nl/en/collection/s0048V1962'],
   ['Art Institute of Chicago · The Bedroom','https://archive.artic.edu/van-gogh-bedrooms/timeline']
  ],
  slides:season=>[
   ['chair','On this day in 1888','Two portraits. Nobody sitting.','On December 23, Vincent van Gogh suffered a crisis in Arles. A month earlier, he’d begun a pair of paintings about the life he hoped to build there.','51% 56%',1.04],
   ['house','Arles, France','Find the green shutters.','Behind them, Van Gogh rented four rooms. He imagined a house where artists could live and work together. Paul Gauguin moved in.','45% 53%',1.23],
   ['chair','In daylight','A pipe, a little tobacco.','Van Gogh left both on the woven seat of a plain kitchen chair. This was his way of painting himself.','50% 61%',1.87],
   ['gauguin','After dark','Gauguin gets the armrests.','Two novels. A lit candle. Van Gogh wanted these portraits hung together, one chair turned to the left, the other to the right.','45% 54%',1.05],
   ['room','Late December',season==='Winter'?'The window becomes a mirror.':season==='Summer'?'Bring a chair outside.':'One more place at the table.',season==='Winter'?'On an early winter evening, switch on a lamp. The room appears in the dark glass. Which small detail makes it look ready for company?':season==='Summer'?'In the long light of a summer evening, a kitchen chair carried into the yard can turn a patch of shade into an invitation.':'Before a gathering, there’s a moment when someone counts the chairs. It’s a surprisingly tender way of taking attendance.','36% 60%',1.1],
   ['pair','In our lives','“You should come” is easy to type.','A heart in the group chat takes a second. “I saved you the seat by the window” gives someone a place to picture themselves.','48% 57%',1],
   ['chair','Your turn','Who would you save a seat for?','Make a portrait without a face. Choose their chair, leave one object on it, and decide what time of day the light comes in.','51% 54%',1]
  ]
 },
 '12-24':{
  links:[
   ['NASA · Earthrise, December 24, 1968','https://science.nasa.gov/resource/apollo-8s-iconic-earthrise/'],
   ['NASA · The first frame','https://science.nasa.gov/image-article/apod-2018-december-24-earthrise-1-historic-image-remastered/'],
   ['NASA · Earthset, April 6, 2026','https://www.nasa.gov/image-detail/amf-art002e021278/']
  ],
  slides:season=>[
   ['earth','On this day in 1968','The first frame had no blue.','On December 24, Apollo 8 astronaut Bill Anders photographed Earth rising over the Moon. The picture you know came second.','50% 43%',1],
   ['earth','Behind the camera','First, black and white.','The next shot caught the blue. Cover Earth with your thumb and look at how little colour is left in the photograph.','51% 37%',1.75],
   ['earthset','April 6, 2026','Then Earth slipped away.','The Artemis II crew caught Earth setting behind the Moon. Compare the two horizons. How small can that blue sliver get before you stop calling it home?','48% 57%',1.03],
   ['earth','December light','Where does the season begin?',season==='Summer'?'In the south, December stretches the daylight. Somewhere under the same swirl of cloud, a northern afternoon is already going dark.':season==='Winter'?'Your winter afternoon may already be dark while a southern summer evening still has hours of light. Both fit inside that blue.':'A December beach and a winter-dark kitchen can share a date. From here, they fit under the same thumbnail.','50% 33%',2.3],
   ['earth','Closer to home','What would you miss from orbit?','A creek behind a car park. The shade of a street tree. Name one small place you’d want to protect that disappears at this distance.','50% 54%',1.7],
   ['earth','Your turn','How little colour can hold a whole place?','Draw that place in grey. Let one small patch keep its colour. Where did you put it?','50% 50%',1]
  ]
 },
 '12-25':{
  links:[
   ['Mount Vernon · The night crossing','https://www.mountvernon.org/george-washington/artwork/crossing-the-delaware-in-art'],
   ['The Met · Leutze’s 1851 canvas','https://www.metmuseum.org/art/collection/search/11417'],
   ['The Met · Details in the ice','https://archived.metmuseum.org/art/online-features/metkids/explore/11417/emanuel-leutze-washington-crossing-the-delaware']
  ],
  slides:(season,year)=>[
   ['cross','On this day in 1776','Who turned the lights on?','Washington’s troops began crossing the Delaware on the night of December 25. In Emanuel Leutze’s painting, you can see almost every face.','48% 50%',1],
   ['cross','Painted in 1851','The light came 75 years later.','Leutze painted this version three quarters of a century after the crossing. Follow the bright opening in the clouds. Where does it send your eye?','36% 40%',1.42],
   ['cross','Winter on the river','Look for the boot.','Someone is pushing ice away from the boat with a foot. For a second, the whole scene is about keeping your balance on a slippery plank.','15% 75%',1.82],
   ['cross',year==='2026'?'250 years later':'How pictures travel','Try a phone-sized crop.','Frame the standing figure vertically. Now widen the view until the people working the oars return. Which version tells you how the boat moved?','49% 50%',1.8],
   ['cross','Your turn','Who keeps your boat moving?','Picture a gathering this week. Draw the hands doing the work just outside the group photo.','55% 63%',1]
  ]
 }
};
export function edition(date,hemisphere,study){
 const [year,m,d]=date.split('-'), page=calendar[+m-1]?.[+d-1];
 if(!page) return null;
 const season=seasonFor(date,hemisphere), story=archive[date.slice(5)];
 if(story)return {dated:true,links:story.links,slides:story.slides(season?.name,year).map(
  ([key,label,title,copy,at,scale])=>{const [file,credit,alt]=plates[key];return {src:'moments/'+file,credit,alt,label,title,copy,at,scale,pair:key==='pair'}})};
 // Keep the existing museum link separate from the Studio study on screen.
 const base={src:study.image,credit:'INNERWORLDS · '+study.title,alt:study.desc,at:'center',scale:1};
 return {dated:false,links:[],slides:[
  {...base,label:'Daily study',title:page.title,copy:page.practice},
  {...base,label:season?.name||'Where you are',title:'Look outside the frame.',copy:season?.exercise||'Find the lightest edge in this image. Where can you see the same light around you today?'},
  {...base,label:'Your turn',title:study.question,copy:'Try answering with a shape you noticed today. Give it a place in the composition.'}
 ]};
}

// Never use a reader's birth data or journal to choose archive dates.
export function recentStories(today){
 const cursor=new Date(today+'T12:00:00Z'),dates=[];
 for(let offset=1;offset<=31;offset++){
  cursor.setUTCDate(cursor.getUTCDate()-1);
  const prior=cursor.toISOString().slice(0,10);
  if(Object.hasOwn(archive,prior.slice(5)))dates.push(prior);
 }
 return dates;
}

export function mountMoment(root,options){
 const {date:today,hemisphere,study,onReflect,onEnter}=options;
 const earlier=recentStories(today);
 function read(date){
 const issue=edition(date,hemisphere,study);
 if(!issue)return;
 const q=s=>root.querySelector(s);
 root.className='art-moment';
 root.setAttribute('aria-label','Daily Art Moment');
 root.setAttribute('aria-roledescription','carousel');
 root.innerHTML=`<div class="am-image"><img alt="" decoding="async"><img class="am-other" alt="" hidden><span class="am-missing" hidden></span>
 <button class="am-fit" type="button" aria-pressed="false">Full work</button><button class="am-enter" type="button">Enter artwork ↗</button></div>
 <div class="am-reading"><div class="am-meta"><span>Daily Art Moment</span><time></time></div>
 <div class="am-story" aria-live="polite" aria-atomic="true"><div class="am-tag"></div><h2 tabindex="-1"></h2><p></p></div>
 <div class="am-buttons"><button type="button" aria-label="Previous panel" class="am-prev">←</button><span class="am-count"></span>
 <button type="button" class="am-next"></button></div>
 <details class="am-notes"><summary>Artwork &amp; sources</summary><div class="am-credit"></div></details></div>`;
 const pic=q('img'),fit=q('.am-fit'),prev=q('.am-prev'),next=q('.am-next'),notes=q('details');
 if(earlier.length){
  const pick=document.createElement('select');
  pick.className='am-dates';
  pick.setAttribute('aria-label','Daily Art Moment editions from the past month');
  for(const key of [today,...earlier]){
   const opt=document.createElement('option');
   const short=new Date(key+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric'});
   opt.value=key;
   opt.textContent=key===today?'Today · Browse stories':short+' · '+archive[key.slice(5)].slides(undefined,key.slice(0,4))[0][2];
   pick.append(opt);
  }
  pick.value=date;
  pick.onchange=()=>{read(pick.value);q('.am-dates').focus({preventScroll:true})};
  q('.am-meta').after(pick);
 }
 q('time').dateTime=date;
 q('time').textContent=new Date(date+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric'});
 if(!issue.links.length)q('summary').textContent='Artwork';
 for(const [label,url] of issue.links){
  const link=document.createElement('a');
  link.href=url;link.textContent=label+' ↗';link.rel='noreferrer noopener';link.target='_blank';notes.append(link);
 }
 let i=0,start=null;
 function show(n){
  const s=issue.slides[n];
  if(!s)return;
  i=n;
  notes.open=false;
  fit.setAttribute('aria-pressed','false');fit.textContent='Full work';
  q('.am-image').classList.remove('am-whole');
  const missing=q('.am-missing');
  missing.hidden=true;pic.hidden=false;fit.hidden=false;
  pic.onerror=()=>{q('.am-other').hidden=true;missing.textContent=s.credit+' · '+s.alt;missing.hidden=false;pic.hidden=true;fit.hidden=true};
  pic.alt=s.alt;pic.style.objectPosition=s.at;pic.style.transformOrigin=s.at;
  pic.style.setProperty('--zoom',s.scale);
  pic.src=s.src;
  const other=q('.am-other');
  other.hidden=!s.pair;
  q('.am-image').classList.toggle('am-pair',!!s.pair);
  q('.am-enter').textContent=s.pair?'Enter left chair ↗':'Enter artwork ↗';
  if(s.pair){
   other.onerror=()=>{if(!other.hidden){other.hidden=true;pic.onerror()}};
   other.src='moments/gauguin.jpg';
  }
  q('.am-credit').textContent=s.credit;
  q('.am-tag').textContent=s.label;
  q('h2').textContent=s.title;
  q('p').textContent=s.copy;
  q('.am-count').textContent=(i+1)+' / '+issue.slides.length;
  prev.disabled=!i;
  next.textContent=i===issue.slides.length-1?(date===today?'Reflect  ↗':'Reflect today  ↗'):'Next  →';
 }
 function move(n){
  if(!issue.slides[n])return;
  const restore=n===0&&document.activeElement===prev;
  show(n);
  if(restore)next.focus({preventScroll:true});
 }
 prev.onclick=()=>move(i-1);
 next.onclick=()=>i===issue.slides.length-1?onReflect(issue.slides[i].title):move(i+1);
 q('.am-enter').onclick=()=>onEnter(issue.slides[i],issue);
 fit.onclick=()=>{
  const whole=q('.am-image').classList.toggle('am-whole');
  fit.textContent=whole?'Detail':'Full work';fit.setAttribute('aria-pressed',String(whole));
 };
 root.onkeydown=e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.target.closest('details,select'))return;
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();move(i+(e.key==='ArrowRight'?1:-1))}
 };
 root.ontouchstart=e=>{start=e.touches.length===1?e.touches[0]:null};
 root.ontouchcancel=()=>{start=null};
 root.ontouchend=e=>{
  if(!start)return;
  const t=e.changedTouches[0],dx=t.clientX-start.clientX,dy=t.clientY-start.clientY;
  start=null;if(Math.abs(dx)>45&&Math.abs(dx)>1.5*Math.abs(dy))move(i+(dx<0?1:-1));
 };
 show(0);
 }
 read(today);
}

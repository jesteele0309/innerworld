import {scopedCue} from './living.js';
import {activeStandard,evidence as recipeEvidence} from './calibration.js';
import {signals,chooseMove} from './companion.js';
import {atlasPicks} from './atlas.js';
import {art,todayArt} from './engine.js';
import {projectImage} from './workspace.js';

// One inventory for navigation, the searchable directory and Companion context.
// [destination, title, artist task, default Companion mode]
export const groups=[
 ['Make',[
  ['home','Home','Return to your work and a fresh idea','words'],
  ['studio','Studio','Upload references, generate, combine and edit','words'],
  ['original','From words','Create an original image on this Mac','words'],
  ['canvas','Living Canvas','Explore local studies, branches, recipes and private Ateliers','technique'],
  ['director','Art Director','Analyze references, critique an edit and protect areas','technique'],
  ['start','Visual choices','Build a first brief by choosing images','signature'],
  ['signature','Signature','Study a detail and find words for it','signature'],
  ['patterns','My patterns','See recurring qualities in your studies','signature']]],
 ['Explore',[
  ['today','Inner weather','Find today’s artwork or write privately','technique'],
  ['masterpieces','Living Masterpieces','Enter the featured painting from Daily Art Moment','technique'],
  ['discover','Explore by feeling','Discover art through emotion','experiment'],
  ['almanac','Creative Almanac','Choose a daily exercise or sign study','technique'],
  ['birthday','Birthday calendar','Browse 366 creative portraits','experiment']]],
 ['Remember',[
  ['folio','Folio','Open saved artwork and versions','signature'],
  ['journal','Journal','Revisit private reflections','words'],
  ['bookmarks','Bookmarks','Return to your saved references','signature'],
  ['folio-map','Folio map','Zoom into groups of related works and visual echoes','signature'],
  ['year-in-art','Your year in art','Revisit a year of saved work','signature'],
  ['atlas','Artistic DNA Atlas','Choose what shapes your recommendations','signature'],
  ['meaning','My visual language','Connect symbolism, technique and intent','words']]],
 ['Develop',[
  ['train','Train my model','Teach the Atlas using visual comparisons','experiment'],
  ['model','Image models','Curate training collections and manage FLUX','technique'],
  ['evolution','Model Evolution Studio','Compare two versions of your model','experiment'],
  ['calibration','Your standard','Calibrate your style, compare artwork and mix recipes','technique'],
  ['validation','Validation Lab','Blindly compare a standard result with yours','signature'],
  ['account','Artist account','Manage sign-in and private Studio sync','words']]]
];
export function destination(hash){
 const key=({'birthday-atlas':'atlas',bookmarks:'folio',journal:'folio',world:'folio',sky:'today'})[hash]||hash;
 return groups.flatMap(g=>g[1]).find(r=>r[0]===key)||groups[0][1][0];
}
export function canvasState(s){
 const version=s.versions.find(v=>v.id===s.active);
 const text=(version?s.change:s.draft)||'';
 const ongoing=!!(version||s.refs.length||text.trim()||s.direction||s.keep);
 const index=version?s.versions.indexOf(version)+1:0;
 const title=s.title|| (version?'Untitled study':s.refs.length?'Reference study':'Working brief');
 return {version,text,ongoing,index,title,image:projectImage(s)||s.refs[0]?.image};
}
export const directions=['Stay close','Shift the mood','Take a leap'];
const mood=[
 'Let blue shadows lengthen across a narrow band of amber light.',
 'Trade the hard contours for soft morning haze and one edge in sharp focus.',
 'Turn the brightest area into a small, quiet pool of reflected light.'
];
const leap=[
 'Let a single enlarged fragment fill the frame. Repeat its outline once in the empty space.',
 'Build the shadows from torn paper. Keep one precise line where two shapes meet.',
 'Show the subject through its reflection. Leave a narrow strip of the real scene at the edge.'
];
// No network access. Do not interpolate the artist’s notes, dates, chart or saved prompts.
export function proposal(data,day,mode=0,round=0){
 const s=data.s,state=canvasState(s);
 const {detail,evidence,language,method,taste}=signals(data);
 const matches=atlasPicks(data,art);
 const same=matches.find(m=>!m.change),shift=matches.find(m=>m.change);
 const manual=data.days?.[day.date]?.theme;
 const match=manual?null:mode===2?shift:same;
 const daily=data.variations?.enabled===false?todayArt(day.date,manual)||todayArt(day.date):day.pick;
 const pick=art[match?.index]||daily;
 const ref=s.refs[0];
 const move=chooseMove({goal:'words',offset:round%12,brief:state.text,detail,language,method,
  ref:!method&&!state.text&&!detail&&!language?(ref||(!state.ongoing?{art:pick.i}:undefined)):undefined});
 const detailCue=detail||taste.elements?.split(', ')[0];
 const atlasCue=taste.atlas?.split('. ')[0];
 const touches=[detailCue,atlasCue].filter(x=>x&&x.length<108);
 if(!touches.length&&taste.preferred)touches.push(taste.preferred);
 const cue=mode===0?move.draft:mode===1?mood[round%mood.length]:leap[round%leap.length];
 const opener=state.version?'Keep the subject intact.':state.text.trim()?'':ref?'Build from the main shapes of the reference.':pick.desc+'.';
 const qualities=[...new Set(touches.map(t=>t.replace(/[. ]+$/,'')))].filter(t=>t&&!cue.includes(t));
 const echo=qualities.length?'Carry through '+qualities.join(' · ')+'.':'';
 const recipe=activeStandard(data),test=scopedCue(data)||(recipe?recipeEvidence(data,recipe).idea:'');
 const idea=[opener,cue,echo,mode===0?test:''].filter(Boolean).join(' ');
 const why=[mode===0&&scopedCue(data)?'Your saved creative cue applies here.':mode===0&&test?'Your active recipe suggests a detail to test.':'',state.ongoing?'This direction builds on your current canvas.':match?'Your Atlas pairs this study with '+match.why+'.':
  manual?'This study follows the theme you chose in Today.':data.variations?.enabled===false?'Personalization is paused. This is a rotating study.':day.reasons.join(' '),evidence].filter(Boolean).join(' ');
 return {idea,why,pick,quality:mode===0?move.quality:mode===1?'Atmosphere':'Composition',exercise:move.exercise};
}

// Opt-in, ephemeral conversation. Never attach it to a saved or synced project.
export function companionMemory(){
 let entry;
 const clear=()=>{entry=undefined};
 return {clear,
  current(s,v,link){
   if(entry&&(entry.s!==s||entry.v!==v||entry.link!==link))clear();
   return !!entry;
  },
  read(s,v,link,profile){
   if(entry&&(entry.s!==s||entry.v!==v||entry.link!==link||entry.profile!==profile))clear();
   return entry?.value;
  },
  write(s,v,link,profile,value){entry={s,v,link,profile,value}}
 };
}

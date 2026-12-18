import {synthesis} from './language.js';
import {visualChoices} from './visual.js';
import {collectionFor} from './collection-memory.js';
import {modelFor} from './learner.js';
import {personalBirthday} from './birthday.js';
import {approaches} from './calendar.js';
const techniqueCue=method=>[method.phrase+' · '+method.palette.join(' '),method.matches];

// The index identifies a curated reference. Only the phrase, never the source,
// can enter a request. Neighbors are editorial links into the collection.
const strokes=[
 ['Ivory highlights, indigo shadows and visible linen',[7,4,10]],
 ['Soft window light across an open interior',[8,2,9]],
 ['Backlit translucent color against clear blue',[1,11,10]],
 ['A blurred double contour in monochrome',[11,9,6]],
 ['Layered olive planes and broken chalk marks',[0,5,7]],
 ['Torn paper edges and flat cobalt shapes',[8,10,4]],
 ['Fluid silver forms with soft reflections',[3,8,1]],
 ['Warm yellow against sharply cut shadows',[0,2,4]],
 ['Clean geometry and a distant luminous disc',[5,1,9]],
 ['A tiny focal point in an expansive field',[8,1,3]],
 ['Feathered contours against deep navy',[0,2,5]],
 ['A sweeping crimson gesture on charcoal',[3,0,2]]
];
const feelingCues=[
 ['Low contrast and open space',[1,4,9]],['Unexpected shifts in scale',[2,8,9]],
 ['Bright warm accents in a clear rhythm',[2,7,5]],['Soft focus and distant light',[3,1,11]],
 ['Soft transitions around a crisp detail',[2,10,7]],['An off-balance frame with a dark void',[3,5,6]],
 ['Forceful diagonals and a trailing edge',[11,0,10]],['A single isolated shape',[9,8,1]],
 ['Two opposing masses just short of contact',[0,5,11]],['Irregular repetition of bold shapes',[5,6,10]],
 ['Large fields with one luminous accent',[8,9,0]],['Faded warmth and shallow shadows',[1,4,7]]
];
const practiceCues={
 light:['Light passing through thin layers',[1,2,7]],
 texture:['Alternate rough marks with smooth planes',[0,4,5]],
 composition:['Vary scale and leave deliberate gaps',[3,8,9]],
 palette:['Concentrate color in a single accent',[0,2,10]]
};
const birthCues=[
 ['One quiet interval',[1,4,9]],['Nearly touching forms',[3,7,10]],['An ordinary object at impossible scale',[6,8,9]],
 ['One sweeping diagonal',[0,3,11]],['Smooth planes beside raw grain',[4,5,6]],['Echo the main shape in miniature',[5,7,10]],
 ['A luminous detail in a soft silhouette',[1,3,4]],['Strong contrast in a small area',[0,2,11]],['Interrupt a measured sequence',[5,7,8]],
 ['Balance a broad mass with a tiny accent',[1,9,10]],['An outline disappearing into shadow',[3,6,11]],['A distant figure in a wide field',[4,8,9]]
];
export const lanes=['Artwork','Practice','Color','Feeling','Birthday'];
export const hexColor=c=>/^#[0-9a-f]{6}$/i.test(c);
export const maxCues=5;

function colorMatches(hex){
 const [r,g,b]=hex.slice(1).match(/../g).map(x=>parseInt(x,16));
 if(Math.max(r,g,b)-Math.min(r,g,b)<28)return [3,6,1];
 if(g>r&&g>b)return [4,9,1];
 if(b>r)return [1,5,10];
 return b>g?[6,8,11]:[0,2,7];
}
export function atlasOptions(data,art){
 const cues=[];
 const add=(key,lane,[phrase,matches],source,extra={})=>cues.push({key,lane,phrase,matches,source,...extra});
 const excluded=new Set(data.variations?.exclude||[]);
 const pins=excluded.has('bookmarked')?[]:data.pins||[];
 for(const a of art){
  if(strokes[a.i])add('art'+a.i,0,strokes[a.i],a.title,{image:a.i,pinned:pins.includes(a.i)});
 }
 if(!excluded.has('elements')){
  for(const [role,item] of Object.entries(practiceCues)){
   const matches=(data.vocabulary||[]).filter(c=>{
    const key=c.findings?.[c.selected]?.role||({motion:'composition',scale:'composition',space:'composition',edge:'texture',mark:'texture',red:'palette',light:'light'})[c.choice];
    return key===role;
   });
   if(matches.length)add('practice-'+role,1,item,role+' · '+matches.length+(matches.length===1?' study':' studies'));
  }
 }
 if(!excluded.has('preferred')){
  for(const medium of new Set(data.taste||[])){
   const matches=art.filter(a=>a.type===medium).map(a=>a.i);
   if(matches.length)add('medium-'+medium,1,[medium+' as a visual influence',matches],'Favorite medium');
  }
 }
 const count=new Map();
 for(const tags of Object.values(data.resonance||{})){
  for(const tag of tags)if(feelingCues[tag])count.set(tag,(count.get(tag)||0)+1);
 }
 for(const [index,n] of [...count].sort((a,b)=>b[1]-a[1])){
  add('feeling'+index,3,feelingCues[index],n+(n===1?' pairing':' pairings'),{feeling:index});
 }
 const profile=personalBirthday(data.sky);
 if(profile){
  const method=profile.method;
  add('lens'+method.index,4,techniqueCue(method),method.name,{method:method.index});
  // Keep existing monthly cues without asking new artists to sync a birth month.
  if(data.atlas?.keys?.includes('birth'+profile.month))add('birth'+profile.month,4,birthCues[profile.month],profile.title);
 }
 for(const v of data.atlas?.keys||[]){
  if(hexColor(v))add(v,2,['Accent '+v,colorMatches(v)],'Chosen color');
 }
 // A linked device may have no local study, date or pairing behind a selection.
 for(const key of data.atlas?.imported||[]){
  if(!data.atlas.keys.includes(key)||cues.some(c=>c.key===key))continue;
  const source='Synced choice';
  if(key.startsWith('practice-')&&!excluded.has('elements')&&practiceCues[key.slice(9)])add(key,1,practiceCues[key.slice(9)],source);
  if(key.startsWith('medium-')&&!excluded.has('preferred')){
   const medium=key.slice(7),matches=art.filter(a=>a.type===medium).map(a=>a.i);
   if(matches.length)add(key,1,[medium+' as a visual influence',matches],source);
  }
  if(/^lens(?:[0-9]|1[01])$/.test(key)){
   const method=approaches[+key.slice(4)];
   add(key,4,techniqueCue(method),source,{method:method.index});
  }
  if(key.startsWith('birth')&&birthCues[key.slice(5)])add(key,4,birthCues[key.slice(5)],source);
  if(key.startsWith('feeling')&&feelingCues[key.slice(7)])add(key,3,feelingCues[key.slice(7)],source,{feeling:+key.slice(7)});
 }
 return cues;
}

export function activeCues(data,art){
 const keys=data.atlas?.keys||[];
 const map=new Map(atlasOptions(data,art).map(c=>[c.key,c]));
 return [...new Set(keys)].map(key=>map.get(key)).filter(Boolean).slice(0,maxCues);
}
// Validate saved selections against the sources themselves. A temporary
// preference exclusion suppresses use, without deleting the artist's choices.
export function savedCues(data,art){
 return activeCues({...data,variations:null},art);
}
export function atlasEnabled(data){
 return !!data.atlas?.enabled&&data.variations?.enabled!==false&&!data.variations?.exclude?.includes('atlas');
}
// Manual selections remain primary. The two learned signals only order ties
// and supply candidates when no reference matches an explicit selection.
function ranking(data){
 const comparisons=modelFor(data),collections=collectionFor(data);
 if(!collections)return comparisons;
 if(!comparisons)return {...collections,source:'Your collections'};
 return {terms:collections.terms,source:'Your Atlas',
  scores:comparisons.scores.map((score,i)=>score*.6+collections.scores[i]*.75)};
}
import {describeChoices} from './evolution.js';
export function atlasDirection(data,art,preview=false){
 if(!data.atlas?.enabled||(!preview&&!atlasEnabled(data)))return '';
 const cues=[...activeCues(data,art),...visualChoices(data.atlas?.visual)];
 const model=modelFor(data),collections=collectionFor(data);
 const evolution=data.atlas.useEvolution?describeChoices(data.atlas.evolution):'';
 const language=synthesis(data);
 if(!language&&!cues.length&&!model&&!collections&&!evolution)return '';
 const lead=data.atlas.stretch?'Keep these qualities and try a different medium or viewpoint. ':'';
 const phrases=[...new Set([...cues].sort((a,b)=>Number(b.method!=null)-Number(a.method!=null)).map(c=>c.phrase))];
 const terms=collections?.terms||[];
 if(model){
  const conflicts=[['warm colors','cool colors'],['saturated color','muted colors'],['dark values','luminous highlights'],['luminous values','deep shadows']];
  const rest=model.terms.filter(term=>!terms.includes(term)&&!conflicts.some(pair=>pair.includes(term)&&terms.some(t=>pair.includes(t))));
  if(rest.length)phrases.push('Learned preferences for '+rest.join(', '));
 }
 if(terms.length)phrases.push('Favor '+terms.join(', '));
 const selected=evolution?'Prioritize these artist selections over other style suggestions: '+evolution+'. ':'';
 const prior=(selected+lead+(phrases.length?phrases.join('. ')+'.':'')).trim();
 if(!language)return prior;
 // Keep explicit model choices first, then fit complete artist cues in the request budget.
 const lines=[selected.trim(),lead.trim(),...phrases.filter(p=>p.includes(' · #')),...language.direction.split('. '),...phrases.filter(p=>!p.includes(' · #'))].filter(Boolean);
 let result='';
 for(const line of lines){
  const sentence=/[.!?]$/.test(line)?line:line+'.';
  if(result.length+sentence.length+1<=660)result+=(result?' ':'')+sentence;
 }
 return result;
}
export function atlasPicks(data,art,preview=false){
 if(!preview&&!atlasEnabled(data))return [];
 const cues=[...activeCues(data,art),...visualChoices(data.atlas?.visual)];
 const language=synthesis(data,preview);
 if(language)cues.push(language.cue);
 const model=ranking(data);
 if(!cues.length&&!model)return [];
 const rows=art.map(a=>{
  const shared=cues.filter(c=>c.matches.includes(a.i));
  return {a,shared,source:cues.some(c=>(c.step===undefined||c.step===0)&&c.image===a.i)};
 });
 const weight=i=>language?language.cue.matches.indexOf(i):-1;
 const near=rows.filter(r=>!r.source).sort((a,b)=>b.shared.length-a.shared.length||(model?model.scores[b.a.i]-model.scores[a.a.i]:0)||weight(a.a.i)-weight(b.a.i)||a.a.i-b.a.i);
 const matches=near.filter(r=>r.shared.length||model);
 const related=matches.map(r=>({index:r.a.i,why:r.shared[0]?.phrase||(model.source||'Your model')+' · '+model.terms.join(', '),change:false}));
 const anchor=matches[0]||near[0];
 const far=near.slice().reverse().find(r=>!r.shared.length&&r.a.type!==anchor?.a.type)||near.at(-1);
 const other=related.filter(r=>r.index!==far?.a.i);
 for(const r of near){
  if(other.length>=2)break;
  if(r!==far&&!r.shared.length)other.push({index:r.a.i,why:'Translate a chosen detail into '+r.a.type.toLowerCase(),change:true});
 }
 if(!far)return related;
 const shift={index:far.a.i,why:'Try '+far.a.type.toLowerCase()+' with '+(cues[0]?.phrase||model.terms[0]),change:true};
 return data.atlas.stretch?[shift,...other.slice(0,2)]:[...other.slice(0,2),shift];
}

// Rebuild from the current workspace. Do not copy pictures, journals or charts
// into the Atlas settings. A deleted study disappears on the next render.
export function portraitImages(data,art,study=null){
 const images=[];
 function add(a,label){
  if(a?.image&&!images.some(r=>r.image===a.image))images.push({image:a.image,title:a.title,label});
 }
 const ref=i=>typeof i==='number'?art[i]:i;
 if(study)for(const id of study.pair)add(ref(id),'Revisited study');
 for(const cue of activeCues(data,art))if(cue.lane===0)add(art[cue.image],'Chosen artwork');
 const selected=visualChoices(data.atlas?.visual);
 for(const c of selected)if(c.step===0)add(art[c.image],'Visual choices');
 const model=ranking(data);
 if(model)add(art[model.scores.indexOf(Math.max(...model.scores))],model.source?'Atlas favorite':'Model favorite');
 const projects=data.s?[data.s,...(data.projects||[]).filter(p=>p.id!==data.s.id)]:data.projects||[];
 for(const project of projects){
  const v=project.versions?.find(v=>v.id===project.active);
  if(v?.look==='Yes'||(v&&!v.look&&project.look==='Yes'))add({image:v.image,title:project.title||'Untitled'},'Liked artwork');
 }
 for(const c of (data.vocabulary||[]).slice(0,4))add(ref(c.pair?.[0]),'Saved study');
 for(const i of data.pins||[])add(art[i],'Bookmark');
 for(const i of Object.keys(data.resonance||{}))add(art[i],'Feeling map');
 for(const c of data.vocabulary||[])add(ref(c.pair?.[1]),'Saved study');
 for(const p of data.projects||[])add({image:p.versions?.find(v=>v.id===p.active)?.image,title:p.title||'Untitled'},'Folio');
 const birth=atlasOptions(data,art).find(c=>c.lane===4);
 if(birth)add(art[birth.matches[0]],'Birthday theme');
 for(const c of selected)if(!c.colors)add(art[c.image],'Visual choices');
 for(const c of selected)if(c.colors)add(art[c.image],'Palette inspiration');
 for(const i of [0,5,2,9])add(art[i],'Studio example');
 return images.slice(0,4);
}

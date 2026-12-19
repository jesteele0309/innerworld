import {cards,axes} from './validation.js';

// Stable role order is also the tie-breaker when the evidence is sparse.
export const qualities=['composition','palette','light','values','edges','texture'];
export const titles=['Framing','Color','Light','Values','Edges','Material'];
export const styles={horse:'Ivory & Indigo',form:'Sculptural Editorial',abstract:'Atelier Abstraction',couture:'Fragments & Form',inner:'Inner Landscapes'};
export const pigments={
 horse:['#231f28','#353955','#a05836','#d4b38e','#f3e9d2'],
 form:['#090e18','#18202b','#51473b','#b58c51','#dccaa8'],
 abstract:['#1c1b22','#244ea4','#b84229','#d69d55','#efe4d0'],
 couture:['#180f1d','#493744','#7e5753','#c99787','#f0e2d5'],
 inner:['#1f2e38','#3f5962','#718889','#c2b39e','#f2dbba']
};
export const recipes={
 abstract:['Set large shapes against one irregular interval','Set cobalt against burnt red on raw paper','Treat light as a cut shape','Separate three bold masses','Alternate a torn edge with a precise cut','Let dragged pigment catch the fibers'],
 couture:['Build tension between the silhouette and its crop','Use muted plum, bone and a blush accent','Let side light reveal the construction','Keep open shadows through the folds','Trace the seam against a soft veil','Let netting and raised stitches follow the volume'],
 inner:['Place a small motif in a wide field','Hold blue greens against pale apricot','Diffuse the light across a single horizon','Compress distant tones into a narrow band','Let distant contours dissolve','Build depth through translucent layers'],
 horse:['Crop tightly around a single gesture','Pair warm ivory with indigo and a trace of copper','Let a warm highlight meet a cool shadow','Organize the planes into a few clear steps','Keep the gaze crisp and soften adjacent contours','Vary brush pressure and let the ground show through'],
 form:['Give the silhouette room against the ground','Set muted ochre against ink blue','Rake light across the folds','Keep detail in the broad dark shapes','Use a decisive outer contour with quiet internal seams','Show the weave turning around the volume']
};
export const reasons={keep:'Keep',revise:'Refine',skip:'Leave out'};
const percent=n=>Number.isInteger(n)&&n>=0&&n<=100;
const token=x=>typeof x==='string'&&/^[\da-f-]{36}$/.test(x);
const line=(s,n)=>typeof s==='string'&&s.length<=n&&!/[\x00-\x1f]|data:image/i.test(s);
export function blankMix(study='horse'){
 return {study,a:study==='horse'?100:study==='form'?0:65,b:study==='horse'?0:study==='form'?100:35,
  power:60,roles:qualities.map(()=> 'mix'),words:qualities.map(()=>''),marks:qualities.map(()=>''),result:'draft'};
}
function six(a,check){
 return Array.isArray(a)&&a.length===6&&Array.from(a).every(check);
}
export function standards(value){
 const list=[],seen=new Set();
 if(!Array.isArray(value))return list;
 for(const v of value){
  if(!v||!token(v.id)||!token(v.series)||seen.has(v.id)||!line(v.name,48)||!v.name.trim()||
   !['horse','form','custom'].includes(v.study)||![v.a,v.b,v.power].every(percent)||
   !Number.isSafeInteger(v.rev)||v.rev<1||!Number.isSafeInteger(v.at)||v.at<1||v.at>8640000000000000||
   !six(v.roles,x=>['mix','horse','form','own','off'].includes(x))||!six(v.words,x=>line(x,145))||
   !six(v.marks,x=>['','keep','revise','skip'].includes(x))||
   !['draft','accept','refine','reject'].includes(v.result)||v.roles.some((x,i)=>x==='own'&&!v.words[i].trim()))continue;
  const {id,series,name,study,rev,at,a,b,power,result}=v;
  seen.add(id);
  const drivers={};
  for(const k of ['left','right'])if(typeof v[k]==='string'&&Object.hasOwn(styles,v[k]))drivers[k]=v[k];
  list.push({id,series,name,study,...drivers,rev,at,a,b,power,result,vote:token(v.vote)?v.vote:id,roles:[...v.roles],marks:[...v.marks],
   words:v.words.map((x,i)=>v.roles[i]==='own'?x.trim():'')});
 }
 return list;
}
export function proportions({a,b}){
 if(!percent(a)||!percent(b)||!a&&!b)return [0,0];
 const n=Math.round(100*a/(a+b));return [n,100-n];
}
export function clause(row,i){
 if(!row.power||!row.a&&!row.b||row.marks[i]==='skip')return '';
 const role=row.roles[i];
 if(role==='off')return '';
 if(role==='own')return row.words[i].trim();
 const [a,b]=proportions(row);
 const left=row.left||'horse',right=row.right||'form';
 if(role==='mix'&&a&&b&&left!==right)return (a>=b?[recipes[left][i],recipes[right][i]]:[recipes[right][i],recipes[left][i]]).join(' / ');
 return recipes[role==='mix'?(a?left:right):role][i];
}
export function guidance(row){
 if(!row)return '';
 const parts=qualities.map((k,i)=>{const text=clause(row,i);
  return text?titles[i]+(row.marks[i]==='revise'?' · refine':row.marks[i]==='keep'?' · retain':'')+' — '+text:''}).filter(Boolean);
 if(!parts.length)return '';
 const [a,b]=proportions(row);
 return ['Optional style · '+row.power+'% emphasis. Blend '+styles[row.left||'horse']+' '+a+'% and '+styles[row.right||'form']+' '+b+'% for mixed roles only. Follow protected details, the requested change and explicit art direction first.',...parts].join('\n');
}
export function activeStandard(data){
 if(!data.s?.standard||data.variations?.enabled===false)return;
 return standards(data.standards).find(v=>v.id===data.s.standard);
}
export function record(rows,draft,previous){
 const older=standards(rows),series=previous?.series||crypto.randomUUID();
 const rev=older.reduce((n,r)=>r.series===series?Math.max(n,r.rev):n,0)+1;
 const row=standards([{...draft,at:Date.now(),id:crypto.randomUUID(),series,rev}])[0];
 if(!row)throw Error('Name your recipe and complete each custom direction.');
 if(row.result!=='draft'&&!row.marks.some(Boolean))throw Error('Mark at least one quality to explain this review.');
 return [row,...older];
}
// Votes only count for a quality the artist explicitly marked. Avoid
// inferring dislikes from rejected images or conflating separate series.
export function evidence(data,row){
 const seen=new Set();
 const votes=standards(data.standards).filter(r=>r.series===row.series&&r.result!=='draft'&&!seen.has(r.vote)&&seen.add(r.vote));
 const pairs=cards(data.validation).filter(c=>c.study===row.study&&c.study!=='custom');
 const misses=pairs.filter(c=>c.personal[9]<4).length;
 const counts=qualities.map((k,i)=>Object.fromEntries(Object.keys(reasons).map(reason=>[reason,votes.filter(r=>r.marks[i]===reason).length])));
 const weak=axes.map((a,i)=>({i,n:pairs.filter(p=>p.personal[i]<4).length})).sort((a,b)=>b.n-a.n)[0];
 const lab=!pairs.length?'':misses?`Recheck protected details first. You rated them below 4/5 in ${misses} of ${pairs.length} personal results.`:
  weak.n?`${axes[weak.i][0]} fell below 4/5 in ${weak.n} of ${pairs.length} personal results. ${axes[weak.i][2]}`:
  'All ten ratings reached 4/5 in these personal results. Test a fresh subject.';
 const enabled=qualities.map((_,i)=>i).filter(i=>clause(row,i));
 const first=enabled.find(i=>row.marks[i]==='revise')??enabled.find(i=>row.marks[i]==='keep');
 const priority=enabled.sort((i,j)=>counts[j].revise-counts[i].revise||counts[j].keep-counts[i].keep)[0];
 const weakRole=weak.n?[0,1,2,5][weak.i]:undefined;
 const focus=first??(enabled.includes(weakRole)?weakRole:priority);
 return {counts,lab,total:pairs.length,reviews:votes.length,focus,
  idea:focus===undefined?'':(misses?'Check the protected details. ':'')+clause(row,focus)+'. Keep other choices steady for comparison.'};
}

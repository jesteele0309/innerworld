// Only fixed vocabulary, source letters and sampled colors can enter Atlas sync.
export const traits=[
 ['Palette','cool palette','balanced palette','warm palette'],
 ['Color intensity','muted color','moderate saturation','saturated color'],
 ['Contrast','soft value contrast','midrange contrast','strong value contrast'],
 ['Light','dark values','midtone emphasis','luminous values'],
 ['Edges','broad quiet areas','mixed edges','frequent sharp transitions'],
 ['Detail','detail near the borders','evenly distributed detail','detail near the center']
];
const bands=[[.38,.62],[.215,.585],[.4,.695],[.376,.624],[.133,.511],[.185,.708]];
export function readStudy({vector,palette}){
 return vector.map((v,i)=>{
  const band=v<bands[i][0]?1:v>bands[i][1]?3:2;
  return {band,score:Math.round(v*100),...(i===0?{colors:palette.slice(0,4)}:{})};
 });
}
export function cleanChoices(value){
 if(!Array.isArray(value)||value.length!==traits.length)return null;
 const picks=[];
 for(const [i,item] of value.entries()){
  if(item===null){picks.push(null);continue}
  if(!['A','B'].includes(item?.side)||![1,2,3].includes(item.band))return null;
  const entry={side:item.side,band:item.band};
  if(i===0){
   if(!Array.isArray(item.colors)||!item.colors.length||item.colors.length>4||
     !Array.from(item.colors).every(s=>typeof s==='string'&&/^#[a-f0-9]{6}$/.test(s)))return null;
   entry.colors=[...item.colors];
  }
  picks.push(entry);
 }
 return picks.some(Boolean)?picks:null;
}
export function describeChoices(value){
 return cleanChoices(value)?.map((p,i)=>p?traits[i][p.band]+(i===0?' ('+p.colors.join(', ')+')':''):'').filter(Boolean).join(', ')||'';
}
export function pairOf(a){
 const left=a?.adapter,right=a?.replacement;
 if(left?.state!=='ready'||right?.state!=='ready'||left.id!==right.parent||left.id===right.id||left.path===right.path)return null;
 return [left,right].map(({id,path})=>({id,path}));
}
export function comparisonRequest(pair,prompt,strength,seed){
 if(!pair||!prompt.trim()||prompt.trim().length>1200||!Number.isInteger(strength)||strength<10||strength>100||
  !Number.isInteger(seed)||seed<1||seed>2147483647)throw Error('Check your brief, strength and seed.');
 return pair.map(m=>({action:'generate',paid:true,path:m.path,prompt:prompt.trim(),strength,seed,aspect:'study'}));
}

import {visualRecord} from './adapter.js';
// Order matches describePixels.vector, in curator.js. No user-supplied text
// or image fingerprints belong in these records or generation instructions.
export const dimensions=[
 ['cool colors','warm colors'],['muted colors','saturated color'],
 ['soft value contrast','strong value contrast'],['dark values','luminous values'],
 ['broad quiet areas','frequent sharp transitions'],['detail near the borders','detail near the center']
];
export const historyLimit=10;
const validId=v=>typeof v==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(v);
const integer=(n,lo,hi)=>Number.isInteger(n)&&n>=lo&&n<=hi;
const neutral=[.5,.38,.54,.5,.32,.38];
const round=x=>Math.max(-100,Math.min(100,Math.round(x*100)));
export function historyOf(a){
 const records=new Map();
 if(Array.isArray(a?.collections))for(const row of a.collections){
  if(!validId(row?.id)||!integer(row.at,1,8640000000000000)||!integer(row.kept,1,12)||
   !integer(row.aside,0,24-row.kept)||!integer(row.overrides,0,row.kept+row.aside)||
   !Array.isArray(row.weights)||row.weights.length!==6||!row.weights.every(x=>integer(x,-100,100)))continue;
  const {id,at,kept,aside,overrides,weights}=row;
  records.set(id,{id,at,kept,aside,overrides,weights:[...weights],...(visualRecord(row.visual)?{visual:[...row.visual]}:{})});
 }
 return [...records.values()].sort((a,b)=>b.at-a.at||(a.id<b.id?-1:1)).slice(0,historyLimit);
}
export function collectionSnapshot(atlas){
 const collections=historyOf(atlas),epoch=atlas?.collectionEpoch;
 return {...(collections.length?{collections}:{}),...(validId(epoch)?{collectionEpoch:epoch}:{})};
}
export function mergeCollections(base,local,remote){
 // A clear on one device must suppress stale additions on another device.
 if(local.collectionEpoch!==remote.collectionEpoch){
  if(base.collectionEpoch===remote.collectionEpoch)return collectionSnapshot(local);
  if(base.collectionEpoch===local.collectionEpoch)return collectionSnapshot(remote);
  return null;
 }
 const [old,left,right]=[base,local,remote].map(a=>new Map(historyOf(a).map(r=>[r.id,r])));
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const collections=[];
 for(const id of new Set([...old.keys(),...left.keys(),...right.keys()])){
  const before=old.get(id),l=left.get(id),r=right.get(id);
  if(!same(l,before)&&!same(r,before)&&!same(l,r))return null;
  const row=same(l,before)?r:l;
  if(row)collections.push(row);
 }
 return collectionSnapshot({collections,collectionEpoch:remote.collectionEpoch});
}

// Set-asides describe relative preferences within this board. No dislike is
// inferred from an overflow slot, a duplicate, or an undecided batch pick.
export function summarize(works,rows,anchor=-1){
 const positive=dimensions.map(()=>0),negative=dimensions.map(()=>0);
 let yes=0,no=0,kept=0,aside=0,overrides=0;
 for(const {index:i,twin} of rows){
  const w=works[i],vote=w.decision;
  if(!w.included&&(!vote||w.ignore||twin!=null||vote==='neutral'))continue;
  const override=vote==='override';
  const importance=override?2:i===anchor?1.6:vote==='batch'?0.6:1;
  if(override)overrides++;
  if(w.included){kept++;yes+=importance}else{aside++;no+=importance}
  w.stats.vector.forEach((v,k)=>{(w.included?positive:negative)[k]+=v*importance});
 }
 if(!kept)return null;
 const weights=positive.map((total,k)=>{
  const center=neutral[k],preferred=total/yes;
  const contrast=no?(preferred-negative[k]/no)*Math.min(1,no*.65):0;
  return round((preferred-center)*1.4+contrast*.85);
 });
 return {weights,kept,aside,overrides};
}
export function recordBoard(a,id,summary,at=Date.now()){
 const existing=historyOf(a),last=existing.find(r=>r.id===id);
 if(last&&JSON.stringify([last.visual,last.weights,last.kept,last.aside,last.overrides])===
  JSON.stringify([summary.visual,summary.weights,summary.kept,summary.aside,summary.overrides]))return;
 a.collections=historyOf({collections:[{id,at,...summary},...existing.filter(r=>r.id!==id)]});
}

// Fixed 64x64 measurements of the 12 Studio studies using describePixels,
// rounded to a percentage. This lets Today rank them without fetching images.
const references=[
 [100,57,51,54,27,50],[65,32,55,50,33,37],[100,93,48,45,45,42],
 [50,0,72,46,20,57],[98,47,47,53,35,37],[1,70,87,43,28,37],
 [94,42,52,53,71,37],[93,52,66,36,26,45],[57,100,39,36,6,45],
 [17,32,25,20,30,46],[44,30,57,35,32,46],[92,43,23,15,7,48]
];
export function describeWeights(weights){
 return weights.map((w,i)=>({term:dimensions[i][Number(w>0)],magnitude:Math.abs(w),code:(i+1)*Math.sign(w)}))
  .filter(v=>v.magnitude>=10).sort((a,b)=>b.magnitude-a.magnitude).slice(0,3);
}
export function termsForCodes(codes){
 if(!Array.isArray(codes)||codes.length>3||!codes.every(n=>typeof n==='number'&&integer(Math.abs(n),1,dimensions.length))||
  new Set(codes.map(Math.abs)).size!==codes.length)return null;
 return codes.map(n=>dimensions[Math.abs(n)-1][Number(n>0)]);
}
export function collectionProfile(a,omit){
 const records=historyOf(a).filter(r=>r.id!==omit);
 if(!records.length)return null;
 const importance=records.map((r,i)=>.84**i*Math.min(1,(r.kept+r.aside+r.overrides+1)/5));
 const sum=importance.reduce((v,w)=>v+w,0);
 const weights=dimensions.map((_,i)=>Math.round(records.reduce((s,r,j)=>s+r.weights[i]*importance[j],0)/sum));
 const top=describeWeights(weights);
 if(!top.length)return null;
 const norm=Math.max(30,weights.reduce((sum,v)=>sum+Math.abs(v),0));
 const affinity=vector=>weights.reduce((score,w,i)=>score+w*(vector[i]-neutral[i]),0)/norm;
 return {weights,terms:top.map(t=>t.term),codes:top.map(t=>t.code),affinity,
  scores:references.map(v=>affinity(v.map(x=>x/100))*4)};
}
export function collectionFor(data,omit){
 const a=data.atlas;
 if(!a?.useCollections||!a.enabled||data.variations?.enabled===false||data.variations?.exclude?.includes('atlas'))return null;
 return collectionProfile(a,omit);
}
export function personalize(rows,profile,anchor){
 if(!profile||anchor>=0)return rows;
 return rows.map(row=>{
  if(row.twin!=null)return row;
  const fit=profile.affinity(row.stats.vector);
  const next={...row,distance:row.distance-.28*fit};
  if(fit>.13){
   next.choice='keep';
   next.reason='Matches your Atlas · '+profile.terms.join(', ')+'.';
  }else if(fit<-.16&&row.choice==='keep'){
   next.choice='review';
   next.reason='A departure from your Atlas · '+profile.terms.join(', ')+'. Keep it to explore a new direction.';
  }
  return next;
 });
}

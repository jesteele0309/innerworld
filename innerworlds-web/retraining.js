import {historyOf} from './collection-memory.js';
import {limit} from './curator.js';

const directions=[
 ['cooler colors','warmer colors'],['softer saturation','richer saturation'],
 ['gentler contrast','stronger contrast'],['darker values','lighter values'],
 ['broader quiet areas','more sharp transitions'],['detail toward the edges','more central detail']
];
const average=rows=>directions.map((_,i)=>Math.round(rows.reduce((sum,row)=>sum+row[i],0)/rows.length));
export function visualMean(works){
 const kept=works.filter(w=>w.included);
 return kept.length?average(kept.map(w=>w.stats.vector.map(v=>100*v))):null;
}
export function trainingPoint(works,at=Date.now()){
 const count=works.filter(w=>w.included).length;
 if(count<4||count>limit)throw Error('Choose 4–12 works for FLUX.');
 return {at,count,visual:visualMean(works)};
}

// Compare unweighted image means on both sides. Style votes, including
// negative and boosted votes, would exaggerate change relative to training.
export function assessChange(data){
 const a=data.atlas,job=a?.adapter;
 if(job?.state!=='ready')return null;
 if(a.replacement)return {state:'staged',title:({pending:'Retraining in progress',canceling:'Cancellation requested',failed:'Training stopped',ready:'Your replacement is ready'})[a.replacement.state],
  note:'Your current model stays in place until you choose to switch.'};
 const point=job.baseline;
 if(!point)return {state:'legacy',title:'Give this model a starting point',note:'Add and include the original 4–12 training pieces, then save their visual average to compare with future boards. No charge.'};
 if(!a.useCollections||!a.enabled||data.variations?.enabled===false||data.variations?.exclude?.includes('atlas'))
  return {state:'paused',title:'Signature tracking is paused',note:'Save a board with Atlas guidance on, or enable collection choices and Atlas guidance to compare future work.'};
 const boards=historyOf(a).filter(r=>r.visual&&r.kept>=2&&r.at>point.at).slice(0,2);
 if(boards.length<2)return {state:'waiting',title:'Still learning what’s changing',note:boards.length+' of 2 new boards saved. Use “Remember in Atlas” on separate boards of at least two pieces each. Updating one board counts once.'};
 const target=average(boards.map(r=>r.visual));
 const moves=point.visual.map((from,i)=>{
  const delta=target[i]-from;
  const sustained=boards.every(r=>(r.visual[i]-from)*Math.sign(delta)>=22);
  return {i,from,to:target[i],delta,term:directions[i][Number(delta>0)],sustained};
 }).filter(m=>m.sustained).sort((x,y)=>Math.abs(y.delta)-Math.abs(x.delta)).slice(0,2);
 const token=job.id+'-'+boards.map(r=>r.at).join('-');
 if(!moves.length)return {state:'steady',title:'Keep your current model',note:'The latest two boards don’t show a consistent shift from the training set. Keep exploring.'};
 if(a.revisit===token)return {state:'later',token,title:'Check again next time',note:'We’ll revisit this when your saved boards change.'};
 return {state:'recommend',token,target,moves,title:'Consider retraining FLUX',
  note:'Both recent boards lean toward '+moves.map(m=>m.term).join(' and ')+'. If you want that change to carry forward, review a new collection.'};
}

const distance=(a,b)=>Math.sqrt(a.reduce((s,v,i)=>s+(v-b[i])**2,0)/a.length);
export function shortlist(works,rows,anchor,review,baseline,change){
 const picks=new Map();
 const target=change?.target||baseline?.visual;
 const candidates=[];
 for(const row of rows){
  const i=row.index,w=works[i],opinion=review?.pieces.find(p=>p.index===i);
  if(i===anchor){picks.set(i,'Your anchor');continue}
  if(row.twin!=null||(!w.included&&w.decision))continue;
  if(w.included&&['manual','override'].includes(w.decision)){picks.set(i,'Your choice');continue}
  if(review&&(!opinion||opinion.choice==='hold'))continue;
  const vector=row.stats.vector.map(v=>v*100);
  const original=baseline?distance(vector,baseline.visual):Infinity;
  const fit=target?distance(vector,target):row.distance*100;
  const penalty=(row.stats.shortSide<512?6:0)+((opinion||row).choice==='review'?4:0);
  if(Math.min(original,fit)>32)continue;
  candidates.push({i,original,fit,penalty});
 }
 const ranked=key=>candidates.slice().sort((a,b)=>a[key]+a.penalty-b[key]-b.penalty);
 const max=Math.min(limit,Math.max(8,picks.size));
 if(change?.target){
  const bridges=ranked('original').filter(c=>c.original<c.fit&&c.original<=25);
  for(const {i} of bridges.slice(0,candidates.length>=7?2:1)){
   if(picks.size<max)picks.set(i,'Continuity with original set');
  }
 }
 for(const {i,fit} of ranked('fit')){
  if(picks.size>=max)break;
  if(!picks.has(i)&&fit<=32)picks.set(i,change?.target?'Recent direction':baseline?'Training set match':'Shared traits');
 }
 return picks;
}

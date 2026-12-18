// Feature order is shared across browsers. These are editorial annotations of
// the 12 collection images, scaled from -1 to +1, independent of the artist.
const axes=[
 ['cool colors','warm colors'],['deep shadows','luminous highlights'],
 ['smooth surfaces','visible grain'],['still forms','sweeping movement'],
 ['tight framing','open space'],['muted colors','saturated color'],
 ['soft boundaries','precise contours'],['organic shapes','geometric forms']
];
const vectors=[
 [.55,-.35,1,.35,-.85,.5,.3,-.75],
 [-.15,.8,-.5,-.8,.6,.1,.3,.8],
 [.35,.8,-.1,.2,.55,1,.35,-.9],
 [0,-.15,-.3,.85,-.7,-1,-1,-.6],
 [.15,.3,.9,-.3,.6,-.15,-.6,-.5],
 [-.65,.15,.7,.15,-.25,.65,.85,.95],
 [-.1,.55,-1,.35,-.5,-.25,.8,-.3],
 [.9,.35,.4,-.9,-.25,.75,.75,.1],
 [-.25,.4,-.65,-.45,.8,.4,.95,1],
 [-.95,-.2,-.5,.3,1,.35,-.55,-.5],
 [-.45,-.55,.4,.65,.15,.2,.9,-.75],
 [.8,-.9,-.25,1,-.2,.95,-.25,-.85]
];
export const pairs=[];
for(let gap=1;gap<12;gap++)for(let i=0;i<12-gap;i++)pairs.push([i,i+gap]);
const dot=(a,b)=>a.reduce((sum,v,i)=>sum+v*b[i],0);
const difference=([a,b])=>vectors[a].map((v,i)=>v-vectors[b][i]);
export const minimum=3;
export function fit(votes={}){
 const labels=pairs.flatMap((pair,i)=>pair.includes(votes[i])?[difference(pair).map(x=>votes[i]===pair[0]?x:-x)]:[]);
 const weights=axes.map(()=>0);
 // L2-regularized pairwise logistic regression, in deterministic pair order.
 for(let step=0;step<90&&labels.length;step++){
  const grad=weights.map(x=>-.09*x);
  for(const x of labels){
   const gain=1/(1+Math.exp(dot(x,weights)))/labels.length;
   x.forEach((v,i)=>{grad[i]+=v*gain});
  }
  grad.forEach((v,i)=>{weights[i]+=.38*v});
 }
 const ranked=weights.map((w,i)=>({w,phrase:axes[i][Number(w>0)]})).sort((a,b)=>Math.abs(b.w)-Math.abs(a.w));
 const terms=ranked.filter(x=>Math.abs(x.w)>.08).slice(0,3).map(x=>x.phrase);
 return {count:labels.length,weights,terms,scores:vectors.map(x=>dot(x,weights))};
}
export function nextPair(votes={},skip=0){
 const {weights,count}=fit(votes);
 const open=pairs.map((pair,i)=>{
  const x=difference(pair);
  // Begin with distinct pairs, then prefer informative close calls.
  return {i,pair,priority:dot(x,x)/(1+(count>=minimum?Math.abs(dot(weights,x)):0))};
 }).filter(({i,pair})=>!pair.includes(votes[i])).sort((a,b)=>b.priority-a.priority);
 return open.length?open[skip%open.length]:null;
}
export function modelFor(data){
 if(!data.atlas?.useModel)return null;
 const model=fit(data.atlas.votes);
 return model.count>=minimum&&model.terms.length?model:null;
}

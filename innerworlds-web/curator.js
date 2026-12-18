import {sample} from './engine.js';

export const capacity=24,limit=12;
const clip=x=>Math.min(1,Math.max(0,x));
const mean=list=>list.reduce((s,v)=>s+v,0)/list.length;

// A 64 x 64 thumbnail gives every piece equal weight. Use a second, coarser
// spatial map only to check for near copies, never to grade artistic merit.
export function describePixels(pixels,shortSide){
 const {palette}=sample(pixels);
 const light=new Float32Array(4096),map=new Float32Array(16*16*3);
 let ySum=0,squared=0,warm=0,chroma=0,edges=0,inside=0,energy=0;
 for(let i=0;i<4096;i++){
  const r=pixels[i*4],g=pixels[i*4+1],b=pixels[i*4+2],x=i%64,y=i>>6;
  const l=r*.299+g*.587+b*.114;
  light[i]=l;ySum+=l;squared+=l*l;warm+=r-b;chroma+=Math.max(r,g,b)-Math.min(r,g,b);
  const block=((y>>2)*16+(x>>2))*3;
  map[block]+=r/16;map[block+1]+=g/16;map[block+2]+=b/16;
  const d=(x?Math.abs(l-light[i-1]):0)+(y?Math.abs(l-light[i-64]):0);
  edges+=d>45;energy+=d;
  if(x>=16&&x<48&&y>=16&&y<48)inside+=d;
 }
 const avg=ySum/4096,spread=Math.sqrt(Math.max(0,squared/4096-avg*avg));
 const temp=warm/4096,sat=chroma/4096,detail=edges/4096,center=energy?inside/energy:.25;
 const traits=[
  temp>14?'Warm palette':temp< -14?'Cool palette':'Balanced temperature',
  sat<28?'Muted color':sat>76?'Saturated color':'Moderate saturation',
  spread>66?'Strong value contrast':spread<38?'Narrow value range':'Midrange contrast',
  avg>159?'Light values':avg<96?'Dark values':'Midtone emphasis',
  detail>.23?'Frequent sharp transitions':detail<.06?'Broad quiet areas':'Mixed edges',
  ...(center>.46?['Detail concentrated centrally']:center<.12?['Detail near the borders']:[])
 ];
 return {palette,traits,shortSide,map,vector:[clip((temp+60)/120),clip(sat/130),clip(spread/95),avg/255,clip(detail/.45),clip(center/.65)]};
}
export function describeImage(im){
 const c=document.createElement('canvas');c.width=c.height=64;
 const g=c.getContext('2d');g.drawImage(im,0,0,64,64);
 return describePixels(g.getImageData(0,0,64,64).data,Math.min(im.width,im.height));
}
function distance(a,b){return mean(a.vector.map((x,i)=>Math.abs(x-b.vector[i])))}
function nearCopy(a,b){
 let diff=0;
 for(let i=0;i<a.map.length;i++)diff+=Math.abs(a.map[i]-b.map[i]);
 return diff/a.map.length<5&&distance(a,b)<.055;
}
export function signature(rows){
 const recurring=new Map(),colors=[];
 for(const {index,stats} of rows){
  for(const trait of stats.traits){
   if(!recurring.has(trait))recurring.set(trait,[]);
   recurring.get(trait).push(index);
  }
  for(const [i,color] of stats.palette.entries()){
   const rgb=color.slice(1).match(/../g).map(v=>parseInt(v,16));
   const match=colors.find(c=>Math.hypot(...rgb.map((v,j)=>v-c.rgb[j]))<56);
   if(match)match.weight+=1/(1+i);else colors.push({rgb,color,weight:1/(1+i)});
  }
 }
 const traits=[...recurring].filter(([,ids])=>ids.length>=Math.max(2,Math.ceil(.6*rows.length)))
  .sort((a,b)=>b[1].length-a[1].length).slice(0,4);
 return {traits,colors:colors.sort((a,b)=>b.weight-a.weight).slice(0,6).map(c=>c.color)};
}
export function assess(works,anchor=-1){
 const ranked=works.map(({stats},index)=>({index,stats,
  distance:works[anchor]?distance(stats,works[anchor].stats):mean(works.map(w=>distance(stats,w.stats)))}));
 // Keep the artist's anchor, then the largest representative of each near-copy group.
 const representatives=[];
 for(const row of ranked.slice().sort((a,b)=>Number(b.index===anchor)-Number(a.index===anchor)||b.stats.shortSide-a.stats.shortSide)){
  const twin=representatives.find(r=>nearCopy(r.stats,row.stats));
  if(twin)row.twin=twin.index;else representatives.push(row);
 }
 const common=signature(representatives).traits.map(([label])=>label);
 const mid=representatives.map(r=>r.distance).sort((a,b)=>a-b)[Math.floor(representatives.length/2)];
 const sorted=representatives.sort((a,b)=>a.distance-b.distance||b.stats.shortSide-a.stats.shortSide);
 const ref=works[anchor]?.stats||sorted[0]?.stats;
 for(const row of ranked){
  const {index,stats}=row;
  const match=stats.traits.filter(t=>(anchor>=0?ref.traits:common).includes(t)).slice(0,2);
  const change=stats.traits.filter(t=>!ref.traits.includes(t)).slice(0,2);
  const isFar=representatives.length>=3&&row.distance>(anchor>=0 ? .30 : Math.max(.23,mid*1.55));
  if(index===anchor){
   row.choice='keep';row.reason='Your anchor for this collection.';
  }else if(row.twin!=null){
   row.choice='hold';row.reason='Very similar to work '+(row.twin+1)+'. Choose one to avoid repeating the same composition.';
  }else if(isFar){
   row.choice='review';row.reason=(change.join(' and ')||'The tonal balance')+' differs from '+(anchor>=0?'your anchor.':'the central group.')+' Keep it if that contrast matters.';
  }else{
   row.choice='keep';row.reason=match.length?'Shares '+match.join(' and ').toLowerCase()+(anchor>=0?' with your anchor.':'.'):stats.traits.slice(0,2).join(' · ')+'. '+(works.length<3?'Add more pieces to test the pattern.':'Adds variation within the set.');
  }
 }
 return ranked;
}

// AI suggestions are scoped to the exact reviewed IDs. A later manual addition
// outside that review is never silently promoted by an old recommendation.
export function proposal(rows,anchor,review){
 const selected=new Set();
 if(rows[anchor])selected.add(anchor);
 const ranked=rows.slice().sort((a,b)=>a.distance-b.distance);
 for(const r of ranked){
  const opinion=review?.pieces.find(p=>p.index===r.index);
  if(review&&!opinion)continue;
  if((!review&&r.twin!=null)||selected.size>=limit)continue;
  if((opinion?.choice||r.choice)==='keep')selected.add(r.index);
 }
 return selected;
}

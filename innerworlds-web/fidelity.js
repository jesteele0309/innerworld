import {combinePixels} from './regions.js';

const luma=(p,i=0)=>Math.round(.299*p[i]+.587*p[i+1]+.114*p[i+2]);
const stops=[0,.04,.16,.36,.64,.84,.96,1];

// Sort by value, not hue. Average seven percentile bands rather than copying
// spatial details. Ignore transparent pixels when measuring the distribution.
export function tones(pixels){
 const bins=Array.from({length:256},()=>[0,0,0,0]);
 let total=0;
 for(let i=0;i<pixels.length;i+=4){
  const weight=pixels[i+3]/255;
  if(!weight)continue;
  const bin=bins[luma(pixels,i)];
  for(let c=0;c<3;c++)bin[c]+=pixels[i+c]*weight;
  bin[3]+=weight;total+=weight;
 }
 if(!total)throw Error('Choose an image with visible pixels.');
 const result=[];
 for(let j=1;j<stops.length;j++){
  const band=[0,0,0],start=total*stops[j-1],end=total*stops[j];
  let seen=0;
  for(const bin of bins){
   const n=bin[3];
   if(!n)continue;
   const count=Math.max(0,Math.min(end,seen+n)-Math.max(start,seen));
   if(count)for(let c=0;c<3;c++)band[c]+=bin[c]*count/n;
   seen+=n;
  }
  result.push(band.map(v=>Math.round(v/(end-start))));
 }
 return result;
}

export function notes(bands){
 const temp=([r,,b])=>r-b>12?'warm':b-r>12?'cool':'neutral';
 const contrast=luma(bands[5])-luma(bands[1]);
 return 'Use '+temp(bands[5])+' highlights and '+temp(bands[1])+' shadows with '+
  (contrast>155?'strong contrast':contrast<75?'a narrow value range':'distinct midtones')+'.';
}

export function compose(subject,keep,direction){
 if(!subject.trim())throw Error('Describe your subject first.');
 const result=[subject.trim(),keep.trim()?'Keep '+keep.trim().replace(/[.]+$/,'')+'.':'',direction.trim()].filter(Boolean).join('\n');
 if(result.length>720)throw Error('Shorten the direction or description to fit 720 characters.');
 return result;
}

// Piecewise gradient map with a luminance residual to retain local texture.
// Merge tied stops so a solid source cannot produce a divide by zero.
export function borrow(pixels,w,h,bands,amount,area=null){
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<=0||h<=0||pixels.length!==w*h*4||
    !Number.isFinite(amount)||amount<0||amount>100||!Array.isArray(bands)||bands.length!==7||
    !bands.every(row=>row.length===3&&row.every(v=>Number.isFinite(v)&&v>=0&&v<=255)))
  throw Error('Invalid color proof settings.');
 const points=[];
 tones(pixels).forEach((row,i)=>{
  const x=luma(row),last=points.at(-1);
  if(last&&x<=last.x){
   last.n++;
   last.rgb=last.rgb.map((v,c)=>v+(bands[i][c]-v)/last.n);
  }else points.push({x,n:1,rgb:bands[i]});
 });
 const table=Array.from({length:256},(_,x)=>{
  const a=points.findLast(p=>p.x<=x)||points[0],b=points.find(p=>p.x>=x)||points.at(-1);
  const t=a===b?0:(x-a.x)/(b.x-a.x);
  const rgb=a.rgb.map((v,c)=>v+(b.rgb[c]-v)*t);
  const shift=(x-luma(rgb))*.3;
  return rgb.map(v=>v+shift);
 });
 const out=new Uint8ClampedArray(pixels);
 for(let i=0;i<out.length;i+=4){
  if(!out[i+3])continue;
  const rgb=table[luma(out,i)];
  for(let c=0;c<3;c++)out[i+c]+=(rgb[c]-out[i+c])*amount/100;
 }
 return area===null?{pixels:out,preserved:0}:combinePixels(pixels,out,w,h,area,.1);
}


// Map a selected pigment across its lit and shaded variations. A saturated
// source uses hue and saturation so neutral highlights stay out of the edit.
// Low-chroma selections use value as well, to separate darks from lights.
export function matchColor(pixels,w,h,from,to,amount,area=null){
 if(![from,to].every(v=>/^#[a-f0-9]{6}$/i.test(v))||
    ![w,h].every(n=>Number.isInteger(n)&&n>0)||pixels.length!==w*h*4||
    !Number.isFinite(amount)||amount<0||amount>100)throw Error('Check the color selection.');
 const rgb=v=>v.slice(1).match(/../g).map(x=>parseInt(x,16));
 const src=rgb(from),target=rgb(to),base=luma(src);
 const span=Math.max(...src)-Math.min(...src),saturated=span>30;
 const sat=span/Math.max(1,Math.max(...src));
 const hue=Math.atan2(1.732*(src[1]-src[2]),2*src[0]-src[1]-src[2]);
 const out=new Uint8ClampedArray(pixels);
 const weights=new Float32Array(w*h);
 if(from!==to&&amount)for(let i=0;i<out.length;i+=4){
  if(!pixels[i+3])continue;
  const r=pixels[i],g=pixels[i+1],b=pixels[i+2],y=luma(pixels,i);
  const high=Math.max(r,g,b),chroma=high-Math.min(r,g,b);
  let distance;
  if(saturated){
   const angle=Math.atan2(1.732*(g-b),2*r-g-b);
   distance=4*(1-Math.cos(angle-hue))+1.35*Math.abs(sat-chroma/Math.max(1,high));
  }else distance=Math.hypot(r-src[0],g-src[1],b-src[2])/105;
  const u=Math.max(0,Math.min(1,(1-distance)/.65));
  weights[i/4]=u*u*(3-2*u)*(saturated?Math.min(1,chroma/18):1);
 }
 for(let j=0;j<weights.length;j++){
  const i=j*4;
  if(!pixels[i+3]||!weights[j])continue;
  let mask=weights[j];
  if(j>=w&&j<weights.length-w&&j%w>0&&j%w<w-1){
   const near=(weights[j-1]+weights[j+1]+weights[j-w]+weights[j+w]+
    weights[j-w-1]+weights[j-w+1]+weights[j+w-1]+weights[j+w+1])/8;
   if(near<.08)mask*=.15;
   else if(near>.8)mask=Math.max(mask,near);
   else mask*=.8+.2*near;
  }
  const weight=mask*amount/100;
  if(!weight)continue;
  const y=luma(pixels,i);
  const light=(y-base)*(y<base?Math.min(2,Math.max(.8,luma(target)/Math.max(1,base))):.65);
  for(let c=0;c<3;c++)out[i+c]+=(target[c]+light-out[i+c])*weight;
 }
 return area===null?{pixels:out,preserved:0}:combinePixels(pixels,out,w,h,area,.1);
}

// Selective impulse suppression. Use a real neighboring pixel at median
// brightness, never an average across a strong boundary.
export function cleanDraft(pixels,w,h,area=null){
 if(![w,h].every(n=>Number.isInteger(n)&&n>0)||pixels.length!==w*h*4)throw Error('Invalid draft.');
 const out=new Uint8ClampedArray(pixels),neighbors=[];
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
  const i=(y*w+x)*4;
  if(pixels[i+3]!==255)continue;
  let n=0;
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
   const k=i+(dy*w+dx)*4;
   if(pixels[k+3]===255)neighbors[n++]=k;
  }
  if(n!==9)continue;
  neighbors.sort((a,b)=>luma(pixels,a)-luma(pixels,b));
  const k=neighbors[4],spread=luma(pixels,neighbors[6])-luma(pixels,neighbors[2]);
  if(Math.abs(luma(pixels,i)-luma(pixels,k))>Math.max(18,spread*1.8))
   for(let c=0;c<3;c++)out[i+c]=pixels[k+c];
 }
 return area===null?{pixels:out,preserved:0}:combinePixels(pixels,out,w,h,area,.1);
}

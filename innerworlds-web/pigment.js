// Per-artist radial basis regression. The input is a normalized value and two
// opponent colors. Learn a continuous RGB map, with a neutral prior in empty
// regions. Sample each work equally so large files cannot dominate the model.
import {photo} from './engine.js';
const clamp=x=>Math.min(1,Math.max(0,x));
const luma=(r,g,b)=>.299*r+.587*g+.114*b;
const centers=[];
for(let i=0;i<9;i++)for(const [u,v] of [[0,0],[.35,0],[-.35,0],[0,.35],[0,-.35],[.34,-.34],[-.34,.34]])centers.push([i/8,u,v]);
function exposure(pixels){
 const bins=new Uint32Array(256);
 for(let i=0;i<pixels.length;i+=4)bins[Math.round(luma(pixels[i],pixels[i+1],pixels[i+2]))]++;
 function percentile(q){
  let sum=0;
  for(let i=0;i<256;i++){sum+=bins[i];if(sum>=q*pixels.length/4)return i/255}
  return 1;
 }
 const low=percentile(.03),high=percentile(.97);
 return [low,Math.max(.28,high-low)];
}
function features(r,g,b,[low,span],out){
 const y=luma(r,g,b),value=.7*clamp((y-low)/span)+.3*y;
 const u=r-y,v=b-y;
 let total=0;
 for(let i=0;i<centers.length;i++){
  const c=centers[i];
  out[i]=Math.exp(-42*(value-c[0])**2-9*((u-c[1])**2+(v-c[2])**2));
  total+=out[i];
 }
 for(let i=0;i<out.length;i++)out[i]/=total;
}
export function trainPigment(works){
 if(!works.length)throw Error('Add artwork first.');
 const n=centers.length,weights=new Float64Array(n*3),x=new Float64Array(n);
 // Start with a neutral tone curve. Fit its color and value response by SGD.
 centers.forEach(([y],i)=>weights.fill(y,i*3,i*3+3));
 const light=works.map(exposure);
 let seed=17;
 for(let step=0;step<22000;step++){
  const k=step%works.length,p=works[k];
  seed=(Math.imul(1664525,seed)+1013904223)>>>0;
  const at=4*Math.floor(seed/4294967296*(p.length/4));
  features(p[at]/255,p[at+1]/255,p[at+2]/255,light[k],x);
  for(let c=0;c<3;c++){
   let y=0;
   for(let i=0;i<n;i++)y+=weights[i*3+c]*x[i];
   const delta=(p[at+c]/255-y)*(.44-.38*step/22000);
   for(let i=0;i<n;i++)weights[i*3+c]+=delta*x[i];
  }
 }
 return {version:1,count:works.length,weights:Array.from(weights,w=>+w.toFixed(5))};
}
// Evaluate the fitted network on a lattice once, then interpolate per pixel.
export function transform(pixels,model,amount){
 if(!amount)return;
 const mix=clamp(amount/100),light=exposure(pixels),N=20,L=N+1;
 const lut=new Float32Array(L**3*3),x=new Float64Array(centers.length);
 for(let r=0;r<L;r++)for(let g=0;g<L;g++)for(let b=0;b<L;b++){
  features(r/N,g/N,b/N,light,x);
  const base=3*((r*L+g)*L+b);
  for(let i=0;i<x.length;i++)for(let c=0;c<3;c++)lut[base+c]+=x[i]*model.weights[3*i+c]*255;
 }
 for(let i=0;i<pixels.length;i+=4){
  const r=pixels[i]*N/255,g=pixels[i+1]*N/255,b=pixels[i+2]*N/255;
  const R=Math.min(N-1,r|0),G=Math.min(N-1,g|0),B=Math.min(N-1,b|0);
  const u=r-R,v=g-G,w=b-B;
  for(let c=0;c<3;c++){
   let result=0;
   for(let a=0;a<2;a++)for(let d=0;d<2;d++){
    const j=3*(((R+a)*L+G+d)*L+B)+c;
    result+=(a?u:1-u)*(d?v:1-v)*((1-w)*lut[j]+w*lut[j+3]);
   }
   pixels[i+c]+=mix*(result-pixels[i+c]);
  }
 }
}
async function sampleCanvas(src,limit){
 const im=await photo(src),canvas=document.createElement('canvas');
 const scale=Math.min(1,limit/Math.max(im.width,im.height));
 canvas.width=Math.max(1,Math.round(im.width*scale));canvas.height=Math.max(1,Math.round(im.height*scale));
 const ctx=canvas.getContext('2d');
 ctx.drawImage(im,0,0,canvas.width,canvas.height);
 return {ctx,canvas,frame:ctx.getImageData(0,0,canvas.width,canvas.height)};
}
export async function fitArtwork(srcs){
 const works=[];
 for(const src of srcs)works.push((await sampleCanvas(src,160)).frame.data);
 return trainPigment(works);
}
export async function applyPigment(src,model,strength,limit=2400){
 if(!model||!strength)return src;
 const {ctx,canvas,frame}=await sampleCanvas(src,limit);
 transform(frame.data,model,strength);ctx.putImageData(frame,0,0);
 return canvas.toDataURL('image/jpeg',.95);
}

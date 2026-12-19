// A small autoregressive texture model learned from this image only.
// It predicts a distribution over signed surface residuals, conditioned on
// local value, edge strength and the two previously drawn neighbours.
import {combinePixels} from './regions.js';
import {grade,tuning,frameSize} from './living.js';

const levels=[-24,-10,-4,0,4,10,24];
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
function random(seed){
 let n=seed>>>0;
 return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296};
}
function signals(p,w,h){
 const y=new Float32Array(w*h),res=new Int8Array(w*h),tone=new Uint8Array(w*h);
 for(let i=0,j=0;i<y.length;i++,j+=4)y[i]=.299*p[j]+.587*p[j+1]+.114*p[j+2];
 for(let i=0;i<y.length;i++){
  const a=i%w?y[i-1]:y[i],b=(i+1)%w?y[i+1]:y[i];
  const c=i>=w?y[i-w]:y[i],d=i+w<y.length?y[i+w]:y[i];
  const r=y[i]-(a+b+c+d)/4;
  res[i]=r<-17?0:r<-7?1:r<-2?2:r<2?3:r<7?4:r<17?5:6;
  tone[i]=Math.min(3,y[i]>>6)*2+Number(Math.abs(a-b)+Math.abs(c-d)>30);
 }
 return {res,tone};
}

// One hidden layer with a categorical output. Cache the conditional
// distributions after fitting so interactive sampling stays inexpensive.
export function fitSurface(p,w,h){
 if(!w||!h||p.length!==4*w*h)throw Error('This surface could not be read.');
 const {res,tone}=signals(p,w,h),rand=random(117),H=10;
 const weights=n=>Float64Array.from({length:n},()=>rand()*.34-.17);
 const input=weights(22*H),output=weights(H*7),bias=new Float64Array(7);
 const hidden=new Float64Array(H),prob=new Float64Array(7);
 function predict(t,l,u){
  for(let i=0;i<H;i++)hidden[i]=Math.tanh(input[t*H+i]+input[(8+l)*H+i]+input[(15+u)*H+i]);
  let sum=0;
  for(let j=0;j<7;j++){
   let v=bias[j];
   for(let i=0;i<H;i++)v+=output[i*7+j]*hidden[i];
   sum+=prob[j]=Math.exp(v);
  }
  for(let j=0;j<7;j++)prob[j]/=sum;
 }
 for(let step=0;step<10000;step++){
  const k=Math.floor(rand()*res.length),t=tone[k],l=k%w?res[k-1]:3,u=k>=w?res[k-w]:3;
  predict(t,l,u);
  const rate=.036/(1+step/5000);
  for(let j=0;j<7;j++){prob[j]-=Number(res[k]===j);bias[j]-=rate*prob[j]}
  for(let i=0;i<H;i++){
   let delta=0;
   for(let j=0;j<7;j++){
    delta+=output[i*7+j]*prob[j];
    output[i*7+j]-=rate*prob[j]*hidden[i];
   }
   delta*=rate*(1-hidden[i]*hidden[i]);
   input[t*H+i]-=delta;input[(8+l)*H+i]-=delta;input[(15+u)*H+i]-=delta;
  }
 }
 const table=new Float32Array(8*7*7*7);
 for(let k=0;k<392;k++){
  predict(Math.floor(k/49),Math.floor(k/7)%7,k%7);
  let sum=0;
  for(let j=0;j<7;j++)table[k*7+j]=sum+=prob[j];
 }
 return table;
}

export function sampleSurface(table,p,w,h,seed){
 const {tone}=signals(p,w,h),rand=random(seed),out=new Uint8Array(w*h);
 for(let i=0;i<out.length;i++){
  const l=i%w?out[i-1]:3,u=i>=w?out[i-w]:3;
  const offset=(tone[i]*49+l*7+u)*7,r=rand();
  let j=0;while(j<6&&table[offset+j]<r)j++;
  out[i]=j;
 }
 return {w,h,values:Int8Array.from(out,j=>levels[j])};
}

export const looks=['Glaze','Raking light','Dry brush'];
export function draftPlan(settings,words,choices,strength){
 if(!Array.isArray(choices)||choices.length!==3||!Array.from(choices).every(x=>[0,1,2,3].includes(x))||
  !Number.isInteger(strength)||strength<0||strength>100)throw Error('Review the draft settings.');
 const [color,light,texture]=choices,s=strength/100;
 const t=tuning(settings),has=re=>re.test(words.toLowerCase());
 const warm=has(/\b(cool|indigo|blue|violet)\b/)?-24:has(/\b(warm|copper|gold|amber)\b/)?24:0;
 const side=has(/\bleft\b/)?-1:has(/\bright\b/)?1:0;
 const grain=has(/\b(smooth|silk|polished)\b/)?.35:has(/\b(linen|rough|grain|canvas|textured)\b/)?1.4:1;
 const adjust=(v,d,min,max)=>clamp(Math.round(v+d*s),min,max);
 return {settings:{...t,warmth:color===3?t.warmth:adjust(t.warmth,warm+[14,-19,4][color],-100,100),
  tone:color===3?t.tone:adjust(t.tone,[24,44,68][color],0,100),
  light:light===3?t.light:adjust(t.light,side?side*[14,68,36][light]:[-14,68,-36][light],-100,100),
  contrast:light===3?t.contrast:adjust(t.contrast,[-8,24,10][light],-70,70)},
  amount:s*grain*[.38,.89,1.65,0][texture],texture};
}

export function develop(p,w,h,plan,colors,surface,area){
 // Composite last so neither the new surface nor the grade can cross a lock.
 if(area&&plan.settings.frame!=='original')throw Error('Keep the original frame for protected areas.');
 const {pixels}=grade(p,w,h,plan.settings,colors,null);
 if(plan.amount)for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i+=4){
  const k=Math.floor(y*surface.h/h)*surface.w+Math.floor(x*surface.w/w);
  const d=surface.values[k]*plan.amount;
  for(let j=i;j<i+3;j++)pixels[j]+=d;
 }
 return area?combinePixels(p,pixels,w,h,area):{pixels,preserved:0,editable:w*h};
}

export function readFrame(image,frame,limit=Infinity){
 const [w,h]=frameSize(image.naturalWidth,image.naturalHeight,frame);
 if(w*h>16777216&&limit===Infinity)throw Error('Open an image up to 16 megapixels for full-size review.');
 const c=document.createElement('canvas'),s=Math.min(1,limit/Math.max(w,h));
 c.width=Math.max(1,Math.round(w*s));c.height=Math.max(1,Math.round(h*s));
 const g=c.getContext('2d',{willReadFrequently:true});
 g.drawImage(image,(image.naturalWidth-w)/2,(image.naturalHeight-h)/2,w,h,0,0,c.width,c.height);
 return g.getImageData(0,0,c.width,c.height);
}

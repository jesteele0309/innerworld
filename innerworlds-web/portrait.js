import {combinePixels} from './regions.js';

function check(data,w,h,{x,y,size}){
 if(![w,h,x,y,size].every(Number.isInteger)||x<0||y<0||size<16||x+size>w||y+size>h||
    data.length!==w*h*4)throw Error('Select a square inside the image.');
}

// Area average when shrinking. Interpolate between pixel centers when enlarging.
function resize(data,stride,channels,x,y,size,n){
 const rgb=new Uint8Array(n*n*3),step=size/n;
 const spans=Array.from({length:n},(_,i)=>{
  if(step<1){
   const mid=Math.min(size-1,Math.max(0,(i+.5)*step-.5)),a=Math.floor(mid);
   return [[a,1-(mid-a)],[Math.min(size-1,a+1),mid-a]];
  }
  const start=i*step,end=Math.min(size,(i+1)*step),parts=[];
  for(let k=Math.floor(start);k<end;k++)parts.push([k,(Math.min(end,k+1)-Math.max(start,k))/step]);
  return parts;
 });
 let i=0;
 for(const rows of spans)for(const cols of spans){
  let r=0,g=0,b=0;
  for(const [dy,fy] of rows)for(const [dx,fx] of cols){
   const index=((y+dy)*stride+x+dx)*channels,weight=fy*fx;
   r+=weight*data[index];g+=weight*data[index+1];b+=weight*data[index+2];
  }
  rgb[i++]=Math.round(r);rgb[i++]=Math.round(g);rgb[i++]=Math.round(b);
 }
 return rgb;
}

export function extract(data,w,h,box,mode){
 check(data,w,h,box);
 const {x,y,size}=box;
 if(mode==='preserve')return resize(data,w,4,x,y,size,512);
 if(mode!=='study')throw Error('Unknown preview mode.');
 // Suppress malformed fine detail before the generative prior. Identity can change.
 const coarse=resize(data,w,4,x,y,size,16);
 return resize(coarse,16,3,0,0,16,512);
}

export function blend(data,w,h,box,edit,amount,area){
 check(data,w,h,box);
 const {x,y,size}=box,n=Math.sqrt(edit.length/3);
 if(n!==512||!Number.isFinite(amount)||amount<0||amount>100)throw Error('Invalid detail.');
 const rgb=resize(edit,n,3,0,0,n,size),pixels=new Uint8ClampedArray(data);
 for(let j=0,k=0;j<size;j++)for(let i=0;i<size;i++,k+=3){
  const offset=((y+j)*w+x+i)*4;
  const dx=(i+.5)/size-.5,dy=(j+.5)/size-.5;
  const d=Math.hypot(dx/.34,(dy-.025)/.435);
  const t=Math.min(1,Math.max(0,(1-d)/.32)),weight=t*t*(3-2*t)*amount/100;
  for(let c=0;c<3;c++)pixels[offset+c]+=weight*(rgb[k+c]-data[offset+c]);
 }
 return area?combinePixels(data,pixels,w,h,area).pixels:pixels;
}

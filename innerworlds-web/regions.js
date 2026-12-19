// Integer percentages keep the same selection across preview sizes.
export const regionLimit=6;
export function regions(input){
 if(!input||!['hold','inside'].includes(input.mode)||!Array.isArray(input.boxes)||
    !input.boxes.length||input.boxes.length>regionLimit)return null;
 const boxes=[];
 for(const box of input.boxes){
  if(!box)return null;
  const {x,y,w,h}=box;
  if(![x,y,w,h].every(Number.isInteger)||x<0||y<0||w<1||h<1||x+w>100||y+h>100)return null;
  boxes.push({x,y,w,h});
 }
 return {mode:input.mode,boxes};
}
export function regionPrompt(input){
 const rule=regions(input);if(!rule)return '';
 const coords=rule.boxes.map(b=>`x ${b.x}–${b.x+b.w}%, y ${b.y}–${b.y+b.h}%`).join(' / ');
 const area=rule.mode==='inside'?'Change only the interior of these areas. Preserve everything outside.':'Keep these areas intact. Edit only outside them.';
 return `Maintain the exact camera position, framing, scale and registration of image 1. ${area} Coordinates from the top left, x across and y down: ${coords}. Do not draw boundaries or guides.`;
}
export function combinePixels(original,edit,width,height,input,falloff=.012){
 const rule=regions(input);
 if(!rule||!Number.isFinite(falloff)||falloff<0||falloff>1||![width,height].every(n=>Number.isInteger(n)&&n>0)||original.length!==width*height*4||edit.length!==original.length)
  throw Error('Invalid region or canvas size. The original artwork is unchanged.');
 const inside=rule.mode==='inside',feather=Math.max(1,Math.round(Math.min(width,height)*falloff));
 // Round hold areas out and edit areas in. Never blend on the protected side.
 const lo=inside?Math.ceil:Math.floor,hi=inside?Math.floor:Math.ceil;
 const boxes=rule.boxes.map(b=>[lo(b.x*width/100),lo(b.y*height/100),hi((b.x+b.w)*width/100)-1,hi((b.y+b.h)*height/100)-1]);
 const pixels=new Uint8ClampedArray(original);
 let preserved=0,editable=0;
 for(let y=0,i=0;y<height;y++)for(let x=0;x<width;x++,i+=4){
  let d=-Infinity;
  for(const [l,t,r,b] of boxes)d=Math.max(d,Math.min(x-l,r-x,y-t,b-y));
  if(inside?d<0:d>=0){preserved++;continue}
  editable++;
  const weight=Math.min(1,(inside?d+1:-d)/feather);
  for(let c=i;c<i+4;c++)pixels[c]=original[c]+(edit[c]-original[c])*weight;
 }
 if(!preserved||!editable)throw Error('Leave both protected and editable pixels on the canvas.');
 return {pixels,preserved,editable};
}

export async function restorePixels(original,result,input){
 const width=original.naturalWidth,height=original.naturalHeight;
 const canvas=document.createElement('canvas');
 canvas.width=width;canvas.height=height;
 const g=canvas.getContext('2d',{willReadFrequently:true});
 const read=()=>g.getImageData(0,0,width,height);
 g.drawImage(original,0,0);
 const base=read();
 g.clearRect(0,0,width,height);
 const scale=Math.max(width/result.width,height/result.height);
 const w=result.width*scale,h=result.height*scale;
 g.drawImage(result,(width-w)/2,(height-h)/2,w,h);
 const {pixels,preserved}=combinePixels(base.data,read().data,width,height,input);
 base.data.set(pixels);g.putImageData(base,0,0);
 const image=canvas.toDataURL('image/png');
 if(!image.startsWith('data:image/png;base64,'))throw Error('Could not preserve this canvas. The original is unchanged.');
 return {image,preserved};
}

export const finishes={warm:'Warmer light',cool:'Cooler shadows',ink:'Monochrome',soft:'Soften contrast'};
export function finishImage(im,kind){
 if(!Object.hasOwn(finishes,kind))throw Error('Choose a local adjustment.');
 const canvas=document.createElement('canvas');
 canvas.width=im.naturalWidth;canvas.height=im.naturalHeight;
 const g=canvas.getContext('2d');g.drawImage(im,0,0);
 const frame=g.getImageData(0,0,canvas.width,canvas.height),p=frame.data;
 for(let i=0;i<p.length;i+=4){
  const l=.299*p[i]+.587*p[i+1]+.114*p[i+2];
  if(kind==='warm'){p[i]+=l*.15;p[i+1]+=l*.045;p[i+2]-=l*.12}
  if(kind==='cool'){p[i]-=(255-l)*.09;p[i+2]+=(255-l)*.145}
  if(kind==='ink')p[i]=p[i+1]=p[i+2]=l;
  if(kind==='soft')for(let j=i;j<i+3;j++)p[j]=35+p[j]*.74;
 }
 g.putImageData(frame,0,0);
 return canvas;
}

import {planPainting,paint} from './painter.js';
import {cropRect} from './atelier-state.js';
export const art=[
 ['In the Blood','Painting','Warm','Ivory horse, indigo shadows, vermilion oil on linen','Courage','What would you try before you feel ready?','A turned head, just before the rest of the body follows.'],
 ['The Open Room','Photography','Blue','A red chair beside a linen curtain, sunlight on the sea','Change','What could you begin in an unfinished room?','A little air moves through the room before anything else changes.'],
 ['Against the Sun','Photography','Warm','Poppies against the blue, light passing through tissue-thin petals','Wonder','What ordinary thing caught you looking twice?','The more fragile the surface, the more light gets through.'],
 ['A Second Longer','Photography','Neutral','Black and white blurred portrait, double exposure in motion','Identity','Which version of yourself are you growing into?','Two moments fit inside one silhouette.'],
 ['Long Afternoon','Painting','Green','Olive hills, cypress trees and chalky strokes of ochre','Rest','Where could you leave a little space today?','The hills keep their distance. The eye gets to wander.'],
 ['Out of Line','Collage','Blue','Torn cobalt and blush paper, a single black circle','Play','What rule could you set aside for one hour?','A torn edge draws a line the ruler never would.'],
 ['Soft Metal','Object','Pink','Polished silver knot reflecting pale pink, surreal sculpture','Connection','What do you want to hold a little less tightly?','Each curve carries a reflection of another.'],
 ['Three at Noon','Painting','Warm','Three lemons on a table, ochre paint, deep ink shadows','Belonging','Whose company changes the light in the room?','Three separate shapes share one shadow.'],
 ['To the Moon','Architecture','Pink','Magenta stairs rising towards a white moon, sharp geometry','Possibility','Which small step would change your view?','The top of the staircase is out of sight.'],
 ['Offshore','Photography','Green','A solitary swimmer in deep turquoise water, a trail of foam','Freedom','Where do you feel most like yourself?','The wake shows how far a small movement travels.'],
 ['Updraft','Print','Blue','A red crowned crane, cream feathers on navy, woodblock texture','Trust','What could carry some of the weight today?','A wing depends on what the eye cannot see.'],
 ['In Her Wake','Photography','Warm','A dancer turning in a long crimson dress against charcoal','Expression','What would you like to say without words?','The fabric finishes a gesture the body has already left.']
].map(([title,type,color,desc,theme,question,line],i)=>({title,type,color,desc,theme,question,line,i,image:'art/study-'+i+'.webp'}));

export function localDay(d=new Date()){
 return new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,10);
}
export function todayArt(day,theme,liked=[]){
 if(theme)return art.find(a=>a.theme===theme);
 const index=Math.floor(Date.parse(day)/86400000);
 const priority=art.filter(a=>liked.includes(a.type));
 return index%3===0&&priority.length?priority[Math.floor(index/3)%priority.length]:art[index%art.length];
}
export function photo(src){
 return new Promise((ok,no)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=()=>no(Error('This image could not be read. Try a JPEG, WebP or PNG.'));im.src=src});
}
export async function resize(src,max=1120,budget=370000){
 const im=await photo(src);
 const canvas=document.createElement('canvas'), g=canvas.getContext('2d');
 for(let round=0;round<7;round++){
  const scale=Math.min(1,max/Math.max(im.width,im.height));
  canvas.width=Math.max(1,Math.round(im.width*scale));canvas.height=Math.max(1,Math.round(im.height*scale));
  g.fillStyle='#fff';g.fillRect(0,0,canvas.width,canvas.height);g.drawImage(im,0,0,canvas.width,canvas.height);
  const data=canvas.toDataURL('image/jpeg',.91-round*.055);
  if(data.length<budget)return data;
  max*=.85;
 }
 throw Error('Try a smaller image.');
}
export async function readImage(file,max=1600){
 if(!file.type.startsWith('image/')||file.size>32000000||file.type.includes('svg'))throw Error('Use a photo under 32 MB.');
 const url=URL.createObjectURL(file);
 try{return await resize(url,max,1600000)}finally{URL.revokeObjectURL(url)}
}
export function frame(canvas,im,z,x,y){
 const r=cropRect(im.width,im.height,z,x,y);
 canvas.width=Math.max(1,r.w);canvas.height=Math.max(1,r.h);
 canvas.getContext('2d').drawImage(im,r.x,r.y,r.w,r.h,0,0,r.w,r.h);
}
export function sample(rgb){
 const counts=new Map();let light=0,dark=0,contrast=0,edge=0,moment=0;
 for(let i=0;i<rgb.length;i+=4){
  const [r,g,b]=rgb.slice(i,i+3);
  const key=(r>>5)*64+(g>>5)*8+(b>>5);
  const a=counts.get(key)||[0,0,0,0];a[0]+=r;a[1]+=g;a[2]+=b;a[3]++;counts.set(key,a);
  const y=r*.299+g*.587+b*.114;light+=y>172;dark+=y<85;
  if(i%256){
   const delta=Math.abs(y-(rgb[i-4]*.299+rgb[i-3]*.587+rgb[i-2]*.114));
   contrast+=delta;edge+=delta>32;moment+=delta*(i%256/256);
  }
 }
 const n=rgb.length/4;
 const swatches=[...counts.values()].sort((a,b)=>b[3]-a[3]).map(a=>a.slice(0,3).map(v=>Math.round(v/a[3])));
 const chosen=[];
 for(const col of swatches){
  if(chosen.every(c=>Math.hypot(...col.map((v,i)=>v-c[i]))>65))chosen.push(col);
  if(chosen.length===5)break;
 }
 return {palette:chosen.map(c=>'#'+c.map(v=>v.toString(16).padStart(2,'0')).join('')),
 light:light/n,dark:dark/n,edge:edge/n,center:contrast?moment/contrast:.5};
}
export async function measure(src){
 const im=await photo(src), c=document.createElement('canvas');
 c.width=c.height=64;const g=c.getContext('2d');g.drawImage(im,0,0,64,64);
 return sample(g.getImageData(0,0,64,64).data);
}
export function palette(refs){
 const all=refs.filter(r=>r.role==='palette');
 return [...new Set((all.length?all:refs).flatMap(r=>r.stats.palette.slice(0,2)).concat(refs.flatMap(r=>r.stats.palette)))].slice(0,7);
}
export function reading(refs){
 if(!refs.length)return '';
 const mean=(k,role)=>{
  const f=refs.filter(r=>r.role===role);const a=f.length?f:refs;
  return a.reduce((sum,r)=>sum+r.stats[k],0)/a.length;
 };
 const left=mean('center','composition'),light=mean('light','light'),dark=mean('dark','light');
 return `Palette: ${palette(refs).join(' · ')}.
Light: ${dark>.24&&light>.24?'bold contrasts, bright highlights and deep shadows':dark>light?'low values with selective highlights':'light ground, restrained shadows'}.
Surface: ${mean('edge','texture')>.16?'frequent, abrupt changes in tone. Try broken marks':'broad shifts in tone. Try continuous sweeps'}.
Composition: strongest transitions ${left<.45?'to the left':left>.55?'to the right':'near the center'}.`;
}
export function studies(words,colors,mark){
 return [0,1,2,3].map(variant=>{
  const c=document.createElement('canvas');
  const plan=planPainting({day:words,palette:colors,mark,variant});
  c.width=plan.width;c.height=plan.height;paint(c.getContext('2d'),plan);
  return c.toDataURL('image/jpeg',.9);
 });
}

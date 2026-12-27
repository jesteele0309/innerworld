import {sample,photo} from './engine.js';
import {combinePixels,regions} from './regions.js';

export const lenses={composition:'Framing',palette:'Palette',light:'Light',values:'Value structure',edges:'Edge control',texture:'Surface'};
export const lensKeys=Object.keys(lenses);
const percent=n=>Math.round(n*100)+'%';
const zones=['upper left','top center','upper right','middle left','center','middle right','lower left','bottom center','lower right'];
const peak=a=>a.indexOf(Math.max(...a));

// Read at a fixed scale. Changes in luminance are evidence of visual activity,
// never evidence by themselves of a particular medium, motif or emotion.
export function studyPixels(rgba){
 if(rgba.length!==64*64*4)throw Error('Use a 64 × 64 sample.');
 const {palette,dark,light}=sample(rgba),values=[];
 const edge=Array(9).fill(0),tones=Array(9).fill(0),areas=Array(9).fill(0);
 let rx=0,ry=0,sharp=0,fine=0,weight=0;
 for(let i=0;i<4096;i++){
  const x=i%64,y=i>>6,z=Math.floor(y*3/64)*3+Math.floor(x*3/64);
  const [r,g,b]=rgba.subarray(i*4,i*4+3);
  const v=r*.299+g*.587+b*.114;
  values.push(v);tones[z]+=v;areas[z]++;
  const dx=x?Math.abs(v-values[i-1]):0,dy=y?Math.abs(v-values[i-64]):0;
  const delta=dx+dy;
  rx+=dx;ry+=dy;weight+=delta;edge[z]+=delta;
  if(delta>48)sharp++;
  else if(delta>12)fine++;
 }
 values.sort((a,b)=>a-b);
 const span=values[3891]-values[204],mass=tones.map((v,i)=>v/areas[i]);
 const focus=zones[peak(edge)],bright=zones[peak(mass)],dim=zones[peak(mass.map(v=>-v))];
 const contrast=Math.max(...mass)-Math.min(...mass),density=sharp/4096;
 const scattered=weight>0&&Math.max(...edge)/weight<.18;
 const direction=rx>ry*1.35?'vertical':ry>rx*1.35?'horizontal':'mixed';
 const c=palette.slice(0,4),flat=weight<4096;
 const rows={
  composition:[flat?'Little variation across the frame.':'Most tonal activity falls at the '+focus+'.',
   flat?'Leave a wide field of uninterrupted color around a small subject.':'Place the strongest visual activity at the '+focus+'. Leave breathing room opposite it.'],
  palette:[c.join(' · '),c.length<2?'Build a tonal study around '+c[0]+'.':
   'Anchor the palette in '+c[0]+', with '+c[1]+' as a counterpoint.'+(c[2]?' Reserve '+c[2]+' for a small accent.':'')],
  light:[contrast<20?'The nine large areas have similar average brightness.':'The '+bright+' is brightest on average. The '+dim+' is darkest.',
   contrast<20?'Keep illumination even. Let small shifts in value turn the forms.':'Concentrate luminosity at the '+bright+' and carry the deepest shadow toward the '+dim+'.'],
  values:[percent(dark)+' dark · '+percent(1-dark-light)+' midtone · '+percent(light)+' light.',
   span>165?'Group the darks into a connected shape. Set a few clear highlights against it.':dark>light?'Work in a low key with narrow steps between shadow planes.':'Compress the value range and preserve subtle differences within the light shapes.'],
  edges:[percent(density)+' of the sample has abrupt tonal transitions.',
   density>.2?'Use decisive, broken contours with a few deliberate interruptions.':'Lose secondary contours in adjacent tones. Save crisp edges for the focal detail.'],
  texture:[percent(fine/4096)+' moderate transitions. '+(flat?'Very little directional structure.':'Boundary orientation is '+direction+'.'),
   fine>1000?'Break long passages into irregular overlapping marks with visible changes in pressure.':'Keep large planes quiet. Let a few directional marks carry the surface.']
 };
 const risk=flat?'Very little tonal structure survives at thumbnail size.':scattered?'Sharp changes are spread across the image. Check whether they compete for attention.':
  contrast<20?'Light alone may not separate the main shapes.':'Check that the brightest area and the focal detail support the same intention.';
 const revision=flat?'Introduce one clear silhouette against the ground.':scattered?'Soften secondary edges and keep one sharply described focal detail.':
  contrast<20?'Lift one plane into the light while keeping the surrounding values close.':'Repeat the main light once at lower intensity, leaving the largest shadow intact.';
 return {palette:c,rows,risk,revision,metrics:{dark,light,density},strength:rows.composition[0]+' '+rows.values[0]};
}
export async function studyImage(src){
 const im=await photo(src),canvas=document.createElement('canvas');
 canvas.width=canvas.height=64;
 const g=canvas.getContext('2d');g.drawImage(im,0,0,64,64);
 return studyPixels(g.getImageData(0,0,64,64).data);
}
export function differences(now,before){
 const labels={dark:'Dark area',light:'Light area',density:'Abrupt edges'};
 return Object.entries(labels).map(([key,title])=>{
  const delta=Math.round((now.metrics[key]-before.metrics[key])*100);
  return title+' '+(delta>0?'+':'')+delta;
 }).join(' · ')+' percentage points.';
}
export function checkedArea(input){
 if(!input)return null;
 const safe=regions(input);
 if(!safe)throw Error('Check the size and position of each marked area.');
 const check=new Uint8ClampedArray(40000);
 combinePixels(check,check,100,100,safe);
 return safe;
}
export function directionPlan({direction,picks,keep,words,editing,area}){
 const selected=lensKeys.filter(k=>picks[k]);
 if(selected.some(k=>!picks[k].text.trim()))throw Error('Write a direction for each chosen quality or remove it.');
 const next=[direction.trim(),selected.length?'Prioritize these choices over general style guidance.':'',...selected.map(k=>lenses[k]+' · '+picks[k].label+' — '+picks[k].text.trim())].filter(Boolean).join('\n');
 if(next.length>3200)throw Error('Shorten the direction or select fewer qualities. The current canvas is unchanged.');
 if(keep.length>800||words.length>(editing?800:1650))throw Error('Shorten the brief or the protected details.');
 if(area&&!editing)throw Error('Choose an artwork before marking areas.');
 return {direction:next,keep,words,area:checkedArea(area)};
}

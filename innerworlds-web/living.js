import {regions,combinePixels} from './regions.js';

// Parameters describe an on-device proof, never a prediction of AI output.
export const controls=[
 ['warmth','Warmth',-100,100],['light','Light from left / right',-100,100],
 ['contrast','Contrast',-70,70],['grain','Surface grain',0,100],['tone','Palette influence',0,100]
];
export const presets={
 'Original':[0,0,0,0,0],'Stay close':[10,-14,6,18,8],
 'Shift the mood':[-38,56,12,7,32],'Take a leap':[30,-60,35,45,70]
};
export const cues={
 frame:'Give the silhouette a deliberate margin of negative space.',
 light:'Shape the volume with one directional light and a broad connected shadow.',
 palette:'Balance warm highlights with cool shadow planes.',
 surface:'Show how the material turns around the form.',
 edges:'Reserve the crispest contours for one focal detail.',
 restraint:'Use fewer accents and let the quiet areas breathe.'
};
export const frames={original:'Original',square:'Square · 1:1',portrait:'Portrait · 2:3',landscape:'Landscape · 3:2'};
export function tuning(t={}){
 const result={frame:Object.hasOwn(frames,t?.frame)?t.frame:'original'};
 for(const [key,,min,max] of controls)result[key]=Number.isInteger(t?.[key])?Math.min(max,Math.max(min,t[key])):0;
 return result;
}
export function hasEdit(t){
 return t.frame!=='original'||controls.some(([k])=>t[k]!==0);
}
export function frameSize(w,h,frame){
 const ratio=({square:1,portrait:2/3,landscape:3/2})[frame]||w/h;
 return [Math.max(1,Math.round(Math.min(w,h*ratio))),Math.max(1,Math.round(Math.min(h,w/ratio)))];
}
export function mixColors(a,b,ratio){
 const defaults=['#231e2b','#5f5063','#b47555','#eee1c8'];
 const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
 const color=(colors,i)=>/^#[0-9a-f]{6}$/i.test(colors?.[i])?colors[i]:defaults[i];
 return defaults.map((_,i)=>{
  const x=rgb(color(a,i)),y=rgb(color(b,i));
  return '#'+x.map((c,k)=>Math.round((c*ratio+y[k]*(100-ratio))/100).toString(16).padStart(2,'0')).join('');
 });
}
export function grade(source,w,h,input,colors,area){
 const t=tuning(input);
 if(area&&(!regions(area)||t.frame!=='original'))throw Error('Keep the original frame while protecting pixels.');
 const palette=colors.map(hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)));
 const luma=c=>c[0]*.299+c[1]*.587+c[2]*.114;
 palette.sort((a,b)=>luma(a)-luma(b));
 const out=new Uint8ClampedArray(source),opacity=t.tone*.01;
 for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i+=4){
  const value=(source[i]*.299+source[i+1]*.587+source[i+2]*.114)/255;
  const n=Math.imul(x+1,374761393)+Math.imul(y+2,668265263);
  const noise=((Math.imul(n^(n>>>13),1274126177)>>>0)/4294967296-.5)*t.grain*.62;
  const lift=(x/Math.max(w-1,1)-.5)*t.light*1.45+noise;
  const stop=Math.min(2,Math.floor(value*3)),frac=value*3-stop;
  for(let k=0;k<3;k++){
   const base=source[i+k],toned=palette[stop][k]*(1-frac)+palette[stop+1][k]*frac;
   out[i+k]=base+(toned-base)*opacity+(base-128)*t.contrast/100+lift+(1-k)*t.warmth*.54;
  }
 }
 return area?combinePixels(source,out,w,h,area):{pixels:out,preserved:0,editable:w*h};
}
export function renderProof(im,canvas,input,colors,area,limit=960){
 const [w,h]=frameSize(im.naturalWidth,im.naturalHeight,input.frame);
 const scale=Math.min(1,limit/Math.max(w,h));
 canvas.width=Math.max(1,Math.round(w*scale));canvas.height=Math.max(1,Math.round(h*scale));
 const g=canvas.getContext('2d',{willReadFrequently:true});
 if(!g)throw Error('Preview unavailable. The original and brief remain available in Studio.');
 g.drawImage(im,(im.naturalWidth-w)/2,(im.naturalHeight-h)/2,w,h,0,0,canvas.width,canvas.height);
 const image=g.getImageData(0,0,canvas.width,canvas.height);
 const result=grade(image.data,canvas.width,canvas.height,input,colors,area);
 image.data.set(result.pixels);g.putImageData(image,0,0);
 return result.preserved;
}
export const rubric=[['Creative intent',25],['Protected details',25],['Signature',20],['Material and light',20],['Originality',10]];
export function review(ratings,checks){
 if(!Array.isArray(ratings)||ratings.length!==5||!Array.from(ratings).every(n=>Number.isInteger(n)&&n>=1&&n<=5))return null;
 const score=Math.round(rubric.reduce((sum,[,weight],i)=>sum+weight*(ratings[i]-1)/4,0));
 const passed=ratings[1]===5&&['protected','privacy','history'].every(k=>checks?.[k]===true);
 return {score,passed,ratings:[...ratings],checks:{protected:checks?.protected===true,privacy:checks?.privacy===true,history:checks?.history===true}};
}
export function weightedLab(a){
 if(!Array.isArray(a)||a.length!==10||!Array.from(a).every(n=>Number.isInteger(n)&&n>=1&&n<=5))return null;
 const values=[a[8],a[9],a[6],(a[2]+a[3])/2,a[7]];
 return Math.round(rubric.reduce((s,[,w],i)=>s+w*(values[i]-1)/4,0));
}
export function checkBrief({words,keep,refs,area,frame}){
 const issues=[];
 if(words.trim().length<3)issues.push('Add a subject or one specific change before generation.');
 if(area&&frame!=='original')issues.push('Choose the original frame to keep marked pixels aligned.');
 const roles=refs.map(r=>r.role);
 if(['composition','light','subject'].some(r=>roles.filter(x=>x===r).length>1))
  issues.push('Two sources direct the same subject, light or framing. Specify which leads.');
 const changes=words.toLowerCase().replace(/\b(?:preserve|keep|retain|do not|don’t|leave)\b[^.,;\n]*/g,'');
 for(const noun of ['silhouette','pose','eye','background','palette','lighting','texture','frame','crop','fabric','color','face','gaze']){
  const test=new RegExp('\\b'+noun+'s?\\b','i');
  if(test.test(keep)&&test.test(changes)&&/\b(change|move|replace|remove|alter|shift|repaint|redraw|crop|erase|rotate|darken|lighten)\b/.test(changes))
   issues.push('The '+noun+' appears in both Keep and Change. Clarify the boundary.');
 }
 if(area&&/\b(crop|zoom|reframe|rotate)\b/.test(changes))issues.push('Reframing would move your pixel locks. Resolve this before editing.');
 return issues;
}
export function canvasPrefs(raw){
 const clean=x=>typeof x==='string'?x.replace(/[\x00-\x1f]/g,'').slice(0,60):'';
 const list=Array.isArray(raw?.filters)?raw.filters:[];
 return {cue:Object.hasOwn(cues,raw?.cue)?raw.cue:'',filters:list.filter(f=>f&&typeof f.name==='string'&&f.name.trim()).slice(0,32).map(f=>({
  name:clean(f.name),group:clean(f.group),query:clean(f.query),approved:f.approved===true,recipe:clean(f.recipe)
 }))};
}
export function scopedCue(data){
 if(data.variations?.enabled===false)return '';
 const s=data.s,v=s?.versions?.find(x=>x.id===s.active);
 for(const key of [v?.canvasCue,s?.canvasCue,data.canvasPrefs?.cue]){
  if(key==='off')return '';
  if(Object.hasOwn(cues,key))return cues[key];
 }
 return '';
}
export function libraryWorks(projects,filter){
 const needle=filter.query.trim().toLowerCase();
 return projects.filter(p=>!filter.group||p.atelier===filter.group).flatMap(p=>p.versions.flatMap((v,i)=>{
  const approved=review(v.canvasReview?.ratings,v.canvasReview?.checks)?.passed;
  if(filter.approved&&!approved||filter.recipe&&filter.recipe!==v.standard)return [];
  const tags=[p.title,p.atelier,p.day,v.kind,v.medium,v.canvasLabel,...(v.canvasColors||[])].join(' ').toLowerCase();
  return tags.includes(needle)?[{p,v,index:i}]:[];
 }));
}

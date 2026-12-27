import {works} from './turn-of-year.js';
import {seasonFor} from './calendar.js';

// All coordinates are fractions of the original, with the origin at top left.
export const fit={x:.5,y:.5,z:1};
export const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
export function localSource(src,origin){
 return typeof src==='string'&&(
  /^(moments\/[a-z]+\.(jpg|png|webp)|art\/study-\d+\.webp)$/.test(src)||
  /^data:image\/(jpeg|jpg|png|webp|avif);base64,/i.test(src)||
  !!(origin&&src.startsWith('blob:'+origin+'/')));
}
const stop=(x,y,z,title,copy)=>({x,y,z,title,copy});
export function nightRoad(date,hemisphere){
 const season=seasonFor(date,hemisphere)?.name;
 const light={
  Winter:'In the early dark, a single lit window can tell you how far you are from home.',
  Summer:'On a long evening, watch for the moment the first light comes on indoors.',
  Autumn:'Watch the evenings draw in. Which window lights up first on your walk home?',
  Spring:'As the days stretch, how far can you walk before the first lamp comes on?'
 };
 return {
  src:'moments/road.jpg',title:'Country Road in Provence by Night',
  credit:'Vincent van Gogh · 1890',alt:'Two walkers and a carriage on a pale road beneath a cypress, a bright star and an orange crescent.',
  url:'https://www.krollermuller.nl/en/collection/vincent-van-gogh-country-road-in-provence-by-night-km-108-488',
  source:'Kröller-Müller Museum',road:true,
  stops:[
   stop(.74,.845,3.7,'Two late walkers','Start with the sliver of road between their shoulders. How close would you have to walk to hear a whisper?'),
   stop(.87,.615,3.1,'Around the bend','A wheel and a line of yellow. Follow the curve of the road back toward the roof.'),
   stop(.54,.46,1.78,'A place made of memories','In May 1890, just before leaving Saint-Rémy, Van Gogh assembled an imagined landscape from his impressions of Provence.'),
   stop(.24,.19,2.8,'A star in daylight colors','Look for the greens between the rings of lemon yellow and blue. They turn up again in the road.'),
   stop(.71,.085,2.45,'The hour of blue',light[season]||'Tonight, look up from the glow of your screen. Where is the warmest light you can see?'),
   {...fit,title:'The road home',copy:'The cypress divides the sky. Down below, the two travelers still fit inside a single brush of shadow.'}
  ],
  question:'If you could walk beneath this sky with anyone tonight, who would it be?',
  direction:'Two small figures on a familiar path at dusk. Build the landscape from fragments of remembered places. Let a warm crescent balance one tall, dark shape.'
 };
}

// Focal points for the twelve bundled Studio studies, in engine.art order.
const studies=[
 [[.48,.38],[.61,.67],[.3,.6]],[[.38,.48],[.81,.72],[.17,.49]],
 [[.47,.3],[.7,.6],[.28,.67]],[[.56,.36],[.32,.6],[.73,.48]],
 [[.51,.7],[.3,.4],[.73,.28]],[[.33,.58],[.64,.31],[.71,.69]],
 [[.6,.32],[.38,.5],[.52,.7]],[[.33,.6],[.63,.54],[.51,.68]],
 [[.82,.16],[.3,.55],[.68,.7]],[[.52,.44],[.33,.28],[.68,.7]],
 [[.34,.48],[.76,.23],[.71,.65]],[[.76,.22],[.37,.55],[.72,.7]]
];
const sights={
 'chair.jpg':[[.46,.56,2.6,'The woven seat'],[.51,.16,2,'Ladder of light'],[.25,.8,2.4,'Red tiles']],
 'house.jpg':[[.47,.46,3,'Green shutters'],[.73,.6,2.3,'Beyond the corner'],[.35,.18,1.8,'Above the roof']],
 'gauguin.jpg':[[.48,.59,2.7,'Candlelight'],[.31,.38,2,'The curved arm'],[.66,.74,2.2,'Red and green']],
 'room.jpg':[[.16,.63,2.35,'An empty chair'],[.42,.34,2.1,'At the window'],[.82,.67,1.9,'The red cover']],
 'earth.png':[[.55,.33,3.25,'One blue world'],[.38,.7,2.2,'Dust and shadow'],[.54,.49,1.65,'The space between']],
 'earthset.jpg':[[.48,.52,3.5,'A thin arc'],[.65,.73,2.4,'On the near side'],[.47,.4,1.6,'The last light']],
 'cross.jpg':[[.2,.7,3,'At the waterline'],[.43,.35,2.5,'The standing figure'],[.65,.64,2.3,'The weight of the oars']]
};
export function artworkWalk(slide,issue){
 const end=issue.slides.at(-1);
 const file=slide.src.split('/').pop();
 const points=sights[file];
 const id=file.slice(0,-4);
 const curated=file.endsWith('.jpg')&&Object.hasOwn(works,id)?works[id][2]:null;
 const captions={
  'chair.jpg':['Find the pipe where the woven reeds change direction. What does a sitter leave behind?', 'Count the rungs of the chair. Then follow the yellow down a front leg.', 'Find where the red floor gives way to the cool wall.'],
  'earth.png':['Cover Earth with your thumb. How much color is left?', 'Follow the lip of a crater. Can you tell which way the light falls?', 'Trace the empty space between the blue curve and the gray one.'],
  'cross.jpg':['Look for the boot pushing against the ice. What does it take to keep this boat steady?', 'Trace the silhouette against the brightest clouds. Where does the painter want you to look?', 'Imagine taking the oars out of the picture. How much movement is left?']
 };
 const related=issue.slides.filter(s=>s.src===slide.src&&!s.pair);
 const study=studies[Number(slide.src.match(/study-(\d+)/)?.[1])];
 const stops=curated?curated.map(args=>stop(...args)):points?.map(([x,y,z,title],i)=>stop(x,y,z,title,captions[file]?.[i]||related[i]?.copy||[
  'Notice where the light catches first.','Follow one edge as it changes direction.','Look for a color that repeats across the frame.'
 ][i]));
 if(stops)stops.push({...fit,title:'The full work',copy:end.title});
 return {src:slide.src,title:slide.pair?'Vincent van Gogh, Van Gogh’s Chair, 1888':slide.credit,credit:'Daily Art Moment',alt:slide.pair?'A yellow chair with a woven seat and a pipe.':slide.alt,
  stops:stops||(study&&personalStops(study.map(([x,y])=>({x,y})))),
  question:end.title,direction:end.copy};
}

export function personalStops(points){
 const text=[
  ['Light','Look at the brightest marks here. Where does the light seem to come from?'],
  ['Color','Find the smallest shift in color. What changes if you imagine the colors on either side touching?'],
  ['Edges','Trace a boundary with your eye until it dissolves or turns a corner.']
 ];
 return [...points.map(({x,y},i)=>stop(x,y,[2.35,2.8,2.15][i],...text[i])),
  {...fit,title:'The full work',copy:'Which detail do you see first now?'}];
}

// Sample once at a small fixed size. Select separated neighborhoods rather than
// isolated hot pixels. This is a shallow visual relief, not scene reconstruction.
export function readSurface(pixels,side){
 const n=side*side,light=new Float32Array(n),color=new Float32Array(n);
 const edge=new Float32Array(n),depth=new Float32Array(n);
 for(let i=0;i<n;i++){
  const j=i*4,r=pixels[j],g=pixels[j+1],b=pixels[j+2],a=pixels[j+3]/65025;
  light[i]=(.2126*r+.7152*g+.0722*b)*a;
  color[i]=(Math.max(r,g,b)-Math.min(r,g,b))*a;
 }
 for(let i=0;i<n;i++){
  if(i%side&&i>=side)edge[i]=Math.abs(light[i]-light[i-1])+Math.abs(light[i]-light[i-side]);
 }
 const cells=[];
 for(let y=0;y<side;y++)for(let x=0;x<side;x++){
  let l=0,c=0,e=0,count=0;
  for(let v=Math.max(0,y-3);v<=Math.min(y+3,side-1);v++)
   for(let u=Math.max(0,x-3);u<=Math.min(x+3,side-1);u++){
    const k=v*side+u;l+=light[k];c+=color[k];e+=edge[k];count++;
   }
  const X=x/(side-1),Y=y/(side-1);
  const fade=Math.min(1,6*Math.min(X,Y,1-X,1-Y));
  depth[y*side+x]=fade*clamp(.3*Y+(.42*l+.16*c+.32*e)/count,0,1);
  if(fade===1)cells.push({x:X,y:Y,score:[l/count,c/count,e/count]});
 }
 const points=[];
 for(const [index,[x,y]] of [[.35,.32],[.7,.5],[.4,.7]].entries()){
  let best=-Infinity,choice={x,y};
  for(const cell of cells){
   if(points.some(p=>Math.hypot(p.x-cell.x,p.y-cell.y)<.3))continue;
   const score=cell.score[index]-.09*Math.hypot(cell.x-x,cell.y-y);
   if(score>best){best=score;choice={x:cell.x,y:cell.y}}
  }
  points.push(choice);
 }
 return {points,depth};
}

export function cameraAt(stops,position){
 const t=clamp(position,0,stops.length-1);
 const index=Math.floor(t),a=stops[index],b=stops[index+1];
 if(!b||t===index)return {...a};
 const f=t-index,s=f*f*(3-2*f);
 return {x:a.x+(b.x-a.x)*s,y:a.y+(b.y-a.y)*s,z:a.z*(b.z/a.z)**s};
}

export function frameFor(w,h,iw,ih,{x,y,z}){
 const scale=Math.min(w/iw,h/ih)*z;
 const width=iw*scale,height=ih*scale;
 const place=(box,size,center)=>size<=box?(box-size)/2:clamp(box/2-size*center,box-size,0);
 return {width,height,left:place(w,width,x),top:place(h,height,y)};
}

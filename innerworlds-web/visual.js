// Sync only stable, curated IDs. Labels and visual instructions stay separate
// so a feeling can inform a composition without naming it in an AI request.
const choice=(id,label,image,phrase,matches,colors)=>({id,label,image,phrase,matches,colors});
export const steps=[
 {name:'Imagery',question:'What draws you in?',items:[
  choice('horse','The horse',0,'A close crop with sculpted shadows',[7,10,4]),
  choice('swim','Open water',9,'A tiny focal point in a wide field',[1,8,4]),
  choice('poppy','Petal light',2,'Light through translucent layers',[1,7,10]),
  choice('motion','Double exposure',3,'One contour echoed out of register',[11,6,9]),
  choice('stairs','Impossible stairs',8,'Bold planes and a distant disc',[5,9,1]),
  choice('dance','Turning silk',11,'A sweeping diagonal with a trailing edge',[3,10,0])
 ]},
 {name:'Color',question:'Which colors belong together?',items:[
  choice('ink','Ink & copper',0,'Indigo, ivory and copper',[0,10,7],['#1e2c46','#f2e6cc','#b55b32','#51332d']),
  choice('pool','Tidal pool',9,'Deep teal, sea glass and foam',[9,1,4],['#073e40','#22817c','#b1d4c5','#efeede']),
  choice('saffron','High noon',7,'Saffron, ochre and plum',[7,2,4],['#f3bb29','#b56c1e','#fae7ab','#422d41']),
  choice('dust','Dust & rose',8,'Dusty rose, clay and wine',[8,6,11],['#763146','#bf6861','#e6b2ab','#f7dfbe']),
  choice('ash','Silver gelatin',3,'Charcoal, pewter and bone',[3,6,1],['#262625','#73746e','#b7b5aa','#eeeadd']),
  choice('chartreuse','Wild olive',4,'Olive, chartreuse and chalk',[4,7,9],['#373e23','#8c9355','#d8d573','#efe9d5'])
 ]},
 {name:'Texture',question:'What would you reach out to touch?',items:[
  choice('linen','Paint on linen',0,'Dry brush over visible linen',[0,4,7]),
  choice('paper','Torn paper',5,'Exposed paper fibers at torn edges',[5,10,4]),
  choice('chrome','Polished metal',6,'Mirror finishes with liquid reflections',[6,9,3]),
  choice('chalk','Broken chalk',4,'Chalk skipping over toothy paper',[4,0,7]),
  choice('silk','Silk folds',11,'Soft ridges catching a thread of light',[11,1,3]),
  choice('grain','Wood grain',10,'Carved lines and uneven ink',[10,5,0])
 ]},
 {name:'Feeling',question:'How should the work feel?',items:[
  choice('still','Calm',1,'Restful gaps between soft shapes',[1,9,4]),
  choice('play','Playful',5,'An unexpected jump in scale',[5,8,6]),
  choice('spark','Electric',11,'Sharp diagonals in quick succession',[11,0,2]),
  choice('hush','Wistful',3,'Soft focus and distant light',[3,1,9]),
  choice('awe','Awestruck',8,'An immense field around a single light',[8,9,1]),
  choice('soft','Tender',2,'One crisp detail with soft transitions',[2,10,1])
 ]},
 {name:'Interests',question:'What do you keep returning to?',items:[
  choice('fauna','Animals',10,'The gesture of an animal in motion',[10,0,11]),
  choice('place','Architecture',8,'A passage between built spaces',[8,1,5]),
  choice('couture','Fashion',11,'A silhouette shaped by drapery',[11,3,6]),
  choice('earth','Landscapes',4,'A landscape with a low horizon',[4,9,1]),
  choice('botany','Botany',2,'The unfolding structure of a flower',[2,4,7]),
  choice('table','Everyday objects',7,'A still life of ordinary objects',[7,6,1])
 ]},
 {name:'Influences',question:'Which approach would you borrow?',items:[
  choice('block','Woodblock prints',10,'Flat ink and precise cut lines',[10,5,0]),
  choice('dream','Surrealism',6,'A familiar form behaving impossibly',[6,8,3]),
  choice('paperart','Cut-paper collage',5,'Overlapping cut shapes',[5,8,10]),
  choice('cinema','Still photography',1,'Window light and deliberate framing',[1,9,2]),
  choice('oil','Oil painting',7,'Broad strokes building solid volumes',[7,0,4]),
  choice('blur','Motion studies',3,'Repeated outlines tracing movement',[3,11,9])
 ]}
];
export function visualChoices(input){
 if(!Array.isArray(input))return [];
 return steps.flatMap(({items},step)=>{
  const item=items.find(x=>input.includes(x.id));
  return item?[{...item,step}]:[];
 });
}
export const visualIds=input=>visualChoices(input).map(x=>x.id);

export function firstBrief(input){
 const choices=visualChoices(input);
 if(!choices.length)return '';
 const [image,color,texture,feeling,interest,influence]=steps.map((_,i)=>choices.find(c=>c.step===i));
 const subjects={horse:'an ivory horse',swim:'a lone swimmer',poppy:'poppies against the sky',motion:'a figure in motion',stairs:'a staircase under the moon',dance:'a dancer in silk'};
 const lower=c=>c.phrase[0].toLowerCase()+c.phrase.slice(1);
 const subject=interest?lower(interest):subjects[image?.id]||'a study in abstract shapes';
 const lines=['Compose '+subject+(image?' with '+lower(image):'')+'.'];
 if(color)lines.push('Build the palette around '+lower(color)+'.');
 if(texture)lines.push('Bring out '+lower(texture)+'.');
 if(feeling)lines.push('Create a sense of depth through '+lower(feeling)+'.');
 if(influence)lines.push('Borrow '+lower(influence)+' from '+influence.label.toLowerCase()+'.');
 return lines.join(' ');
}

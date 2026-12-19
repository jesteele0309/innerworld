import {birthday} from './birthday.js';
import {dailySelection} from './discovery.js';
import {projectImage} from './workspace.js';
import {art} from './engine.js';

// The four phases describe what an artist wants to do, independent of geography.
export const phases=[
 ['Explore','Find three possible beginnings. Keep the one that makes you curious.','Make a contact sheet of the three starts and circle the one to revisit.'],
 ['Experiment','Make a second version with just one decision reversed.','Show the pair to someone and ask what changed for them.'],
 ['Refine','Cover the busiest passage. Bring back only what you miss.','Choose a finished crop and write down what you protected in the edit.'],
 ['Exhibit','Give the work a title and place it beside a piece you made earlier.','Hang the pair at eye level. Write a two-line wall label for a visitor.']
].map(([name,ritual,action])=>({name,ritual,action}));

// The monthly theme stays steady as the daily exercise changes.
export const months=[
 ['The first mark','Let one small drawing set the terms for a series. Give yourself a surface you can fill before the kettle boils.','Pass a sheet around the table. Each person continues the last line without lifting the pencil.'],
 ['Almost touching','Look for the space between two people or objects. See how little you need to move one before the relationship changes.','Draw two halves of a conversation on separate sheets. Slide them together until they feel connected.'],
 ['An impossible scale','Take a detail from an ordinary day and give it the whole page. What changes when a button becomes a moon?','Trade tiny objects. Draw a borrowed object so large that its owner has to look twice.'],
 ['The body in motion','Trace a gesture from the shoulder. Follow it past the edge of the figure into the cloth, air or water around it.','One person moves a scarf slowly. Everyone draws the path it leaves behind.'],
 ['A surface to remember','Think of a texture you could recognize blindfolded. Give it one quiet neighbor so the difference is felt.','Collect two rubbings from the room and join them along a single uneven seam.'],
 ['A second voice','Return to a piece that feels too settled. Invite one interruption and let it change the rhythm.','Exchange tracing paper overlays. Add one form to a partner’s composition without marking their original.'],
 ['What the light kept','Find a place you remember through its light. Let one surviving color tell us the time of day.','Describe a window from memory. Ask a partner to paint the light from your description.'],
 ['The weight of color','Choose a color you rarely use. Give it a single decisive job in a composition you already know.','Share one vivid pigment. Try to make the smallest mark at the table the first one people see.'],
 ['The useful mistake','Look for a repeated shape in your recent work. Leave one irregularity visible and see what the eye does next.','Build a shared border from repeated stamps. Each person breaks the pattern once.'],
 ['A delicate balance','Place two unlikely works side by side. Let the smaller, quieter piece decide how much distance they need.','Make a table exhibition in pairs. Move the pieces until the space between them feels intentional.'],
 ['What stays hidden','Bring out a work you stopped showing. Decide which detail could invite someone in while leaving part of the story private.','Give each guest a paper window. Find a new composition inside a print they are happy to share.'],
 ['A year in fragments','Lay out a handful of studies. Look for a gesture that survived from one piece to the next, even when the subject changed.','Bring two studies from different months. Trace a shape that traveled between them onto a translucent sheet.']
].map(([title,reading,salon])=>({title,reading,salon}));

// Original symbolic studies. No birth date is inferred from a chosen sign.
export const signs=[
 ['Aries','The first gesture',0,'Charcoal and vermilion chalk','Draw a horse turning before its feet move. Let one red stroke carry the turn from ear to shoulder.','Where did your hand move before you had a plan?','232133 c23c25 d99d6e f6ead5'],
 ['Taurus','The weight of a pear',7,'Oil pastel on rough linen','Set a pear on folded linen. Press hard for the fruit and let the weave show through the cloth.','Which surface could you recognize by touch?','2d4233 8c974b d58e40 f3ddbb'],
 ['Gemini','Two versions of the truth',3,'Graphite and tracing paper','Draw a profile twice, once from sight and once from memory. Offset the sheets until a third expression appears.','What did the second drawing invent?','232536 717aa2 d29c98 ede8d7'],
 ['Cancer','A place at the table',1,'Gouache on warm paper','Paint an empty chair pulled slightly away from a table. Describe the person who left through a single object.','What made the room feel inhabited?','284252 739595 d69278 f4e1bf'],
 ['Leo','An entrance in red',11,'Opaque gouache and a flat brush','Crop a moving figure at the shoulder. Give the fabric one uninterrupted field of red against a quieter ground.','Which part of the image wants an audience?','311e35 a02e25 e8a032 f3dbc7'],
 ['Virgo','The crooked stitch',5,'Colored thread and pierced paper','Sew a row of measured marks across a torn edge. Let one stitch stray far enough to cast its own shadow.','Which imperfection would you keep?','333b36 807d58 b65b44 eae3cb'],
 ['Libra','A counterweight',6,'Cut paper and silver leaf','Balance a broad dark oval with a fleck of silver. Move the fleck until you feel the weight shift.','How much space did the smaller shape need?','342e45 8c8d9e d69695 f5e8db'],
 ['Scorpio','The hidden contour',10,'Indigo ink and a dry brush','Let a wing disappear into a field of ink. Recover a single feather by lifting the pigment while it is damp.','What did you choose to leave unseen?','171b30 453357 984130 eadaae'],
 ['Sagittarius','Beyond the margin',4,'Soft pastel on sanded paper','Draw a path that leaves the picture twice. Use a warm patch of earth to bring the eye back.','Where would the path take you next?','303943 747d48 c67940 f7e5b6'],
 ['Capricorn','A structure for climbing',8,'Graphite and a paper stencil','Build a staircase from one repeated shadow. Stop before it reaches the landing and leave the top open.','What is holding the composition together?','272733 686271 b77059 e6d8be'],
 ['Aquarius','An unfamiliar orbit',9,'Cyanotype blue and torn paper','Float a small human silhouette in an expanse of blue. Arrange three torn circles around the space it has left.','What changed when you moved the center?','152956 306f91 7db9b2 f3e7cb'],
 ['Pisces','The art of remembering',1,'Translucent watercolor and torn paper','Paint a room you miss entirely from memory. Let everything dissolve except the one detail you would recognize anywhere.','What stayed in focus?','347973 202644 f6e9ce']
].map(([name,title,image,material,exercise,question,colors])=>({
 name,title,image,material,exercise,question,palette:colors.split(' ').map(hex=>'#'+hex)
}));

// Twelve practical studio questions rotate from a different starting point
// for each sign. These are an editorial cycle, not a transit calculation.
const studioLetters=[
 'A new series can begin with a restriction. Give yourself seven postcard-sized surfaces and one tool. Which rule would you happily keep for a week?',
 'Before pricing a piece, count the invisible hours. Include the mockups, the failed studies and the time spent getting the color right.',
 'Tell the story of a single decision in your work. Write a caption about what you almost removed and why you let it stay.',
 'Find the smallest corner where you can leave a work unfinished overnight. Put tomorrow’s first tool there before you leave.',
 'Choose an experiment you would make even if nobody saw it. Give it the best hour of your studio week.',
 'Pick a task that keeps you away from making. Create one reusable template for it and spend the time you recover on a study.',
 'Invite one person whose eye you trust to look at a pair of studies. Ask which detail they remember the next morning.',
 'Name one part of your process you would share and one you want to protect. Put both boundaries into your next collaboration brief.',
 'Teach a technique in three photographs. Leave out the finished piece and see whether the sequence still makes sense.',
 'Choose three works for the kind of commission you want next. Lead with the one that shows the hardest decision you made.',
 'Imagine a room where your work would feel at home. Sketch how a visitor would meet the first piece and where they might pause.',
 'Revisit an abandoned idea. Keep one fragment for the next body of work and give yourself permission to put the rest away.'
];

export const validDay=day=>typeof day==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(day)&&
 day>='1970-01-01'&&Number.isFinite(Date.parse(day))&&new Date(day).toISOString().slice(0,10)===day;
export function stepDay(day,step){
 const date=new Date(day+'T12:00:00Z');
 date.setUTCDate(date.getUTCDate()+step);
 const next=date.toISOString().slice(0,10);
 return validDay(next)?next:day;
}

export function edition(data,day,chart=null){
 if(!validDay(day))throw RangeError('Choose a valid calendar day.');
 const page=birthday(day),month=months[page.month],settings=data.almanac||{};
 const sun=data.sky?.on&&data.sky.discovery&&data.sky.date&&signs.some(s=>s.name===chart?.sun?.name)?chart.sun.name:null;
 const lens=data.sky?.almanacSun&&sun?sun:settings.lens;
 const sign=signs.find(item=>item.name===lens);
 const reading=sign?studioLetters[(page.month+signs.indexOf(sign))%12]:month.reading;
 const phase=phases.find(p=>p.name===settings.phases?.[day.slice(0,7)])||phases[page.month%4];
 // The default view draws only on the visual parts of Today. A saved chart
 // affects this page only when the artist explicitly requests the Sun option.
 const daily=dailySelection(data,day,data.sky?.almanacSun&&sun?chart:null,null);
 const {practice,pick,profile}=daily,method=practice?.method||page.method;
 const selected=data.days[day]?.theme===pick.theme;
 const atlas=daily.fromAtlas;
 const reference=sign&&!selected&&!atlas?art[sign.image]:pick;
 const medium=sign?.material||method.material;
 const palette=sign?.palette||method.palette;
 const exercise=sign?.exercise||practice?.subject||page.study;
 const question=sign?.question||(selected?pick.question:profile?.question||page.question);
 const variation=sign?(practice?.variation||page.variation):method.lesson;
 // Only authored visual instructions enter the draft. Never paste a journal,
 // an intention, an artist's name, a date, or a chart into this string.
 const brief=[exercise,medium+'.',variation,'Palette '+palette.join(', ')+'.'].join(' ');
 return {month,reading,phase,sign,sun,exercise,variation,medium,palette,question,reference,brief,
  title:sign?.title||month.title,profile,practice,atlas,selected};
}

// A project belongs to the local date of its latest Folio save, even when
// its active version was made in another year. Exclude unfinished drafts.
export function yearInArt(data,year){
 const collection=Array.from({length:12},()=>({works:[],entries:[]}));
 const slot=day=>validDay(day)&&day.slice(0,4)===String(year)?collection[Number(day.slice(5,7))-1]:null;
 for(const project of data.projects){
  const target=slot(project.day);
  if(!target)continue;
  const image=projectImage(project);
  if(image)target.works.push({id:project.id,day:project.day,title:project.title,image});
 }
 for(const [day,entry] of Object.entries(data.days)){
  if(entry.note?.trim()||entry.saved)slot(day)?.entries.push(day);
 }
 for(const month of collection){
  month.works.sort((a,b)=>a.day.localeCompare(b.day));
  month.entries.sort();
 }
 return collection;
}

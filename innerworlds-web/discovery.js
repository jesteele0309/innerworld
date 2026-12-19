import {art,todayArt} from './engine.js';
import {atlasPicks} from './atlas.js';
import {personalBirthday,dailyPractice,museum} from './birthday.js';

export const feelings=['Calm','Wonder','Joy','Longing','Tenderness','Unease','Energy','Solitude','Tension','Playfulness','Awe','Nostalgia'];
// Editorial starting points for each image. A person's own associations take precedence.
const editorial=[
 [6,8,10],[0,3,11],[1,2,4],[3,5,7],[0,11,7],[9,2,8],
 [1,9,5],[2,4,11],[10,1,7],[7,0,10],[4,6,9],[6,8,3]
];
const contrast=[6,11,3,2,8,0,7,9,4,5,4,1];
const themes=[[1,4,9],[7,10,3],[8,6,9],[0,11,3],[5,4,6],[10,7,5],[1,3,4],[0,2,11],[5,7,8],[9,10,1],[3,6,11],[9,8,4]];
const skyPicks={fire:[0,11,7],earth:[4,5,7],air:[8,10,1],water:[9,3,2]};
const qualities={
 light:[1,2,7],composition:[3,8,9,11],texture:[0,4,5,6],palette:[0,2,5,10]
};
const dayIndex=day=>Math.floor(Date.parse(day)/86400000);
export function dailySelection(data,day,chart,sky){
 const manual=data.days[day]?.theme;
 const profile=personalBirthday(data.sky);
 const practice=dailyPractice(profile,day,data.sky,data.sky?.cycle?.day===day?data.sky.cycle.value:0);
 const fallback=todayArt(day,manual,data.taste)||todayArt(day);
 const atlas=atlasPicks(data,art).slice(0,3);
 let pick=fallback,reasons=[],fromAtlas=false;
 const anniversary=!!practice?.anniversary;
 if(manual)reasons.push('You chose '+fallback.theme+'.');
 else if(atlas.length&&!anniversary){
  fromAtlas=true;
  const slot=(dayIndex(day)+(profile?.day||0)+(profile?.month||0))%atlas.length;
  const chosen=atlas[slot];pick=art[chosen.index];
  reasons.push('Your Atlas · '+chosen.why+'.',profile?'Your birthday and today’s date rotate your Atlas picks.':'Your Atlas picks rotate daily.');
 }
 else if(profile){
  const n=dayIndex(day),personal=data.variations?.enabled!==false;
  const enabled=field=>personal&&!data.variations?.exclude?.includes(field);
  const roles=new Set((data.vocabulary||[]).filter(c=>c.influence).map(c=>
    c.findings?.[c.selected]?.role||({motion:'composition',scale:'composition',space:'composition',edge:'texture',mark:'texture',red:'palette',light:'light'})[c.choice]));
  const pool=art.map(a=>{
   const why=[];
   let score=0;
   const add=(weight,line)=>{score+=weight;why.push(line)};
   if(profile.method.matches.includes(a.i))add(2,'Your birthday study explores '+profile.method.name.toLowerCase()+'.');
   if(practice?.method.matches.includes(a.i))add(1,'A reference for today’s '+practice.method.name.toLowerCase()+' exercise.');
   if(themes[profile.month].includes(a.i))add(anniversary?8:3,'A study in '+profile.theme.toLowerCase()+', your birthday theme.');
   if(skyPicks[chart?.sun.element]?.includes(a.i))add(1,'Its visual theme pairs with your Sun element, '+chart.sun.element+'.');
   if(skyPicks[sky?.moon.element]?.includes(a.i))add(1,'A match for today’s Moon element, '+sky.moon.element+'.');
   if(enabled('preferred')&&data.taste.includes(a.type))add(2,'You favor '+a.type.toLowerCase()+'.');
   if(enabled('bookmarked')&&data.pins.includes(a.i))add(1,'You bookmarked this work.');
   if(enabled('elements')&&[...roles].some(role=>qualities[role]?.includes(a.i)))add(2,'It echoes an element from a study you enabled.');
   return {a,score,why};
  });
  // Rotate among strong matches. Anniversary picks stay within the birth month's theme.
  pool.sort((a,b)=>b.score-a.score);
  const candidates=anniversary?pool.filter(x=>themes[profile.month].includes(x.a.i)):pool.filter(x=>x.score>0).slice(0,5);
  const winner=candidates[(n+profile.day+profile.month)%candidates.length];
  pick=winner.a;reasons=winner.why;
  reasons.push('The calendar day and your birth day rotate the shortlist.');
 }else reasons.push(dayIndex(day)%3===0&&data.taste.includes(pick.type)?'Today’s medium matches a favorite.':'The artwork rotates with the date.');
 return {pick,profile,practice,anniversary,reasons,fromAtlas,work:museum(pick.i)};
}

export function pathsFor(index,chosen,memory={},visited=[]){
 const prior=new Set(visited);
 const pool=art.filter(a=>a.i!==index).map(a=>{
  const own=memory[a.i],tags=own?.length?own:editorial[a.i];
  const score=keys=>keys.filter(k=>tags.includes(k)).length;
  return {a,own:!!own?.length,tags,echo:score(chosen),shift:score(chosen.map(k=>contrast[k]))};
 });
 const rank=(key,omit)=>pool.filter(r=>r!==omit).sort((a,b)=>
  (b[key]-a[key])||Number(prior.has(a.a.i))-Number(prior.has(b.a.i))||
  Number(b.own)-Number(a.own)||Number(b.a.type!==art[index].type)-Number(a.a.type!==art[index].type))[0];
 const same=rank('echo');
 return [same,rank('shift',same)];
}

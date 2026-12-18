// A reading belongs to a work. Revisions and repeat uploads cannot manufacture recurrence.
export const lenses={
 light:{label:'Light',matches:[1,2,7],move:1,test:'Move the light behind the subject and keep the framing fixed.'},
 texture:{label:'Surface',matches:[0,4,10],move:6,test:'Leave one plane untouched and move the texture to a single edge.'},
 palette:{label:'Color',matches:[7,5,2],move:8,test:'Reverse which color dominates and preserve the value pattern.'},
 composition:{label:'Space',matches:[9,8,1],move:9,test:'Double the negative space on one side without changing the gesture.'},
 motion:{label:'Movement',matches:[11,3,0],move:7,test:'Reverse the dominant diagonal and hold the scale constant.'},
 form:{label:'Form',matches:[6,5,8],move:10,test:'Repeat the main shape once at a much smaller scale.'}
};
export const limits={motif:56,meaning:90,technique:90,intent:64,expression:100};
export const names={motif:'Motif',meaning:'Meaning',technique:'Technique',intent:'Emotional intent',expression:'Visual direction'};
const tidy=value=>typeof value==='string'?value.replace(/\s+/g,' ').trim():'';
const normalized=value=>tidy(value).normalize('NFKC').toLowerCase().replace(/[.?!]+$/,'');
export function readingFields(input){
 const clean={};
 for(const [key,max] of Object.entries(limits)){
  const value=tidy(input?.[key]);
  if(value.length>max)throw Error('Shorten '+names[key].toLowerCase()+' to '+max+' characters.');
  clean[key]=value;
 }
 if(!Object.values(clean).some(Boolean))throw Error('Add at least one detail in your own words or choose a suggestion.');
 if(clean.meaning&&!clean.motif)throw Error('Name the motif that carries this meaning.');
 if(!Object.hasOwn(lenses,input.lens))throw Error('Choose where to look next.');
 return {...clean,lens:input.lens};
}
export function record(rows,source,input,at=Date.now()){
 const clean=readingFields(input),old=rows.find(r=>r.id===source.id);
 return [{...clean,id:source.id,title:tidy(input.title).slice(0,80)||'Untitled study',
  first:old?.first||at,updated:at,use:input.use===true},...rows.filter(r=>r.id!==source.id)];
}
export function eligible(data){
 return data.variations?.enabled!==false&&!data.variations?.exclude?.includes('atlas');
}
export function history(data,all=false){
 const seen=new Set(),list=[];
 for(const row of data.language||[]){
  if((!all&&row.use!==true)||!row.id||seen.has(row.id))continue;
  try{
   const clean=readingFields(row);seen.add(row.id);
   list.push({...clean,id:row.id,first:row.first,title:row.title,use:row.use===true});
  }catch{continue}
 }
 return list.sort((a,b)=>b.first-a.first);
}
function grouped(rows,key){
 const groups=new Map();
 for(const row of rows){
  const id=normalized(row[key]);if(!id)continue;
  if(!groups.has(id))groups.set(id,{key,label:row[key],works:[]});
  groups.get(id).works.push(row);
 }
 return [...groups.values()].sort((a,b)=>b.works.length-a.works.length);
}
export function evolution(rows){
 const recurring=['motif','technique','intent'].flatMap(k=>grouped(rows,k).filter(g=>g.works.length>=2))
  .sort((a,b)=>b.works.length-a.works.length);
 const shift=recurring.find(g=>g.key==='motif'&&new Set(g.works.map(w=>normalized(w.meaning)).filter(Boolean)).size>1);
 const meanings=shift?.works.filter(w=>w.meaning);
 const story=meanings&&normalized(meanings[0].meaning)!==normalized(meanings.at(-1).meaning)?'You linked “'+shift.label+'” to “'+meanings.at(-1).meaning+'” earlier and “'+meanings[0].meaning+'” most recently.':'';
 const n=Math.min(4,Math.floor(rows.length/2));
 let change='';
 if(n>=2){
  const top=set=>grouped(set,'lens').filter(g=>g.works.length>n/2)[0]?.label;
  const recent=top(rows.slice(0,n)),prior=top(rows.slice(n,n*2));
  if(recent&&prior&&recent!==prior)change='Your last '+n+' studies emphasize '+lenses[recent].label.toLowerCase()+'. The previous '+n+' emphasized '+lenses[prior].label.toLowerCase()+'.';
 }
 return {recurring,story,change};
}
export function synthesis(data,preview=false){
 if(!preview&&(!eligible(data)||!data.atlas?.enabled))return null;
 const rows=history(data);if(!rows.length)return null;
 // Resolve a cue locally. The artist's draft and work IDs never enter the guidance.
 const session=data.s||{};
 const words=s=>new Set(normalized(s).match(/[\p{L}\p{N}]{4,}/gu)||[]);
 const brief=words([session.draft,session.intent,session.change].filter(Boolean).join(' '));
 const overlap=value=>[...words(value)].filter(w=>brief.has(w)).length;
 const score=row=>row.id===session.id?1000:3*overlap(row.motif)+2*overlap(row.meaning)+overlap(row.intent);
 const now=rows.reduce((best,r)=>score(r)>score(best)?r:best);
 const {recurring,story,change}=evolution(rows);
 const current=rows.slice(0,4);
 const lead=key=>grouped(current,key).find(g=>g.works.length>=2)?.label||'';
 const technique=now.technique||lead('technique'),intent=now.intent||lead('intent');
 const detail=now.motif||technique||intent||now.expression;
 const symbol=now.motif&&(now.meaning?now.motif+' can suggest '+now.meaning:now.motif);
 const lens=lenses[now.lens];
 const evidence=story||change||(recurring.length?'“'+recurring[0].label+'” appears in '+recurring[0].works.length+' of '+rows.length+' enabled works.':
  'You selected “'+detail+'” in one work. Treat it as an experiment.');
 const direction=['Artist cues, only if compatible. Convey associations without adding unrequested subjects',symbol,technique&&'Technique: '+technique,
  intent&&'Aim for '+intent,now.expression].filter(Boolean).join('. ')+'.';
 const test=[intent&&'Keep the feeling of '+intent+'.',lens.test,now.meaning&&'Convey '+now.meaning+' through this change.'].filter(Boolean).join(' ');
 return {detail,evidence,direction,test,lens,technique,intent,now,
  cue:{phrase:lens.label+' study · '+(now.expression||technique||detail),matches:neighbors(now,lens)}};
}

// Curated links into the Studio collection. A lens provides a starting point
// even when the artist writes in a language outside this small vocabulary.
const echoes=[
 [/\b(horse|equine|linen|impasto|courage)\b/i,0],
 [/\b(window|curtain|interior|door|threshold|absence)\b/i,1],
 [/\b(flower|poppy|petal|translucen\w*|backlit|wonder)\b/i,2],
 [/\b(double|ghost|blur|memory|longing|identity)\b/i,3],
 [/\b(chalk|field|landscape|rest|quiet|stillness)\b/i,4],
 [/\b(collage|torn|paper|play|tension|rupture)\b/i,5],
 [/\b(knot|metal|copper|silver|reflection|connection)\b/i,6],
 [/\b(ochre|lemon|belonging|table|warmth)\b/i,7],
 [/\b(moon|stairs|geometry|possibility|ascent)\b/i,8],
 [/\b(swimmer|sea|water|freedom|solitude|distance)\b/i,9],
 [/\b(crane|feathers?|wing|trust|woodblock|flight)\b/i,10],
 [/\b(dance|fabric|crimson|movement|release|energy)\b/i,11]
];
export function neighbors(work,lens){
 const text=[work.motif,work.meaning,work.technique,work.intent,work.expression].join(' ');
 const matches=echoes.filter(([re])=>re.test(text)).map(([,i])=>i);
 return [...new Set([...matches,...lens.matches])].slice(0,3);
}

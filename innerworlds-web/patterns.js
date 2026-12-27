// Compare saved decisions, without inferring anything from the artist's journal.
export function nameKey(value){
 return value.normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();
}

export function patterns(cards,describe,byRole=false){
 const groups=new Map(),seen=new Set(),dated=[];
 const roleNames={composition:'Composition',palette:'Color',light:'Light',texture:'Texture'};
 cards.forEach((card,index)=>{
  const u=describe(card);
  if(!u||card.id!=null&&seen.has(card.id))return;
  if(card.id!=null)seen.add(card.id);
  // Freeform observations have no reliable visual category. Keep their own names.
  const role=byRole&&roleNames[u.role];
  const key=role?'role:'+role:'name:'+nameKey(u.name);
  const time=Number.isFinite(card.firstSaved)&&card.firstSaved>0&&card.firstSaved<=8.64e15?card.firstSaved:0;
  const row={index,time,name:u.name,medium:card.medium,key};
  if(time)dated.push(row);
  if(!groups.has(key))groups.set(key,{label:role||u.name,rows:[]});
  groups.get(key).rows.push(row);
 });
 dated.sort((a,b)=>b.time-a.time);
 for(const [key,g] of groups){
  g.rows.sort((a,b)=>b.time-a.time);
  g.media=[...new Set(g.rows.map(r=>r.medium))];
  if(dated.length>=6){
   const count=rows=>rows.filter(r=>r.key===key).length;
   g.trend=[count(dated.slice(3,6)),count(dated.slice(0,3))];
  }
 }
 return [...groups.values()].sort((a,b)=>b.rows.length-a.rows.length||b.rows[0].time-a.rows[0].time);
}

// A constraint changes one variable. The original quality remains explicit in the brief.
export const experiments={
 scale:['Scale','Enlarge one small detail until it fills the frame.','Make one version at its usual size, then let a small detail fill the frame.'],
 rhythm:['Rhythm','Repeat one shape at uneven intervals, leaving a single long pause.','Repeat the same shape three times. Move just the middle one close to an end.'],
 light:['Light','Move the light low to one side so the longest shadows cross the work.','Compare overhead light with a low light from the side. Leave every shape in place.'],
 edges:['Edges','Let one outline dissolve into its surroundings. Keep the opposite edge sharp.','Make the same outline twice. Lose a section of it in the second attempt.'],
 color:['Color','Use a single hue in a range of values from pale to almost black.','Try the same arrangement in full color and then in five values of one hue.']
};
export function variationsFor(role){
 return ({light:['scale','rhythm','edges'],composition:['light','edges','color'],texture:['rhythm','scale','light'],palette:['edges','rhythm','scale']})[role]||['scale','light','rhythm'];
}
export function forkStudy(source,freshStudy,variation){
 const copy=freshStudy(source.index);
 copy.pair=structuredClone(source.pair);
 copy.points=structuredClone(source.points);
 copy.choice=source.choice;copy.words=source.words;copy.medium=source.medium;
 const finding=source.findings?.[source.selected];
 if(finding){copy.findings=[structuredClone(finding)];copy.selected=0}
 copy.variation=variation;copy.step=1;
 return copy;
}

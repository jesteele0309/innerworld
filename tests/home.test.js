import {blankMix,record} from '../innerworlds-web/calibration.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {groups,proposal,destination,canvasState,companionMemory} from '../innerworlds-web/journey.js';
import {createSession} from '../innerworlds-web/atelier-state.js';
import {art,todayArt} from '../innerworlds-web/engine.js';
const day={date:'2026-12-19',pick:art[0],reasons:['Daily artwork.']};
const workspace=()=>({s:{...createSession(),draft:''},sky:{},projects:[],days:{},pins:[],taste:[]});
test('Home offers three distinct local directions and leaves the canvas untouched',()=>{
 const data=workspace(),before=structuredClone(data);
 const paths=[0,1,2].map(mode=>proposal(data,day,mode));
 assert.equal(new Set(paths.map(x=>x.idea)).size,3);
 assert.match(paths[0].idea,/Ivory horse/);
 for(const [mode,p] of paths.entries())assert.notEqual(proposal(data,day,mode,1).idea,p.idea);
 assert.deepEqual(data,before);assert.equal(canvasState(data.s).ongoing,false);
 data.s.draft='Unfinished idea';assert.equal(canvasState(data.s).ongoing,true);
 data.s.versions=[{id:'a',image:'first'},{id:'b',image:'second'}];
 data.s.active='b';data.s.change='Crop closer';
 assert.equal(canvasState(data.s).index,2);assert.equal(canvasState(data.s).image,'second');
 assert.equal(canvasState(data.s).text,'Crop closer');assert.match(proposal(data,day).idea,/subject intact/);
});
test('Home follows enabled choices and keeps private context out of suggestions',()=>{
 const data=workspace();
 data.elements=[{label:'Uneven copper leaf',count:2}];
 data.s.reflection='PRIVATE NOTE';data.days[day.date]={note:'PRIVATE DIARY'};
 data.s.draft='PRIVATE BRIEF';data.sky.date='1988-03-10';data.s.keep='PRIVATE DETAILS';
 const model=proposal(data,day);
 assert.match(model.idea,/Uneven copper leaf/);
 assert.doesNotMatch(JSON.stringify(model),/PRIVATE|1988/);
 data.atlas={enabled:true,keys:[],visual:['horse']};
 assert.match(proposal(data,day).idea,/sculpted shadows/);
 data.variations={exclude:['elements','atlas']};
 assert.doesNotMatch(proposal(data,day).idea,/copper leaf|sculpted shadows/);
 data.variations={enabled:false};
 assert.equal(proposal(data,day).pick,todayArt(day.date));
 assert.doesNotMatch(proposal(data,day).idea,/copper leaf|sculpted shadows/);
});
test('Companion continuity is memory-only and scoped to account, project, version and profile',()=>{
 const memory=companionMemory(),s=workspace().s,v={},link={},profile='on';
 for(const different of [[{},v,link,profile],[s,{},link,profile],[s,v,{},profile],[s,v,link,'off']]){
  memory.write(s,v,link,profile,{question:'PRIVATE'});
  assert.equal(memory.read(s,v,link,profile).question,'PRIVATE');
  assert.doesNotMatch(JSON.stringify(s),/PRIVATE/);
  assert.equal(memory.read(...different),undefined);
  assert.equal(memory.read(s,v,link,profile),undefined);
 }
 memory.write(s,v,link,profile,{});memory.clear();assert.equal(memory.current(s,v,link),false);
});
test('Directory groups are unique and the Companion uses page-specific goals',()=>{
 const links=groups.flatMap(g=>g[1]);
 assert.equal(new Set(links.map(l=>l[0])).size,links.length);
 assert.equal(destination('today')[3],'technique');
 assert.equal(destination('folio-map')[3],'signature');
 assert.equal(destination('discover')[3],'experiment');
 assert.equal(destination('studio')[3],'words');
});

test('an applied recipe contributes to Home without masking the Companion evidence or changing the draft',()=>{
 const data=workspace(),draft={...blankMix(),name:'Private series'};
 draft.roles[0]='own';draft.words[0]='Leave the upper corner empty';
 data.standards=record([],draft);data.s.standard=data.standards[0].id;
 assert.match(proposal(data,day).idea,/Leave the upper corner empty/);
 assert.match(proposal(data,day).why,/active recipe/);
 assert.doesNotMatch(proposal(data,day,2).idea,/upper corner/);
 data.variations={enabled:false};
 assert.doesNotMatch(proposal(data,day).idea,/upper corner/);
 assert.equal(data.s.draft,'');
});

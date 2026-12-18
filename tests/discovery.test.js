import {test} from 'node:test';
import assert from 'node:assert/strict';
import {birthday,museum} from '../innerworlds-web/birthday.js';
import {dailySelection,feelings,pathsFor} from '../innerworlds-web/discovery.js';
import {art,todayArt} from '../innerworlds-web/engine.js';
import {profileFor} from '../innerworlds-web/blend.js';
import {requestFor} from '../innerworlds-web/variations.js';

const day='2026-12-18',data={days:{},taste:[],projects:[],pins:[],vocabulary:[],sky:{date:'2000-03-09',on:true,discovery:true}};
test('every calendar birthday has a distinct study including the leap date',()=>{
 const titles=new Set(),directions=new Set();
 for(let i=0;i<366;i++){
  const date=new Date(Date.UTC(2000,0,i+1)).toISOString().slice(0,10);
  const p=birthday(date);
  titles.add(p.title);directions.add(p.direction);
  assert.ok(p.number>=1&&p.number<=9&&p.strength&&p.friction&&p.card&&p.planet&&p.practice&&p.question);
  assert.ok(!p.onThisDay.includes('2000'));
  const pick=dailySelection({...data,sky:{...data.sky,date}},day);
  assert.ok(pick.pick&&pick.work.look&&pick.reasons.length);
 }
 assert.equal(titles.size,366);assert.equal(directions.size,366);
 assert.equal(birthday('1900-02-29'),null);assert.equal(birthday('2000-02-29').key,'02-29');
 for(const invalid of ['2023-02-29','2001-13-11','2025-04-31','bad',null])assert.equal(birthday(invalid),null);
 assert.equal(birthday('1998-03-09').artist[0],'Ornette Coleman');
 assert.equal(birthday('1980-03-16').artist[0],'Tommy Flanagan');
});
test('chart curation is optional and manual art picks take precedence',()=>{
 for(const sky of [{},{on:true,date:'1982-02-14'},{...data.sky,on:false},{...data.sky,discovery:false}]){
  const result=dailySelection({...data,sky},day);assert.equal(result.profile,null);assert.equal(result.pick,todayArt(day));
 }
 const manual=dailySelection({...data,days:{[day]:{theme:'Courage'}}},day);
 assert.equal(manual.pick.i,0);assert.equal(manual.work.artist,'Rosa Bonheur');
 assert.equal(dailySelection(data,'2026-03-09').anniversary,true);
 assert.equal(dailySelection(data,'2026-03-10').anniversary,false);
 const picks=new Set(Array.from({length:7},(_,i)=>dailySelection(data,'2026-10-0'+(i+1)).pick.i));
 assert.ok(picks.size>=3);
 assert.equal(new Set(art.map(a=>museum(a.i).url)).size,art.length);
});
test('discovery and journal data never enter preference requests',()=>{
 const user={...data,sky:{...data.sky,place:'SECRET',time:'23:59'},days:{[day]:{note:'SECRET'}},resonance:{0:[3,11]}};
 const payload=requestFor('a new painting','',profileFor(user,art),false);
 assert.doesNotMatch(JSON.stringify(payload),/SECRET|2000|23:59|resonance|Longing|Nostalgia/);
 assert.deepEqual(dailySelection(data,day),dailySelection(user,day));
 assert.equal(dailySelection({...data,variations:{enabled:false},pins:art.map(a=>a.i)},day).reasons.some(r=>r.includes('bookmarked')),false);
});
test('both paths are distinct from each other and the current work for every feeling',()=>{
 for(const a of art)for(let tag=0;tag<feelings.length;tag++){
  const paths=pathsFor(a.i,[tag]);assert.equal(new Set([a.i,...paths.map(p=>p.a.i)]).size,3);
  assert.ok(paths[0].echo>0);
 }
 const saved={0:[0,9]};
 const [first]=pathsFor(2,[0,9],saved);assert.equal(first.a.i,0);assert.equal(first.own,true);
 assert.equal(pathsFor(2,[8],saved)[0].a.i===0,false);
});

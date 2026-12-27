import test from 'node:test';
import assert from 'node:assert/strict';
import {approaches,calendar,monthDays,anniversaryFor,seasonFor} from '../innerworlds-web/calendar.js';
import {birthday,personalBirthday,dailyPractice,museum} from '../innerworlds-web/birthday.js';
import {setBirthday} from '../innerworlds-web/birthday-view.js';
import {dailySelection} from '../innerworlds-web/discovery.js';
import {art} from '../innerworlds-web/engine.js';
import {atlasDirection,atlasPicks,activeCues} from '../innerworlds-web/atlas.js';
import {chooseMove,signals} from '../innerworlds-web/companion.js';
import {buildPrompt} from '../innerworlds-web/atelier-state.js';
import {snapshot} from '../innerworlds-web/account-data.js';
import {pack} from '../innerworlds-web/cloud.js';
const studio=()=>({s:{versions:[]},projects:[],taste:[],days:{},pins:[],atlas:{keys:[],enabled:true},sky:{on:true,monthDay:'02-29',discovery:true}});
test('birthday calendar has a complete editorial entry, visual exercise and valid cultural reference per day',()=>{
 assert.deepEqual(calendar.map(m=>m.length),[31,29,31,30,31,30,31,31,30,31,30,31]);
 const entries=monthDays.map(key=>birthday('2000-'+key));
 for(const field of ['title','study','practice','direction','key'])assert.equal(new Set(entries.map(p=>p[field])).size,366,field);
 for(const [n,p] of entries.entries()){
  assert.equal(p.key,new Date(Date.UTC(2000,0,1+n)).toISOString().slice(5,10));
  assert.equal(personalBirthday({on:true,discovery:true,monthDay:p.key}).title,p.title);
  assert.ok(p.method.material&&p.method.growth&&p.method.lesson&&p.method.motif&&p.method.idea);
  assert.equal(p.method.palette.length,4);assert.ok(p.method.palette.every(color=>/^#[0-9a-f]{6}$/.test(color)));
  assert.match(museum(p.method.index).url,/^https:\/\/www.metmuseum.org\/art\/collection\/search\/\d+$/);
  assert.ok(p.method.matches.every(i=>art[i]));
  assert.equal(dailyPractice(p,'2024-'+p.key).anniversary,true);
  assert.notEqual(dailyPractice(p,'2026-01-01').brief,dailyPractice(p,'2026-01-02').brief);
 }
 assert.equal(approaches.length,12);
 assert.equal(personalBirthday({on:true,discovery:true,monthDay:'02-30'}),null);
 assert.equal(personalBirthday({on:true,discovery:false,date:'2000-02-29'}),null);
});
test('leap-day observance is optional, handles century rules, and never invents a date in a leap year',()=>{
 for(const year of [1900,2025,2100]){
  assert.equal(anniversaryFor('02-29',year+'-02-28'),false);
  for(const date of ['02-28','03-01']){
   assert.equal(anniversaryFor('02-29',year+'-'+date,date),true);
   assert.equal(anniversaryFor('02-29',year+'-'+date,date==='02-28'?'03-01':'02-28'),false);
  }
 }
 for(const year of [2000,2024,2400]){
  assert.equal(anniversaryFor('02-29',year+'-02-28','02-28'),false);
  assert.equal(anniversaryFor('02-29',year+'-02-29','03-01'),true);
 }
 assert.equal(seasonFor('2026-12-01','north').name,'Winter');
 assert.equal(seasonFor('2026-12-01','south').name,'Summer');
 assert.equal(seasonFor('2026-12-01',''),null);
});
test('daily guidance rotates, honors artist feedback, keeps manual picks and never sends birth data',()=>{
 const d=studio(),p=personalBirthday(d.sky),date='2026-12-18';
 const first=dailyPractice(p,date);
 assert.notEqual(first.method,dailyPractice(p,date,{},1).method);
 assert.notEqual(first.method,dailyPractice(p,date,{votes:{[first.method.index]:-1}}).method);
 const favorite={votes:{2:1}};
 const counts=monthDays.map(k=>dailyPractice(p,'2024-'+k,favorite).method.index);
 assert.ok(counts.filter(i=>i===2).length>=120);
 d.sky.leap='03-01';d.days['2026-03-01']={theme:'Courage',note:'SECRET'};
 const day=dailySelection(d,'2026-03-01');assert.equal(day.pick.i,0);assert.ok(day.anniversary);
 assert.equal(atlasDirection(d,art),'');assert.equal(signals(d).method,undefined);
 const code='lens'+p.method.index;
 d.atlas.keys=[code];d.sky.date='1996-02-29';d.sky.place='SECRET';d.sky.time='12:34';
 const text=atlasDirection(d,art),profile=signals(d);
 assert.match(text,/syncopated/);assert.equal(profile.taste.atlas,text);
 assert.equal(chooseMove({offset:0,brief:'',goal:'technique',method:profile.method}).exercise,p.method.material+'. '+p.method.lesson);
 assert.equal(activeCues(d,art)[0].key,code);
 assert.ok(atlasPicks(d,art).some(x=>p.method.matches.includes(x.index)));
 assert.ok(buildPrompt({action:'generate',intent:'A garden',atlas:text}).includes(p.method.phrase));
 assert.deepEqual(snapshot(d.atlas).keys,[code]);
 assert.doesNotMatch(JSON.stringify([profile,snapshot(d.atlas),pack(d)]),/1996|02-29|SECRET|12:34|Extra Beat/);
 d.variations={exclude:['atlas']};assert.equal(atlasDirection(d,art),'');assert.equal(signals(d).method,undefined);
 d.variations={};d.atlas.keys.push('birth1','art3');d.atlas.imported=[code,'birth1','art3'];
 setBirthday(d,{...d.sky,discovery:false});
 assert.deepEqual(d.atlas.keys,['art3']);assert.deepEqual(d.atlas.imported,['art3']);
 assert.equal(dailySelection(d,date).practice,null);assert.equal(signals(d).method,undefined);
 setBirthday(d,{});assert.deepEqual(d.sky,{});
});

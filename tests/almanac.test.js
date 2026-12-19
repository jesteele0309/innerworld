import {test} from 'node:test';
import assert from 'node:assert/strict';
import {edition,signs,months,phases,validDay,stepDay,yearInArt} from '../innerworlds-web/almanac.js';
import {setBirthday} from '../innerworlds-web/birthday-view.js';
import {dailySelection} from '../innerworlds-web/discovery.js';
import {pack} from '../innerworlds-web/cloud.js';
import {art} from '../innerworlds-web/engine.js';
import {profileFor} from '../innerworlds-web/blend.js';
import {requestFor} from '../innerworlds-web/variations.js';

const empty=()=>({days:{},taste:[],projects:[],pins:[],sky:{},s:{refs:[],versions:[]}});
const day='2026-12-19';
test('a new artist gets all 366 visual exercises without a birthday, chart or credit',()=>{
 const data=empty(),start=structuredClone(data),studies=new Set();
 for(let i=0;i<366;i++){
  const date=stepDay('2028-01-01',i);
  const entry=edition(data,date);
  assert.equal(entry.sign,undefined);
  assert.ok(entry.reading&&entry.exercise&&entry.reference.image&&entry.question);
  assert.ok(entry.brief.length<=800);
  studies.add(entry.exercise);
 }
 assert.equal(studies.size,366);
 assert.deepEqual(data,start);
 assert.equal(stepDay('2028-03-01',-1),'2028-02-29');
 assert.equal(stepDay('2027-02-28',1),'2027-03-01');
 assert.equal(stepDay('2026-12-31',1),'2027-01-01');
 for(const date of ['2027-02-29','2026-11-31','2026-02-1','',null,'2020-13-04']){
  assert.equal(validDay(date),false);
  assert.throws(()=>edition(data,date),RangeError);
 }
});
test('twelve symbolic studies, monthly practice letters and distinct exercises at the Salon table',()=>{
 assert.equal(new Set(signs.map(x=>x.exercise)).size,12);
 assert.equal(new Set(months.map(x=>x.salon)).size,12);
 assert.equal(phases.length,4);
 for(const sign of signs){
  const data={...empty(),almanac:{lens:sign.name,phases:{'2026-12':'Explore'}}};
  const letters=new Set();
  for(let m=1;m<=12;m++){
   const date='2026-'+String(m).padStart(2,'0')+'-19',e=edition(data,date);
   assert.equal(e.sign.name,sign.name);
   assert.ok(e.palette.every(c=>/^#[a-f0-9]{6}$/.test(c)));
   assert.ok(!e.brief.includes(sign.name));
   letters.add(e.reading);
   assert.notEqual(e.brief,edition(data,stepDay(date,1)).brief);
  }
  assert.equal(letters.size,12);
  assert.equal(edition(data,day).phase.name,'Explore');
  assert.equal(edition(data,'2027-12-19').phase.name,'Exhibit');
 }
});
test('chart opt-in is independent of a saved birthday and cleared on pause or removal',()=>{
 const data=empty(),chart={sun:{name:'Pisces',element:'water'}};
 data.sky={on:true,discovery:true,date:'1988-03-09'};
 assert.equal(edition(data,day,chart).sign,undefined);
 data.sky.almanacSun=true;
 const item=edition(data,day,chart);
 assert.equal(item.sign.name,'Pisces');
 assert.equal(item.question,'What stayed in focus?');
 assert.equal(item.palette.length,3);
 setBirthday(data,{...data.sky,discovery:false});
 assert.equal(data.sky.almanacSun,undefined);
 assert.equal(edition(data,day,chart).sign,undefined);
 setBirthday(data,{...data.sky,discovery:true,almanacSun:true,date:'1988-04-09'});
 assert.equal(edition(data,day,chart).sign,undefined);
 setBirthday(data,{});
 assert.equal(edition(data,day,chart).profile,null);
});
test('manual theme, enabled Atlas and leap birthday practice are honored without exposing private text',()=>{
 const data=empty();
 data.atlas={enabled:true,keys:['art0']};
 data.almanac={lens:'Pisces',intentions:{2026:'PRIVATE intention'}};
 const e=edition(data,day);
 assert.equal(e.atlas,true);assert.equal(e.reference,dailySelection(data,day).pick);
 data.variations={exclude:['atlas']};
 assert.equal(edition(data,day).atlas,false);
 data.days[day]={theme:'Courage',note:'PRIVATE note'};
 data.sky={on:true,monthDay:'02-29',discovery:true,leap:'03-01',place:'PRIVATE city'};
 assert.equal(edition(data,day).reference,art[0]);
 assert.equal(edition(data,'2027-03-01').practice.anniversary,true);
 delete data.almanac.lens;
 const entry=edition(data,day);
 assert.equal(entry.exercise,dailySelection(data,day).practice.subject);
 assert.equal(entry.question,art[0].question);
 data.almanac.lens='Pisces';
 const brief=edition(data,day).brief;
 assert.match(brief,/room you miss/);
 assert.doesNotMatch(JSON.stringify([brief,requestFor(brief,'',profileFor(data,art),false),pack(data)]),/PRIVATE|02-29|Pisces|almanac|2026-12-19/);
});
test('year in art shows only active Folio images by save date and counts journal days without reading their contents into the summary',()=>{
 const data=empty();
 const work={id:'a',day,active:'v2',versions:[{id:'v1',image:'old'},{id:'v2',image:'new'}],title:'Night'};
 data.projects=[work,{...work,day:'2025-08-09'},{...work,active:'absent'},{...work,day:'2026-02-30'}];
 data.days[day]={note:'PRIVATE'};data.days['2026-03-01']={saved:true};
 data.days['2025-04-03']={note:'PRIVATE'};data.days['2026-12-16']={theme:'Courage'};
 const year=yearInArt(data,2026);
 assert.equal(year.flatMap(m=>m.works).length,1);
 assert.equal(year[11].works[0].image,'new');
 assert.deepEqual(year.flatMap(m=>m.entries),['2026-03-01',day]);
 assert.ok(!JSON.stringify(year).includes('PRIVATE'));
 assert.equal(yearInArt(data,2027).flatMap(m=>m.works).length,0);
});

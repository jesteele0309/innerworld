import assert from 'node:assert/strict';
import {test} from 'node:test';
import {existsSync} from 'node:fs';
import {edition,recentStories} from '../innerworlds-web/moment.js';
const dates=['12-23','12-24','12-25','12-26','12-27','12-28','12-29','12-30','12-31','01-01'];
const study={title:'Sky',image:'fixture.webp',desc:'Clouds',question:'What do you see?'};
test('All 366 calendar dates resolve including leap day, with no invented anniversaries',()=>{
 let count=0;
 for(let n=0;n<366;n++){
  const date=new Date(Date.UTC(2028,0,1+n)).toISOString().slice(0,10);
  const issue=edition(date,'',study);
  assert.equal(issue.dated,dates.includes(date.slice(5)));
  if(issue.dated)count++;
  else assert.equal(issue.slides[0].label,'Daily study');
  assert.ok(issue.slides.every(s=>s.src&&s.alt&&s.label&&s.copy&&s.title));
 }
 assert.equal(count,dates.length);
});
test('Dated panels use local art and include institutional sources',()=>{
 for(const d of dates){
  const issue=edition('2026-'+d,'north',study);
  assert.ok(issue.links.length>=2);
  for(const [,url] of issue.links){assert.equal(new URL(url).protocol,'https:');assert.doesNotMatch(url,/\s/)}
  for(const s of issue.slides){
   assert.match(s.src,/^moments\//);
   assert.ok(existsSync(new URL('../innerworlds-web/'+s.src,import.meta.url)));
  }
 }
});
test('Season is optional and does not depend on birthday or location',()=>{
 const read=h=>edition('2026-12-23',h,study).slides[4].copy;
 assert.match(read('north'),/winter/);
 assert.match(read('south'),/summer/);
 assert.doesNotMatch(read(''),/winter|summer/);
});
test('Anniversary-specific wording expires',()=>{
 const label=y=>edition(y+'-12-25','',study).slides[3].label;
 assert.equal(label(2026),'250 years later');
 assert.doesNotMatch(label(2027),/250/);
});

import {artworkWalk,localSource} from '../innerworlds-web/masterpieces.js';
test('new stories have seasonal alternatives, guided stops and a private creative invitation',()=>{
 for(const key of dates.slice(3)){
  const day=(key==='01-01'?'2027-':'2026-')+key;
  const north=edition(day,'north'),south=edition(day,'south'),neutral=edition(day,'');
  assert.notDeepEqual(north.slides,south.slides);
  assert.notDeepEqual(neutral.slides,north.slides);
  assert.match(north.slides[0].label,/^On this day in \d{4}$/);
  assert.equal(north.slides.at(-1).label,'Your turn');
  assert.ok(north.slides.length>=5);
  for(const slide of north.slides){
   const walk=artworkWalk({...slide,note:'private fixture'},north);
   assert.ok(localSource(walk.src));
   assert.equal(walk.stops.length,4);
   assert.equal(walk.stops.at(-1).z,1);
   assert.ok(walk.stops.every(p=>p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1&&p.copy&&p.title));
   assert.ok(!JSON.stringify(walk).includes('private fixture'));
   assert.equal(walk.direction,north.slides.at(-1).copy);
  }
 }
});
test('the archive crosses New Year without showing later stories or a fake anniversary',()=>{
 assert.deepEqual(recentStories('2026-12-27'),['2026-12-26','2026-12-25','2026-12-24','2026-12-23']);
 const dates=recentStories('2027-01-02');
 assert.equal(dates[0],'2027-01-01');
 assert.equal(dates.length,10);
 assert.equal(edition('2027-01-02','',study).dated,false);
 assert.equal(recentStories('2028-02-29').length,0);
 assert.match(edition('2026-12-27','').slides[5].label,/2026/);
 assert.doesNotMatch(edition('2027-12-27','').slides[5].label,/2026/);
});

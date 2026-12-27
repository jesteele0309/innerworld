import assert from 'node:assert/strict';
import {test} from 'node:test';
import {existsSync} from 'node:fs';
import {edition} from '../innerworlds-web/moment.js';
const study={title:'Sky',image:'fixture.webp',desc:'Clouds',question:'What do you see?'};
test('All 366 calendar dates resolve including leap day, with no invented anniversaries',()=>{
 let count=0;
 for(let n=0;n<366;n++){
  const date=new Date(Date.UTC(2028,0,1+n)).toISOString().slice(0,10);
  const issue=edition(date,'',study);
  assert.equal(issue.dated,['12-23','12-24','12-25'].includes(date.slice(5)));
  if(issue.dated)count++;
  else assert.equal(issue.slides[0].label,'Daily study');
  assert.ok(issue.slides.every(s=>s.src&&s.alt&&s.label&&s.copy&&s.title));
 }
 assert.equal(count,3);
});
test('Dated panels use local art and include institutional sources',()=>{
 for(const d of [23,24,25]){
  const issue=edition('2026-12-'+d,'north',study);
  assert.ok(issue.links.length>=2);
  for(const [,url] of issue.links)assert.equal(new URL(url).protocol,'https:');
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

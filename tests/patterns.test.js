import {test} from 'node:test';
import assert from 'node:assert/strict';
import {freshStudy,describe,remember,sigTaste} from '../innerworlds-web/signature.js';
import {experiments,variationsFor,patterns,forkStudy} from '../innerworlds-web/patterns.js';
const study=(id,choice,extra={})=>({...freshStudy(),id,choice,firstSaved:id*1000,...extra});

test('only distinct saved studies count, with normalized names and separate visual roles',()=>{
 const cards=[study(1,'mark',{words:'Dry Brush'}),study(2,'mark',{words:'dry   brush',medium:'Collage'}),study(3,'edge'),study(3,'edge')];
 const grouped=patterns(cards,describe);
 assert.equal(grouped.length,2);
 assert.deepEqual(grouped[0].media,['Collage','Painting']);
 const texture=patterns(cards,describe,true);
 assert.equal(texture.length,1);assert.equal(texture[0].rows.length,3);
 assert.equal(texture[0].label,'Texture');
 assert.equal(patterns([study(4,'',{words:'Quiet'}),study(5,'',{words:'Large'})],describe,true).length,2);
});
test('compare equal dated windows by first save, ignoring undated entries and later edits',()=>{
 const cards=[study(6,'light'),study(2,'mark'),study(3,'edge'),study(4,'light'),study(1,'light'),study(5,'edge')];
 const old=study(7,'light',{firstSaved:undefined});
 assert.equal(patterns([old,...cards.slice(1)],describe)[0].trend,undefined);
 const update=remember([old,...cards],{...cards[4],note:'last edit'},1,99999);
 assert.equal(update[0].firstSaved,1000);
 const light=patterns(update,describe)[0];
 assert.equal(light.rows.length,4);assert.deepEqual(light.trend,[1,2]);
 assert.equal(light.rows.at(-1).time,0);
 assert.equal(remember([old],old,7,99999)[0].firstSaved,undefined);
 assert.equal(remember([],old,9,99999)[0].firstSaved,99999);
 assert.equal(patterns(update.filter(c=>c.id!==6),describe)[0].trend,undefined);
});
test('only repeat opt-ins rank a preference above a newer one',()=>{
 const cards=[study(6,'red',{influence:true}),study(5,'mark'),study(4,'mark'),study(3,'mark'),study(2,'light',{influence:true}),study(1,'light',{influence:true})];
 assert.deepEqual(sigTaste(cards),['Translucency','Color emphasis']);
 assert.deepEqual(sigTaste(cards.slice(0,5)),['Color emphasis','Translucency']);
});
test('a new experiment copies the chosen evidence without inheriting notes, drafts or consent',()=>{
 const s=study(1,'',{findings:[{name:'Tension',role:'composition',test:'Try it.',prompt:'Tilt a diagonal.'},{name:'Unused'}],selected:0,
   influence:true,attach:true,words:'Near balance',draft:'SECRET',note:'SECRET',mediumDrafts:{Painting:'SECRET'},points:[{x:50,y:40},null]});
 for(const key of variationsFor('composition')){
  const f=forkStudy(s,freshStudy,key);
  const u=describe(f);assert.equal(u.name,'Near balance');assert.ok(u.prompt.includes('Tilt a diagonal.'));
  assert.ok(u.prompt.includes(experiments[key][1]));assert.ok(u.exercise.includes(experiments[key][2]));
  assert.equal(f.step,1);assert.equal(f.attach,false);assert.equal(f.id,undefined);
  assert.doesNotMatch(JSON.stringify(f),/SECRET|Unused|influence|firstSaved/);
  f.points[0].x=90;assert.equal(s.points[0].x,50);
 }
});

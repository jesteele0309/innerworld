import {test} from 'node:test';
import assert from 'node:assert/strict';
import {freshStudy,describe,remember,sigTaste,details,studies} from '../innerworlds-web/signature.js';
import {profileFor} from '../innerworlds-web/blend.js';

test('each pair, quality and medium produces a concrete exercise without a prompt',()=>{
 for(const [index,pair] of studies.entries()){
  const s=freshStudy(index);assert.equal(describe(s),null);
  for(const choice of Object.keys(details)){
   for(const medium of ['Painting','Photography','Collage','Spatial design','Fashion']){
    const u=describe({...s,choice,medium});
    assert.ok(u.exercise.length>45);assert.doesNotMatch(u.exercise,/undefined/);
    assert.notEqual(u.prompt,describe({...s,choice,medium,version:1}).prompt);
   }
  }
  s.pair[0]=100;assert.notEqual(pair.pair[0],100);
 }
});
test('private notes and images cannot become preference signals',()=>{
 const s={...freshStudy(),words:'soft edges',note:'secret',draft:'private',pair:[{image:'private'},2]};
 const privateList=remember([],s,'a');assert.deepEqual(sigTaste(privateList),[]);
 s.influence=true;
 const vocabulary=remember(privateList,s,'a');
 assert.equal(vocabulary.length,1);assert.deepEqual(sigTaste(vocabulary),['soft edges']);
 const data={vocabulary,projects:[],taste:[],pins:[],elements:[]};
 const p=profileFor(data,[]);assert.equal(p.elements,'soft edges');assert.doesNotMatch(JSON.stringify(p),/private|secret/);
 assert.deepEqual(profileFor({...data,variations:{enabled:false}},[]),{});
 assert.equal(profileFor({...data,variations:{exclude:['elements']}},[]).elements,undefined);
});
test('reopening a study preserves its original references independently',()=>{
 const s={...freshStudy(),choice:'light',points:[{x:50,y:55},null]};
 const a=remember([],s,'1');s.points[0].x=32;
 assert.equal(a[0].points[0].x,50);assert.equal(a[0].step,2);
 assert.equal(describe(a[0]).term,'Translucency');
});

import {region,changeMedium} from '../innerworlds-web/detail.js';
test('crop bounds match the visible frame, even at corners and with old studies',()=>{
 assert.equal(region(null),null);
 assert.deepEqual(region({x:50,y:30}),{x:50,y:30,size:40});
 for(let size=0;size<=100;size+=10){
  const crop=region({x:0,y:120,size});
  assert.equal(crop.size,Math.min(90,Math.max(10,size)));
  assert.equal(crop.x-crop.size/2,0);assert.equal(crop.y+crop.size/2,100);
 }
});
test('medium changes isolate drafts, including a return to a blank page',()=>{
 const s={...freshStudy(),draft:'My painting',idea:'Paint',version:2,ideas:['Paint']};
 changeMedium(s,'Photography');assert.equal(s.draft,'');assert.equal(s.idea,'');assert.deepEqual(s.ideas,[]);
 s.draft='Camera settings';changeMedium(s,'Painting');assert.equal(s.draft,'My painting');
 s.draft='';changeMedium(s,'Photography');assert.equal(s.draft,'Camera settings');
 changeMedium(s,'Painting');assert.equal(s.draft,'');
});
test('a selected observation guides the exercise and prompt, with opt-in name learning only',()=>{
 const s={...freshStudy(),findings:[{name:'Broken line',a:'private image cue',b:'ink',role:'texture',prompt:'Vary pressure.',test:'Lift the tool.'}]};
 assert.equal(describe(s),null);s.selected=0;
 assert.equal(describe(s).role,'texture');assert.match(describe(s).exercise,/Lift the tool/);
 assert.match(describe(s).prompt,/Vary pressure/);assert.doesNotMatch(describe(s).prompt,/private/);
 assert.deepEqual(sigTaste([s]),[]);s.influence=true;assert.deepEqual(sigTaste([s]),['Broken line']);
});

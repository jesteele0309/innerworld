import {test} from 'node:test';
import assert from 'node:assert/strict';
import {assessChange,shortlist,trainingPoint} from '../innerworlds-web/retraining.js';
import {folioSources} from '../innerworlds-web/retraining-view.js';
import {activeAdapter} from '../innerworlds-web/image-model.js';
import {recordBoard} from '../innerworlds-web/collection-memory.js';
import {snapshot,merge} from '../innerworlds-web/account-data.js';

const piece=(temp,included=true)=>({stats:{vector:[temp,.5,.5,.5,.5,.5],shortSide:720},included});
const baseline=trainingPoint([...Array(4).fill(piece(.83)),piece(.03,false)],10);
const adapter={state:'ready',id:'first-training-000',path:'https://fal.media/files/a/first.safetensors',baseline};
const atlas=()=>({adapter,useAdapter:adapter.id,enabled:true,useCollections:true});
const save=(a,temp,at,id=crypto.randomUUID(),kept=3)=>recordBoard(a,id,{weights:[0,0,0,0,0,0],aside:0,kept,overrides:0,visual:[temp,50,50,50,50,50]},at);

test('use only included artwork, compare two distinct qualifying boards, honor pauses and snooze',()=>{
 assert.equal(baseline.visual[0],83);
 assert.throws(()=>trainingPoint([piece(.3)]));
 const a=atlas(),data={atlas:a},state=()=>assessChange(data)?.state;
 assert.equal(assessChange({}),null);
 assert.equal(assessChange({atlas:{adapter:{...adapter,baseline:null}}}).state,'legacy');
 const id=crypto.randomUUID();
 save(a,5,9);save(a,2,10);save(a,55,11,id);save(a,12,12,id);save(a,3,13,undefined,1);
 assert.equal(state(),'waiting');
 save(a,78,14);assert.equal(state(),'steady');
 save(a,10,15);assert.equal(state(),'steady');
 save(a,23,16);assert.equal(state(),'recommend');
 assert.equal(assessChange(data).moves[0].term,'cooler colors');
 a.revisit=assessChange(data).token;assert.equal(state(),'later');
 save(a,30,17);assert.equal(state(),'recommend');
 data.variations={exclude:['atlas']};assert.equal(state(),'paused');
 data.variations={enabled:false};assert.equal(state(),'paused');
 delete data.variations;a.useCollections=false;assert.equal(state(),'paused');
 a.useCollections=true;a.enabled=false;assert.equal(state(),'paused');
 a.enabled=true;delete a.collections;assert.equal(state(),'waiting');
});
test('shortlist preserves anchors, decisions and a continuity example, respects review scope and duplicate filters',()=>{
 const works=[.90,.12,.13,.17,.22,.14,.19,.26,.18,.28,.29,.31,.34,.15].map(v=>piece(v));
 const rows=works.map(({stats},index)=>({stats,index,distance:.1,choice:'keep'}));
 rows[1].twin=2;works[3].included=false;works[3].decision='manual';works[4].decision='override';
 const propose=review=>shortlist(works,rows,2,review,baseline,{target:[15,50,50,50,50,50]});
 const result=propose(null);
 assert.equal(result.size,8);assert.match(result.get(0),/Continuity/);assert.equal(result.get(2),'Your anchor');
 assert.ok(!result.has(1)&&!result.has(3));assert.equal(result.get(4),'Your choice');
 const limited=propose({pieces:[{index:5,choice:'hold'},{index:6,choice:'keep'}]});
 assert.deepEqual([...limited.keys()],[2,4,6]);assert.equal(works[5].included,true);
});
test('staged jobs remain separate, survive sync and conflict with a remote promotion or removal',()=>{
 const before=snapshot(atlas());
 for(const state of ['pending','failed','canceling','ready']){
  const replacement={...adapter,state,id:'second-training-00',parent:adapter.id,key:'SECRET',images:['PRIVATE']};
  const profile={...atlas(),replacement};
  assert.equal(activeAdapter(profile).id,adapter.id);
  assert.equal(assessChange({atlas:profile}).state,'staged');
  const saved=snapshot(profile);
  assert.equal(saved.replacement.state,state);assert.doesNotMatch(JSON.stringify(saved),/SECRET|PRIVATE|useAdapter/);
  assert.deepEqual(merge(before,saved,before),saved);
  assert.equal(merge(before,saved,snapshot()),null);
  assert.equal(merge(before,saved,snapshot({adapter:{...adapter,id:replacement.id}})),null);
  assert.equal(snapshot({...saved,adapter:{...adapter,id:replacement.id}}).replacement,undefined);
 }
 assert.equal(snapshot({adapter:{...adapter,baseline:{...baseline,visual:['x']}}}).adapter.baseline,undefined);
 assert.equal(snapshot({adapter:{...adapter,baseline:{...baseline,count:13}}}).adapter.baseline,undefined);
});
test('only local raster versions can be picked from Folio',()=>{
 const local='data:image/jpeg;base64,YWJj';
 const projects=[local,'https://example.org/a.jpg','data:image/svg+xml;base64,YWJj','data:image/png;base64,"><'].map(image=>({active:1,versions:[{id:1,image},{id:2,image:local}]}));
 assert.deepEqual(folioSources({projects}),[local]);
});

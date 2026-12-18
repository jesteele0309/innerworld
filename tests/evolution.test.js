import test from 'node:test';
import assert from 'node:assert/strict';
import {readStudy,cleanChoices,describeChoices,pairOf,comparisonRequest} from '../innerworlds-web/evolution.js';
import {snapshot,merge} from '../innerworlds-web/account-data.js';
import {atlasDirection} from '../innerworlds-web/atlas.js';
import {buildPrompt} from '../innerworlds-web/atelier-state.js';
import {art} from '../innerworlds-web/engine.js';
import {profileFor} from '../innerworlds-web/blend.js';
const current={id:'training-job-001',path:'https://fal.media/files/b/current',state:'ready'};
const next={...current,id:'training-job-002',path:'https://fal.media/files/b/new',parent:current.id};
const study=readStudy({vector:[.94,.15,.55,.22,.72,.34],palette:['#aabbcc','#001133']});
const choices=[{...study[0],side:'A',src:'SECRET'},null,null,{...study[3],side:'B'},null,null];
test('require two distinct, related, completed models and match all generation settings',()=>{
 const pair=pairOf({adapter:current,replacement:next});
 const [left,right]=comparisonRequest(pair,'  A bird  ',65,42);
 assert.deepEqual({...left,path:next.path},right);
 assert.equal(left.path,current.path);assert.equal(left.prompt,'A bird');
 for(const override of [{id:current.id},{path:current.path},{parent:'another'},{state:'pending'}])
  assert.equal(pairOf({adapter:current,replacement:{...next,...override}}),null);
 for(const seed of [0,-1,2147483648,3.1,NaN])assert.throws(()=>comparisonRequest(pair,'Bird',65,seed));
 assert.throws(()=>comparisonRequest(pair,' ',65,45));
});
test('only selected traits travel into Atlas prompts, subject to consent, pause and exclusion',()=>{
 const data={taste:[],pins:[],projects:[],atlas:{keys:[],enabled:true,useEvolution:true,evolution:choices}};
 const text=describeChoices(choices);
 assert.equal(text,'warm palette (#aabbcc, #001133), dark values');
 const atlas=atlasDirection(data,art);
 assert.ok(atlas.includes(text));assert.equal(profileFor(data,art).atlas,atlas);
 assert.ok(buildPrompt({atlas,action:'generate',intent:'A bird'}).includes(text));
 assert.doesNotMatch(atlas,/SECRET|saturation/);
 data.variations={exclude:['atlas']};assert.equal(atlasDirection(data,art),'');assert.ok(!profileFor(data,art).atlas);
 data.variations={enabled:false};assert.equal(atlasDirection(data,art),'');
 delete data.variations;data.atlas.useEvolution=false;assert.equal(atlasDirection(data,art),'');
});
test('sync filters arbitrary input, merges independent edits and detects competing choices',()=>{
 const saved=snapshot({evolution:choices,useEvolution:true});
 assert.doesNotMatch(JSON.stringify(saved),/SECRET|score|useEvolution/);
 assert.deepEqual(saved.evolution,cleanChoices(choices));
 for(const bad of [{colors:['#abcdef;alert']},{side:'C'},{band:4}]){
  const invalid=structuredClone(choices);Object.assign(invalid[0],bad);
  assert.equal(snapshot({evolution:invalid}).evolution,undefined);
 }
 assert.deepEqual(merge(snapshot(),saved,snapshot({keys:['art1']})),{...saved,keys:['art1']});
 const edit=structuredClone(saved);edit.evolution[0].band=1;
 assert.equal(merge(saved,snapshot(),edit),null);
 assert.deepEqual(merge(saved,snapshot(),saved),snapshot());
});

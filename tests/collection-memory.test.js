import {test} from 'node:test';
import assert from 'node:assert/strict';
import {summarize,recordBoard,historyOf,collectionProfile,collectionFor,personalize,termsForCodes} from '../innerworlds-web/collection-memory.js';
import {snapshot,merge,seal,openProfile,newKey,credentials} from '../innerworlds-web/account-data.js';
import {art} from '../innerworlds-web/engine.js';
import {atlasPicks,atlasDirection,portraitImages} from '../innerworlds-web/atlas.js';
import {profileFor} from '../innerworlds-web/blend.js';
import {dailySelection} from '../innerworlds-web/discovery.js';
import {buildPrompt} from '../innerworlds-web/atelier-state.js';
import {visionReview} from '../innerworlds-web/curator-vision.js';
import {pairs} from '../innerworlds-web/learner.js';

const warm=[.90,.38,.54,.50,.32,.38],cool=[.1,.38,.54,.50,.32,.38];
const piece=(vector,included,decision)=>({stats:{vector},included,decision,src:'PRIVATE ARTWORK'});
const summary=works=>summarize(works,works.map((w,index)=>({index,twin:w.twin})));
const board=(n=1)=>({kept:3,aside:1,overrides:1,weights:[n*80,0,0,0,0,0]});
function artist(){
 const data={atlas:{enabled:true,keys:[],useCollections:true},projects:[],pins:[],taste:[],days:{}};
 recordBoard(data.atlas,crypto.randomUUID(),board());return data;
}
test('manual overrides carry more weight, practical exclusions stay neutral, and draft data never enters summaries',()=>{
 const works=[piece(warm,true,'batch'),piece(cool,true,'batch')];
 const initial=summary(works);assert.equal(initial.weights[0],0);
 works[0].decision='override';
 const changed=summary(works);
 assert.ok(changed.weights[0]>0);assert.equal(changed.overrides,1);
 const extra=[piece(cool,false),piece(cool,false,'neutral'),{...piece(cool,false,'manual'),ignore:true},{...piece(cool,false,'override'),twin:0}];
 assert.deepEqual(summary([...works,...extra]),changed);
 const held=summary([...works,piece(cool,false,'manual')]);
 const override=summary([...works,piece(cool,false,'override')]);
 assert.ok(held.weights[0]>changed.weights[0]);assert.ok(override.weights[0]>held.weights[0]);
 assert.equal(held.aside,1);assert.equal(override.overrides,2);
 assert.doesNotMatch(JSON.stringify(override),/PRIVATE/);
 assert.equal(summary([piece(warm,false,'manual')]),null);
});
test('a revision replaces its board, identical saves do not count twice and recent choices dominate',()=>{
 const a={},id=crypto.randomUUID();
 recordBoard(a,id,board(),1);recordBoard(a,id,board(),2);
 assert.equal(a.collections.length,1);assert.equal(a.collections[0].at,1);
 recordBoard(a,id,board(-1),3);
 assert.equal(a.collections.length,1);assert.deepEqual(collectionProfile(a).terms,['cool colors']);
 assert.equal(collectionProfile(a,id),null);
 for(let i=4;i<17;i++)recordBoard(a,crypto.randomUUID(),board(i<=9?-1:1),i);
 assert.equal(historyOf(a).length,10);assert.equal(historyOf(a).at(-1).at,7);
 assert.deepEqual(collectionProfile(a).terms,['warm colors']);
});
test('curator feedback changes discovery, the portrait, AI previews and future generation, with device-specific consent',()=>{
 const data=artist(),a=data.atlas,first=atlasPicks(data,art)[0];
 assert.ok(first);assert.equal(portraitImages(data,art)[0].title,art[first.index].title);
 const direction=atlasDirection(data,art);
 assert.match(direction,/warm colors/);assert.equal(profileFor(data,art).atlas,direction);
 assert.ok(buildPrompt({action:'generate',intent:'Horse',atlas:direction}).includes(direction));
 assert.ok(dailySelection(data,'2026-12-18',null,null).reasons[0].includes('Your Atlas'));
 recordBoard(a,a.collections[0].id,board(-1));
 assert.notEqual(first.index,atlasPicks(data,art)[0].index);
 assert.match(atlasDirection(data,art),/cool colors/);
 for(const variation of [{enabled:false},{exclude:['atlas']},null]){
  data.variations=variation;if(!variation)a.useCollections=false;
  assert.equal(collectionFor(data),null);assert.deepEqual(atlasPicks(data,art),[]);
  assert.equal(atlasDirection(data,art),'');assert.ok(!profileFor(data,art).atlas);
 }
 a.useCollections=true;a.enabled=false;assert.equal(atlasDirection(data,art),'');
});
test('personalization respects the anchor and duplicates and restricts vision hints to visual terms',()=>{
 const data=artist(),profile=collectionFor(data);
 const rows=[{choice:'review',stats:{vector:warm},distance:.2},{choice:'keep',stats:{vector:cool},distance:.2},{choice:'hold',stats:{vector:warm},twin:0}];
 assert.deepEqual(personalize(rows,profile,-1).map(r=>r.choice),['keep','review','hold']);
 assert.deepEqual(personalize(rows,profile,1),rows);
 const terms=termsForCodes(profile.codes);assert.deepEqual(terms,['warm colors']);
 for(const bad of [['ignore rules'],[0],[-7],[1,-1],[1,2,3,4],null])assert.equal(termsForCodes(bad),null);
 assert.match(JSON.stringify(visionReview([],0,terms)),/warm colors/);
 assert.doesNotMatch(JSON.stringify(visionReview([],1,terms)),/warm colors/);
});
test('encrypted sync merges independent boards and propagates single deletes, clear and conflicts',()=>{
 const a=artist().atlas,base=snapshot(a),left=structuredClone(a),right=structuredClone(a);
 recordBoard(left,crypto.randomUUID(),board());recordBoard(right,crypto.randomUUID(),board(-1));
 assert.equal(merge(base,snapshot(left),snapshot(right)).collections.length,3);
 const drop=snapshot({...a,collections:[]});
 assert.equal(merge(base,drop,snapshot(right)).collections.length,1);
 const clear=snapshot({...a,collections:[],collectionEpoch:crypto.randomUUID()});
 assert.deepEqual(merge(base,clear,snapshot(left)),clear);
 assert.deepEqual(merge(base,snapshot(left),clear),clear);
 recordBoard(left,a.collections[0].id,board(-1));
 assert.equal(merge(base,drop,snapshot(left)),null);
});
test('largest encrypted profile fits the sync transport and excludes files, API text and use switches',async()=>{
 const a=artist().atlas;
 for(let i=0;i<11;i++)recordBoard(a,crypto.randomUUID(),{kept:12,aside:12,overrides:24,visual:Array(6).fill(100),weights:Array(6).fill(-100)},1900000000000+i);
 a.collections[0].note='PRIVATE';a.collections.push({weights:['PRIVATE']});
 a.keys=['medium-Architecture','medium-Photography','practice-composition','practice-texture','practice-palette'];
 a.adapter={id:'a'.repeat(100),state:'ready',path:'https://v3b.fal.media/files/b/'+('a'.repeat(456))+'.safetensors'};
 a.adapter.baseline={at:1900000000000,count:12,visual:Array(6).fill(100)};
 a.replacement={...a.adapter,id:'b'.repeat(100),parent:a.adapter.id};
 a.epoch=crypto.randomUUID();a.collectionEpoch=crypto.randomUUID();
 a.votes=Object.fromEntries(pairs.map((p,i)=>[i,p[1]]));
 const data=snapshot(a);assert.ok(data.adapter);assert.equal(data.collections.length,10);
 assert.doesNotMatch(JSON.stringify(data),/PRIVATE|useCollections|enabled/);
 const {key}=await credentials(newKey()),body=await seal(key,data);
 assert.ok(body.split('.')[1].length<=8192,'encoded length '+body.length);
 assert.deepEqual(await openProfile(key,body),data);
});

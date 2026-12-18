import {test} from 'node:test';
import assert from 'node:assert/strict';
import {guidance,preferences,saveComfort,readComfort} from '../innerworlds-web/comfort.js';
import {snapshot} from '../innerworlds-web/account-data.js';
import {profileFor} from '../innerworlds-web/blend.js';
import {art} from '../innerworlds-web/engine.js';

test('device settings default to independent, reject unknown values and stay out of the Atlas and AI profile',()=>{
 const baseline={mode:'independent',size:'normal',focus:false,keys:false,simple:false,contrast:false,motion:false};
 assert.deepEqual(preferences(),baseline);
 assert.deepEqual(preferences({mode:'open',size:'200',keys:'true',focus:1,secret:'ignore'}),baseline);
 const comfort=preferences({mode:'guided',size:'larger',keys:true,focus:true});
 assert.deepEqual(snapshot({comfort}),snapshot({}));
 const data={taste:[],projects:[],pins:[]};
 assert.deepEqual(profileFor({...data,comfort},art),profileFor(data,art));
});
test('comfort storage writes only validated settings and tolerates unavailable or corrupt storage',()=>{
 const old=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
 try{
  let value='invalid json';
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
   getItem:()=>value,setItem:(k,v)=>{value=v}
  }});
  assert.deepEqual(readComfort(),preferences());
  assert.ok(saveComfort({size:'large',contrast:true,private:'ignored'}));
  assert.deepEqual(readComfort(),preferences({size:'large',contrast:true}));
  assert.doesNotMatch(value,/private|ignored/);
  Object.defineProperty(globalThis,'localStorage',{get(){throw Error('storage blocked')}});
  assert.equal(saveComfort({}),false);assert.deepEqual(readComfort(),preferences());
 }finally{
  if(old)Object.defineProperty(globalThis,'localStorage',old);else delete globalThis.localStorage;
 }
});
test('guidance adapts to the draft, local painting, image roles and protected details without initiating creation',()=>{
 const step=o=>guidance(o).at(-1);
 assert.equal(step({}),'visual');
 assert.equal(step({attached:1}),'roles');
 assert.equal(step({ready:true}),'brief');
 assert.equal(step({local:true}),'write');
 assert.equal(step({local:true,ready:true}),'ready');
 assert.equal(step({editing:true,ready:true}),'protect');
 assert.equal(step({editing:true,protectedDetails:true}),'write');
 assert.equal(step({editing:true,protectedDetails:true,ready:true}),'brief');
});

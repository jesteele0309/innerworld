import test from 'node:test';
import assert from 'node:assert/strict';
import {cards,score,advice,requests,trend,fingerprint} from '../innerworlds-web/validation.js';
import {pack,installStudio} from '../innerworlds-web/cloud.js';
const adapter={id:'validation-12345',state:'ready',path:'https://fal.media/files/b/style.safetensors'};
const ratings=n=>Array(10).fill(n);
const row={study:'form',source:'files',version:1,choice:'personal',at:1,seed:43,strength:0,
 control:'a'.repeat(32),pair:'b'.repeat(32),standard:ratings(2),personal:ratings(4)};
test('validation has no default scores and prioritizes protected details over averages',()=>{
 for(const [n,total] of [[1,0],[3,50],[5,100]])assert.equal(score(ratings(n)),total);
 for(const bad of [[],Array(10),ratings('1'),ratings(0),ratings(6),ratings(1.5)])assert.throws(()=>score(bad));
 const mixed=ratings(5);mixed[2]=1;mixed[9]=3;
 assert.match(advice(mixed),/Protected details/);
 mixed[9]=4;assert.match(advice(mixed),/Lighting/);
});
test('validation requests use a single brief, seed and study size with one adapter',()=>{
 const [base,personal]=requests(adapter,'ivory',44,75);
 assert.deepEqual({...base,action:'generate',path:adapter.path,strength:75},personal);
 assert.equal(base.paid,true);assert.equal(base.validation,true);
 for(const args of [[null,'x',2,50],[adapter,'  ',2,50],[adapter,'x',0,30],[adapter,'x',3,104]])
  assert.throws(()=>requests(...args));
});
test('validation history rejects duplicates, malformed cards and private fields on export and restore',()=>{
 const raw={...row,key:'secret',brief:'private',images:['data:image/jpeg;base64,abc']};
 const invalid=[{...row,choice:'A'},{...row,study:'__proto__'},{...row,version:'secret'},{...row,at:NaN},{...row,source:'flux'}];
 assert.deepEqual(cards(invalid),[]);
 assert.deepEqual(cards([raw,raw,...invalid]),[row]);
 assert.deepEqual(pack({validation:[raw]}).map(JSON.parse),[{validation:[row]}]);
 const data={projects:[],validation:[raw]};
 installStudio(data,{projects:[]},false);
 assert.equal(data.validation,undefined);
});
test('history compares versions only for matching settings and different pairs',async()=>{
 const current={...row,version:2,personal:ratings(5),pair:await fingerprint('new result')};
 assert.equal(trend(current,[row]).change,25);
 for(const change of [{control:await fingerprint('new brief')},{source:'flux'},{strength:55},{study:'horse'},{seed:99},{pair:current.pair}])
  assert.equal(trend(current,[{...row,...change}]),null);
});

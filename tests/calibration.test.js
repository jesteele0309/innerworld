import test from 'node:test';
import assert from 'node:assert/strict';
import {blankMix,record,proportions,standards,activeStandard,guidance,evidence,clause} from '../innerworlds-web/calibration.js';
import {pack,installStudio} from '../innerworlds-web/cloud.js';
import {buildPrompt} from '../innerworlds-web/atelier-state.js';

const draft=()=>({...blankMix(),name:'My private series'});
const pair={study:'horse',source:'files',version:1,choice:'personal',at:1,seed:43,strength:0,
 control:'a'.repeat(32),pair:'b'.repeat(32),standard:Array(10).fill(2),personal:Array(10).fill(5)};
test('role overrides, normalized mixtures, zero weight and protected edit precedence',()=>{
 const a=draft();a.a=39;a.b=21;
 assert.deepEqual(proportions(a),[65,35]);a.roles[0]='form';a.roles[1]='horse';a.roles[2]='own';a.words[2]='Edge light only';
 a.marks[3]='skip';a.roles[4]='off';
 const recipe=guidance(a);
 assert.match(recipe,/silhouette/);assert.doesNotMatch(recipe,/Crop tightly|muted ochre|Values|Edges/);
 assert.match(recipe,/warm ivory/);assert.match(recipe,/Edge light only/);
 const fields={recipe,action:'edit',keep:'Preserve the eye',change:'Only the mane',direction:'Soft diagonal',intent:'Copper'};
 for(const x of Object.values(fields).filter(x=>x!=='edit'))assert.ok(buildPrompt(fields).includes(x));
 assert.doesNotMatch(buildPrompt({...fields,action:'analyze'}),/Edge light only/);
 assert.equal(guidance({...a,power:0}),'');assert.equal(guidance({...a,a:0,b:0}),'');
});
test('a whole rejection never implies rejection of unmarked details and an amendment does not add votes',()=>{
 const x=draft();x.result='reject';assert.throws(()=>record([],x));
 x.marks[5]='revise';const [r]=record([],x);
 const rows=record([r],{...r,name:'Renamed'},r);
 assert.equal(rows[0].rev,2);assert.equal(rows[1].name,x.name);
 const next=record(rows,{...rows[0],vote:undefined},rows[0]);
 assert.equal(evidence({standards:next},next[0]).counts[5].revise,2);
 const e=evidence({standards:rows},rows[0]);
 assert.equal(e.reviews,1);assert.equal(e.counts[0].skip,0);assert.equal(e.focus,5);
 assert.equal(evidence({standards:rows},record([],draft())[0]).reviews,0);
 assert.ok(clause(rows[0],0));
});
test('only matching validation pairs inform next checks and protection ranks first',()=>{
 const r=record([],draft())[0],a=structuredClone(pair);a.personal[3]=1;
 assert.equal(evidence({validation:[a]},r).focus,5);
 a.personal[9]=3;
 const info=evidence({validation:[a,a,{...a,study:'form',pair:'d'.repeat(32)}]},r);
 assert.equal(info.total,1);assert.match(info.idea,/protected/);assert.match(info.lab,/1 of 1/);
 assert.equal(evidence({validation:[a]},{...r,study:'custom'}).total,0);
 assert.equal(evidence({validation:[]},r).lab,'');
});
test('only valid typed choices sync, with project scoping, pause and account removal',()=>{
 const [r]=record([],draft());const a={...r,images:['PRIVATE'],journal:'PRIVATE',words:Array(6).fill('PRIVATE')};
 for(const bad of [{b:101},{roles:[]},{power:NaN},{marks:Array(6).fill('ok')},{words:Array(6).fill('data:image/jpeg;base64,xx')}])
  assert.deepEqual(standards([{...a,...bad}]),[]);
 const data={s:{standard:r.id},projects:[],standards:[a,a]};
 assert.deepEqual(activeStandard(data),r);
 assert.doesNotMatch(JSON.stringify(pack(data)),/PRIVATE/);
 assert.equal(activeStandard({...data,s:{}}),undefined);
 assert.equal(activeStandard({...data,variations:{enabled:false}}),undefined);
 assert.doesNotMatch(guidance(r),/private series/i);
 installStudio(data,{s:{},projects:[]},false);
 assert.equal(data.standards,undefined);
});
test('even the longest authored directions survive in the reviewed prompt',()=>{
 const a=draft();a.roles.fill('own');a.words.fill('x'.repeat(145));a.marks.fill('keep');
 const recipe=guidance(a);assert.ok(recipe.length<=1250);
 assert.ok(buildPrompt({recipe,action:'generate'}).includes(recipe));
});

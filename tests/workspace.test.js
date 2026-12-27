import {test} from 'node:test';
import assert from 'node:assert/strict';
import {appendPhrase,inspiration,mergeReferences,projectImage,rememberBranch,restoreBranch} from '../innerworlds-web/workspace.js';
import {art} from '../innerworlds-web/engine.js';

test('merge references by image and collection identity, keep existing roles and enforce capacity atomically',()=>{
 const first={image:'a',role:'texture',art:0};
 const refs=[first],added={image:'b',role:'composition'};
 const result=mergeReferences(refs,[{...first,role:'light'},{image:'other',art:0},added,added]);
 assert.deepEqual(result,[first,added]);
 result[1].role='palette';assert.equal(added.role,'composition');
 assert.throws(()=>mergeReferences(refs,Array.from({length:7},(_,i)=>({image:String(i)}))));
 assert.deepEqual(refs,[first]);
});
test('an appended prompt keeps the draft verbatim and refuses overflow',()=>{
 assert.equal(appendPhrase('blue  ','a bright edge',false),'blue  \na bright edge');
 assert.throws(()=>appendPhrase('a'.repeat(800),'new',true));
 assert.throws(()=>appendPhrase('a'.repeat(1650),'new',false));
 const entries=inspiration({days:{secret:'private text'}},{pick:art[0],profile:{direction:'Linen',title:'private title'},reasons:['private thought']},3);
 assert.equal(entries.length,4);
 assert.doesNotMatch(JSON.stringify(entries.map(row=>row.phrase)),/private|Longing/);
});
test('per-version edits preserve instructions and independent reference roles, borrowing returns only the active image',()=>{
 const s={active:'first',versions:[{id:'first',image:'X',private:'note'},{id:'second',image:'Y'}],refs:[{image:'r',role:'light'}],keep:'eyes',change:'draw closer',direction:'blue'};
 rememberBranch(s);
 s.active='second';s.refs[0].role='texture';s.change='shift away';s.keep='nose';rememberBranch(s);
 assert.equal(projectImage(s),'Y');
 s.active='first';restoreBranch(s);
 assert.equal(s.keep,'eyes');assert.equal(s.change,'draw closer');assert.equal(s.refs[0].role,'light');
 s.active='second';restoreBranch(s);assert.equal(s.change,'shift away');assert.equal(s.refs[0].role,'texture');
});

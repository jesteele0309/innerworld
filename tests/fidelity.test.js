import test from 'node:test';
import assert from 'node:assert/strict';
import {tones,borrow,compose,notes} from '../innerworlds-web/fidelity.js';

const image=fn=>Uint8ClampedArray.from(Array.from({length:256},(_,i)=>[...fn(i),255]).flat());
const blue=image(i=>[i*.15,i*.35,i]);
const warm=image(i=>[i,i*.8,i*.62]);

test('a color proof is deterministic, reversible and shifts the unwanted cast without shifting geometry',()=>{
 const bands=tones(warm),copy=blue.slice();
 assert.equal(bands.length,7);
 const out=borrow(blue,16,16,bands,80).pixels;
 assert.deepEqual(blue,copy);
 assert.deepEqual(borrow(blue,16,16,bands,0).pixels,blue);
 assert.deepEqual(out,borrow(blue,16,16,bands,80).pixels);
 assert.ok(out[840]>out[842]);
 assert.ok(out[840]>out[800]);
 assert.equal(out[843],255);
 assert.throws(()=>borrow(blue,15,16,bands,30));
 assert.throws(()=>borrow(blue,16,16,bands,110));
});
test('protected pixels stay byte-identical and malformed areas fail closed',()=>{
 const area={mode:'hold',boxes:[{x:25,y:25,w:50,h:50}]};
 const out=borrow(blue,16,16,tones(warm),100,area);
 assert.equal(out.preserved,64);
 for(let y=4;y<12;y++)assert.deepEqual(out.pixels.slice(y*64+16,y*64+48),blue.slice(y*64+16,y*64+48));
 assert.notDeepEqual(out.pixels,blue);
 assert.throws(()=>borrow(blue,16,16,tones(warm),50,{}));
});
test('flat, empty and translucent sources do not produce invalid colors',()=>{
 assert.throws(()=>tones(new Uint8ClampedArray(4)));
 const grey=image(()=>[60,60,60]);grey[3]=0;
 const out=borrow(grey,16,16,tones(warm),80).pixels;
 assert.deepEqual(out.slice(0,4),grey.slice(0,4));
 assert.ok(out[4]>out[6]);
});
test('visible direction stays editable and does not infer objects or artist identity',()=>{
 const hint=notes(tones(warm));
 assert.match(hint,/warm/i);
 assert.equal(compose('A vessel','one handle',hint),'A vessel\nKeep one handle.\n'+hint);
 assert.equal(compose('A vessel','',''),'A vessel');
 assert.throws(()=>compose('a'.repeat(706),'the original light and shape',''));
 assert.throws(()=>compose('  ','something',''));
});

import {matchColor} from '../innerworlds-web/fidelity.js';
test('a selected cast changes across its values and leaves other pigments and protected pixels alone',()=>{
 const input=new Uint8ClampedArray([10,20,160,255,5,10,80,255,180,12,3,255,200,200,200,255]);
 const map=(area=null)=>matchColor(input,4,1,'#0a14a0','#e1c39b',100,area).pixels;
 const result=map();
 assert.deepEqual([...result.slice(0,4)],[225,195,155,255]);
 assert.ok(result[4]>160&&result[4]<225);
 assert.deepEqual(input.slice(8),result.slice(8));
 assert.deepEqual(map({mode:'hold',boxes:[{x:0,y:0,w:25,h:100}]}).slice(0,4),input.slice(0,4));
 assert.throws(()=>matchColor(input,4,1,'url(x)','#bb0000',100));
});

import {cleanDraft} from '../innerworlds-web/fidelity.js';
test('impulse reduction keeps sharp boundaries and exact holds',()=>{
 const input=image(i=>i%16<8?[10,20,30]:[235,230,210]);
 assert.deepEqual(cleanDraft(input,16,16).pixels,input);
 const corrupt=input.slice();corrupt.fill(220,136,139);
 assert.deepEqual(cleanDraft(corrupt,16,16).pixels,input);
 const rule={mode:'hold',boxes:[{x:0,y:0,w:50,h:50}]};
 assert.deepEqual(cleanDraft(corrupt,16,16,rule).pixels,corrupt);
});

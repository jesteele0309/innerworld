import test from 'node:test';
import assert from 'node:assert/strict';
import {extract,blend} from '../innerworlds-web/portrait.js';

const w=80,h=88,box={x:10,y:8,size:60};
const data=new Uint8ClampedArray(w*h*4).fill(255);
test('only the selected square enters the local preview',()=>{
 const input=new Uint8ClampedArray(data);
 for(let y=8;y<68;y++)for(let x=10;x<70;x++)input.fill(14,(y*w+x)*4,(y*w+x)*4+3);
 for(const mode of ['study','preserve']){
  const rgb=extract(input,w,h,box,mode);
  assert.equal(rgb.length,512**2*3);
  assert.ok(rgb.every(v=>v===14));
 }
 assert.throws(()=>extract(data,w,h,{...box,x:-1},'study'));
 assert.throws(()=>extract(data,w,h,{...box,y:29},'study'));
 assert.throws(()=>extract(data,w,h,box,'online'));
});
test('inverse mapping respects protected pixels, alpha and the crop boundary',()=>{
 const edit=new Uint8Array(512*512*3);
 for(const mode of ['inside','hold']){
  const area={mode,boxes:[{x:50,y:0,w:50,h:100}]};
  const result=blend(data,w,h,box,edit,100,area);
  for(let i=0;i<w*h;i++){
   const x=i%w,y=Math.floor(i/w);
   if((mode==='inside'?x<40:x>=40)||y<8||y>=68||x<10||x>=70)
    assert.equal(result[i*4],255);
   assert.equal(result[i*4+3],255);
  }
  assert.equal(result[(40*w+(mode==='inside'?45:34))*4],0);
 }
 assert.ok(data.every(v=>v===255));
 assert.deepEqual(blend(data,w,h,box,edit,0),data);
 assert.throws(()=>blend(data,w,h,box,edit,100,{}));
 assert.throws(()=>blend(data,w,h,box,edit.slice(1),100));
});

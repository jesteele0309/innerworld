import test from 'node:test';
import assert from 'node:assert/strict';
import {affinities,embedFolio,landmarkLimit} from '../innerworlds-web/folio-tsne.js';

test('t-SNE joint probabilities are symmetric, normalized and exclude self',()=>{
 const rows=[[0],[.05],[.3],[.7],[1]],p=affinities(rows,2);
 assert.ok(Math.abs(p.reduce((a,b)=>a+b)-1)<1e-8);
 for(let i=0;i<5;i++)for(let j=0;j<5;j++){
   assert.equal(p[i*5+j],p[j*5+i]);if(i===j)assert.equal(p[i*5+j],0);
 }
 assert.ok(p[1]>p[4]);
});

test('deterministic three-dimensional neighborhoods follow image features',()=>{
 const rows=Array.from({length:24},(_,i)=>[i%3*2+(i%7)*.008,i%3*.6+Math.sin(i)*.01]);
 const {points}=embedFolio(rows);
 assert.deepEqual(embedFolio(rows).points,points);
 assert.ok(new Set(points.map(p=>p[2])).size>5);
 const distance=(a,b)=>Math.hypot(...a.map((x,k)=>x-b[k]));
 let same=0;
 for(let i=0;i<rows.length;i++){
  const closest=points.map((p,j)=>({j,d:j===i?Infinity:distance(p,points[i])})).sort((a,b)=>a.d-b.d)[0];
  if(closest.j%3===i%3)same++;
 }
 assert.ok(same>=22,'nearest neighbors from the same synthetic family: '+same);
});

test('empty, tiny, identical and landmark-sized Folios retain every point',()=>{
 for(const n of [0,1,2,3,landmarkLimit+7]){
  const {points,landmarks}=embedFolio(Array.from({length:n},(_,i)=>[i%4,0,1]));
  assert.equal(points.length,n);assert.equal(landmarks,Math.min(n,landmarkLimit));
  assert.ok(points.every(p=>p.length===3 && p.every(Number.isFinite)));
 }
});

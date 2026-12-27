import test from 'node:test';
import assert from 'node:assert/strict';
import {fitSurface,sampleSurface,draftPlan,develop} from '../innerworlds-web/draft-model.js';
import {findTools} from '../innerworlds-web/wayfinding.js';

const w=64,h=64,colors=['#13172d','#604943','#c89072','#efe4d6'];
const source=new Uint8ClampedArray(w*h*4);
for(let i=0;i<w*h;i++){
 const y=64+(i*127%125);
 source.set([y,y+12,y-8,255],4*i);
}
const model=fitSurface(source,w,h),surface=sampleSurface(model,source,w,h,88);
test('local texture learns from the selected image and has repeatable seeded samples',()=>{
 const plain=fitSurface(source.map(()=>128),w,h);
 const flat=sampleSurface(plain,source,w,h,88);
 const energy=a=>a.values.reduce((n,v)=>n+Math.abs(v),0);
 assert.ok(energy(surface)>energy(flat)*2);
 assert.deepEqual(surface,sampleSurface(fitSurface(source,w,h),source,w,h,88));
 assert.notDeepEqual(surface,sampleSurface(model,source,w,h,89));
 for(let i=0;i<model.length;i+=7){
  assert.ok(Math.abs(1-model[i+6])<1e-5);
  for(let j=1;j<7;j++)assert.ok(model[i+j]>=model[i+j-1]);
 }
});
test('each mixing lane is independent and cues affect supported properties',()=>{
 const mix=a=>draftPlan({},'cool linen, light from left',a,75);
 const m=mix([0,1,2]);
 assert.equal(m.settings.tone,mix([0,0,0]).settings.tone);
 assert.equal(m.settings.light,mix([1,1,1]).settings.light);
 assert.equal(m.amount,mix([2,2,2]).amount);
 assert.ok(m.settings.light<0&&m.settings.warmth<0);
 const alt=draftPlan({},'warm silk from right',[0,1,2],75);
 assert.ok(alt.settings.light>0&&alt.settings.warmth>0&&alt.amount<m.amount);
 assert.throws(()=>mix([0,0,9]));
 assert.throws(()=>draftPlan({},'', [1,2,1],101));
 assert.deepEqual(findTools('draft final'),['canvas']);
});
for(const mode of ['hold','inside'])test('final composite protects '+mode+' pixels after texture synthesis',()=>{
 const original=source.slice(),area={mode,boxes:[{x:25,y:25,w:50,h:50}]};
 const plan=draftPlan({},'warm',[0,1,2],88);
 const {pixels,preserved}=develop(source,w,h,plan,colors,surface,area);
 let count=0,changed=0;
 for(let i=0;i<w*h;i++){
  const inside=i%w>=16&&i%w<48&&i>=w*16&&i<w*48;
  const same=source.slice(i*4,i*4+4).every((v,k)=>v===pixels[i*4+k]);
  if(inside===(mode==='hold')){assert.ok(same);count++}
  else if(!same)changed++;
 }
 assert.equal(preserved,count);assert.ok(changed>500);
 assert.deepEqual(source,original);
 assert.throws(()=>develop(source,w,h,plan,colors,surface,{mode,boxes:[]}));
 plan.settings.frame='square';
 assert.throws(()=>develop(source,w,h,plan,colors,surface,area));
});
test('a single treatment can be isolated without adding the other lanes',()=>{
 const t={warmth:12,light:-16,tone:9,frame:'original'};
 const plan=draftPlan(t,'cool linen, light from right',[3,3,2],82);
 assert.equal(plan.settings.warmth,12);
 assert.equal(plan.settings.light,-16);
 assert.equal(plan.settings.tone,9);
 assert.ok(plan.amount>0);
 const none=draftPlan({},'warm',[3,3,3],75);
 assert.deepEqual(develop(source,w,h,none,colors,undefined,null).pixels,source);
});

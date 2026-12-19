import test from 'node:test';
import assert from 'node:assert/strict';
import {grade,tuning,mixColors,frameSize,weightedLab,checkBrief,scopedCue,cues,review,libraryWorks,canvasPrefs} from '../innerworlds-web/living.js';
import {pack,installStudio} from '../innerworlds-web/cloud.js';
import {buildPrompt} from '../innerworlds-web/atelier-state.js';

test('a local proof clamps unsafe controls, preserves alpha and never changes locked pixels',()=>{
 const pixels=new Uint8ClampedArray(60*40*4).fill(100),copy=pixels.slice();
 const colors=mixColors([],[],60);
 assert.deepEqual(grade(pixels,60,40,{},colors).pixels,copy);
 assert.equal(tuning({warmth:110,grain:-1}).warmth,100);
 assert.equal(tuning({grain:-1}).grain,0);
 assert.deepEqual(frameSize(100,200,'square'),[100,100]);
 for(const mode of ['inside','hold']){
  const area={mode,boxes:[{x:25,y:25,w:50,h:50}]};
  const result=grade(pixels,60,40,{warmth:54,grain:24,tone:5},colors,area);
  assert.equal(result.preserved,mode==='inside'?1800:600);
  for(let y=0;y<40;y++)for(let x=0;x<60;x++){
   const i=(y*60+x)*4;
   const within=x>=15&&x<45&&y>=10&&y<30;
   if(within===(mode==='hold'))assert.deepEqual(result.pixels.slice(i,i+4),copy.slice(i,i+4));
   assert.equal(result.pixels[i+3],100);
  }
  assert.notDeepEqual(result.pixels,pixels);
  assert.throws(()=>grade(pixels,60,40,{frame:'square'},colors,area));
 }
 assert.deepEqual(pixels,copy);
});
test('brief checks distinguish explicit changes, duplication and reframing',()=>{
 const data={refs:[],keep:'Preserve the gaze',words:'Add grain. Keep the gaze.',frame:'original'};
 assert.deepEqual(checkBrief(data),[]);
 assert.match(checkBrief({...data,words:'Change the gaze'})[0],/gaze/);
 assert.equal(checkBrief({...data,area:{},words:'Crop closer',refs:[{role:'light'},{role:'light'}]}).length,2);
});
test('review gates outrank weighted totals and stored claims are rechecked',()=>{
 const ok={privacy:true,protected:true,history:true};
 assert.equal(review([5,4,5,5,5],ok).passed,false);
 for(const key of Object.keys(ok)){
  const r=review([5,5,5,5,5],{...ok,[key]:false});
  assert.equal(r.score,100);assert.equal(r.passed,false);
 }
 assert.equal(review([1,5,5,5,5],ok).score,75);
 assert.equal(review(Array(5),ok),null);
 assert.equal(weightedLab([5,5,1,1,5,5,5,5,5,5]),80);
 const projects=[{title:'Horse',atelier:'Oil',versions:[{standard:'a',canvasReview:{passed:true}},{standard:'a',canvasReview:review([5,5,4,4,4],ok)}]}];
 const filter={query:'hor',group:'Oil',recipe:'a',approved:true};
 assert.deepEqual(libraryWorks(projects,filter).map(x=>x.index),[1]);
 assert.equal(libraryWorks(projects,{...filter,group:'Couture'}).length,0);
});
test('scoped choices can override, fall back, opt out, pause and leave the account',()=>{
 const v={id:'v',canvasCue:'surface'};
 const data={s:{versions:[v],active:'v',canvasCue:'edges'},projects:[],canvasPrefs:{cue:'frame',journal:'PRIVATE',
  filters:[{query:'oil',name:'Oil',note:'PRIVATE',image:'PRIVATE'}]}};
 assert.equal(scopedCue(data),cues.surface);
 v.canvasCue='off';assert.equal(scopedCue(data),'');
 delete v.canvasCue;assert.equal(scopedCue(data),cues.edges);
 delete data.s.canvasCue;assert.equal(scopedCue(data),cues.frame);
 assert.equal(scopedCue({...data,variations:{enabled:false}}),'');
 assert.doesNotMatch(pack(data)[0],/PRIVATE/);
 assert.doesNotMatch(buildPrompt({action:'generate',taste:scopedCue(data)}),/Oil|PRIVATE/);
 assert.equal(canvasPrefs(data.canvasPrefs).filters[0].query,'oil');
 installStudio(data,{s:{versions:[]},projects:[]},false);
 assert.equal(scopedCue(data),'');assert.equal(data.canvasPrefs,undefined);
});

import {blankMix,record,clause,guidance,styles} from '../innerworlds-web/calibration.js';
test('all five named influences blend independently and survive storage without changing legacy defaults',()=>{
 const base={...blankMix('custom'),name:'My influences'};
 assert.equal(Object.keys(styles).length,5);
 for(const left of Object.keys(styles)){
  for(const right of Object.keys(styles)){
   const [r]=record([],{...base,left,right});
   assert.deepEqual(JSON.parse(pack({standards:[r]})[0]).standards,[r]);
   assert.ok(guidance(r).includes(styles[left]));
   assert.ok(guidance(r).includes(styles[right]));
   assert.equal(clause(r,0).split(' / ').length,left===right?1:2);
   assert.match(clause({...r,roles:Array(6).fill('horse')},0),/tightly/);
  }
 }
 assert.equal(clause(base,1),clause({...base,left:'horse',right:'form'},1));
});

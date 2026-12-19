import test from 'node:test';
import assert from 'node:assert/strict';
import {frame,inspectArt} from '../innerworlds-web/art-viewer.js';

test('Fit preserves composition and magnification stays proportional on small and wide screens',()=>{
 for(const [width,height] of [[288,530],[360,680],[1280,690],[780,220]]){
  for(const [iw,ih] of [[870,1300],[1800,1100],[1200,1200],[320,2100]]){
   for(const zoom of [1,2,3]){
    const [w,h]=frame(width,height,iw,ih,zoom);
    assert.ok(w<=width*zoom && h<=height*zoom);
    assert.ok(w>=width*zoom-1 || h>=height*zoom-1);
    assert.ok(Math.abs(w/iw-h/ih)<1/Math.min(iw,ih));
   }
  }
 }
});

test('inspection stays local, restores Fit, and releases the observer on close',t=>{
 let closed,resize,released=false,focused=false;
 const image={naturalWidth:1800,naturalHeight:900,style:{}};
 const area={clientWidth:300,clientHeight:500,querySelector:()=>image,focus:()=>focused=true};
 const buttons=[1,2,3].map(scale=>({dataset:{scale},setAttribute(k,v){this[k]=v}}));
 const dialog={classList:{add(){}},querySelectorAll:()=>buttons,querySelector:s=>s==='.iw-window'?area:{},
  addEventListener:(name,cb)=>{assert.equal(name,'close');closed=cb}};
 const original=globalThis.ResizeObserver;
 t.after(()=>{if(original)globalThis.ResizeObserver=original;else delete globalThis.ResizeObserver});
 globalThis.ResizeObserver=class{constructor(cb){resize=cb}observe(){}disconnect(){released=true}};
 inspectArt({modal(){},dialog,esc:String},'Study','art/study-0.webp','Study');
 assert.equal(image.style.width,'300px');
 buttons[2].onclick();
 assert.ok(focused);assert.equal(area.tabIndex,0);assert.equal(area.scrollLeft,300);
 assert.equal(image.style.height,'450px');
 area.clientWidth=400;resize();assert.equal(image.style.width,'1200px');
 buttons[0].onclick();assert.equal(area.tabIndex,-1);assert.equal(image.style.width,'400px');
 assert.equal(buttons[0]['aria-pressed'],'true');
 closed();assert.ok(released);assert.equal(image.onload,null);
});

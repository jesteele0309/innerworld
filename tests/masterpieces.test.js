import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {nightRoad,artworkWalk,readSurface,cameraAt,frameFor,localSource,fit} from '../innerworlds-web/masterpieces.js';
import {edition} from '../innerworlds-web/moment.js';
import {art} from '../innerworlds-web/engine.js';

test('the featured walk has a sourced full work and never replaces the anniversary',()=>{
 const road=nightRoad('2026-12-24','north');
 assert.ok(existsSync(new URL('../innerworlds-web/'+road.src,import.meta.url)));
 assert.equal(new URL(road.url).hostname,'www.krollermuller.nl');
 assert.match(road.stops.map(x=>x.copy).join(' '),/May 1890/);
 assert.notDeepEqual(road.stops,nightRoad('2026-12-24','south').stops);
 assert.match(edition('2026-12-24','',art[0]).slides[0].credit,/Earthrise/);
 assert.equal(road.stops.at(-1).z,1);
 assert.ok(road.question&&road.direction);
});
test('a walk is available from every plate and regular study without journaling data',()=>{
 for(const day of ['2026-12-23','2026-12-24','2026-12-25','2028-02-29']){
  const issue=edition(day,'south',art[5]);
  for(const slide of issue.slides){
   const w=artworkWalk({...slide,note:'private journal'},issue);
   assert.ok(localSource(w.src));
   assert.ok(w.stops.length>=3);
   assert.equal(w.stops.at(-1).z,1);
   assert.equal(w.question,issue.slides.at(-1).title);
   assert.ok(!JSON.stringify(w).includes('private journal'));
  }
 }
});
test('a remote location or disguised path is never a source for a walk',()=>{
 for(const src of [null,'','https://images.metmuseum.org/a.jpg','//some.site','data:image/svg+xml;base64,xxx','moments/../art/private.jpg','blob:https://elsewhere.test/1','art/study-1.webp?note=me'])assert.equal(localSource(src,'https://test.example'),false);
 for(const src of ['art/study-3.webp','data:image/png;base64,AAAA','blob:https://test.example/abc'])assert.ok(localSource(src,'https://test.example'));
});
test('a saved image guides the camera by its own color, light and edges, even on a flat field',()=>{
 const side=64, pixels=new Uint8ClampedArray(side*side*4);
 for(let i=3;i<pixels.length;i+=4)pixels[i]=255;
 const flat=readSurface(pixels,side);
 assert.equal(new Set(flat.points.map(p=>p.x+','+p.y)).size,3);
 for(let y=9;y<23;y++)for(let x=40;x<58;x++)pixels.set([255,242,158,255],4*(y*side+x));
 const a=readSurface(pixels,side);
 assert.ok(a.points[0].x>.55&&a.points[0].y<.5);
 assert.ok(a.depth.some(z=>z>0)&&a.depth.every(z=>z>=0&&z<=1));
 assert.equal(a.depth.length,side*side);
 assert.equal(a.depth[0],0);
 assert.deepEqual(a,readSurface(pixels,side));
});
test('the path is continuous, frames stay bounded, and the last frame is an exact fit',()=>{
 const {stops}=nightRoad('2026-12-24','');
 for(let i=0;i<stops.length;i++){
  assert.equal(cameraAt(stops,i).z,stops[i].z);
  if(i)assert.ok(Math.abs(cameraAt(stops,i-.001).x-stops[i].x)<.001);
 }
 assert.equal(cameraAt(stops,99).z,1);
 for(const [iw,ih] of [[100,9000],[9000,100],[656,876],[90,90]]){
  for(const [w,h] of [[320,436],[1366,642]]){
   const full=frameFor(w,h,iw,ih,fit);
   assert.ok(full.width<=w+.01&&full.height<=h+.01);
   for(const view of [...stops,{x:-1,y:8,z:6}]){
    const r=frameFor(w,h,iw,ih,view);
    assert.ok(Math.abs(r.width/r.height-iw/ih)<.0001);
    for(const [offset,size,box] of [[r.left,r.width,w],[r.top,r.height,h]]){
     if(size>=box)assert.ok(offset<=.01&&offset+size>=box-.01);
     else assert.ok(Math.abs(offset-(box-size)/2)<.01);
    }
   }
  }
 }
});

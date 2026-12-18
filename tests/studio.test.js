import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {handle} from '../innerworlds-web/api/paint.js';
import {createSession,addVersion,selectVersion,cropRect,draftEdit} from '../innerworlds-web/atelier-state.js';
import {sample,reading,todayArt} from '../innerworlds-web/engine.js';
const request=body=>new Request('https://studio.test/api/paint',{method:'POST',headers:{origin:'https://studio.test','content-type':'application/json'},body:JSON.stringify(body)});
const img=async n=>'data:image/webp;base64,'+(await readFile(new URL('../innerworlds-web/art/study-'+n+'.webp',import.meta.url))).toString('base64');
const refs=await Promise.all(Array.from({length:7},async(_,i)=>({role:i===0?'texture':'palette',image:await img(i)})));
test('mixed framing and visual changes stay on the AI editing path',()=>{
 for(const change of [
  'zoom in and change the background to blue','crop closer and repaint the sky',
  'reframe and redraw the horse','zoom in and recolor the background','crop and add a tree',
  'zoom in more and change the background to blue','zoom in with more contrast',
  'crop a little less and use less saturation'
 ]){
  assert.equal(draftEdit(change).mode,'edit',change);
 }
});
test('framing and its degree modifiers stay in the local crop controls',()=>{
 for(const change of [
  'zoom in','crop closer','reframe the horse','reposition to the left',
  'zoom in more','crop a little less','Zoom in MORE, please!','crop more of the left edge'
 ]){
  assert.equal(draftEdit(change).mode,'crop',change);
 }
});
test('7 references, generation, and parent-first editing exclude private fields',async()=>{
 const calls=[];
 const fetcher=async(url,{body})=>{calls.push([url,JSON.parse(body)]);return Response.json(url.endsWith('responses')?{output:[{content:[{type:'output_text',text:'Seven textures'}]}]}:{data:[{b64_json:refs[1].image.split(',')[1]}]})};
 const parent=await img(8);
 for(const action of ['analyze','generate','edit']){
  const response=await handle(request({action,refs,intent:'Create a horse',direction:'Quiet color',reflection:'PRIVATE',birth:'PRIVATE',keep:'face',change:'cooler light',parent}), 'fixture',fetcher);
  assert.equal(response.status,200);
 }
 assert.equal(calls[0][1].input[0].content.length,8);
 assert.equal(calls[1][1].images.length,7);
 assert.equal(calls[2][1].images.length,8);
 assert.equal(calls[2][1].images[0].image_url,parent);
 assert.match(calls[2][1].prompt,/Image 2: use for texture/);
 assert.doesNotMatch(JSON.stringify(calls),/PRIVATE/);
});
test('malformed inputs and overfull boards do not reach provider; errors do not retry or leak',async()=>{
 let count=0;
 const fetcher=async()=>{count++;return new Response('private upstream',{status:429})};
 for(const b of [{action:'edit',refs,change:'cooler'}, {action:'analyze',refs:refs.concat(refs[0])},{action:'analyze',refs:[{image:'https://example.com/invalid'}]}]){
  assert.equal((await handle(request(b),'key',fetcher)).status,400);
 }
 assert.equal(count,0);
 const res=await handle(request({action:'generate',intent:'A cloud',refs:[]}),'key',fetcher);
 assert.equal(res.status,429);assert.equal(count,1);assert.doesNotMatch(await res.text(),/private upstream/);
});
test('branch from original, edge crop, deterministic daily art and palette',()=>{
 let s=addVersion(createSession(),{id:'a',kind:'generate',image:'a'});
 s=addVersion(s,{id:'b',kind:'edit',image:'b'});
 s=addVersion(selectVersion(s,'a'),{id:'c',kind:'crop',image:'c'});
 assert.deepEqual(s.versions.map(v=>v.parent),[null,'a','a']);
 assert.deepEqual(cropRect(1200,800,2,100,0),{x:600,y:0,w:600,h:400});
 assert.notEqual(todayArt('2026-12-15'),todayArt('2026-12-16'));
 assert.match(reading([{stats:sample(new Uint8Array([255,0,0,255]))}]),/#ff0000/);
});

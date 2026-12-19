import test from 'node:test';
import assert from 'node:assert/strict';
import {combinePixels,regionPrompt,regions} from '../innerworlds-web/regions.js';
import {checkedArea,lensKeys,directionPlan,studyPixels,differences} from '../innerworlds-web/director.js';
import {handle} from '../innerworlds-web/api/paint.js';
import {buildPrompt} from '../innerworlds-web/atelier-state.js';
const box={x:20,y:25,w:30,h:40},area={mode:'hold',boxes:[box]};
test('Art Director protects all four channels, including the boundary and overlapping boxes',()=>{
 const width=197,height=174,p=new Uint8ClampedArray(width*height*4),e=new Uint8ClampedArray(p.length);
 for(let i=0;i<p.length;i++){p[i]=i%150;e[i]=p[i]+70}
 for(const mode of ['hold','inside']){
  const {pixels,preserved,editable}=combinePixels(p,e,width,height,{mode,boxes:[box,{x:44,y:44,w:32,h:32}]});
  assert.equal(preserved+editable,width*height);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
   const inBox=(a,b,c,d)=>x>=width*a/100&&x<width*c/100&&y>=height*b/100&&y<height*d/100;
   const inside=inBox(20,25,50,65)||inBox(44,44,76,76),i=(y*width+x)*4;
   if(mode==='hold'?inside:!inBox(19,24,51,66)&&!inBox(43,43,77,77)){
    for(let j=i;j<i+4;j++)assert.equal(pixels[j],p[j]);
   }
  }
  const sample=mode==='inside'?4*(width*75+70):0;
  assert.equal(pixels[sample],e[sample]);assert.notEqual(p[sample],e[sample]);
 }
});
test('Malformed, empty and fully locked selections fail before generating',()=>{
 for(const input of [{},[],{mode:'none',boxes:[box]},{...area,boxes:[]},{...area,boxes:Array(7).fill(box)},
  ...[{x:-1},{y:101},{h:.5},{w:0},{w:81}].map(row=>({...area,boxes:[{...box,...row}]}))]){
  assert.equal(regions(input),null);assert.throws(()=>checkedArea(input));
 }
 assert.throws(()=>checkedArea({mode:'hold',boxes:[{x:0,y:0,w:100,h:100}]}));
 assert.equal(regionPrompt(null),'');
 assert.deepEqual(regions({...area,boxes:[{...box,journal:'PRIVATE'}]}),area);
});
test('Local art direction distinguishes flat fields, a right-hand light and edge density',()=>{
 const p=new Uint8ClampedArray(64*64*4),flat=studyPixels(p);
 for(let i=0;i<4096;i++)if(i%64>=44)p.fill(255,4*i,4*i+4);
 const study=studyPixels(p);
 assert.match(study.rows.light[0],/right/);assert.ok(study.metrics.light>.25);
 assert.ok(study.metrics.density>flat.metrics.density);
 assert.match(differences(study,flat),/Light area \+31/);
 assert.deepEqual(Object.keys(study.rows),lensKeys);
 assert.notEqual(study.revision,flat.revision);
});
test('Only chosen qualities transfer, with protected details and area instructions',()=>{
 const fields={direction:'Low horizon',picks:{light:{label:'Reference 2',text:'Cast cool shadows.'}},
  keep:'Preserve the gaze',words:'Lift the forelock',editing:true,area};
 const next=directionPlan(fields);
 const prompt=buildPrompt({...next,action:'edit',change:next.words,atlas:'Linen'});
 for(const s of ['Low horizon','Reference 2','Cast cool shadows','Preserve the gaze','20–50%','Lift the forelock','Linen'])assert.ok(prompt.includes(s),s);
 assert.doesNotMatch(buildPrompt({...next,action:'generate'}),/20–50%/);
 for(const input of [{picks:{light:{label:'Lamp',text:'   '}}},{editing:false},{words:'A'.repeat(801)},{keep:'B'.repeat(801)},{direction:'C'.repeat(3200)}])
  assert.throws(()=>directionPlan({...fields,...input}));
});
test('Vision critique uses explicit consent, scoped images, one metered analysis and validated output',async()=>{
 const ref={image:'data:image/jpeg;base64,/9j/AA==',metadata:'PRIVATE'};
 const body={action:'analyze',purpose:'director',consent:true,imageConsent:true,refs:[ref,ref],
  aim:'Calm',protect:'Keep the mane',journal:'PRIVATE',birth:'PRIVATE',taste:'PRIVATE',direction:'PRIVATE'};
 let out={strength:'Strong silhouette',risk:'Busy background',revision:'Simplify the background',interpretation:'Possibly restless',token:'PRIVATE',
  ...Object.fromEntries(lensKeys.map(k=>[k,{see:'Visible '+k,try:'Change '+k}]))};
 let requests=0,credits=0;
 const run=patch=>handle(new Request('https://test.app/api/paint',{method:'POST',headers:{origin:'https://test.app','Content-Type':'application/json'},body:JSON.stringify({...body,...patch})}),
  'key',async(url,opts)=>{
   requests++;assert.doesNotMatch(opts.body,/PRIVATE/);
   const payload=JSON.parse(opts.body);
   assert.equal(payload.store,false);assert.equal(payload.text.format.strict,true);
   const [text,...images]=payload.input[0].content;assert.equal(images.length,2);
   assert.ok(images.every(i=>i.detail==='high'));
   assert.deepEqual(JSON.parse(text.text),{aim:body.aim,protect:body.protect});
   return Response.json({output:[{content:[{type:'output_text',text:JSON.stringify(out)}]}]});
  },async(req,action,perform)=>{assert.equal(action,'analyze');credits++;return perform()});
 for(const patch of [{consent:false},{imageConsent:false},{refs:[]},{refs:[ref,ref,ref]},{refs:[{image:'https://other.test/image'}]},
  {aim:'X'.repeat(601)},{protect:'Y'.repeat(801)},{area}]){
  assert.equal((await run(patch)).status,400);
 }
 assert.equal(credits,0);assert.equal(requests,0);
 const result=await (await run({})).json();
 assert.equal(result.rows.texture[1],'Change texture');assert.doesNotMatch(JSON.stringify(result),/PRIVATE/);
 assert.equal(credits,1);assert.equal(requests,1);
 delete out.light;assert.equal((await run({})).status,502);
});

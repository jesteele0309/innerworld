import test from 'node:test';
import assert from 'node:assert/strict';
import {handle} from '../innerworlds-web/api/paint.js';
import {companionContext,readAnswer} from '../innerworlds-web/companion-ai.js';
import {chooseMove,protectedText,signals,questionFor,localStudy} from '../innerworlds-web/companion.js';
import {buildPrompt} from '../innerworlds-web/atelier-state.js';
const base={action:'companion',consent:true,question:'What gives this momentum?',goal:'signature',refs:[],journal:'PRIVATE',birthday:'PRIVATE',taste:{atlas:'PRIVATE'},last:{question:'PRIVATE'}};
const answer={observation:'The curve carries the eye.',exercise:'Trace it twice.',draft:'Break the flowing line once.',quality:'Broken contour'};
const preview={image:'data:image/jpeg;base64,/9j/AA==',role:'composition',note:'PRIVATE'};
test('consent and input limits are enforced before provider access, with only selected images and fields forwarded',async()=>{
 let calls=0;
 const request=(patch,origin='https://studio.test')=>handle(new Request('https://studio.test/api/paint',{
  method:'POST',headers:{origin,'Content-Type':'application/json'},body:JSON.stringify({...base,...patch})}),'KEY',async(url,opts)=>{
   calls++;assert.ok(url.endsWith('/responses'));
   assert.doesNotMatch(opts.body,/PRIVATE|KEY/);
   const obj=JSON.parse(opts.body);assert.equal(obj.store,false);assert.equal(obj.text.format.strict,true);
   const [text,...images]=obj.input[0].content,input=JSON.parse(text.text);
   if(calls===1){assert.equal(images.length,0);assert.equal(input.taste,undefined);assert.equal(input.last,undefined)}
   if(calls===2){
    assert.equal(images[0].image_url,preview.image);assert.equal(input.last.question,'Can you help?');
    assert.deepEqual(input.taste,{atlas:'blue'});assert.equal(input.protect,'Keep the mane');
   }
   return Response.json({output:[{content:[{type:'output_text',text:calls===3?'broken':JSON.stringify({...answer,token:'PRIVATE'})}]}]});
  });
 for(const patch of [{consent:false},{goal:'constructor'},{goal:{}},{question:' '},{question:'x'.repeat(901)},{refs:[preview]},
  {refs:[{...preview,image:'https://evil.test/'}],imageConsent:true},{refs:Array(4).fill(preview),imageConsent:true},
  {protect:'x'.repeat(801)},{followUp:true}]){
  assert.equal((await request(patch)).status,400);
 }
 assert.equal((await request({},'https://other.test')).status,403);assert.equal(calls,0);
 assert.deepEqual(await (await request({})).json(),answer);
 assert.deepEqual(await (await request({imageConsent:true,refs:[preview],protect:'Keep the mane',useTaste:true,taste:{atlas:'blue',key:'PRIVATE'},followUp:true,last:{question:'Can you help?',...answer,images:'PRIVATE'}})).json(),answer);
 assert.equal((await request({})).status,502);
 assert.equal(companionContext({...base,consent:undefined}),null);
 assert.equal(readAnswer(JSON.stringify({...answer,quality:'x'.repeat(80)})),null);
});
test('private notes stay out, repeat evidence counts distinct enabled studies and respects opt outs',()=>{
 const item={words:'Broken contours',choice:'edge',medium:'Painting',version:0,influence:true,note:'PRIVATE'};
 const data={taste:[],pins:[],projects:[],vocabulary:[{...item,id:'a'},{...item,id:'b'},{...item,id:'a'},{...item,id:'c',influence:false}]};
 assert.match(signals(data).evidence,/2 enabled/);assert.doesNotMatch(JSON.stringify(signals(data)),/PRIVATE/);
 data.variations={exclude:['elements']};assert.equal(signals(data).evidence,'');
 data.variations={enabled:false};assert.deepEqual(signals(data).taste,{});
});
test('material studies, museum prompts and controlled experiments are usable without a provider',()=>{
 const options={goal:'words',offset:0,brief:'An ivory horse',ref:{art:0}};
 const a=chooseMove(options),b=chooseMove({...options,offset:1});
 assert.notEqual(questionFor('words',a,'linen',false),questionFor('words',b,'linen',false));
 assert.equal(a.work.artist,'Rosa Bonheur');
 assert.match(localStudy(a,{goal:'technique',medium:'Photography'}).observation,/camera/);
 assert.match(localStudy(b,{goal:'signature'}).observation,/starting point/);
});
test('pinned details remain separate from the draft across creation and refinement',()=>{
 const keep=protectedText('Preserve the gaze','  Ivory highlights  ');
 assert.equal(keep,'Preserve the gaze\nIvory highlights');
 assert.throws(()=>protectedText('x'.repeat(800),'more'));
 for(const action of ['generate','edit'])assert.ok(buildPrompt({action,keep,intent:'horse'}).includes(keep));
});

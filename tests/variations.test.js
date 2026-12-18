import {test} from 'node:test';
import assert from 'node:assert/strict';
import {art} from '../innerworlds-web/engine.js';
import {tasteOf,requestFor,sourceFor,readIdeas} from '../innerworlds-web/variations.js';
import {rewrite} from '../innerworlds-web/api/rewrites.js';

const privateData = {days:{today:{note:'PRIVATE'}},sky:{date:'PRIVATE'},reflection:'PRIVATE',image:'PRIVATE'};
const request = (body,origin='https://example.test') => new Request('https://example.test/api/rewrites',{
  method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(body)
});
const input = {prompt:'Ivory horse on linen',keep:'horse',edit:false,taste:{direction:'Charcoal'}};
const results = {refine:'White horse on raw linen',shift:'The horse in a rainy field',surprise:'A horse cut from moonlight'};
const answer = result=>Response.json({choices:[{message:{content:JSON.stringify(result)}}]});

test('prompt sources distinguish curated descriptions, actual text and promptless imports',()=>{
  assert.deepEqual(sourceFor({kind:'Study',original:'A hill',label:'Title'}),{label:'Study description',text:'A hill'});
  assert.equal(sourceFor({kind:'generate',label:'A lemon',prompt:'internal instructions'}).text,'A lemon');
  assert.equal(sourceFor({kind:'edit',label:'Zoom in and change the sky',original:'A horse'}).text,'Zoom in and change the sky');
  for(const kind of ['Import','crop'])assert.equal(sourceFor({kind,label:'Example'}),null);
});

test('only selected, summarized taste signals can leave the browser',()=>{
  const work=(id,look,medium)=>({id,look,medium,...privateData,versions:[]});
  const data={
    ...privateData,pins:[0,7,4],taste:['Painting'],defaults:'Soft light',
    variations:{interests:'Grain',avoid:'Neon'},s:work('a','Not for me','Ink drawing'),
    projects:[work('a','Yes','Watercolor'),work('b','Yes','Oil painting'),work('c','Not for me','Automatic')]
  };
  const profile=tasteOf(data,art);
  assert.equal(profile.bookmarked,'Painting, Warm, Green');
  assert.equal(profile.liked,'Oil painting');
  assert.equal(profile.disliked,'Ink drawing');
  assert.equal(profile.avoid,'Neon');
  assert.equal(profile.interests,'Grain');
  assert.doesNotMatch(JSON.stringify(requestFor(input.prompt,'',{...profile,...privateData},true)),/PRIVATE/);
  assert.deepEqual(requestFor(input.prompt,'',null,false).taste,{});
});

test('each rated version contributes its own style without duplicating the saved project',()=>{
  const s={id:'current',active:'b',look:'Not for me',versions:[
    {id:'a',look:'Yes',medium:'Oil painting',tone:'Light tones'},
    {id:'b',look:'Not for me',medium:'Automatic',tone:'Crisp edges'},
    {id:'c',fit:'Not really',medium:'Photography'}
  ]};
  const profile=tasteOf({s,projects:[s],pins:[],taste:[]},art);
  assert.equal(profile.liked,'Oil painting, Light tones');
  assert.equal(profile.disliked,'Crisp edges');
});

test('one text request produces exactly three complete, different options',async()=>{
  let calls=0;
  const result=await rewrite(request({...input,...privateData,taste:{...input.taste,...privateData}}),'fixture',async(url,opts)=>{
    calls++;
    assert.ok(url.endsWith('/chat/completions'));
    assert.doesNotMatch(opts.body,/PRIVATE/);
    const payload=JSON.parse(opts.body);
    assert.deepEqual(JSON.parse(payload.messages[1].content),input);
    assert.equal(payload.response_format.json_schema.strict,true);
    return answer(results);
  });
  assert.equal(result.status,200);
  assert.equal(calls,1);
  assert.deepEqual((await result.json()).ideas,Object.values(results));
  assert.equal(result.headers.get('cache-control'),'no-store');
});

test('reject dropped phrases, empty, unmodified, duplicate or oversized suggestions',async()=>{
  for(const refine of ['','unrelated text',input.prompt,results.shift.toUpperCase(),'horse'.repeat(170)]){
    assert.throws(()=>readIdeas({...results,refine},input));
  }
  const r=await rewrite(request(input),'fixture',async()=>answer({...results,shift:null}));
  assert.equal(r.status,502);
  assert.deepEqual(await r.json(),{error:'no_ideas'});
});

test('a provider reminder cannot substitute for the pinned words in the visual prompt',()=>{
  const pin={prompt:'Ivory horse, indigo shadows',keep:'Ivory horse'};
  const actual={refine:'Ivory horse in ink',shift:'Evening light on an Ivory horse',surprise:'Ivory horse cut from linen'};
  const annotated=Object.fromEntries(Object.entries(actual).map(([key,text])=>[key,text+'; keep phrase: Ivory horse']));
  assert.deepEqual(readIdeas(annotated,pin),Object.values(actual));
  assert.throws(()=>readIdeas({...actual,shift:'Evening light; keep phrase: Ivory horse'},pin));
  assert.throws(()=>readIdeas({...actual,shift:'ivory horse in sunset light'},pin));
  assert.throws(()=>readIdeas({...actual,surprise:annotated.refine},pin));
});

test('invalid or cross-site requests never reach the model and failures stay private',async()=>{
  let count=0;
  const send=async()=>{count++;return new Response('PRIVATE',{status:429})};
  assert.equal((await rewrite(request(input,'https://other.test'),'fixture',send)).status,403);
  assert.equal((await rewrite(request(input),'',send)).status,503);
  assert.equal((await rewrite(request({...input,keep:'not present'}),'fixture',send)).status,400);
  assert.equal((await rewrite(request({...input,prompt:'z'.repeat(16384)}),'fixture',send)).status,413);
  assert.equal(count,0);
  const r=await rewrite(request(input),'fixture',send);
  assert.equal(r.status,429);assert.equal(count,1);assert.doesNotMatch(await r.text(),/PRIVATE/);
});

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {art} from '../innerworlds-web/engine.js';
import {activeCues,savedCues,atlasDirection,atlasPicks,portraitImages} from '../innerworlds-web/atlas.js';
import {dailySelection} from '../innerworlds-web/discovery.js';
import {requestFor} from '../innerworlds-web/variations.js';
import {profileFor} from '../innerworlds-web/blend.js';
import {buildPrompt} from '../innerworlds-web/atelier-state.js';
import {rewrite} from '../innerworlds-web/api/rewrites.js';
const workspace=()=>({
 projects:[],pins:[],taste:[],days:{'2026-04-22':{note:'PRIVATE'}},
 sky:{on:true,discovery:true,date:'1992-03-09',place:'PRIVATE'},
 vocabulary:[{id:'a',note:'PRIVATE',choice:'light',words:'PRIVATE',pair:[2,11],medium:'Painting'}],
 resonance:{1:[3]},atlas:{enabled:true,keys:['art0','practice-light','feeling3','birth2','#903f12']}
});
test('portrait follows saved choices and never fills an empty profile with fake preferences',()=>{
 const empty={};assert.equal(portraitImages(empty,art).length,4);
 assert.ok(portraitImages(empty,art).every(i=>i.label==='Studio example'));
 assert.equal(atlasDirection(empty,art),'');assert.deepEqual(atlasPicks(empty,art),[]);
 const data=workspace();const before=JSON.stringify(data);
 assert.deepEqual(portraitImages(data,art,data.vocabulary[0]).slice(0,2).map(i=>i.image),[art[2].image,art[11].image]);
 assert.equal(JSON.stringify(data),before);
 data.projects=[{title:'mine',active:'b',versions:[{id:'b',image:'local',look:'Yes'}]}];
 assert.equal(portraitImages(data,art)[1].image,'local');
 data.projects=[];data.vocabulary=[];data.resonance={};data.sky={};
 assert.deepEqual(activeCues(data,art).map(c=>c.key),['art0','#903f12']);
});
test('only approved visual language reaches AI requests, with no artist data or arbitrary keys',async()=>{
 const data=workspace(),direction=atlasDirection(data,art);
 const req=requestFor('A small vessel','',profileFor(data,art),false);
 assert.match(direction,/indigo shadows/);assert.match(direction,/soft focus/i);assert.match(direction,/#903f12/);
 assert.equal(req.taste.atlas,direction);
 assert.doesNotMatch(JSON.stringify(req),/PRIVATE|1992|Longing|birth2|feeling3|Worldbuilder/);
 const prompt=buildPrompt({action:'edit',intent:'A vessel',change:'Adjust the rim',keep:'Blue glaze',atlas:direction});
 assert.ok(prompt.includes(direction));assert.match(prompt,/Keep: Blue glaze/);
 assert.ok(!buildPrompt({action:'analyze',atlas:direction}).includes(direction));
 const response=await rewrite(new Request('https://studio.test/api/rewrites',{method:'POST',headers:{origin:'https://studio.test','content-type':'application/json'},body:JSON.stringify(req)}),'fixture',async(url,opts)=>{
  assert.ok(opts.body.includes('indigo shadows'));assert.doesNotMatch(opts.body,/PRIVATE|1992|Longing/);
  const text=JSON.stringify({refine:'A small ivory vessel',shift:'An amber vessel on wood',surprise:'A vessel of light'});
  return Response.json({choices:[{message:{content:text}}]});
 });
 assert.equal(response.status,200);
 data.atlas.keys=['PRIVATE','<svg>','#abcd99xx','art400','art0','art0'];
 assert.deepEqual(activeCues(data,art).map(c=>c.key),['art0']);
});
test('pausing or excluding the Atlas stops both suggestions and discovery',()=>{
 for(const setting of [{enabled:false},{exclude:['atlas']},null]){
  const data=workspace();data.variations=setting;
  if(!setting)data.atlas.enabled=false;
  assert.equal(atlasDirection(data,art),'');
  assert.deepEqual(atlasPicks(data,art),[]);
  assert.equal(requestFor('x','',profileFor(data,art),false).taste.atlas,undefined);
 }
});
test('exploration mode changes ranking and art direction while manual themes win',()=>{
 const data=workspace();data.atlas.keys=['art0'];data.sky={};
 const near=atlasPicks(data,art);
 assert.equal(near[0].change,false);assert.equal(near.length,3);
 assert.ok(near.every(p=>p.index!==0));
 const today=dailySelection(data,'2026-04-22');
 assert.ok(near.some(p=>p.index===today.pick.i));assert.match(today.reasons[0],/Atlas/);
 data.atlas.stretch=true;
 assert.equal(atlasPicks(data,art)[0].change,true);
 assert.notEqual(atlasPicks(data,art)[0].index,near[0].index);
 assert.match(atlasDirection(data,art),/different medium/);
 data.days['2026-04-22'].theme='Courage';
 assert.equal(dailySelection(data,'2026-04-22').pick.i,0);
});

test('temporarily excluded choices survive saves while deleted sources are removed',()=>{
 const data=workspace();data.taste=['Painting'];
 data.atlas.keys=['medium-Painting','practice-light','birth2','feeling3'];
 data.variations={exclude:['elements','preferred']};
 assert.deepEqual(activeCues(data,art).map(c=>c.key),['birth2','feeling3']);
 assert.doesNotMatch(atlasDirection(data,art),/Painting|thin layers/);
 data.atlas.keys=savedCues(data,art).map(c=>c.key);
 assert.equal(data.atlas.keys.length,4);
 data.variations.exclude=[];
 assert.match(atlasDirection(data,art),/Painting.*thin layers/);
 data.vocabulary=[];data.resonance={};data.sky={};data.taste=[];
 assert.deepEqual(savedCues(data,art),[]);
});

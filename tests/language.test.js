import test from 'node:test';
import assert from 'node:assert/strict';
import {history,evolution,synthesis,record} from '../innerworlds-web/language.js';
import {parseReading} from '../innerworlds-web/language-ai.js';
import {handle} from '../innerworlds-web/api/paint.js';
import {atlasPicks,atlasDirection} from '../innerworlds-web/atlas.js';
import {buildPrompt} from '../innerworlds-web/atelier-state.js';
import {art} from '../innerworlds-web/engine.js';
import {signals,chooseMove} from '../innerworlds-web/companion.js';
import {pack} from '../innerworlds-web/cloud.js';
import {dailySelection} from '../innerworlds-web/discovery.js';

const base={motif:'Copper feather',meaning:'release',technique:'dry brush',lens:'texture',intent:'anticipation',expression:'Use a broken edge'};
const reading={...base,alternate:'a burden',observation:'A warm rim breaks along the top.'};
const workspace=()=>({s:{versions:[]},projects:[],taste:[],pins:[],days:{},atlas:{keys:[],enabled:true},language:[]});
function add(data,id,values={}){
 data.language=record(data.language,{id},{...base,title:'PRIVATE',use:true,...values},data.language.length+1);
}
test('vision reading requires one consented image, filters private context, validates the reply and uses the Companion meter',async()=>{
 const image='data:image/jpeg;base64,/9j/AA==';
 const input={action:'companion',goal:'reading',consent:true,imageConsent:true,refs:[{image,note:'PRIVATE'}],brief:'PRIVATE',question:'PRIVATE',journal:'PRIVATE',taste:{atlas:'PRIVATE'}};
 let calls=0;
 const request=patch=>handle(new Request('https://test.local/api/paint',{method:'POST',headers:{origin:'https://test.local','content-type':'application/json'},body:JSON.stringify({...input,...patch})}),'key',async(_,options)=>{
  calls++;assert.doesNotMatch(options.body,/PRIVATE/);
  const payload=JSON.parse(options.body);assert.equal(payload.store,false);
  assert.equal(payload.text.format.strict,true);assert.equal(payload.input[0].content.length,1);
  assert.equal(payload.input[0].content[0].image_url,image);
  return Response.json({output:[{content:[{type:'output_text',text:JSON.stringify(calls===1?{...reading,extra:'PRIVATE'}:{...reading,lens:'unknown'})}]}]});
 },(_,kind,perform)=>{assert.equal(kind,'companion');return perform()});
 for(const bad of [{imageConsent:false},{consent:false},{refs:[]},{refs:[{image},{image}]},{refs:[{image:'https://invalid.test'}]}])assert.equal((await request(bad)).status,400);
 assert.equal(calls,0);assert.deepEqual(await (await request({})).json(),reading);
 assert.equal((await request({})).status,502);
 for(const patch of [{alternate:base.meaning},{expression:'A'.repeat(101)},{motif:''},{lens:'constructor'}])assert.equal(parseReading(JSON.stringify({...reading,...patch})),null);
});
test('distinct works establish recurrence, changed symbolism and a shift in focus without counting corrections',()=>{
 const d=workspace();
 add(d,'one');add(d,'one',{meaning:'escape'});add(d,'secret',{meaning:'PRIVATE',use:false});
 assert.equal(evolution(history(d)).recurring.length,0);
 add(d,'two');add(d,'three',{lens:'light'});add(d,'four',{motif:'copper FEATHER',meaning:'arrival',lens:'light'});
 const rows=history(d),out=evolution(rows);
 assert.equal(rows.length,4);assert.equal(out.recurring[0].works.length,4);
 assert.match(out.story,/escape.*arrival/);assert.match(out.change,/light.*surface/);
 assert.equal(history(d,true).length,5);
 assert.throws(()=>add(d,'five',{motif:''}),/motif/);
 assert.throws(()=>add(d,'five',{lens:'unknown'}),/look/);
 add(d,'one',{meaning:'later correction'});assert.equal(history(d)[0].id,'four');
});
test('only artist-enabled cues shape the Companion, recommendations, discovery and generation',()=>{
 const d=workspace();add(d,'art1',{use:false});
 assert.equal(synthesis(d),null);assert.deepEqual(atlasPicks(d,art),[]);
 add(d,'art1');add(d,'art2',{motif:'Moon',lens:'form',meaning:'distance',intent:'stillness'});
 assert.match(atlasDirection(d,art),/Moon can suggest distance/);
 d.s.draft='Copper feather PRIVATE';d.s.reflection='PRIVATE';
 const direction=atlasDirection(d,art),profile=signals(d),picks=atlasPicks(d,art);
 assert.match(direction,/Copper feather can suggest release/);assert.ok(direction.length<=660);
 assert.doesNotMatch(direction,/PRIVATE/);assert.equal(profile.taste.atlas,direction);
 const move=chooseMove({offset:0,brief:'',language:profile.language,goal:'experiment'});
 assert.match(move.exercise,/release/);assert.match(move.draft,/anticipation/);
 assert.equal(picks[0].index,6);
 assert.ok(picks.some(p=>p.index===dailySelection(d,'2026-01-02').pick.i));
 const prompt=buildPrompt({action:'edit',change:'brighten',keep:'keep the gaze',atlas:direction});
 assert.match(prompt,/release/);assert.match(prompt,/Keep: keep the gaze/);
 assert.doesNotMatch(buildPrompt({action:'analyze',atlas:direction}),/release/);
 assert.match(pack(d)[0],/Copper feather/);assert.doesNotMatch(pack(d)[0],/reflection/);
 for(const setting of [{enabled:false},{exclude:['atlas']},null]){
  d.variations=setting;if(!setting)d.atlas.enabled=false;
  assert.equal(synthesis(d),null);assert.equal(signals(d).taste.atlas,undefined);assert.equal(atlasDirection(d,art),'');assert.deepEqual(atlasPicks(d,art),[]);
 }
 d.atlas.enabled=true;d.language=[];assert.equal(signals(d).language,undefined);
});

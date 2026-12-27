import {test} from 'node:test';
import assert from 'node:assert/strict';
import {steps,visualIds,visualChoices,firstBrief} from '../innerworlds-web/visual.js';
import {art} from '../innerworlds-web/engine.js';
import {atlasDirection,atlasPicks,portraitImages,savedCues} from '../innerworlds-web/atlas.js';
import {snapshot,merge,credentials,newKey,seal,openProfile} from '../innerworlds-web/account-data.js';
import {profileFor} from '../innerworlds-web/blend.js';
import {dailySelection} from '../innerworlds-web/discovery.js';
const visual=['horse','ink','linen','hush','couture','block'];
const workspace=()=>({projects:[],days:{},taste:[],pins:[],atlas:{keys:[],visual}});
test('all 36 visual tiles have real references, distinct IDs, useful solo briefs and related recommendations',()=>{
 const ids=steps.flatMap(s=>s.items.map(x=>x.id));
 assert.equal(new Set(ids).size,36);
 for(const id of ids){
  const [cue]=visualChoices([id]);assert.ok(art[cue.image]);
  assert.ok(cue.matches.every(i=>art[i]));
  assert.ok(firstBrief([id]).length>30);
  assert.equal(atlasPicks({atlas:{visual:[id],enabled:true}},art).length,3);
 }
 assert.equal(firstBrief([]),'');
 assert.match(firstBrief(['horse']),/ivory horse/);
 assert.deepEqual(visualIds([...visual,'pool',null,'<script>','ink']),visual);
 assert.deepEqual(visualIds('ink'),[]);
});
test('visual choices preview locally, then guide the Companion, discovery and generation only with Atlas enabled',()=>{
 const data=workspace();
 assert.equal(portraitImages(data,art)[0].image,art[0].image);
 assert.equal(atlasPicks(data,art,true).length,3);
 assert.equal(atlasDirection(data,art),'');assert.deepEqual(atlasPicks(data,art),[]);
 data.atlas.enabled=true;
 const text=atlasDirection(data,art);
 for(const cue of visualChoices(visual))assert.ok(text.includes(cue.phrase));
 assert.doesNotMatch(text,/Wistful|hush/);
 assert.equal(profileFor(data,art).atlas,text);
 assert.ok(atlasPicks(data,art).some(x=>x.index===dailySelection(data,'2026-12-18').pick.i));
 data.atlas.keys=['art2','art8','art9','art3','#aabbcc'];
 assert.equal(savedCues(data,art).length,5);
 assert.match(atlasDirection(data,art),/Indigo, ivory/);
 for(const variations of [{enabled:false},{exclude:['atlas']}]){
  data.variations=variations;
  assert.equal(atlasDirection(data,art),'');assert.deepEqual(atlasPicks(data,art),[]);
  assert.equal(profileFor(data,art).atlas,undefined);
 }
});
test('encrypted sync keeps only known IDs and preserves independent Atlas edits, conflicts and deletions',async()=>{
 const key=(await credentials(newKey())).key,base=snapshot({});
 const selected=snapshot({visual:[...visual,'secret'],enabled:true});
 assert.deepEqual(await openProfile(key,await seal(key,selected)),{...base,visual});
 assert.deepEqual(merge(base,selected,snapshot({keys:['art1']})),{...selected,keys:['art1']});
 assert.equal(merge(base,selected,snapshot({visual:['swim']})),null);
 assert.deepEqual(merge(selected,base,selected),base);
 assert.deepEqual(merge(selected,selected,base),base);
});

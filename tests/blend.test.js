import test from 'node:test';
import assert from 'node:assert/strict';
import {learn,profileFor,ghost,fragments} from '../innerworlds-web/blend.js';
import {buildPrompt} from '../innerworlds-web/atelier-state.js';
test('only confirmed distinct details accumulate, with exclusions respected',()=>{
 const elements=learn(learn([],['linen','dawn','linen']),['dawn']);
 const data={elements,projects:[],taste:[],pins:[],days:{note:'private'}};
 assert.equal(profileFor(data,[]).elements,'dawn, linen');
 assert.equal(elements[0].count,2);
 assert.equal(profileFor({...data,variations:{exclude:['elements']}},[]).elements,undefined);
 assert.deepEqual(profileFor({...data,variations:{enabled:false}},[]),{});
 assert.equal(learn([],Array.from({length:42},(_,i)=>String(i))).length,32);
});
test('selections are associated with the correct input after the edit parent',()=>{
 assert.deepEqual(fragments('Copper, dawn; Copper'),['Copper','dawn']);
 const brief=buildPrompt({action:'edit',refs:[{role:'light',details:'dawn'},{role:'texture',details:'linen'}]});
 assert.match(brief,/Image 2: use for light — dawn/);
 assert.match(brief,/Image 3: use for texture — linen/);
});
function mock(load){
 const field=Object.assign(new EventTarget(),{value:'',isConnected:true,placeholder:'',style:{},focus(){}});
 const bar={children:[{},{},{},{}]};
 ghost(field,bar,load);
 return [field,...bar.children];
}
test('placeholder stays unsubmitted until accepted and cycles without an extra call',async()=>{
 const [field,use,next,cost]=mock(async()=>['first','second','third']);
 await next.onclick();assert.equal(field.placeholder,'first');assert.match(cost.textContent,/Free/);assert.equal(field.value,'');
 await next.onclick();assert.equal(field.placeholder,'second');
 use.onclick();assert.equal(field.value,'second');
});
test('typing wins a race with an AI response',async()=>{
 const [field,use,next]=mock(async()=>['suggestion']);
 const pending=next.onclick();field.value='My words';field.dispatchEvent(new Event('input'));
 await pending;use.onclick();assert.equal(field.value,'My words');assert.equal(field.placeholder,'');
});

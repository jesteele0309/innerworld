import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newKey,credentials} from '../innerworlds-web/account-data.js';
import {ghost,recommend} from '../innerworlds-web/blend.js';
import {studies} from '../innerworlds-web/engine.js';
import {chooseMove,localStudy} from '../innerworlds-web/companion.js';

const pauseKey='innerworld.credits.pause';
const options={method:'POST',headers:{'Content-Type':'application/json'},body:'{}'};
let sequence=0;

// A shared store without storage events models another tab's write before its
// notification reaches this tab (or while this tab is suspended).
async function setup(t,{fresh=true}={}){
 const items=new Map(),calls=[],label={textContent:''};
 const storage={
  getItem:key=>items.get(key)??null,
  setItem:(key,value)=>items.set(key,String(value)),
  removeItem:key=>items.delete(key)
 };
 const tab=new EventTarget();
 const globals={localStorage:storage,window:tab,document:{querySelectorAll:()=>[label],querySelector:()=>null}};
 for(const [key,value] of Object.entries(globals)){
  const previous=Object.getOwnPropertyDescriptor(globalThis,key);
  Object.defineProperty(globalThis,key,{value,configurable:true,writable:true});
  t.after(()=>previous?Object.defineProperty(globalThis,key,previous):delete globalThis[key]);
 }
 t.mock.method(globalThis,'fetch',async(url,config)=>{
  calls.push({url,headers:config.headers});
  return Response.json({ideas:['One idea','Two ideas','Three ideas']},{headers:{'x-iw-left':'10'}});
 });
 const api=await import(fresh?'../innerworlds-web/membership.js?pause-test='+ ++sequence:'../innerworlds-web/membership.js');
 let account=null;
 api.membershipContext(()=>account);
 const changeAccount=code=>{account=code};
 const storageEvent=(key=pauseKey,storageArea=storage)=>{
  const event=new Event('storage');
  Object.assign(event,{key,storageArea});
  tab.dispatchEvent(event);
 };
 return {api,storage,calls,changeAccount,storageEvent,label};
}
async function blocked(response){
 assert.equal(response.status,429);
 assert.equal(response.headers.get('x-iw-limit'),'paused');
 assert.deepEqual(await response.json(),{error:'paused'});
}
test('an already-open tab checks shared pause before every hosted endpoint, even without a storage event',async t=>{
 const {api,storage,calls}=await setup(t);
 storage.setItem(pauseKey,'true');
 for(const url of ['/api/paint','/api/rewrites','/api/insight']){
  const result=await api.studioRequest(url,options);
  await blocked(result);
  assert.match(api.limitMessage(result),/paused/);
 }
 assert.deepEqual(calls,[]);
 assert.match(api.creditLink('Studio'),/AI paused/);
 storage.setItem(pauseKey,'false');
 assert.equal((await api.studioRequest('/api/rewrites',options)).status,200);
 assert.equal(calls.length,1);
});
test('storage notifications refresh the balance caption on pause, resume and removal, using the current value',async t=>{
 const {api,storage,calls,label,storageEvent}=await setup(t);
 const checkbox={checked:false},note={textContent:''};
 t.mock.method(document,'querySelector',()=>({querySelector:key=>key==='#mb-pause'?checkbox:note}));
 await api.studioRequest('/api/paint',options);
 assert.equal(label.textContent,'10 credits left');
 storage.setItem(pauseKey,'true');storageEvent('unrelated');
 assert.equal(label.textContent,'10 credits left');
 storageEvent(pauseKey,{});assert.equal(label.textContent,'10 credits left');
 storageEvent();assert.equal(label.textContent,'AI paused');
 assert.equal(checkbox.checked,true);assert.match(note.textContent,/Local tools still work/);
 storage.setItem(pauseKey,'false');storageEvent();
 assert.equal(label.textContent,'10 credits left');
 assert.equal(checkbox.checked,false);assert.match(note.textContent,/available again/);
 storage.setItem(pauseKey,'true');storageEvent();
 storage.removeItem(pauseKey);storageEvent(null);
 assert.equal(label.textContent,'10 credits left');
 assert.equal(calls.length,1,'storage changes never initiate a request');
});
test('pause follows a browser across guest, linked artist, another artist and sign-out',async t=>{
 const {api,storage,calls,changeAccount}=await setup(t);
 storage.setItem(pauseKey,'true');
 for(const code of [null,newKey(),newKey(),null]){
  changeAccount(code);
  await blocked(await api.studioRequest('/api/paint',options));
 }
 assert.equal(calls.length,0);
 const code=newKey();changeAccount(code);storage.setItem(pauseKey,'false');
 await api.studioRequest('/api/rewrites',options);
 assert.equal(calls[0].headers.authorization,'Bearer '+(await credentials(code)).token);
 assert.equal(calls[0].headers['x-iw-browser'],undefined);
 changeAccount(null);await api.studioRequest('/api/paint',options);
 assert.match(calls[1].headers['x-iw-browser'],/^[a-f0-9-]{36}$/);
 assert.equal(calls[1].headers.authorization,undefined);
});
test('pause written while linked credentials are being derived prevents dispatch',async t=>{
 const {api,storage,calls,changeAccount}=await setup(t);
 changeAccount(newKey());
 const pending=api.studioRequest('/api/rewrites',options);
 storage.setItem(pauseKey,'true');
 await blocked(await pending);
 assert.equal(calls.length,0);
 storage.setItem(pauseKey,'false');
 await api.studioRequest('/api/rewrites',options);
 assert.equal(calls.length,1);
});
test('account changes during request preparation cannot dispatch under a stale identity',async t=>{
 const {api,calls,changeAccount}=await setup(t);
 let pending=api.studioRequest('/api/paint',options);
 changeAccount(newKey());
 await assert.rejects(pending,/account changed/i);
 pending=api.studioRequest('/api/rewrites',options);
 changeAccount(newKey());
 await assert.rejects(pending,/account changed/i);
 pending=api.studioRequest('/api/insight',options);
 changeAccount(null);
 await assert.rejects(pending,/account changed/i);
 assert.equal(calls.length,0);
});
test('a previously observed pause stays on if storage becomes unreadable',async t=>{
 const {api,storage,calls}=await setup(t);
 storage.setItem(pauseKey,'true');
 api.membershipContext(()=>null);
 t.mock.method(storage,'getItem',()=>{throw Error('blocked');});
 await blocked(await api.studioRequest('/api/paint',options));
 assert.equal(calls.length,0);
});

test('automatic suggestion click uses the shared gate and can suggest again after resume',async t=>{
 const {storage,calls,storageEvent}=await setup(t,{fresh:false});
 const field=Object.assign(new EventTarget(),{placeholder:'Write your idea',value:'',style:{},isConnected:true,scrollHeight:80});
 const use={},next={disabled:false},cost={},status={},bar={children:[use,next,cost,status]};
 // render() triggers this exact handler for opted-in automatic suggestions.
 ghost(field,bar,signal=>recommend('An ivory horse','',{},false,signal));
 storage.setItem(pauseKey,'true');
 await next.onclick();
 assert.match(status.textContent,/paused/);
 assert.equal(field.value,'');assert.equal(field.placeholder,'Write your idea');
 assert.deepEqual(calls,[]);
 storage.setItem(pauseKey,'false');storageEvent();
 assert.deepEqual(calls,[],'resuming does not replay the suggestion');
 await next.onclick();
 assert.equal(status.textContent,'Suggestion ready');
 assert.equal(field.value,'');assert.equal(field.placeholder,'One idea');
 assert.equal(calls.length,1);
 assert.equal(calls[0].url,'/api/rewrites');
 await next.onclick();
 assert.equal(field.placeholder,'Two ideas');
 assert.equal(calls.length,1,'cached suggestions are free');
});
test('four local studies and local Companion guidance still run while hosted requests are paused',async t=>{
 const {api,storage,calls}=await setup(t);
 storage.setItem(pauseKey,'true');
 await blocked(await api.studioRequest('/api/paint',options));
 const canvases=[];
 // Execute the real painting code against a recording Canvas2D stand-in.
 // This verifies routing and paint operations, not pixel-level output.
 Object.assign(document,{createElement(tag){
  assert.equal(tag,'canvas');
  const ops=[];
  const gradient={addColorStop(){}};
  const ctx=new Proxy({},{
   get(target,key){return key in target?target[key]:(...args)=>{ops.push([key,...args]);return gradient}}
  });
  const canvas={ops,getContext(type){assert.equal(type,'2d');return ctx},
   toDataURL(type){assert.equal(type,'image/jpeg');return 'data:image/jpeg;base64,fixture'+canvases.indexOf(canvas)}};
  canvases.push(canvas);return canvas;
 }});
 const images=studies('Ivory horse',['#f0dfca','#433b68','#be492c'],'wash');
 assert.equal(new Set(images).size,4);
 assert.equal(canvases.length,4);
 for(const c of canvases){assert.ok(c.width>0&&c.height>0);assert.ok(c.ops.some(([op])=>op==='fillRect'))}
 assert.notDeepEqual(canvases[0].ops,canvases[1].ops);
 const move=chooseMove({offset:0,brief:'Ivory horse in light',goal:'technique'});
 const guidance=localStudy(move,{goal:'technique',medium:'Oil painting'});
 assert.ok(guidance.exercise&&guidance.draft);
 assert.deepEqual(calls,[]);
});
test('a failed shared write keeps the current tab safe and cannot bypass an existing shared pause',async t=>{
 const {api,storage,calls,label}=await setup(t);
 const elements=new Map();
 const element=key=>{
  if(!elements.has(key))elements.set(key,{checked:false,replaceChildren(){},textContent:''});
  return elements.get(key);
 };
 let panel=null;
 t.mock.method(document,'querySelector',()=>panel);
 Object.assign(document,{
  body:{append:node=>{panel=node}},
  createElement:()=>({setAttribute(){},querySelector:element,showModal(){this.open=true}})
 });
 api.membershipView();
 // The dialog's free status query is intercepted too; let its async work finish.
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(calls[0].url,'/api/membership');
 calls.length=0;
 const box=element('#mb-pause'),note=element('.mb-note');
 const realSet=storage.setItem;
 t.mock.method(storage,'setItem',(key,value)=>{
  if(key===pauseKey)throw Error('quota');
  realSet(key,value);
 });
 box.checked=true;box.onchange({target:box});
 assert.equal(label.textContent,'AI paused');assert.match(note.textContent,/Could not save the pause for other tabs/);
 await blocked(await api.studioRequest('/api/paint',options));
 // Simulate a successful pause by another tab while this tab cannot write.
 realSet(pauseKey,'true');
 box.checked=false;box.onchange({target:box});
 assert.equal(box.checked,true);assert.match(note.textContent,/Could not save resume/);
 await blocked(await api.studioRequest('/api/paint',options));
 assert.deepEqual(calls,[]);
});

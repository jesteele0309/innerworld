import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createSession, addVersion, selectVersion, draftEdit, buildPrompt, cropRect, restoreSession } from '../innerworlds-web/atelier-state.js';
import { makeHandler } from '../innerworlds-web/api/atelier.js';
import * as gatewayModule from '../innerworlds-web/api/atelier.js';
const makePreviewHandler = gatewayModule.makePreviewHandler;
const jpg = 'data:image/jpeg;base64,/9j/AA==';
const ref = (i) => ({ id: i, name: 'Reference ' + i, role: 'texture', image: jpg });
test('the main Studio links to Reference Studio and back', async () => {
  const studio = await readFile(new URL('../innerworlds-web/studio.js', import.meta.url), 'utf8');
  const atelier = await readFile(new URL('../innerworlds-web/atelier.html', import.meta.url), 'utf8');
  assert.match(studio, /href="\.\/atelier\.html">Reference Studio/);
  assert.match(atelier, /href="\.\/#studio"/);
});
test('keeps parent lineage after branching from an earlier artwork and restores the selected version', () => {
  let s = createSession();
  s.refs = Array.from({length:7}, (_, i) => ref(i));
  s = addVersion(s, {id:'original',image:jpg,label:'Original',kind:'generate'});
  s = addVersion(s, {id:'a',image:jpg,label:'Closer',kind:'crop'});
  s = addVersion(selectVersion(s, 'original'), {id:'b',image:jpg,label:'Less pink',kind:'edit'});
  s = restoreSession(JSON.parse(JSON.stringify(s)));
  assert.equal(s.refs.length,7);
  assert.deepEqual(s.versions.map(v=>v.parent),[null,'original','original']);
  assert.equal(s.active,'b');
});
test('turns an abstract zoom request into deterministic reframing and bounds the crop', () => {
  assert.equal(draftEdit('Zoom in and reposition the horse so it is framed in an abstract view').mode,'crop');
  assert.equal(draftEdit('Zoom in and turn the horse into a zebra').mode,'edit');
  assert.deepEqual(cropRect(1000,800,2,100,50),{x:500,y:200,w:500,h:400});
});
test('selected artwork is first in an edit, roles are explicit, separate keep/change', () => {
  const prompt = buildPrompt({action:'edit',refs:[ref(1),ref(2)],direction:'warm lit planes',keep:'silhouette',change:'less pink'});
  assert.match(prompt,/Image 1.*selected artwork/i);
  assert.match(prompt,/Image 2.*texture/i);
  assert.match(prompt,/Keep: silhouette/);
  assert.match(prompt,/Change: less pink/);
});
test('API never calls provider without pilot authorization, then forwards exact parent first', async () => {
  let calls = [];
  const handler = makeHandler({key:'mock-key',token:'test-token',fetcher:async (url, options) => {
    calls.push([url,options]); return Response.json({data:[{b64_json:'/9j/AA=='}]});
  }});
  const body = {action:'edit', parent:jpg, refs:[ref(1)], change:'Less pink', keep:'silhouette'};
  const post = (token) => handler(new Request('https://inner.example/api/atelier',{method:'POST',headers:{origin:'https://inner.example','content-type':'application/json','x-atelier-access':token}, body:JSON.stringify(body)}));
  assert.equal((await post('wrong')).status,401);
  assert.equal(calls.length,0);
  assert.equal((await post('test-token')).status,200);
  assert.match(calls[0][0],/\/images\/edits$/);
  assert.deepEqual(JSON.parse(calls[0][1].body).images,[{image_url:jpg},{image_url:jpg}]);
});

test('preview sends no provider request without an explicit live-spend switch, even with credentials', async () => {
  let calls=0;
  const handler=makePreviewHandler({
    env:{VERCEL_ENV:'preview',INNERWORLD_ATELIER_TOKEN:'test-token'},
    fetcher:async()=>{calls++;throw Error('must never run');}
  });
  const req=new Request('https://inner.example/api/atelier',{method:'POST',headers:{origin:'https://inner.example','content-type':'application/json','x-atelier-access':'test-token','x-vercel-oidc-token':'fixture-oidc'},body:JSON.stringify({action:'generate',refs:[],intent:'Paint a horse'})});
  const status=await handler(new Request(req.url));
  assert.deepEqual(await status.json(),{live:false,provider:'vercel-ai-gateway'});
  assert.equal((await handler(req)).status,503);
  assert.equal(calls,0);
});
test('a future enabled preview uses Vercel Gateway OIDC and forwards the selected artwork first', async () => {
  const calls=[];
  const handler=makePreviewHandler({
    env:{VERCEL_ENV:'preview',INNERWORLD_ATELIER_LIVE:'1',INNERWORLD_ATELIER_TOKEN:'test-token'},
    fetcher:async(url,options)=>{calls.push({url,options});return Response.json({data:[{b64_json:'/9j/AA=='}]});}
  });
  const second='data:image/jpeg;base64,/9j/BA==';
  const res=await handler(new Request('https://inner.example/api/atelier',{method:'POST',headers:{origin:'https://inner.example','content-type':'application/json','x-atelier-access':'test-token','x-vercel-oidc-token':'fixture-oidc'},body:JSON.stringify({action:'edit',parent:jpg,refs:[{...ref(1),image:second}],change:'Less pink',keep:'silhouette'})}));
  assert.equal(res.status,200);
  assert.equal(calls[0].url,'https://ai-gateway.vercel.sh/v1/images/edits');
  assert.equal(calls[0].options.headers.authorization,'Bearer fixture-oidc');
  const payload=JSON.parse(calls[0].options.body);
  assert.equal(payload.model,'openai/gpt-image-2.6-flare');
  assert.deepEqual(payload.images,[{image_url:jpg},{image_url:second}]);
});
test('production is always off even with preview-style flags and credentials', async () => {
  const handler=makePreviewHandler({env:{VERCEL_ENV:'production',INNERWORLD_ATELIER_LIVE:'1',INNERWORLD_ATELIER_TOKEN:'test-token',VERCEL_OIDC_TOKEN:'fixture'}});
  assert.deepEqual(await (await handler(new Request('https://inner.example/api/atelier'))).json(),{live:false,provider:'vercel-ai-gateway'});
});

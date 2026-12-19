import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';

export async function checkValidation(browser,port,width){
 const page=await browser.newPage({viewport:{width,height:880},hasTouch:width===390});
 const errors=[],calls=[],url='http://127.0.0.1:'+port+'/#validation';
 const el=s=>page.locator(s);
 const fit=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'lab overflow '+width);
 const file=i=>fileURLToPath(new URL('../innerworlds-web/art/study-'+i+'.webp',import.meta.url));
 page.setDefaultTimeout(8000);
 page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
 page.on('dialog',d=>d.accept());
 let outputs=[];
 await page.route('**/api/**',route=>{
  const request=route.request().postDataJSON();calls.push(request);
  return route.fulfill({json:{image:outputs.shift()}});
 });
 async function rate(){
  await el('#vl-next').waitFor();await fit();
  assert.equal(await el('.vl input[type=file], .vl .fal-key').count(),0);
  assert.doesNotMatch(await el('.vl').innerText(),/standard|personal model|study-1\.webp/i);
  assert.equal(await el('#vl-next').isDisabled(),true);
  await el('.vl-zoom').last().click();await el('.vl dialog button').click();
  for(let i=0;i<10;i++){
   await el('input[name=side0][value="5"]').check();
   await el('input[name=side1][value="1"]').check();
   await el('#vl-next').click();
  }
  await el('#vl-back').click();assert.equal(await el('#vl-next').isEnabled(),true);
  await el('#vl-next').click();await el('[data-choice=A]').click();
  await el('#vl-again').waitFor();await fit();
 }
 try{
  await page.goto(url.replace('#validation','#atlas'));
  await el('.vl-entry a').click();await el('#vl-demo').waitFor();await fit();
  await el('#vl-demo').click();await rate();await el('#vl-again').click();
  assert.equal(await el('#vl-history details').count(),0);
  await el('#vl-study').selectOption('form');assert.match(await el('#vl-keep').inputValue(),/silhouette/);
  await el('#vl-seed').fill('91');
  for(const [name,index] of [['ref',0],['standard',1],['personal',1]])await el('#vl-'+name).setInputFiles(file(index));
  await el('#vl-start').click();assert.equal(await el('#vl-files input[type=checkbox]').isChecked(),false);
  await el('#vl-files input[type=checkbox]').check();await el('#vl-start').click();
  await el('#vl-status').filter({hasText:/different images/}).waitFor();
  await el('#vl-personal').setInputFiles(file(2));await el('#vl-start').click();
  await rate();
  const a=await el('.vl-images figcaption').nth(1).innerText();
  assert.equal(await el('.vl h1').innerText(),a.includes('Personal')?'Personal preferred':'Standard preferred');
  assert.deepEqual(await el('.vl-totals strong').allTextContents(),a.includes('Personal')?['0','100']:['100','0']);
  await page.reload();await el('#vl-history summary').click();await fit();
  assert.equal(await el('#vl-history tbody tr').count(),10);
  assert.deepEqual(calls,[]);
  const raw=await page.evaluate(async()=>JSON.stringify((await (await import('/storage.js')).load()).validation));
  assert.doesNotMatch(raw,/data:image|silhouette|\.webp|safetensors/);
  await el('[data-delete]').click();
  await el('#vl-status').filter({hasText:'Review deleted.'}).waitFor();
  await page.reload();await el('#vl-demo').waitFor();
  assert.equal(await el('#vl-history details').count(),0);
  if(width>800){
   // Seed on a neutral document so Studio's pagehide save cannot replace this fixture.
   await page.route('**/fixture.html',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><title>Fixture</title>'}));
   await page.goto(new URL('/fixture.html',url).href);
   outputs=await page.evaluate(async()=>{
    const disk=await import('/storage.js'),data=await disk.load();
    const id='validation-test-123';
    data.atlas={keys:[],enabled:false,adapter:{state:'ready',id,path:'https://fal.media/files/b/style.safetensors'},useAdapter:id};
    await disk.save(data);
    const {resize}=await import('/engine.js');
    return Promise.all([3,4].map(i=>resize('art/study-'+i+'.webp')));
   });
   await page.goto(url);await el('#vl-source').selectOption('flux');
   await el('#vl-ref').setInputFiles(file(0));await el('#vl-seed').fill('74');
   await el('.vl .fal-key').fill('test:key');await el('#vl-start').click();
   assert.equal(calls.length,0);
   await el('#vl-flux input[type=checkbox]').check();await el('#vl-start').click();
   await el('#vl-next').waitFor();
   assert.deepEqual(calls.map(r=>r.action),['baseline','generate']);
   assert.equal(calls[0].prompt,calls[1].prompt);assert.equal(calls[0].seed,calls[1].seed);
   assert.doesNotMatch(JSON.stringify(calls),/test:key|data:image/);
   await rate();assert.match(await el('.vl-panel').innerText(),/FLUX/);
  }
  assert.deepEqual(errors,[]);
  console.log('Validation lab passed at '+width);
 }finally{await page.close()}
}

// Run against the Vercel directory, not the separate root application.
// Uses repository artwork as input and an intercepted provider at the HTTP boundary.
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const path=name=>fileURLToPath(new URL('../innerworlds-web/'+name,import.meta.url));
const mime={html:'text/html',svg:'image/svg+xml',css:'text/css',js:'text/javascript',webp:'image/webp'};
export async function checkStudio(browser){
 const server=createServer(async(req,res)=>{
  const p=req.url==='/'?'index.html':req.url.slice(1);
  try{
   if(!/^(art\/)?[\w-]+\.(css|html|js|webp|svg)$/.test(p))throw Error();
   const file=await readFile(path(p));res.writeHead(200,{'Content-Type':mime[p.split('.').at(-1)]}).end(file);
  }catch{res.writeHead(404).end()}
 });
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 try{
 for(const width of [390,1366]){
  const page=await browser.newPage({viewport:{width,height:844},hasTouch:width===390});
  const errors=[],calls=[];
  page.on('pageerror',e=>{console.error(e);errors.push(e.message)});
  page.setDefaultTimeout(6000);
  const button=name=>page.getByRole('button',{name,exact:true});
  const click=name=>button(name).click();
  const fit=async()=>assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'overflow on '+width);
  const img='data:image/webp;base64,'+(await readFile(path('art/study-0.webp'))).toString('base64');
  await page.route('**/api/paint',async route=>{
    const body=route.request().postDataJSON();calls.push(body);
    if(body.change==='fail edit')return route.fulfill({status:429,json:{error:'limit'}});
    await route.fulfill({json:body.action==='analyze'?{direction:'AI sample reading',model:'fixture'}:{image:img,model:'fixture'}});
  });
  await page.goto('http://127.0.0.1:'+server.address().port+'/');
  await button('Create').waitFor();await fit();
  const rewrites=[];
  const options=['Ivory horse, a fine line of gold','Ivory horse at dusk','Ivory horse made of starlight'];
  await page.route('**/api/rewrites',async route=>{
    rewrites.push(route.request().postDataJSON());
    if(rewrites.length===1)return route.fulfill({status:502,json:{error:'no_ideas'}});
    return route.fulfill({json:{ideas:options}});
  });
  await page.locator('#prompt').fill('Work in progress');
  await click('View prompt for In the Blood');
  const panel=page.locator('.pv-panel');
  assert.equal(await panel.locator('.pv-caption').innerText().then(t=>t.toLowerCase()),'study description');
  assert.equal(rewrites.length,0);
  await click('Keep a phrase');
  await click('Ivory horse');
  assert.equal(await page.getByLabel('Keep these exact words').inputValue(),'Ivory horse');
  await page.getByLabel('Draw from',{exact:true}).fill('Dry brush');
  await page.getByLabel('Avoid',{exact:true}).fill('Neon');
  await click('Get 3 ideas');
  await panel.getByRole('alert').waitFor();
  assert.equal(await page.locator('#prompt').inputValue(),'Work in progress');
  await click('Get 3 ideas');
  await clickChoice();
  async function clickChoice(){
   await panel.getByText('Shift the mood').click();
   assert.equal(await panel.getByRole('radio').count(),3);
   assert.equal(await panel.locator('.pv-words mark').count(),3);
   assert.ok(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth));
  }
  assert.equal(rewrites[1].keep,'Ivory horse');
  assert.deepEqual(rewrites[1].taste,{interests:'Dry brush',avoid:'Neon'});
  await click('Tune');
  await panel.getByRole('switch').uncheck();
  await click('Get 3 new ideas');
  await clickChoice();
  assert.deepEqual(rewrites[2].taste,{});
  await click('Use prompt');
  assert.equal(await page.locator('#prompt').inputValue(),options[1]);
  await click('Restore draft');
  assert.equal(await page.locator('#prompt').inputValue(),'Work in progress');
  assert.equal(calls.length,0,'rewriting or choosing must not generate an image');
  await page.locator('#prompt').fill('');
  await page.locator('#upload').setInputFiles(Array.from({length:7},(_,i)=>path('art/study-'+i+'.webp')));
  await page.getByLabel('Reference 1 role').selectOption('texture');
  await click('Analyze with AI');
  await page.getByLabel('Visual language').fill('Blue shadows; no flat white.');
  await page.locator('dialog select[data-field="medium"]').selectOption('Ink drawing');
  await click('Done');
  await page.locator('#prompt').fill('Paint an original horse');
  await click('Create');await button('Reframe').waitFor();await fit();
  await click('View prompt for Version 1');
  assert.equal(await panel.locator('.pv-text').textContent(),'Paint an original horse');
  await page.keyboard.press('Escape');
  await panel.waitFor({state:'detached'});
  assert.equal(calls[1].refs.length,7);assert.equal(calls[1].refs[0].role,'texture');
  assert.match(calls[1].direction,/Blue shadows/);
  for(const prompt of ['zoom in more','crop a little less']){
   await page.locator('#prompt').fill(prompt);await click('Apply edit');
   await button('Keep crop').waitFor();await click('Cancel');
   assert.equal(calls.length,2,prompt+' should stay local');
  }
  await page.locator('#prompt').fill('Zoom in and reposition the horse so it is framed in an abstract view');
  await click('Apply edit');await click('Keep crop');await click('Compare');await fit();
  assert.equal(await page.locator('.stage img').count(),2);assert.equal(calls.length,2);
  await click('Done');await click('Version 1');
  await page.locator('#prompt').fill('fail edit');await click('Apply edit');
  await page.getByRole('alert').waitFor();assert.equal(await page.locator('.easel .thumbs button').count(),2);
  await page.locator('#prompt').fill('Change to afternoon light');await click('Apply edit');
  await button('Version 3').waitFor();
  assert.match(calls[3].parent,/^data:image\/jpeg/);
  await click('Save to Folio');await page.locator('#name').fill('Equine study');await click('Save');
  await page.getByText('Saved to Folio in this browser.').waitFor();
  await page.reload();await button('Version 3').waitFor();await click('Compare');await fit();
  await page.getByRole('link',{name:'Folio',exact:true}).click();await page.getByText('Equine study').waitFor();await fit();
  await page.getByRole('link',{name:'Today',exact:true}).click();await page.locator('#journal').fill('unsent journal');
  await click('Save in Folio');await click('Add a birth chart');await page.locator('#date').fill('1990-08-13');await click('Use in Today');
  await button('Leo Sun').waitFor();await fit();
  assert.equal(calls.length,4);assert.deepEqual(errors,[]);
  await page.goto('http://127.0.0.1:'+server.address().port+'/#studio');
  await button('Version 3').waitFor();
  const parentImage=await page.locator('.stage img').first().getAttribute('src');
  const expectedParent=await page.evaluate(async image=>{
   const {resize}=await import('/engine.js');return resize(image,1536,1300000);
  },parentImage);
  const mixed='zoom in and change the background to blue';
  await page.locator('#prompt').fill(mixed);await click('Apply edit');
  await button('Version 4').waitFor();
  assert.equal(calls.length,5,'mixed request must reach AI editing');
  assert.equal(calls[4].action,'edit');
  assert.equal(calls[4].change,mixed,'preserve the complete edit request');
  assert.equal(calls[4].parent===expectedParent,true,'edit the selected artwork after upload resizing');
  assert.equal(await button('Keep crop').count(),0,'mixed request must not open local crop');
  await click('View prompt for Version 4');
  assert.equal(await panel.locator('.pv-text').textContent(),mixed);
  await click('Close prompt');
  const longText='An intimate group portrait lit by a single flash, with fine grain and muted amber tones. '.repeat(14).trim();
  await page.locator('#prompt').fill(longText.slice(0,795));
  await click('Apply edit');await button('Version 5').waitFor();
  await click('View prompt for Version 5');
  await click('Read full prompt');
  assert.equal(await panel.locator('.pv-text').textContent(),longText.slice(0,795).trim());
  assert.ok(await panel.locator('.pv-text').evaluate(el=>el.scrollHeight<=el.clientHeight+1));
  await click('Show less');await click('Close prompt');
  await page.getByText('Private reflection',{exact:true}).click();
  await click('Not really');
  await click('View prompt for Version 5');
  assert.equal(await panel.getByText('Less liked',{exact:true}).count(),0,'fit is private, not an appearance rating');
  await click('Close prompt');
  await click('Not for me');
  await click('View prompt for Version 5');
  await panel.getByRole('switch').check();
  const disliked=panel.locator('.pv-signals label').filter({hasText:'Less liked'});
  assert.match(await disliked.innerText(),/Ink drawing/);
  await click('Close prompt');
  assert.equal(rewrites.length,3,'inspecting a prompt must stay local');
  assert.deepEqual(errors,[]);
  console.log('Studio '+width+'px: 7 files, reading, direction correction, creation, crop, compare, failed edit, branch, reload, Folio, journal and optional chart passed');
  await page.close();
 }
 }finally{server.close()}
}

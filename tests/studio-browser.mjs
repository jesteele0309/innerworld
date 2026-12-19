// Run against the Vercel directory, not the separate root application.
// Uses repository artwork as input and an intercepted provider at the HTTP boundary.
import {checkLiving} from './living-browser.mjs';
import {checkCalibration} from './calibration-browser.mjs';
import {checkDirector} from './director-browser.mjs';
import {checkHome} from './home-browser.mjs';
import {checkValidation} from './validation-browser.mjs';
import {checkAlmanac} from './almanac-browser.mjs';
import {cloudStore} from './cloud-store.js';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const path=name=>fileURLToPath(new URL('../innerworlds-web/'+name,import.meta.url));
const mime={html:'text/html',svg:'image/svg+xml',css:'text/css',js:'text/javascript',webp:'image/webp'};
export async function checkStudio(browser){
 let cloud;
 const server=createServer(async(req,res)=>{
  const p=req.url==='/'?'index.html':req.url.slice(1);
  try{
   if(['api/cloud','api/sync'].includes(p)){
    const chunks=[];
    for await(const chunk of req)chunks.push(chunk);
    const response=await cloud.send('/'+p,{method:req.method,headers:req.headers,body:Buffer.concat(chunks)});
    res.writeHead(response.status,{'Content-Type':'application/json'}).end(await response.text());return;
   }
   if(!/^(art\/)?[\w-]+\.(css|html|js|webp|svg)$/.test(p))throw Error();
   const file=await readFile(path(p));res.writeHead(200,{'Content-Type':mime[p.split('.').at(-1)]}).end(file);
  }catch{res.writeHead(404).end()}
 });
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 cloud=cloudStore('http://127.0.0.1:'+server.address().port);
 try{
 // Isolated visual inspection with bundled artwork only.
 for(const width of [1366,390]){
  const page=await browser.newPage({viewport:{width,height:860},deviceScaleFactor:width===390?.77:.5});
  await page.route('**/api/**',r=>r.abort());
  for(const route of (width===390?['home','studio','canvas','today','folio']:['home','studio','canvas','today','folio','atlas','director','start'])){
   await page.goto('http://127.0.0.1:'+server.address().port+'/#'+route);
   await page.waitForTimeout(280);
   await page.evaluate(async()=>{await document.fonts.ready;scrollTo(0,0)});
   const jpeg=(await page.screenshot({type:'jpeg',quality:64})).toString('base64');
   for(const chunk of jpeg.match(/.{1,4800}/g))console.log('study14-'+width+'-'+route+' '+chunk);
  }
  await page.close();
 }
 for(const width of [390,1366])await checkLiving(browser,server.address().port,width);
 for(const width of [390,1366])await checkCalibration(browser,server.address().port,width);
 for(const width of [390,1366])await checkDirector(browser,server.address().port,width);
 for(const width of [390,1366])await checkHome(browser,server.address().port,width);
 for(const width of [390,1366])await checkValidation(browser,server.address().port,width);
 for(const width of [390,1366])await checkAlmanac(browser,server.address().port,width);
 for(const width of [390,1366])await checkFolioMap(browser,server.address().port,width);
 for(const width of [390,1366])await checkCalendar(browser,server.address().port,width);
 for(const width of [390,1366])await checkLanguage(browser,server.address().port,width);
 for(const width of [390,1366]){
  const page=await browser.newPage({viewport:{width,height:844},hasTouch:width===390});
  const errors=[],calls=[],comparisons=[];
  page.on('pageerror',e=>{console.error(e);errors.push(e.message)});
  page.setDefaultTimeout(6000);
  const button=name=>page.getByRole('button',{name,exact:true});
  const click=name=>button(name).click();
  const fit=async()=>assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'overflow on '+width);
  const img='data:image/webp;base64,'+(await readFile(path('art/study-0.webp'))).toString('base64');
  await page.route('**/api/paint',async route=>{
    const body=route.request().postDataJSON();
    if(body.action==='compare'){
     comparisons.push(body);
     if(comparisons.length===1)return route.fulfill({status:429,json:{error:'limit'}});
     return route.fulfill({json:{qualities:['Broken line','Warm rim','Soft edges'].map(name=>({
      name,a:'Dry edges',b:'Uneven ink',prompt:'Vary the line weight.',role:'texture',test:'Lift the tool.'
     }))}});
    }
    calls.push(body);
    if(body.change==='fail edit')return route.fulfill({status:429,json:{error:'limit'}});
    await route.fulfill({json:body.action==='analyze'?{direction:'AI sample reading',model:'fixture'}:{image:img,model:'fixture'}});
  });
  await page.goto('http://127.0.0.1:'+server.address().port+'/');
  await page.locator('#ih-visual').click();
  await page.locator('.vs-head a').click();
  await button('Create').waitFor();await fit();
  const rewrites=[];
  const options=['Ivory horse, a fine line of gold','Ivory horse at dusk','Ivory horse made of starlight'];
  await page.route('**/api/rewrites',async route=>{
    rewrites.push(route.request().postDataJSON());
    if(rewrites.length===1)return route.fulfill({status:502,json:{error:'no_ideas'}});
    return route.fulfill({json:{ideas:options}});
  });
  await page.locator('#prompt').fill('Work in progress');
  await page.getByRole('link',{name:'Signature',exact:true}).click();
  const myPatterns=()=>page.getByRole('link',{name:'My patterns',exact:true}).click();
  await myPatterns();await page.getByText('What draws you in?').waitFor();
  await click('Edge variation');await fit();
  await page.getByRole('link',{name:'Go to Signature →'}).click();
  await click('Light coming through');await fit();
  await page.getByRole('button',{name:'Mark a detail on Against the Sun'}).press('ArrowRight');
  await click('Explore this →');await page.getByRole('heading',{name:'Translucency'}).waitFor();
  await page.locator('#sig-medium').selectOption('Photography');
  await page.getByText(/Hold fabric between/).waitFor();
  await click('Write a brief →');
  const sigBrief=page.locator('#sig-brief');
  assert.equal(await sigBrief.inputValue(),'');
  assert.equal(await button('Use in Studio →').isDisabled(),true);
  await click('Another');await click('Use suggestion');
  assert.match(await sigBrief.inputValue(),/photograph.*Move closer/);
  const photograph=await sigBrief.inputValue();
  await click('← Back');await page.locator('#sig-medium').selectOption('Painting');await click('Write a brief →');
  assert.equal(await sigBrief.inputValue(),'');assert.match(await sigBrief.getAttribute('placeholder'),/painting/);
  await click('← Back');await page.locator('#sig-medium').selectOption('Photography');await click('Write a brief →');
  assert.equal(await sigBrief.inputValue(),photograph);
  await click('Record what worked');
  await page.getByLabel('Private note',{exact:true}).fill('private example');
  await click('Save to vocabulary');
  await page.locator('.sig-library article').waitFor();await fit();
  await click('Open study');
  await page.locator('#sig-attach').check();
  await click('Use in Studio →');
  await button('Restore draft').waitFor();
  assert.equal(await page.locator('.refbar img').count(),2);
  await click('Restore draft');
  assert.equal(await page.locator('.refbar img').count(),0);
  assert.equal(await page.locator('#prompt').inputValue(),'Work in progress');
  assert.equal(calls.length,0);assert.equal(rewrites.length,0);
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
  await click('Combine');
  const comparison=page.locator('.iw-blend');
  await comparison.getByRole('button',{name:'a fine line of gold'}).click();
  await comparison.getByRole('button',{name:'Ivory horse at dusk'}).click();
  await comparison.locator('#blendWords').fill('Soft edges');
  await comparison.getByRole('button',{name:'Use in Studio'}).click();
  assert.match(await page.locator('#prompt').inputValue(),/a fine line of gold.*dusk.*Soft edges/);
  await click('Restore draft');
  await click('View prompt for In the Blood');
  await click('Keep a phrase');
  await click('Ivory horse');
  await click('Get 3 ideas');
  await click('Tune');
  await panel.getByRole('switch').uncheck();
  await click('Get 3 new ideas');
  await clickChoice();
  assert.equal(rewrites[2].taste.elements,undefined,'restored drafts never train preferences');
  assert.deepEqual(rewrites[3].taste,{});
  await click('Use prompt');
  assert.equal(await page.locator('#prompt').inputValue(),options[1]);
  await click('Restore draft');
  assert.equal(await page.locator('#prompt').inputValue(),'Work in progress');
  assert.equal(calls.length,0,'rewriting or choosing must not generate an image');
  await page.locator('#prompt').fill('');
  await click('Suggest with AI');
  await button('Use suggestion').waitFor();
  assert.equal(await page.locator('#prompt').inputValue(),'');
  await click('Another suggestion');
  await click('Use suggestion');
  assert.equal(await page.locator('#prompt').inputValue(),options[1]);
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
  assert.equal(rewrites.length,5,'inspecting a prompt must stay local');
  await page.getByRole('link',{name:'Signature',exact:true}).click();
  await click('← Back');await click('← Back');await click('Shrink detail A');
  const outline=page.locator('.sig-art i').first();
  assert.equal(await outline.evaluate(el=>el.style.width),'30%');
  const sourceWidth=await page.locator('.sig-art img').first().evaluate(img=>img.decode().then(()=>img.naturalWidth));
  assert.equal(comparisons.length,0);
  await click('Find words with AI');await page.getByText(/AI limit reached/).waitFor();
  assert.equal(await button('Explore this →').isEnabled(),true);
  await click('Find words with AI');await page.getByText('Broken line',{exact:true}).waitFor();await fit();
  const compare=comparisons[1];
  assert.deepEqual(Object.keys(compare).sort(),['action','refs']);assert.equal(compare.refs.length,2);
  for(const ref of compare.refs)assert.deepEqual(Object.keys(ref),['image']);
  const croppedWidth=await page.evaluate(async src=>{const im=new Image();im.src=src;await im.decode();return im.naturalWidth},compare.refs[0].image);
  assert.equal(croppedWidth,Math.round(sourceWidth*.3));
  await page.getByText('Broken line',{exact:true}).click();await click('Explore this →');
  await page.getByText(/Lift the tool/).waitFor();await click('Write a brief →');
  assert.match(await sigBrief.getAttribute('placeholder'),/Vary the line weight/);
  assert.equal(await sigBrief.inputValue(),'');
  await click('Personalize with AI');
  await page.waitForFunction(value=>document.querySelector('#sig-brief')?.placeholder===value,options[0]);
  await click('Another');assert.equal(await sigBrief.getAttribute('placeholder'),options[1]);
  assert.equal(await sigBrief.inputValue(),'');await click('Use suggestion');
  assert.equal(await sigBrief.inputValue(),options[1]);
  await click('← Back');await click('← Back');await click('Clear detail A');
  assert.equal(await page.locator('.sig-finding').count(),0);
  assert.equal(await button('Explore this →').isDisabled(),true);
  const requestCount=()=>comparisons.length+calls.length+rewrites.length;
  const before=requestCount();
  await myPatterns();await button('Translucency · 1').waitFor();await fit();
  await click('By element');await button('Light · 1').waitFor();
  await click('Rhythm');
  page.once('dialog',dialog=>dialog.accept());
  await click('Try in a new study →');
  await page.locator('#sig-medium').selectOption('Collage');
  await click('Write a brief →');assert.equal(await sigBrief.inputValue(),'');
  assert.match(await sigBrief.getAttribute('placeholder'),/collage.*Backlight.*uneven intervals/);
  await click('Record what worked');
  assert.equal(await page.getByLabel('Private note',{exact:true}).inputValue(),'');
  await click('Save to vocabulary');
  await myPatterns();await button('Translucency · 2').waitFor();
  await page.getByText(/Collage and Photography/).waitFor();
  await page.locator('[data-row="1"]').click();await fit();
  assert.equal(await page.locator('.sig-art i').first().evaluate(el=>el.style.width),'40%');
  await click('Open study');assert.equal(await sigBrief.inputValue(),photograph);
  await myPatterns();await button('Translucency · 2').waitFor();
  await page.reload();await button('Translucency · 2').waitFor();
  assert.equal(requestCount(),before,'patterns and experiments are local');
  await page.getByRole('link',{name:'Today',exact:true}).click();
  await click('Leo Sun');
  await page.locator('#date').fill('1992-03-09');
  await click('Use in Today');
  await page.getByRole('heading',{name:'The Intuitive Worldbuilder'}).waitFor();
  await page.getByText('Explore your birthday',{exact:true}).click();
  assert.match(await page.locator('.bd-portrait').innerText(),/Ornette Coleman/);
  assert.doesNotMatch(await page.locator('.bd-portrait a').last().getAttribute('href'),/1992/);
  await page.locator('#theme').selectOption('Courage');
  assert.match(await page.locator('.bd-museum').innerText(),/Rosa Bonheur/);
  await fit();
  const explore=()=>page.getByRole('link',{name:'Explore by feeling →'}).click();
  await explore();await click('Calm');await click('Wonder');await fit();
  assert.equal(await button('Joy').isDisabled(),true);
  await click('Remember this pairing');await button('Forget pairing').waitFor();
  await page.reload();await button('Forget pairing').waitFor();
  assert.equal(await button('Calm').getAttribute('aria-pressed'),'true');
  assert.equal(await page.locator('.em-paths article').count(),2);
  const next=await page.locator('.em-paths img').first().getAttribute('src');
  await page.locator('.em-paths button').first().click();
  assert.equal(await page.locator('.em-main').getAttribute('src'),next);
  await click('Tenderness');
  await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
  assert.equal(await page.locator('.em-main').getAttribute('src'),next);
  assert.equal(await button('Tenderness').getAttribute('aria-pressed'),'true');
  await click('Previous work');await click('Forget pairing');
  await page.locator('.em-paths').waitFor({state:'detached'});
  assert.equal(await page.locator('.em-paths article').count(),0);
  await click('Wonder');
  const pair=await page.locator('.em-paths img').first().getAttribute('src');
  page.once('dialog',dialog=>dialog.accept());
  await page.locator('.em-paths .plain').first().click();
  await page.locator('.sig-art').first().waitFor();
  assert.equal(await page.locator('.sig-art img').first().getAttribute('src'),'art/study-0.webp');
  assert.equal(await page.locator('.sig-art img').last().getAttribute('src'),pair);
  assert.equal(await page.locator('#sig-words').inputValue(),'');
  await page.getByRole('link',{name:'Today',exact:true}).click();await click('Pisces Sun');
  await page.locator('#bd-discovery').uncheck();await click('Use in Today');
  await button('Explore birthday curation').waitFor();
  assert.equal(await page.locator('.bd-portrait').count(),0);
  await click('Pisces Sun');await click('Remove data');await button('Add a birth chart').waitFor();
  assert.equal(requestCount(),before,'birthday curation and feelings must not call AI');
  assert.equal(await page.locator('#journal').inputValue(),'unsent journal');
  console.log('Birthday portrait and feeling paths passed at '+width);
  await fit();
  assert.deepEqual(errors,[]);
  console.log('Studio '+width+'px: 7 files, reading, direction correction, creation, crop, compare, failed edit, branch, reload, Folio, journal and optional chart passed');
  await page.getByRole('link',{name:'Atlas',exact:true}).click();
  await page.locator('#dna-when').selectOption('1');
  await page.getByText(/Revisited study/).waitFor();
  await click('Practice');await page.getByText(/light · 2 studies/).waitFor();
  await fit();assert.deepEqual(errors,[]);
  await page.close();
  await checkMembership(browser,width,server.address().port,img);
  await checkCrossTabPause(browser,width,server.address().port,img);
  await checkComfort(browser,width,server.address().port);
  await checkVisual(browser,width,server.address().port);
  await checkAtlas(browser,width,server.address().port,img);
 }
 await checkSync(browser,server.address().port);
 await checkCloud(browser,server.address().port,cloud);
 for(const width of [390,1366])await checkWorkspace(browser,server.address().port,width);
 for(const width of [390,1366])await checkCompanion(browser,server.address().port,width);
 await checkImageTraining(browser,server.address().port);
 await checkRetraining(browser,server.address().port);
 await checkCurator(browser,server.address().port);
 await checkCollectionMemory(browser,server.address().port);
 }finally{server.close()}
}

async function checkAtlas(browser,width,port,img){
 const page=await browser.newPage({viewport:{width,height:844},hasTouch:width===390});
 const errors=[],rewrites=[],paint=[];
 page.on('pageerror',e=>{console.error(e);errors.push(e.message)});
 page.setDefaultTimeout(7000);
 const button=name=>page.getByRole('button',{name,exact:true});
 const click=name=>button(name).click();
 const go=name=>page.getByRole('link',{name,exact:true}).click();
 const fit=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Atlas overflow '+width);
 await page.route('**/api/rewrites',route=>{
  rewrites.push(route.request().postDataJSON());
  return route.fulfill({json:{ideas:['A figure by a window','A wide field','A tiny figure']}});
 });
 await page.route('**/api/paint',route=>{
  paint.push(route.request().postDataJSON());
  return route.fulfill({json:{image:img,model:'fixture'}});
 });
 await page.goto('http://127.0.0.1:'+port+'/#atlas');
 await page.getByText('Studio examples',{exact:true}).waitFor();
 assert.equal(await page.locator('.dna-circle img').count(),4);
 assert.equal(await page.locator('#dna-live').isDisabled(),true);await fit();
 await click('In the Blood');await click('Color');
 const first=page.locator('.dna-swatch').first();
 await first.waitFor();const accent=await first.getAttribute('title');
 await first.click();await page.locator('.dna-chip').nth(1).waitFor();
 await page.locator('.dna-mini').nth(1).click();
 assert.equal(await page.locator('.dna-mini').nth(1).getAttribute('aria-pressed'),'true');
 await fit();
 const rec=page.locator('.dna-next strong').first();
 const near=await rec.innerText();await click('Stretch');
 const far=await rec.innerText();assert.notEqual(near,far);
 assert.equal(await page.locator('#dna-live').isChecked(),false);
 await page.locator('#dna-live').click();
 await page.getByText(/Active for Today/).waitFor();
 await go('Studio');await page.locator('#prompt').waitFor();
 assert.equal(await page.locator('#matches .artwork').first().getAttribute('aria-label'),'Open '+far);
 await go('Today');await page.getByText('Why this?',{exact:true}).click();
 await page.getByText(/Your Atlas ·/).waitFor();
 await go('Atlas');await page.reload();
 await page.getByText(/Active for Today/).waitFor();await fit();
 assert.equal(rewrites.length+paint.length,0);
 await go('Studio');await click('Suggest with AI');await button('Use suggestion').waitFor();
 assert.equal(await page.locator('#prompt').inputValue(),'');
 assert.ok(rewrites[0].taste.atlas.includes(accent));assert.match(rewrites[0].taste.atlas,/indigo shadows/);
 await click('Use suggestion');await click('Create');await button('Version 1').waitFor();
 assert.equal(paint[0].atlas,rewrites[0].taste.atlas);
 await go('Atlas');await page.locator('#dna-live').click();await page.getByText(/Preview only/).waitFor();
 await go('Studio');await page.locator('#prompt').fill('Add a blue stripe');
 await click('Apply edit');await button('Version 2').waitFor();
 assert.equal(paint[1].atlas,undefined);assert.equal(paint[1].change,'Add a blue stripe');
 assert.deepEqual(errors,[]);console.log('Atlas sources, color sampling, preview, recommendations, image requests and pause passed at '+width);
 await page.close();
}

async function checkSync(browser,port){
 const accounts=new Map(),errors=[],offline=new Set();
 let revision=0;
 const setup=async width=>{
  const context=await browser.newContext({viewport:{width,height:844}});
  const page=await context.newPage();
  page.setDefaultTimeout(6500);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('dialog',d=>d.accept());
  await page.route('**/api/sync',route=>{
   if(offline.has(page))return route.fulfill({status:503,json:{}});
   const req=route.request(),auth=req.headers().authorization;
   const {action,body,etag}=req.postDataJSON(),row=accounts.get(auth);
   assert.match(auth,/^Bearer [\w-]{43}$/);
   if(body)assert.match(body,/^[\w-]{16}\.[\w-]+$/);
   if(action==='read')return route.fulfill({status:row?200:404,json:row||{}});
   if(action!=='create'&&etag!==row?.etag)return route.fulfill({status:409,json:{}});
   if(action==='delete'){accounts.delete(auth);return route.fulfill({json:{removed:true}})}
   const next={etag:String(++revision),body};accounts.set(auth,next);
   return route.fulfill({json:{etag:next.etag}});
  });
  return page;
 };
 const a=await setup(390),b=await setup(1366);
 const go=async (page,hash)=>page.goto('http://127.0.0.1:'+port+'/#'+hash);
 const fit=async page=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 const synced=async page=>page.locator('[data-sync-status]').filter({hasText:/Synced/}).waitFor();
 await go(a,'model');
 await a.locator('#im-files').setInputFiles([path('art/study-0.webp')]);
 await a.locator('#cu-use').check();await a.locator('#cu-save').click();
 await a.locator('#cu-saved').filter({hasText:/Saved/}).waitFor();
 await go(a,'train');await a.locator('[data-pick]').first().waitFor();await fit(a);
 for(let i=0;i<3;i++)await a.locator('[data-pick]').first().click();
 await a.locator('#apply-model').check();
 const terms=await a.locator('aside h2').innerText();
 await go(a,'account');const key=await a.locator('#artist-key').inputValue();await fit(a);
 await a.locator('#saved-key').check();await a.locator('[data-account=create]').click();await synced(a);
 await go(b,'account');await b.locator('#join-key').fill(key);
 await b.getByRole('button',{name:'Link this device'}).click();await synced(b);
 await go(b,'atlas');
 assert.equal(await b.locator('#dna-collections').isChecked(),false);
 assert.equal(await b.locator('#dna-live').isChecked(),false);
 await b.locator('#dna-collections').check();
 assert.equal(await b.locator('#dna-live').isChecked(),true);
 await b.locator('#dna-collections').uncheck();
 await go(b,'train');assert.equal(await b.locator('aside h2').innerText(),terms);
 assert.equal(await b.locator('#apply-model').isChecked(),false);
 await b.locator('[data-pick]').first().click();
 await go(b,'account');await b.getByText(/4 comparisons/).waitFor();
 await b.locator('[data-account=sync]').click();await synced(b);
 await a.locator('[data-account=sync]').click();await a.getByText(/4 comparisons/).waitFor();await synced(a);
 await go(a,'train');await a.reload();await synced(a);
 assert.equal(await a.locator('#apply-model').isChecked(),true);
 // Make incompatible offline edits. The losing vote must be visible before resolution.
 offline.add(b);
 await go(b,'train');
 await b.locator('[data-pick]').last().click();
 await b.getByText(/Sync is unavailable/).waitFor();
 await a.locator('[data-pick]').first().click();await synced(a);
 offline.delete(b);await go(b,'account');
 await b.locator('[data-account=sync]').click();
 await b.getByText('Choose a version').waitFor();
 assert.equal(await b.locator('.account li').count(),2);
 await b.locator('[data-account=remote]').click();
 await b.getByText('Linked on this browser').waitFor();await synced(b);
 await a.locator('#history summary').click();await a.locator('#reset-model').click();
 await a.getByText('Choose 3 more').waitFor();await synced(a);
 await b.locator('[data-account=sync]').click();await b.getByText(/0 comparisons/).waitFor();
 const secondTab=await b.context().newPage();
 await secondTab.route('**/api/sync',route=>route.fulfill({json:[...accounts.values()][0]}));
 await go(secondTab,'account');await synced(secondTab);
 await secondTab.locator('#reveal summary').click();
 await secondTab.locator('#artist-key').waitFor();
 await b.locator('[data-account=delete]').click();await b.locator('#join-key').waitFor();
 await secondTab.getByText(/Signed out in another tab/).waitFor({timeout:5000});
 assert.ok(await secondTab.locator('#artist-key').inputValue()!==key);
 await secondTab.close();
 assert.equal(accounts.size,0);assert.deepEqual(errors,[]);
 await a.context().close();await b.context().close();console.log('Two-device encrypted sync, local consent, offline conflict, reset, deletion and stale tab passed');
}

async function checkImageTraining(browser,port){
 const page=await browser.newPage({viewport:{width:390,height:844}});
 page.setDefaultTimeout(9000);
 const calls=[],paints=[],errors=[],id='job-1234567890123';
 const key='test-key:fixture';
 const url='http://127.0.0.1:'+port+'/';
 const go=hash=>page.goto(url+'#'+hash);
 page.on('pageerror',e=>errors.push(e.message));
 page.on('dialog',d=>d.accept());
 const img='data:image/webp;base64,'+(await readFile(path('art/study-0.webp'))).toString('base64');
 await page.route('**/api/paint',route=>{
  paints.push(route.request().postDataJSON());
  return route.fulfill({json:{image:img,model:'fixture'}});
 });
 await page.route('**/api/finetune',route=>{
  const body=route.request().postDataJSON();
  assert.equal(route.request().headers().authorization,'Key '+key);
  calls.push(body);
  if(body.action==='train')return route.fulfill({json:{id,state:'pending'}});
  if(body.action==='status')return route.fulfill({json:{id,state:'ready',path:'https://v3b.fal.media/files/b/test/style.safetensors'}});
  return route.fulfill({json:{image:img,model:'fixture LoRA'}});
 });
 await go('model');
 const set=[0,1,2,3,0].map(i=>path('art/study-'+i+'.webp'));
 await page.locator('#im-files').setInputFiles(set);
 await page.getByText('Duplicate skipped.',{exact:true}).waitFor();
 assert.equal(await page.locator('[data-remove-work]').count(),4);
 await page.locator('#im-train').click();
 await page.locator('.im-status').filter({hasText:/Confirm/}).waitFor();
 await page.locator('#im-rights').check();
 await page.locator('#im-fit').click();
 await page.locator('#im-proof[src^="data:"]').waitFor();
 await page.locator('#im-color').check();
 await page.locator('#im-strength').fill('80');
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 assert.equal(calls.length+paints.length,0);
 await go('studio');await page.locator('#prompt').fill('A painted mountain');
 await page.getByRole('button',{name:'Create',exact:true}).click();
 await page.getByRole('button',{name:'Version 1',exact:true}).waitFor();
 assert.equal(paints.length,1);assert.deepEqual(paints[0].refs,[]);
 assert.doesNotMatch(JSON.stringify(paints),/weights|pigment|data:image/);
 await go('model');
 await page.locator('#im-files').setInputFiles(set.slice(0,4));
 await page.getByText('Ready for review.',{exact:true}).waitFor();
 await page.locator('#im-rights').check();
 await page.locator('.fal-key').fill(key);await page.locator('#im-train').click();
 await page.locator('.im-status').filter({hasText:/Review and confirm/}).waitFor();
 assert.equal(calls.length,0);
 await page.locator('#im-consent').check();await page.locator('#im-train').click();
 await page.locator('#im-status').waitFor();
 assert.equal(calls.length,1);assert.equal(calls[0].images.length,4);
 assert.ok(calls[0].images.every(x=>x.startsWith('data:image/jpeg;base64,')));
 assert.equal(JSON.stringify(calls).includes(key),false);
 await page.reload();await page.locator('#im-status').waitFor();
 assert.equal(await page.locator('.fal-key').inputValue(),'');
 assert.equal(await page.locator('[data-remove-work]').count(),0);
 await page.locator('.fal-key').fill(key);await page.locator('#im-status').click();
 await page.locator('#im-use').check();assert.equal(await page.locator('#im-color').isChecked(),false);
 await go('studio');
 await page.locator('[data-act="reset"]').first().click();
 await page.locator('[data-act="replace:reset"]').click();
 await page.locator('#prompt').fill('A bowl of lemons');
 await page.getByRole('button',{name:'Review cost'}).click();assert.equal(calls.length,2);
 await page.locator('dialog .fal-key').fill(key);await page.locator('#im-pay').click();
 await page.getByRole('button',{name:'Version 1',exact:true}).waitFor();
 assert.equal(calls.length,3);assert.equal(calls[2].action,'generate');assert.equal(calls[2].strength,80);
 assert.match(calls[2].prompt,/bowl of lemons/);assert.equal(calls[2].images,undefined);
 await go('model');await page.locator('#im-unlink').click();await page.locator('#im-train').waitFor();
 await page.locator('#im-clear').click();await page.getByRole('button',{name:'Train color model',exact:true}).waitFor();
 assert.deepEqual(errors,[]);await page.close();
 console.log('Artwork review, on-device fitting, consent, simulated LoRA training, restore, generation and removal passed');
}

async function checkCurator(browser,port){
 const page=await browser.newPage({viewport:{width:390,height:844}});
 page.setDefaultTimeout(9000);
 const calls=[],jobs=[],errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('dialog',d=>d.accept());
 const el=s=>page.locator(s);
 const fit=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await page.route('**/api/paint',route=>{
  const body=route.request().postDataJSON();calls.push(body);
  if(calls.length===2)return route.fulfill({status:503,json:{}});
  return route.fulfill({json:{signature:'An ivory light against dark fields. <b>Test</b>',next:'Keep the lighting and vary scale.',
   traits:[{name:'Cut shadows',works:[1,3]}],
   pieces:[3,1,2,4,5].map(work=>({work,choice:work===4?'hold':'keep',reason:'Observation '+work}))}});
 });
 await page.route('**/api/finetune',route=>{
  jobs.push(route.request().postDataJSON());return route.fulfill({json:{id:'sample-training-request',state:'pending'}});
 });
 await page.goto('http://127.0.0.1:'+port+'/#model');
 await el('#im-files').setInputFiles([0,1,2,3,4,5].map(i=>path('art/study-'+i+'.webp')));
 await page.getByText('6 of 6 included').waitFor();await fit();
 await el('[data-zoom="0"]').click();await el('.cu-lightbox button').click();
 await el('[data-include="1"]').uncheck();await el('[data-anchor="2"]').click();
 await el('#curator-ai').click();await el('#curator-note').filter({hasText:/Confirm/}).waitFor();
 assert.equal(calls.length+jobs.length,0);
 await el('#curator-consent').check();await el('#curator-ai').click();
 await page.getByText('Your emerging signature').waitFor();
 assert.equal(calls.length,1);assert.equal(calls[0].action,'curate');
 assert.equal(calls[0].anchor,2);assert.equal(calls[0].refs.length,5);
 assert.deepEqual(Object.keys(calls[0]).sort(),['action','anchor','consent','refs']);
 assert.ok(calls[0].refs.every(r=>Object.keys(r).length===1&&r.image.startsWith('data:image/jpeg;base64,')&&r.image.length<155000));
 assert.equal(await el('.cu-report b').count(),1);
 assert.equal(await el('.cu-piece').nth(4).getByText('Observation 4').count(),1);
 await el('.cu-evidence').click();assert.equal(await el('.cu-highlight').count(),2);
 assert.equal(await el('.cu-highlight [data-include="3"]').count(),1);
 await el('#im-rights').check();await el('#im-consent').check();
 await el('#curator-apply').click();await page.getByText('4 of 6 included').waitFor();
 assert.equal(await el('[data-include="4"]').isChecked(),false);
 assert.equal(await el('[data-include="1"]').isChecked(),false);
 assert.equal(await el('#im-rights').isChecked(),false);assert.equal(await el('#im-consent').isChecked(),false);
 await el('#curator-undo').click();await page.getByText('5 of 6 included').waitFor();
 await el('#curator-consent').check();await el('#curator-ai').click();
 await el('#curator-note').filter({hasText:/unavailable/}).waitFor();
 await page.getByText('5 of 6 included').waitFor();await fit();
 await page.setViewportSize({width:1366,height:900});await fit();
 await el('#curator-apply').click();await el('#im-rights').check();await el('#im-fit').click();
 await page.getByText('Trained on 4 works').waitFor();assert.equal(jobs.length,0);
 await el('#im-rights').check();await el('.fal-key').fill('test-key:fixture');
 await el('#im-consent').check();await el('#im-train').click();await el('#im-status').waitFor();
 assert.equal(jobs.length,1);assert.equal(jobs[0].images.length,4);
 assert.equal(calls.length,2);assert.deepEqual(errors,[]);await page.close();
 console.log('Curator consent, anchor, numbered evidence, exclusion, undo, failure recovery and both training paths passed');
}

async function checkCollectionMemory(browser,port){
 const page=await browser.newPage({viewport:{width:390,height:844}});
 const errors=[],paint=[],reviews=[],ideas=[];
 const img='data:image/webp;base64,'+(await readFile(path('art/study-0.webp'))).toString('base64');
 page.setDefaultTimeout(8000);
 page.on('pageerror',e=>errors.push(e.message));
 page.on('dialog',d=>d.accept());
 const go=hash=>page.goto('http://127.0.0.1:'+port+'/#'+hash);
 const el=s=>page.locator(s);
 const click=name=>page.getByRole('button',{name,exact:true}).click();
 const fit=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await page.route('**/api/paint',route=>{
  const body=route.request().postDataJSON();
  if(body.action==='curate'){
   reviews.push(body);
   return route.fulfill({json:{signature:'PRIVATE interpretation',next:'Test another subject',traits:[],
    pieces:[{work:1,choice:'hold',reason:'Redundant'},{work:2,choice:'keep',reason:'Softer edges'}]}});
  }
  paint.push(body);return route.fulfill({json:{image:img,model:'fixture'}});
 });
 await page.route('**/api/rewrites',route=>{
  ideas.push(route.request().postDataJSON());
  return route.fulfill({json:{ideas:['A figure in a clearing','An open vista','A little boat']}});
 });
 const upload=async()=>{
  await el('#im-files').setInputFiles([0,5].map(i=>path('art/study-'+i+'.webp')));
  await el('#cu-save').waitFor();
 };
 await go('model');await upload();await fit();
 assert.equal(await el('#cu-use').isChecked(),false);
 await el('#curator-consent').check();await el('#curator-ai').click();
 await el('[data-override="0"]').click();
 await el('[data-include="1"]').uncheck();
 await el('#cu-counts').filter({hasText:/1 included · 1 set aside for style · 2 overrides/}).waitFor();
 await el('[data-exempt="1"]').click();
 await el('#cu-counts').filter({hasText:/0 set aside for style · 1 override/}).waitFor();
 await el('[data-exempt="1"]').click();
 await el('#cu-use').check();await el('#cu-save').click();
 await el('#cu-saved').filter({hasText:/Saved/}).waitFor();
 await click('Update Atlas');await el('#cu-saved').filter({hasText:/Saved/}).waitFor();
 assert.equal(reviews.length,1);assert.equal(reviews[0].guidance,undefined);
 assert.equal(ideas.length+paint.length,0);
 await go('atlas');await page.reload();
 await el('#dna-collections').waitFor();
 assert.ok(await el('#dna-collections').isChecked());
 assert.ok(await el('#dna-live').isChecked());
 await el('#cu-past summary').click();await fit();
 assert.equal(await el('.cu-entry').count(),1);
 await el('.cu-entry').filter({hasText:/2 overrides/}).waitFor();
 await go('studio');await click('Suggest with AI');await click('Use suggestion');await click('Create');
 await page.getByRole('button',{name:'Version 1',exact:true}).waitFor();
 assert.match(paint[0].atlas,/Favor/);assert.equal(ideas[0].taste.atlas,paint[0].atlas);
 assert.doesNotMatch(JSON.stringify([paint[0],ideas[0]]),/PRIVATE|weights|overrides|collections/);
 await go('model');await upload();await el('.cu-prior').waitFor();
 await el('#curator-consent').check();await el('#curator-ai').click();
 await page.getByText('PRIVATE interpretation').waitFor();
 assert.ok(reviews[1].guidance.length>0&&reviews[1].guidance.length<=3);
 await go('atlas');await el('#dna-collections').uncheck();
 await go('studio');await el('#prompt').fill('Add a pale stripe');
 await click('Apply edit');await page.getByRole('button',{name:'Version 2',exact:true}).waitFor();
 assert.equal(paint[1].atlas,undefined);
 await go('atlas');await el('#cu-past summary').click();await click('Forget board 1');
 // The board must stay gone even when navigation follows the UI change immediately.
 await el('.cu-history').waitFor({state:'detached'});
 await page.reload();await el('#dna-live').waitFor();assert.equal(await el('.cu-history').count(),0);
 assert.deepEqual(errors,[]);await page.close();
 console.log('Curator to Atlas, overrides, exemptions, repeated save, discovery, AI guidance, pause and forget passed');
}

async function checkRetraining(browser,port){
 const page=await browser.newPage({viewport:{width:390,height:844}});
 const calls=[],errors=[],key='test-key:fixture';
 page.setDefaultTimeout(9000);
 page.on('pageerror',e=>errors.push(e.message));
 page.on('dialog',d=>d.accept());
 const el=s=>page.locator(s);
 const go=hash=>page.goto('http://127.0.0.1:'+port+'/#'+hash);
 const upload=async indices=>{
  await el('#im-files').setInputFiles(indices.map(i=>path('art/study-'+i+'.webp')));
  await el('.im-status').filter({hasText:/Ready for review/}).waitFor().catch(async e=>{
   throw Error(e.message+' '+await el('.im-status').innerText()+' '+errors.join(', '));
  });
 };
 const start=async()=>{
  await el('#im-rights').check();await el('.fal-key').fill(key);await el('#im-consent').check();
  await el('#im-train').click();
 };
 const poll=async()=>{await el('.fal-key').fill(key);await el('#im-status').click()};
 let run=0;
 await page.route('**/api/finetune',route=>{
  const body=route.request().postDataJSON();calls.push(body);
  if(body.action==='train')return route.fulfill({json:{id:'training-request-'+(++run),state:'pending'}});
  if(body.action==='cancel')return route.fulfill({json:{id:body.id,state:'canceling'}});
  if(run===2)return route.fulfill({json:{id:body.id,state:'failed'}});
  return route.fulfill({json:{id:body.id,state:'ready',path:'https://fal.media/files/b/style'+run+'.safetensors'}});
 });
 await go('model');await upload([0,4,6,7]);await start();await el('#im-status').waitFor();await poll();
 await el('#im-use').check();
 await el('.im-status').filter({hasText:/FLUX enabled for Studio/}).waitFor();
 for(const indices of [[5,9],[3,10]]){
  await page.reload();assert.ok(await el('#im-use').isChecked(),'Studio preference survives reload');await upload(indices);await el('#cu-use').check();await el('#cu-save').click();
  await el('#cu-saved').filter({hasText:/Saved to your Atlas/}).waitFor();
 }
 await go('atlas');await el('.rt-card').filter({hasText:/Consider retraining/}).waitFor();
 await el('.rt-card a').click();await el('#rt-later').click();
 await el('#rt-change').filter({hasText:/Check again/}).waitFor();await el('#rt-later').click();
 await el('#rt-change').filter({hasText:/Consider retraining/}).waitFor();
 await el('#im-files:enabled').waitFor({state:'attached'});
 await upload([0,1,2,3,4,5,6,7,8,9,10,11]);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await el('#rt-apply').click();await el('#curator-undo').click();
 assert.equal(await el('[data-include]:checked').count(),12);
 await el('#rt-approve').check();await el('#rt-apply').click();
 assert.ok(!await el('#rt-approve').isChecked());
 const count=await el('[data-include]:checked').count();
 assert.ok(count>=4&&count<=8);
 assert.ok(await el('#im-use').isChecked(),'Studio preference after shortlist');
 await start();await el('.im-status').filter({hasText:/Approve the included/}).waitFor();
 assert.equal(calls.length,2);
 await el('#rt-approve').check();await el('#im-train').click();await el('#im-cancel').waitFor();
 assert.equal(calls.at(-1).images.length,count);assert.ok(await el('#im-use').isChecked());
 await el('.fal-key').fill(key);await el('#im-cancel').click();
 await el('#rt-change').filter({hasText:/Cancellation requested/}).waitFor();await poll();
 await el('#rt-change').filter({hasText:/Training stopped/}).waitFor();
 await el('#rt-discard').click();await el('#rt-approve').check();await start();await el('#im-status').waitFor();
 await page.reload();await poll();await el('#rt-switch').waitFor();
 assert.ok(await el('#im-use').isChecked());
 assert.match(await el('.im-job').first().innerText(),/training-request-1/);
 await checkEvolution(page,key);
 await el('#rt-switch').click();await el('#rt-change').filter({hasText:/0 of 2/}).waitFor();
 assert.ok(!await el('#im-use').isChecked());assert.match(await el('.im-job').innerText(),/training-request-3/);
 assert.deepEqual(errors,[]);await page.close();
 console.log('Signature shift, shortlist, approval, cancellation and explicit model switch passed');
}
async function checkEvolution(page,key){
 const el=s=>page.locator(s);
 const calls=[];
 await el('.im-link[href="#evolution"]').click();
 await el('[data-axis="0"][data-side="A"]').waitFor();
 assert.equal(await el('#ev-prompt').inputValue(),'');
 assert.match(await el('#ev-source').innerText(),/example studies/i);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 const images=await page.evaluate(()=>[...document.querySelectorAll('#ev-images img')].map(im=>{
  const c=document.createElement('canvas');c.width=c.height=300;c.getContext('2d').drawImage(im,0,0,300,300);return c.toDataURL('image/jpeg');
 }));
 await page.route('**/api/finetune',route=>{
  const body=route.request().postDataJSON();
  calls.push(body);
  if(calls.length===2)return route.fulfill({status:429,json:{error:'provider'}});
  return route.fulfill({json:{image:images[calls.length===1?0:1]}});
 });
 await el('#ev-input').setInputFiles([1,5].map(i=>path('art/study-'+i+'.webp')));
 await el('#ev-source').filter({hasText:/Your files/}).waitFor();
 assert.equal(calls.length,0);
 await el('#ev-use').click();await el('#ev-seed').fill('8351');
 await el('.fal-key').fill(key);await el('#ev-run').click();
 await el('#ev-retry').waitFor();
 assert.equal(calls.length,2);assert.equal(calls[0].seed,8351);
 assert.equal(await el('#ev-images img').count(),1);
 assert.notEqual(calls[0].path,calls[1].path);
 assert.deepEqual({...calls[0],path:calls[1].path},calls[1]);
 assert.equal(await el('.fal-key').inputValue(),'');
 await el('#ev-prompt').fill('Another brief');await el('.fal-key').fill(key);await el('#ev-retry').click();
 await el('#ev-source').filter({hasText:/Matched comparison/}).waitFor();
 assert.equal(calls.length,3);assert.deepEqual(calls[2],calls[1]);
 assert.equal(await el('a[download]').count(),2);
 await el('#ev-split').click();await el('#ev-slide').fill('35');
 assert.equal(await el('.ev-wipe').evaluate(e=>e.style.getPropertyValue('--reveal')),'35%');
 await el('[data-axis="0"][data-side="A"]').click();await el('[data-axis="3"][data-side="B"]').click();
 const text=await el('#ev-draft').textContent();assert.match(text,/#/);
 await el('#ev-enable').check();await el('#ev-save').click();
 await el('#ev-feedback').filter({hasText:/Atlas updated/}).waitFor();
 await el('.dna-title a[href="#atlas"]').click();
 await el('.ev-entry').filter({hasText:/In your prompts/}).waitFor();
 assert.ok((await el('.ev-entry').textContent()).includes(text));
 await el('.ev-entry a').click();
 await el('#ev-toggle').click();await el('#ev-saved').filter({hasText:/Paused/}).waitFor();
 await el('#ev-forget').click();await el('#ev-feedback').filter({hasText:/forgotten/}).waitFor();
 await el('.dna-title a[href="#model"]').click();
 await el('#rt-switch').waitFor();assert.ok(await el('#im-use').isChecked());
 console.log('Matched pair, recovery, visual split, selected traits, pause and removal passed');
}

async function checkWorkspace(browser,port,width){
 const page=await browser.newPage({viewport:{width,height:844},hasTouch:width===390});
 const calls=[],errors=[];
 const el=selector=>page.locator(selector);
 const tab=async name=>{
  await el('.ws-tab[data-act="wsPanel:'+name+'"]').click();
  await el('.ws-tab[data-act="wsPanel:'+name+'"][aria-pressed="true"]').waitFor();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow '+name+' '+width);
 };
 const value=()=>el('#prompt').inputValue();
 page.setDefaultTimeout(8000);
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 await page.route('**/api/**',route=>{calls.push(route.request().url());return route.fulfill({status:403})});
 await page.goto('http://127.0.0.1:'+port+'/#studio');
 await el('#prompt').fill('Keep the ivory muzzle');
 await el('[data-act=wsFocus]').click();assert.ok(!await el('.ws-directory').isVisible());
 await el('[data-act=wsFocus]').click();
 await tab('today');await el('#ws-feel').selectOption({label:'Wonder'});
 await el('[data-act="wsPhrase:0"]').click();
 assert.match(await value(),/^Keep the ivory muzzle\n/);
 await el('[data-act=undoPrompt]').click();
 await tab('atlas');await tab('explore');
 await el('[data-act="ref:0"].float').click();
 await el('[data-ws-role="0"]').selectOption('texture');
 await el('.ws-tray [data-act=board]').click();
 await el('#name').fill('First studies');await el('[data-act=saveboard]').click();
 await page.keyboard.press('Escape');
 await el('[data-act="wsRemove:0"]').click();
 await tab('boards');await el('[data-act="wsBoard:0"]').click();await el('[data-act="wsBoard:0"]').click();
 assert.equal(await el('.ws-ref').count(),1);
 assert.equal(await el('[data-ws-role="0"]').inputValue(),'texture');
 await tab('explore');
 for(const i of [1,2,3]){
  await el('[data-act="ref:'+i+'"].float').click();
  await el('[data-ws-role="'+i+'"]').waitFor();
 }
 await el('[data-act=blend]').click();await el('[name=ws-choice]').first().check();await el('[name=ws-choice]').last().check();
 await el('[data-act="wsMix:refs"]').click();
 await el('.iw-blend[open]').waitFor();assert.equal(await el('.blend-grid img').count(),2);
 await page.keyboard.press('Escape');
 await el('nav a[href="#today"]').click();
 await el('#canvas-context a').click();assert.equal(await value(),'Keep the ivory muzzle');
 await el('#import').setInputFiles(path('art/study-5.webp'));
 await el('[aria-label="Version 1"]').waitFor();
 await el('[data-act=crop]').click();await el('[data-act=applycrop]').click();
 await el('[aria-label="Version 2"]').waitFor();
 await el('#prompt').fill('Retain this draft');await el('[aria-label="Version 1"]').click();
 assert.equal(await value(),'');
 await el('#prompt').fill('Alternate angle');await el('[aria-label="Version 2"]').click();
 assert.equal(await value(),'Retain this draft');
 await el('[data-act=keep]').click();await el('#name').fill('New piece');await el('[data-act=saved]').click();
 await page.getByText('Saved to Folio in this browser.').waitFor();
 await tab('folio');await el('[data-act="wsBorrow:0"]').click();
 await el('[data-ws-role="4"]').waitFor();
 await tab('canvas');assert.equal(await value(),'Retain this draft');
 await el('.ws-branches summary').click();assert.equal(await el('.ws-branches button').count(),2);
 await page.reload();await el('[aria-label="Version 1"]').click();assert.equal(await value(),'Alternate angle');
 assert.deepEqual(calls,[]);assert.deepEqual(errors,[]);
 await page.close();console.log('Unified workspace, local inspiration, canvas continuity, board merge, selective mix and version drafts passed at '+width);
}

async function checkCompanion(browser,port,width){
 const page=await browser.newPage({viewport:{width,height:844},hasTouch:width===390});
 const errors=[],calls=[],url='http://127.0.0.1:'+port+'/';
 const el=s=>page.locator(s),click=selector=>el(selector).click();
 page.setDefaultTimeout(8500);
 page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
 const answer={quality:'Interrupted edge',observation:'Look for the sharp boundary.',exercise:'Make two studies with different edges.',draft:'Soften the far edges.'};
 await page.route('**/api/**',route=>{
  const body=route.request().postDataJSON();calls.push(body);
  if(calls.length===3)return route.fulfill({status:429,json:{error:'limit'}});
  return route.fulfill({json:answer});
 });
 await page.goto(url+'#companion');
 await el('.cp-dialog[open]').waitFor();
 const fit=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.querySelector('.cp-body').scrollWidth<=document.querySelector('.cp-body').clientWidth));
 await fit();
 const question=el('#cp-question'),suggested=await question.getAttribute('placeholder');
 assert.equal(await question.inputValue(),'');
 await click('#cp-next');assert.notEqual(await question.getAttribute('placeholder'),suggested);
 await click('[data-goal="technique"]');await click('#cp-local');await click('#cp-add');
 await el('#prompt').waitFor();assert.ok((await el('#prompt').inputValue()).length>10);
 await click('[data-act="undoPrompt"]');assert.equal(await el('#prompt').inputValue(),'');
 await click('nav a[href="#today"]');await el('#journal').fill('PRIVATE journal');
 await click('.cp-open');await click('[data-goal=experiment]');await page.keyboard.press('Escape');
 await click('nav a[href="#studio"]');
 await el('#prompt').fill('An ivory horse');
 await click('[data-act="ref:0"].float');await el('[data-ws-role="0"]').waitFor();
 await click('.cp-anchor [data-act=companion]');
 await click('.cp-settings summary');await el('#cp-protect').fill('Keep the gaze');
 await click('#cp-send');await el('#cp-status').filter({hasText:/Type a question/}).waitFor();
 assert.equal(calls.length,0);
 await click('#cp-use');assert.ok(await question.inputValue());
 await click('#cp-send');await el('#cp-result').waitFor();
 assert.equal(calls.length,1);assert.equal(calls[0].brief,'An ivory horse');
 assert.equal(calls[0].protect,'Keep the gaze');assert.deepEqual(calls[0].refs,[]);
 assert.equal(await el('#prompt').inputValue(),'An ivory horse');
 await fit();
 await el('[data-cp-image="0"]').check();assert.ok(!await el('#cp-follow').isChecked());
 await el('#cp-follow').check();await question.fill('How can I use texture?');await click('#cp-send');
 await el('#cp-turns details').nth(1).waitFor();
 assert.equal(calls[1].last.draft,answer.draft);assert.equal(calls[1].refs.length,1);
 assert.match(calls[1].refs[0].image,/^data:image\/jpeg/);
 await click('#cp-remember');await el('#cp-memory').filter({hasText:/Saved/}).waitFor();
 await click('#cp-add');await el('.cp-dialog').waitFor({state:'detached'});
 assert.equal(await el('#prompt').inputValue(),'An ivory horse\nSoften the far edges.');
 await click('[data-act="brief"]');assert.match(await el('#brief').inputValue(),/Keep the gaze/);
 await page.keyboard.press('Escape');await click('[data-act=undoPrompt]');
 assert.equal(await el('#prompt').inputValue(),'An ivory horse');
 await click('[data-act="brief"]');assert.doesNotMatch(await el('#brief').inputValue(),/Keep the gaze/);
 await page.keyboard.press('Escape');
 await click('.cp-open');assert.equal(await el('#cp-turns details').count(),0);
 await question.fill('What about ink?');await click('#cp-send');
 await el('#cp-status').filter({hasText:/limit/}).waitFor();
 assert.equal(await question.inputValue(),'What about ink?');
 assert.equal(calls[2].taste.elements,'Interrupted edge');
 assert.doesNotMatch(JSON.stringify(calls),/PRIVATE/);assert.ok(calls.every(x=>x.action==='companion'));
 await click('#cp-close');assert.deepEqual(errors,[]);await page.close();
 console.log('Companion consent, local exercise, follow-up, protection, memory, undo and limits passed at '+width);
}

async function checkVisual(browser,width,port){
 const page=await browser.newPage({viewport:{width,height:844},hasTouch:width===390});
 const errors=[],requests=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.setDefaultTimeout(7000);
 await page.route('**/api/**',r=>{requests.push(r.request().url());return r.abort()});
 const el=x=>page.locator(x),click=x=>el(x).click();
 const fit=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'visual overflow at '+width);
 const base='http://127.0.0.1:'+port+'/';
 await page.goto(base);await click('#ih-visual');
 await el('.vs-grid').waitFor();await fit();
 await click('[data-next]');await click('[data-back]');
 for(const id of ['horse','ink','linen','hush','couture','block']){
  const tile='[data-pick="'+id+'"]';
  await el(tile).press('Enter');await fit();
  assert.equal(await el(tile).getAttribute('aria-pressed'),'true');
  await click('[data-next]');
 }
 await el('#vs-live').waitFor();await fit();
 assert.equal(await el('#vs-live').isChecked(),false);
 await click('.vs-list [data-step="1"]');await click('[data-pick="dust"]');await click('[data-next]');
 const brief=await el('.vs-copy p').innerText();
 assert.match(brief,/dusty rose/);assert.doesNotMatch(brief,/Wistful|copper/);
 await click('[data-save="draft"]');
 assert.equal(await el('#prompt').inputValue(),brief);
 await click('.vs-entry');
 await el('.vs-list').waitFor();assert.equal(await el('[data-save="draft"]').count(),0);
 await el('#vs-live').check();await click('[data-save="atlas"]');
 await el('.dna-next').first().waitFor();await page.reload();
 assert.equal(await el('#dna-live').isChecked(),true);
 assert.match(await el('.vs-saved').innerText(),/Dust & rose/);
 await click('[data-dna="cue:art2"]');await click('[data-dna="cue:art2"]');
 assert.equal(await el('#dna-live').isChecked(),true);
 await click('.vs-entry');await click('.vs-list [data-step="1"]');await click('[data-pick="ink"]');
 await click('.vs-head a');assert.equal(await el('#prompt').inputValue(),brief);
 await page.goto(base);await click('#ih-resume');await el('#prompt').waitFor();
 assert.equal(await el('#prompt').inputValue(),brief);
 await click('.vs-entry');await el('.vs-list').waitFor();
 assert.match(await el('.vs-copy p').innerText(),/dusty rose/);
 for(let i=0;i<6;i++){
  await click('.vs-list [data-step="'+i+'"]');await click('.vs-grid [aria-pressed="true"]');await click('[data-next]');
 }
 await click('[data-save="atlas"]');await el('#dna-live').waitFor();
 assert.equal(await el('#dna-live').isChecked(),false);
 assert.equal(await el('#dna-live').isDisabled(),true);
 assert.deepEqual(requests,[]);assert.deepEqual(errors,[]);await page.close();
 console.log('Visual onboarding, revision, opt-in, draft continuity, cancel and removal passed at '+width);
}

async function checkComfort(browser,width,port){
 const page=await browser.newPage({viewport:{width,height:844},hasTouch:width===390});
 const errors=[],calls=[];
 page.setDefaultTimeout(6500);
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/api/**',route=>{calls.push(route.request().url());return route.abort()});
 const el=x=>page.locator(x),click=x=>el(x).click(),key=x=>page.keyboard.press(x);
 const panel='.comfort-panel',open=()=>click('#utilities [data-act=comfort]');
 const apply=async()=>{await click(panel+' [type=submit]');await el(panel).waitFor({state:'detached'})};
 const fit=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&
  [...document.querySelectorAll('.comfort-panel,.comfort-body,.ws-desk')].every(x=>x.scrollWidth<=x.clientWidth+1)),'Comfort overflow '+width);
 const size=()=>el('html').getAttribute('data-reading');
 const prompt=el('#prompt'),guide=el('.iw-guide'),toggle=el('[data-act=wsFocus]');
 const url='http://127.0.0.1:'+port+'/';
 await page.goto(url+'#comfort');
 await el(panel).waitFor();await fit();
 await el(panel+' [name=size]').selectOption('larger');
 assert.equal(await size(),'larger');await key('Escape');await el(panel).waitFor({state:'detached'});
 assert.equal(await size(),'normal');
 await el('.iw-skip').press('Enter');
 assert.ok(await prompt.evaluate(x=>x.matches(':focus')));
 await open();await el(panel+' [value=guided]').check();
 for(const name of ['simple','contrast','motion','keys','focus'])await el(panel+' [name='+name+']').check();
 await el(panel+' [name=size]').selectOption('larger');await fit();await apply();
 assert.equal(await el('.ws-directory').isVisible(),false);
 assert.equal(await el('.ws-controls').isVisible(),false);
 assert.equal(await guide.getAttribute('data-step'),'visual');
 await fit();
 await prompt.fill('Indigo');await prompt.press('Enter');await page.keyboard.type('Copper');
 assert.equal(await prompt.inputValue(),'Indigo\nCopper');
 assert.equal(await guide.getAttribute('data-step'),'brief');
 await click('.iw-guide button');await el('#brief').waitFor();await key('Escape');
 await click('.iw-expand');assert.ok(await el('.ws-controls').isVisible());
 assert.ok(!await el('#autoIdea').isVisible());
 await page.reload();await toggle.waitFor();
 assert.equal(await prompt.inputValue(),'Indigo\nCopper');
 assert.equal(await size(),'larger');
 assert.ok(await el('html.iw-still.iw-contrast').count());
 assert.equal(await toggle.getAttribute('aria-pressed'),'true');
 await toggle.press('Escape');assert.ok(await el('.ws-directory').isVisible());await fit();
 await el('.tile .artwork').first().press('t');assert.equal(await el('dialog[open]').count(),0);
 await toggle.click();
 await el('#import').setInputFiles(path('art/study-0.webp'));
 await el('.stage img').waitFor();await fit();
 assert.equal(await el('.ws-nav').isVisible(),false);
 assert.equal(await guide.getAttribute('data-step'),'protect');
 await click('.iw-guide button');
 const keep=el('dialog [data-field=keep]');
 await keep.fill('Preserve the gaze');await key('Escape');
 assert.equal(await guide.getAttribute('data-step'),'write');
 await prompt.fill('Crop closer');assert.equal(await guide.getAttribute('data-step'),'brief');
 await open();await click('[data-defaults]');await apply();
 assert.equal(await size(),'normal');assert.equal(await guide.isVisible(),false);
 assert.ok(await el('.ws-nav').isVisible());assert.ok(await el('.ws-controls').isVisible());
 assert.equal(await prompt.inputValue(),'Crop closer');
 await page.getByRole('button',{name:'Art direction',exact:true}).click();assert.equal(await keep.inputValue(),'Preserve the gaze');await key('Escape');
 await page.goto(url+'#start');await click('[data-pick=horse]');
 await open();await el(panel+' [name=motion]').check();await apply();
 assert.equal(await el('[data-pick=horse]').getAttribute('aria-pressed'),'true');
 assert.deepEqual(calls,[]);assert.deepEqual(errors,[]);await page.close();
 console.log('Comfort preview, keyboard, focus, guidance, import, reset and visual choice continuity passed at '+width);
}

async function checkMembership(browser,width,port,img){
 const page=await browser.newPage({viewport:{width,height:844},hasTouch:width===390});
 const errors=[],account=[],paid=[];
 page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(7000);
 const el=s=>page.locator(s),click=s=>el(s).click();
 const fit=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&
  document.querySelector('.mb-panel').scrollWidth<=document.querySelector('.mb-panel').clientWidth));
 const close=async()=>{await page.keyboard.press('Escape');await el('.mb-panel').waitFor({state:'detached'})};
 await page.route('**/api/membership',async route=>{
  const req=route.request();
  account.push([req.postDataJSON(),req.headers()['x-iw-browser']]);
  assert.deepEqual(req.postDataJSON(),{action:'status'});
  return route.fulfill({json:{scope:'browser',plan:'free',billing:'closed',limit:12,spent:2,held:0,left:10,available:230,
   reset:Date.now()+3600000,history:[{at:Date.now(),kind:'generate',state:'used'}]}});
 });
 await page.route('**/api/paint',async route=>{
  const req=route.request();paid.push(req.headers());
  if(paid.length===1)return route.fulfill({headers:{'x-iw-limit':'credits'},status:429,json:{error:'credits'}});
  return route.fulfill({headers:{'x-iw-left':'8','x-iw-cost':'2'},json:{image:img,model:'fixture'}});
 });
 await page.goto('http://127.0.0.1:'+port+'/#membership');
 await el('.mb-history').filter({hasText:/Image/}).waitFor();await fit();
 assert.match(await el('.mb-balance').innerText(),/10 of 12/);
 assert.equal(await el('.mb-billing button').count(),0);
 await el('#mb-pause').check();await close();
 await el('#prompt').fill('A quiet shore');await click('[data-act=make]');
 await el('.composer .error').filter({hasText:/paused/}).waitFor();assert.equal(paid.length,0);
 assert.equal(await el('#prompt').inputValue(),'A quiet shore');
 await click('.mb-entry');await el('#mb-pause').uncheck();await close();
 await click('[data-act=make]');await el('.composer .error').filter({hasText:/Not enough credits/}).waitFor();
 assert.equal(await el('#prompt').inputValue(),'A quiet shore');
 await click('[data-act=make]');await el('.stage img').waitFor();
 assert.equal(await el('[data-balance]').innerText(),'8 credits left');
 assert.equal(paid.length,2);assert.equal(paid[0]['x-iw-browser'],account[0][1]);
 assert.match(account[0][1],/^[a-f0-9-]{36}$/);assert.notEqual(paid[0]['x-iw-attempt'],paid[1]['x-iw-attempt']);
 assert.equal(paid[0].authorization,undefined);assert.deepEqual(errors,[]);
 await page.close();console.log('Membership costs, guest usage, pause, failure recovery and balance updates passed at '+width);
}

// Both pages share browser storage; every API and external request is intercepted.
// This tests the actual Studio controls, not just a synthetic storage event.
export async function checkCrossTabPause(browser,width,port,img){
 const context=await browser.newContext({viewport:{width,height:844},hasTouch:width===390});
 const url='http://127.0.0.1:'+port+'/',paid=[],unexpected=[],errors=[];
 try{
  await context.route('**/*',async route=>{
   const req=route.request(),target=new URL(req.url());
   if(target.origin!==new URL(url).origin){unexpected.push(req.url());return route.abort()}
   if(!target.pathname.startsWith('/api/'))return route.continue();
   if(target.pathname==='/api/membership'&&req.postDataJSON()?.action==='status'){
    return route.fulfill({json:{scope:'browser',plan:'free',billing:'closed',limit:12,spent:0,held:0,left:12,available:230,
     reset:Date.now()+3600000,history:[]}});
   }
   if(target.pathname==='/api/rewrites'){
    paid.push(target.pathname);
    return route.fulfill({headers:{'x-iw-left':'11'},json:{ideas:['Quiet ivory light','A soft line of gold','A luminous shore']}});
   }
   if(target.pathname==='/api/paint'){
    paid.push(target.pathname);
    return route.fulfill({headers:{'x-iw-left':'9'},json:{image:img,model:'fixture'}});
   }
   unexpected.push(req.url());return route.abort();
  });
  const a=await context.newPage(),b=await context.newPage();
  const balance=page=>page.locator('.mb-entry [data-balance]');
  const pause=page=>page.locator('#mb-pause');
  const open=async page=>{await page.locator('.mb-entry').click();await page.locator('.mb-balance').filter({hasText:'12 of 12'}).waitFor()};
  const close=async page=>{await page.locator('[data-dismiss]').click();await page.locator('.mb-panel').waitFor({state:'detached'})};
  for(const page of [a,b]){
   page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(7000);
   await page.goto(url+'#studio');await balance(page).waitFor();await open(page);
   assert.equal(await pause(page).isChecked(),false);
  }
  await pause(a).check();
  await b.waitForFunction(()=>document.querySelector('#mb-pause').checked);
  await b.waitForFunction(()=>document.querySelector('[data-balance]').textContent==='AI paused');
  await close(a);await close(b);
  // Opting into automatic recommendations re-renders the existing empty canvas.
  // The real automatic path must surface the pause without calling /api/rewrites.
  await b.locator('#autoIdea').check();
  await b.locator('.iw-ghost [role=status]').filter({hasText:/paused/}).waitFor();
  assert.deepEqual(paid,[]);
  await b.locator('#prompt').fill('Local study of a quiet shore');
  await b.locator('[data-act=make]').click();
  await b.locator('.composer .error').filter({hasText:/paused/}).waitFor();
  assert.equal(await b.locator('#prompt').inputValue(),'Local study of a quiet shore');
  assert.deepEqual(paid,[]);
  await b.getByRole('button',{name:'Try local studies',exact:true}).click();
  await b.locator('dialog [data-act="study:0"] img').waitFor();
  assert.equal(await b.locator('dialog [data-act^="study:"] img').count(),4);
  await b.locator('dialog [data-act="study:0"]').click();
  await b.locator('.stage img').waitFor();
  assert.match(await b.locator('.stage img').getAttribute('src'),/^data:image\//);
  await b.locator('.iw-ghost [role=status]').filter({hasText:/paused/}).waitFor();
  assert.deepEqual(paid,[]);
  assert.equal(await balance(b).innerText(),'AI paused');
  await open(a);await open(b);assert.ok(await pause(b).isChecked());
  await pause(a).uncheck();
  await b.waitForFunction(()=>!document.querySelector('#mb-pause').checked);
  await b.waitForFunction(()=>document.querySelector('[data-balance]').textContent!=='AI paused');
  await close(a);await close(b);
  assert.deepEqual(paid,[],'resuming does not automatically send a request');
  await b.getByRole('button',{name:'Suggest with AI',exact:true}).click();
  await b.locator('.iw-ghost [role=status]').filter({hasText:'Suggestion ready'}).waitFor();
  assert.deepEqual(paid,['/api/rewrites']);
  assert.equal(await balance(b).innerText(),'11 credits left');
  assert.deepEqual(unexpected,[]);assert.deepEqual(errors,[]);
  console.log('Cross-tab pause, automatic suggestions, manual image request, free local studies and resume passed at '+width);
 }finally{await context.close()}
}

async function checkCloud(browser,port,cloud){
 const errors=[];
 const open=async width=>{
  const page=await browser.newPage({viewport:{width,height:880}});
  page.setDefaultTimeout(10000);
  page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});page.on('dialog',d=>d.accept());
  page.on('response',r=>{if(r.url().includes('/api/')&&!r.ok())console.error(r.status(),r.url())});
  return page;
 };
 const go=(page,hash)=>page.goto('http://127.0.0.1:'+port+'/#'+hash);
 const login=async page=>{
  await page.fill('#login-email','test@example.com');
  await page.fill('#login-password','a long and private example');
  await page.click('#artist-login button');
 };
 const enable=async page=>{
  await page.click('[data-account=enable-cloud]');
  await page.locator('[data-cloud-status]').filter({hasText:'Studio synced'}).waitFor();
 };
 const a=await open(390),b=await open(1366);
 try{
  await go(a,'studio');await a.fill('#prompt','Copper mane');
  await a.locator('#upload').setInputFiles(path('art/study-0.webp'));
  await a.getByLabel('Reference 1 role').selectOption('texture');
  await a.getByRole('button',{name:'Done',exact:true}).click();
  await go(a,'account');await a.check('#saved-key');await a.click('[data-account=create]');
  await a.locator('[data-account=enable-cloud]').waitFor();
  await login(a);await a.getByText(/Login saved/).waitFor();await enable(a);
  assert.ok(await a.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await go(b,'account');await login(b);await enable(b);
  await b.locator('#canvas-context img').waitFor();
  await go(b,'studio');await b.locator('#prompt').waitFor();
  assert.equal(await b.inputValue('#prompt'),'Copper mane');
  await b.fill('#prompt','Copper feather');await b.locator('#prompt').blur();
  await b.waitForResponse(r=>r.url().endsWith('/api/cloud')&&r.request().postDataJSON().action==='commit'&&r.ok());
  await go(a,'account');await a.reload();
  await a.locator('[data-cloud-status]').filter({hasText:'Studio synced'}).waitFor();
  await go(a,'studio');await a.waitForFunction(()=>document.querySelector('#prompt')?.value==='Copper feather');
  await go(b,'account');await b.locator('[data-sync-status]').filter({hasText:/Synced/}).waitFor();
  await b.click('[data-account=leave]');await b.locator('#join-key').waitFor();
  await go(b,'studio');await b.locator('#prompt').waitFor();
  assert.equal(await b.inputValue('#prompt'),'');assert.equal(await b.locator('#canvas-context img').count(),0);
  await go(a,'account');await a.locator('[data-sync-status]').filter({hasText:/Synced/}).waitFor();
  await a.click('[data-account=delete]');await a.locator('#join-key').waitFor();
  assert.equal(cloud.files.size,0);assert.deepEqual(errors,[]);
  console.log('Private cloud sign-in, encrypted references, two-way draft sync, sign-out and deletion passed');
 }finally{await a.close();await b.close()}
}

async function checkLanguage(browser,port,width){
 const page=await browser.newPage({viewport:{width,height:880},hasTouch:width===390});
 const errors=[],calls=[],url='http://127.0.0.1:'+port+'/';
 const q=s=>page.locator(s);
 page.setDefaultTimeout(8000);
 page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
 page.on('dialog',dialog=>dialog.accept());
 const fit=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 try{
  await page.route('**/api/paint',route=>{
   const body=route.request().postDataJSON();calls.push(body);
   return route.fulfill({json:{observation:'Fine strokes on the left.',motif:'Copper feather',meaning:'Freedom',alternate:'A burden',technique:'Dry brush',intent:'Tension',expression:'Leave one edge open.',lens:'motion'}});
  });
  await page.goto(url+'#meaning');
  await q('#ml-title').waitFor();await fit();
  assert.ok(await q('#ml-read').isDisabled());
  await q('#ml-file').setInputFiles(path('art/study-0.webp'));
  await q('#ml-read:enabled').waitFor();
  await q('#ml-title').fill('PRIVATE study');
  await q('#ml-intent').fill('Quiet resolve');
  assert.equal(calls.length,0);await q('#ml-read').click();
  await q('[data-hint=meaning] button').last().waitFor();
  assert.equal(calls.length,1);assert.equal(calls[0].goal,'reading');
  assert.doesNotMatch(JSON.stringify(calls[0]),/PRIVATE|Quiet resolve/);
  assert.equal(await q('#ml-meaning').inputValue(),'');assert.equal(await q('#ml-intent').inputValue(),'Quiet resolve');
  for(const key of ['motif','meaning','technique','expression','lens'])await q('[data-hint='+key+'] button').last().click();
  assert.equal(await q('#ml-meaning').inputValue(),'A burden');
  await q('#ml-meaning').fill('Starting again');
  await q('#ml-use').check();await q('#ml-form [type=submit]').click();
  await q('#ml-status').filter({hasText:'Reading saved'}).waitFor();await fit();
  await q('nav a[href="#atlas"]').click();await q('#dna-live').check();
  await q('.dna-control details summary').click();
  assert.match(await q('.dna-control details').innerText(),/Starting again/);
  assert.doesNotMatch(await q('.dna-control details').innerText(),/A burden|PRIVATE/);
  await q('.cp-open').click();
  assert.match(await q('#cp-question').getAttribute('placeholder'),/Starting again/);
  await q('#cp-close').click();await q('.dna-title a[href="#meaning"]').click();
  await q('#ml-try').click();await q('#prompt').waitFor();
  assert.match(await q('#prompt').inputValue(),/Quiet resolve/);
  await q('[data-act="undoPrompt"]').click();assert.equal(await q('#prompt').inputValue(),'');
  await page.goto(url+'#meaning');await page.reload();await q('[data-reading="0"]').click();
  assert.equal(await q('#ml-meaning').inputValue(),'Starting again');
  await q('#ml-forget').click();await q('#ml-status').filter({hasText:'removed'}).waitFor();
  assert.equal(await q('.ml-saved button').count(),0);assert.deepEqual(errors,[]);
  console.log('Visual language review, correction, consent, Companion, experiment, undo and forgetting passed at '+width);
 }finally{await page.close()}
}

async function checkCalendar(browser,port,width){
 const page=await browser.newPage({viewport:{width,height:880},hasTouch:width===390});
 const errors=[],requests=[],url='http://127.0.0.1:'+port+'/';
 const el=s=>page.locator(s);
 const fit=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'calendar overflow at '+width);
 page.setDefaultTimeout(9000);
 page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
 page.on('dialog',d=>d.accept());
 await page.route('**/api/**',route=>{requests.push(route.request().url());return route.fulfill({json:{}})});
 try{
  await page.goto(url+'#birthday');
  await el('#bc-month').selectOption('1');
  assert.equal(await el('[data-date]').count(),29);
  await el('[data-date="29"]').click();
  assert.match(await el('.bc h2').innerText(),/Extra Beat/);await fit();
  await el('#bc-next').click();assert.equal(await el('#bc-month').inputValue(),'2');
  await el('#bc-prev').click();
  await el('#bc-season').selectOption('south');await el('#bc-leap').selectOption('03-01');
  await el('#bc-try').click();await el('#prompt').waitFor();
  assert.match(await el('#prompt').inputValue(),/luminous stitch/);
  await el('[data-act="undoPrompt"]').click();
  await el('nav a[href="#today"]').click();assert.equal(await el('.bd-portrait').count(),0);
  await el('.bc-link').click();
  await el('#bc-month').selectOption('1');await el('[data-date="29"]').click();
  await el('#bc-season').selectOption('south');await el('#bc-leap').selectOption('03-01');
  await el('#bc-save').click();await el('.bc-daily').waitFor();await fit();
  await page.reload();await el('.bc-daily').waitFor();
  assert.match(await el('.bd-portrait h2').innerText(),/Extra Beat/);
  assert.doesNotMatch(await el('.bd-portrait').textContent(),/at birth|2000/);
  const first=await el('.bc-daily p').first().textContent();
  await el('[data-act=bc-another]').click();
  await page.waitForFunction(old=>document.querySelector('.bc-daily p')?.textContent!==old,first);
  await el('[data-act=bc-more]').click();await el('[data-act=bc-more][aria-pressed=true]').waitFor();
  await el('[data-act=bc-clear]').click();await el('[data-act=bc-clear]').waitFor({state:'detached'});
  await el('.bc-daily a').click();await el('[data-dna="cue:lens5"]').click();await el('#dna-live').check();
  await el('.dna-control details summary').click();
  assert.match(await el('.dna-control details').innerText(),/syncopated/);
  assert.doesNotMatch(await el('.dna-control details').innerText(),/02-29|Extra Beat|February/);
  await el('.cp-open').click();await el('[data-goal=technique]').click();
  assert.match(await el('#cp-practice').textContent(),/Colored pencil/);
  await el('#cp-close').click();
  await el('nav a[href="#today"]').click();await el('.bc-link').click();
  assert.equal(await el('#bc-leap').inputValue(),'03-01');assert.equal(await el('#bc-season').inputValue(),'south');
  await el('#bc-off').click();await el('.bd-daily').waitFor();assert.equal(await el('.bd-portrait').count(),0);
  await el('.bc-link').click();await el('#bc-remove').click();await el('.bd-daily').waitFor();
  await el('nav a[href="#atlas"]').click();await el('#dna-live').waitFor();assert.equal(await el('.dna-chip').count(),0);
  assert.deepEqual(requests,[]);assert.deepEqual(errors,[]);
  console.log('Birthday calendar, leap day, optional month and day, feedback, Atlas, Companion and removal passed at '+width);
 }finally{await page.close()}
}

async function checkFolioMap(browser,port,width){
 const page=await browser.newPage({viewport:{width,height:844},hasTouch:width===390});
 try{
  await page.goto('http://127.0.0.1:'+port+'/#folio');
  await page.getByRole('link',{name:'Explore Folio map'}).click();
  await page.locator('.fm-piece').first().waitFor();
  assert.equal(await page.locator('.fm-piece').count(),12);
  const scale=()=>page.locator('.fm-plane').evaluate(el=>new DOMMatrix(getComputedStyle(el).transform).a);
  const groups=page.locator('.fm-choose optgroup');
  assert.equal(await groups.count(),await page.locator('.fm-tag').count());
  await page.setViewportSize({width:width+64,height:844});
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  assert.equal(await groups.count(),await page.locator('.fm-tag').count());
  const initial=await scale();
  await page.locator('.fm-tag').first().click();
  assert.ok(await scale()>initial);
  const zoomed=await scale();
  const choice=page.locator('.fm-choose');
  await choice.selectOption({label:'In the Blood · Sample artwork'});
  await page.locator('.echo-grid figure').first().waitFor();
  assert.equal(await page.locator('.echo-grid figure').count(),4);
  await page.getByRole('button',{name:'Close',exact:true}).click();
  assert.equal(await scale(),zoomed);
  await page.getByRole('button',{name:'Fit whole map'}).click();
  assert.ok(Math.abs(await scale()-initial)<.01);
 }finally{await page.close()}
}

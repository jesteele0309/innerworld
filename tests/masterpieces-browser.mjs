import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';

export async function checkMasterpieces(browser,port,width){
 const page=await browser.newPage({timezoneId:'America/New_York',viewport:{width,height:820},hasTouch:width<700,reducedMotion:width===320?'reduce':'no-preference'});
 const url='http://127.0.0.1:'+port+'/',errors=[],calls=[];
 page.setDefaultTimeout(8000);
 page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
 await page.route('**/*',r=>{
  const target=r.request().url();
  if(target.startsWith(url)&&!target.startsWith(url+'api/'))return r.continue();
  calls.push(target.slice(0,60));return r.abort();
 });
 const el=s=>page.locator(s),click=s=>el(s).click();
 const ready=()=>el('#lm-view[data-ready="true"]').waitFor();
 const fits=async()=>{
  assert.ok(await el('#lm-view').evaluate(d=>d.scrollWidth<=innerWidth+1));
  assert.ok(await el('.lm-stage').evaluate(s=>s.clientHeight>100));
 };
 try{
  await page.clock.setFixedTime(new Date('2027-01-02T18:00:00Z'));
  await page.goto(url+'#today');
  await el('#journal').fill('Current date only.');
  await click('.am-jump');
  assert.equal(await el('.am-dates option').count(),11);
  for(const day of ['2026-12-26','2026-12-27','2026-12-28','2026-12-29','2026-12-30','2026-12-31','2027-01-01']){
   await el('.am-dates').selectOption(day);
   assert.equal(await el('.art-moment time').getAttribute('datetime'),day);
   assert.match(await el('.am-tag').textContent(),/^On this day in/);
   await el('.am-image img').first().evaluate(img=>img.decode());
   assert.ok(await el('.art-moment').evaluate(e=>e.scrollWidth<=e.clientWidth+1));
  }
  await el('.am-dates').selectOption('2026-12-27');
  await click('.am-next');await click('.am-enter');await ready();await fits();
  assert.match(await el('#lm-title').textContent(),/Syme/);
  await click('#lm-close');
  assert.equal(await el('#journal').inputValue(),'Current date only.');
  assert.equal(await el('#journal').getAttribute('data-day'),'2027-01-02');
  await page.goto('about:blank');
  await page.clock.setFixedTime(new Date('2026-12-24T20:00:00Z'));
  await page.goto(url+'#today');await el('#journal').fill('A private thought.');
  await click('.am-jump');await click('.am-next');await click('.am-enter');await ready();await fits();
  await page.keyboard.press('Escape');await el('#lm-view').waitFor({state:'detached'});
  assert.ok(await el('.am-enter').evaluate(b=>b===document.activeElement));
  await click('.lm-feature');await ready();
  if(width===320)assert.ok(await el('#lm-play').isHidden());
  else{
   await page.waitForFunction(()=>document.querySelector('#lm-view')?.dataset.playing==='true');
   await click('#lm-play');
   assert.equal(await el('#lm-view').getAttribute('data-playing'),'false');
  }
  const stageHeight=await el('.lm-stage').evaluate(s=>s.clientHeight);
  await page.keyboard.press('ArrowRight');
  assert.equal(await el('.lm-stage').evaluate(s=>s.clientHeight),stageHeight);
  assert.match(await el('#lm-heading').textContent(),/bend/);
  await click('#lm-fit');
  const image=el('.lm-stage img');
  assert.ok(await image.evaluate(i=>{
   const r=i.getBoundingClientRect(),s=i.parentElement.getBoundingClientRect();
   return r.width<=s.width+1&&r.height<=s.height+1;
  }));
  if(width===1366){
   const stage=el('.lm-stage'),box=await stage.boundingBox();
   const x=box.x+box.width/2,y=box.y+box.height/2;
   await stage.dispatchEvent('wheel',{deltaY:-74,clientX:x,clientY:y});
   const top=async()=>(await image.boundingBox()).y;
   const before=await top();
   await page.mouse.move(x,y);await page.mouse.down();
   await page.mouse.move(x+30,y,{steps:5});await page.mouse.up();
   assert.ok(Math.abs(await top()-before)<.5,'dragging sideways near Fit must preserve vertical position');
   await click('#lm-fit');
  }
  await click('#lm-in');await page.keyboard.press('=');
  assert.ok(await image.evaluate(i=>i.getBoundingClientRect().height>i.parentElement.clientHeight));
  await click('#lm-reflect');assert.equal(await el('#lm-note').inputValue(),'A private thought.');
  await el('#lm-note').fill('A private thought. Keep this here.');
  assert.doesNotMatch(await el('#lm-direction').inputValue(),/private thought/);
  await el('#lm-direction').fill('One dark cypress.');await click('#lm-send');
  await el('#prompt').waitFor();
  assert.equal(await el('#prompt').inputValue(),'One dark cypress.');
  await click('nav [href="#today"]');assert.equal(await el('#journal').inputValue(),'A private thought. Keep this here.');
  await click('nav [href="#folio"]');await click('.lm-demo');await ready();
  await click('#lm-close');await el('#lm-view').waitFor({state:'detached'});
  await el('#import').setInputFiles(fileURLToPath(new URL('../innerworlds-web/art/study-4.webp',import.meta.url)));
  await click('[data-act="keep"]');await el('#name').fill('Test <study>');await click('[data-act="saved"]');
  await el('dialog[open]').waitFor({state:'hidden'});
  await click('nav [href="#folio"]');await el('.lm-folio').waitFor();
  const src=await el('.iw-collection .card img').getAttribute('src');
  await click('.lm-folio');await ready();await fits();
  assert.equal(await image.getAttribute('src'),src);
  assert.equal(await el('#lm-title').textContent(),'Test <study>');
  await click('#lm-next');await click('#lm-next');
  await el('#lm-next').focus();await page.keyboard.press('Enter');
  assert.equal(await el('.lm-timeline [aria-pressed="true"]').evaluate(b=>b===document.activeElement),true);
  await click('#lm-fit');await click('#lm-close');
  assert.equal(await el('.iw-collection .card img').getAttribute('src'),src);
  assert.equal(await el('.iw-collection .card').count(),1);
  // Returning from a personal walk must preserve the current edit and support Undo.
  await click('nav [href="#studio"]');await el('#prompt').fill('Keep the original light.');
  await click('nav [href="#folio"]');await click('.lm-folio');await ready();
  await click('#lm-reflect');await el('#lm-direction').fill('One green edge.');await click('#lm-send');
  assert.match(await el('#prompt').inputValue(),/Keep the original light\.[\s\S]*One green edge\./);
  await click('[data-act="undoPrompt"]');
  assert.equal(await el('#prompt').inputValue(),'Keep the original light.');
  await click('nav [href="#folio"]');assert.equal(await el('.iw-collection .card img').getAttribute('src'),src);
  await page.goto(url+'#masterpieces');await ready();
  await page.clock.setFixedTime(new Date('2026-12-25T20:00:00Z'));
  await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
  await click('#lm-reflect');assert.equal(await el('#lm-note').inputValue(),'A private thought. Keep this here.');
  await click('#lm-close');
  assert.equal(await el('#journal').getAttribute('data-day'),'2026-12-25');
  assert.equal(await el('#journal').inputValue(),'');
  await click('.lm-feature');await ready();
  await page.evaluate(()=>location.hash='folio');await el('#lm-view').waitFor({state:'detached'});
  await page.goto('about:blank');
  await page.route('**/moments/road.jpg',r=>r.abort());
  await page.goto(url+'#masterpieces');
  await el('#lm-error').waitFor();await click('#lm-close');
  // A pending job re-renders Today when it completes. Simulate the boundary locally.
  if(width===1366){
   await click('nav [href="#studio"]');await el('#prompt').fill('Move the light.');
   let finish;
   await page.route('**/api/paint',r=>{finish=()=>r.fulfill({status:503,body:''})});
   const request=page.waitForRequest('**/api/paint');
   await click('[data-act="make"]');await request;
   await click('nav [href="#today"]');await click('.lm-feature');
   assert.equal(await el('#lm-view').count(),0);
   await finish();
  }
  assert.deepEqual(errors,[]);assert.deepEqual(calls,[]);
  console.log('Living Masterpieces '+width+'px: Today, private journal, draft, Folio, missing file, close and zero external calls passed');
 }finally{await page.close()}
}

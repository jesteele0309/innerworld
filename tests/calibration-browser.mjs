import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';

export async function checkCalibration(browser,port,width){
 const page=await browser.newPage({viewport:{width,height:860},hasTouch:width===390});
 page.setDefaultTimeout(8000);
 const url='http://127.0.0.1:'+port+'/#calibration',errors=[],calls=[];
 const el=s=>page.locator(s),click=s=>el(s).click();
 const file=i=>fileURLToPath(new URL('../innerworlds-web/art/study-'+i+'.webp',import.meta.url));
 const fit=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'calibration overflow');
 page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 await page.route('**/api/**',route=>{calls.push(route.request().url());return route.abort()});
 try{
  await page.goto(url);await el('#cq-map').waitFor();await fit();
  await el('#cq-import').setInputFiles([file(0),file(11)]);
  await el('#cq-art option:checked').filter({hasText:'Private file'}).waitFor({state:'attached'});
  await click('[data-copy="0"]');
  assert.ok((await el('#cq-own0').inputValue()).length>5);
  await el('[data-cq-role="1"]').selectOption('form');
  await el('[data-cq-role="2"]').selectOption('own');
  await el('#cq-own2').fill('One amber rim');
  await el('[data-mark="2"]').selectOption('revise');
  await el('[data-mark="3"]').selectOption('skip');
  await el('#cq-result').selectOption('reject');
  assert.doesNotMatch(await el('#cq-text').textContent(),/Values/);
  await click('#cq-apply');
  await el('#prompt').waitFor();
  assert.equal(await el('#prompt').inputValue(),'');assert.match(await el('#prompt').getAttribute('placeholder'),/One amber rim/);
  await click('.ws [data-act=brief]');assert.match(await el('#brief').inputValue(),/One amber rim/);
  await page.keyboard.press('Escape');
  await click('nav a[href="#home"]');await el('#ih-input').waitFor();
  assert.equal(await el('#ih-input').inputValue(),'');
  assert.match(await el('#ih-input').getAttribute('placeholder'),/One amber rim/);await fit();
  await click('nav a[href="#studio"]');await click('.cp-anchor .adr-open');
  await el('[data-lens=palette]').waitFor();await fit();
  await page.reload();await click('.adr a[href="#calibration"]');
  await el('#cq-map').waitFor();assert.equal(await el('#cq-art option').count(),2);
  assert.match(await el('#cq-total').textContent(),/1 saved/);await fit();
  await el('#cq-name').fill('Material study');await click('#cq-save');
  await el('#cq-status').filter({hasText:'Changes saved'}).waitFor();
  assert.match(await el('#cq-total').textContent(),/1 saved/);
  assert.equal(await el('#cq-history option').count(),3);
  await click('#cq-delete');await el('#cq-status').filter({hasText:'Revision forgotten'}).waitFor();
  await page.reload();await el('#cq-map').waitFor();
  assert.equal(await el('#cq-history option').count(),2);
  await click('#cq-pause');await el('#cq-pause').waitFor({state:'detached'});
  await click('.cq a[href="#studio"]');await el('#prompt').waitFor();
  assert.doesNotMatch(await el('#prompt').getAttribute('placeholder'),/One amber rim/);
  assert.deepEqual(errors,[]);assert.deepEqual(calls,[]);
  console.log('Calibration passed at '+width+' · private comparison, revision, rejection, ghost, deletion and pause');
 }finally{await page.close()}
}

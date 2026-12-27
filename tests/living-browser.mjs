import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';

export async function checkLiving(browser,port,width){
 const page=await browser.newPage({viewport:{width,height:888},hasTouch:width===390});
 const calls=[],errors=[],url='http://127.0.0.1:'+port+'/#canvas';
 const el=s=>page.locator(s),click=s=>el(s).click(),tab=key=>click('[data-tab="'+key+'"]');
 const ready=()=>el('#lc-meta').filter({hasText:/Original pixels|Local preview/}).waitFor();
 const fit=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Living Canvas overflow at '+width);
 const file=n=>fileURLToPath(new URL('../innerworlds-web/art/study-'+n+'.webp',import.meta.url));
 page.setDefaultTimeout(9500);
 page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
 await page.route('**/api/**',r=>{calls.push(r.request().url());return r.abort()});
 try{
  await page.goto(url);await ready();await fit();
  await click('#lc-in');assert.equal(await el('#lc-fit').innerText(),'150%');await click('#lc-fit');
  await click('#lc-focus');assert.ok(await el('.lc-panel').isHidden());await click('#lc-focus');
  assert.equal(await el('#lc-words').inputValue(),'');await click('#lc-next');await click('#lc-use');
  assert.ok(await el('#lc-words').inputValue());await el('#lc-open').setInputFiles(file(0));
  await el('[data-branch="0"]').waitFor();await ready();
  await el('#lc-words').fill('Change the gaze');await el('#lc-keep').fill('Keep the gaze');
  assert.match(await el('#lc-check').textContent(),/gaze/);await el('#lc-words').fill('Increase brush grain');
  await tab('protect');await click('#adr-add');await fit();await tab('direct');
  assert.ok(await el('#lc-frame').isDisabled());
  await click('[data-preset="1"]');await click('#lc-branch');await el('[data-branch="1"]').waitFor();
  await ready();
  const result=await page.evaluate(async()=>{
   const thumbs=[...document.querySelectorAll('.lc-track img')];
   const read=async im=>{await im.decode();const c=document.createElement('canvas');
    const w=c.width=im.naturalWidth,h=c.height=im.naturalHeight;
    const g=c.getContext('2d');g.drawImage(im,0,0);
    return {pixels:g.getImageData(0,0,w,h).data,w,h}};
   const [a,b]=await Promise.all(thumbs.map(read));let leaked=0,changed=0;
   for(let y=0;y<a.h;y++)for(let x=0;x<a.w;x++){
    const i=(y*a.w+x)*4;
    if([0,1,2,3].some(k=>a.pixels[i+k]!==b.pixels[i+k])){
     changed++;if(x>=a.w*.35&&x<a.w*.65&&y>=a.h*.35&&y<a.h*.65)leaked++;
    }
   }
   return {leaked,changed};
  });
  assert.ok(result.changed>500);assert.equal(result.leaked,0);
  await click('#lc-compare');await el('#lc-peer').selectOption('0');await fit();await click('#lc-compare');
  await click('[data-branch="0"]');await el('[data-branch="0"][aria-pressed=true]').waitFor();
  await click('[data-preset="2"]');await click('#lc-branch');await el('[data-branch="2"]').waitFor();
  assert.match(await el('[data-branch="2"]').innerText(),/V3 ← V1/);
  await tab('mix');await el('#lc-add').setInputFiles([file(10),file(11)]);
  await el('[data-ref="1"]').waitFor({state:'attached'});await tab('mix');await fit();
  await el('#lc-left').selectOption('abstract');
  await tab('review');
  assert.equal(await el('.lc').getAttribute('data-editing'),'true');
  await tab('mix');await click('#lc-discard');await el('#lc-discard').waitFor({state:'hidden'});
  await page.waitForFunction(()=>document.querySelector('.lc').dataset.editing==='false');
  assert.equal(await el('#lc-left').inputValue(),'horse');
  await el('#lc-left').selectOption('couture');await el('#lc-right').selectOption('inner');
  await el('[data-ref="0"]').selectOption('palette');
  await el('[data-lens-choice="2"]').selectOption('r1');await el('[data-own="2"]').waitFor();
  await el('[data-own="2"]').fill('A rim of copper');
  await el('#lc-recipe-name').fill('Canvas test');await click('#lc-apply');
  await el('#lc-prompt').filter({hasText:'A rim of copper'}).waitFor({state:'attached'});
  assert.match(await el('#lc-prompt').textContent(),/Fragments & Form.*Inner Landscapes/);
  await tab('review');await el('#lc-scope').selectOption('project');await el('#lc-cue').selectOption('light');
  await click('#lc-remember');await el('#lc-status').filter({hasText:'Preference updated'}).waitFor();
  for(let i=0;i<5;i++)await el('[data-score="'+i+'"]').selectOption('5');
  assert.match(await el('#lc-rating').innerText(),/Needs review/);
  for(const key of ['protected','privacy','history'])await el('[data-check="'+key+'"]').check();
  await click('#lc-record');await el('#lc-status').filter({hasText:'approved'}).waitFor();
  await click('#lc-save');await el('#lc-title').fill('Copper');await el('#lc-group').fill('Studies');
  await click('#lc-store');await el('#lc-status').filter({hasText:'Saved privately'}).waitFor();
  await el('#lc-approved').check();assert.equal(await el('.lc-entry').count(),1);
  await click('#lc-folio-panel details summary');await el('#lc-filter-name').fill('My selections');
  await click('#lc-pin');await el('#lc-status').filter({hasText:'Search saved'}).waitFor();await fit();
  await page.reload();await ready();await tab('folio');await el('#lc-filters').selectOption('0');
  assert.equal(await el('.lc-entry').count(),1);assert.match(await el('.lc-entry').innerText(),/Copper/);
  await el('[data-sheet="0"]').check();
  const [download]=await Promise.all([page.waitForEvent('download'),click('#lc-sheet')]);
  assert.equal(download.suggestedFilename(),'Artwork-review.jpg');
  await tab('direct');await click('#lc-handoff');await el('#prompt').waitFor();
  assert.equal(await el('#prompt').inputValue(),'Increase brush grain');
  await click('.ws [data-act=brief]');assert.match(await el('#brief').inputValue(),/A rim of copper/);
  assert.deepEqual(errors,[]);assert.deepEqual(calls,[]);
  console.log('Living Canvas passed at '+width+' · '+result.changed+' edited pixels, zero leaks, zero API calls');
 }finally{await page.close()}
}

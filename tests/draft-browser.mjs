import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';

export async function checkDrafts(browser,port,width){
 const page=await browser.newPage({viewport:{width,height:860},deviceScaleFactor:width<700?.86:.64,hasTouch:width<700,reducedMotion:'reduce'});
 const calls=[],errors=[],base='http://127.0.0.1:'+port;
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 await page.route('**/*',route=>{
  const u=new URL(route.request().url());
  if(u.origin===base&&!u.pathname.startsWith('/api/'))return route.continue();
  calls.push(u.pathname);return route.abort();
 });
 page.setDefaultTimeout(10000);
 const el=s=>page.locator(s),click=s=>el(s).click(),tab=k=>click('[data-tab="'+k+'"]');
 const fit=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Draft overflow at '+width);
 const ready=()=>el('#gd-start:enabled').waitFor();
 const image=()=>el('#lc-art').evaluate(c=>c.toDataURL());
 try{
  await page.goto(base+'/#canvas');await ready();
  await el('#lc-open').setInputFiles(fileURLToPath(new URL('../innerworlds-web/art/study-0.webp',import.meta.url)));
  await el('[data-branch="0"]').waitFor();await ready();
  await el('#lc-keep').fill('Keep the gaze');await el('#lc-words').fill('Change the gaze');
  await click('#gd-start');assert.ok(await el('#gd-panel').isHidden());
  await el('#lc-words').fill('Cool linen, light from the left');
  await tab('protect');await click('#adr-add');await tab('direct');
  await click('#gd-start');await el('[data-draft="0"]').waitFor();await fit();
  const a=await image();await click('[data-draft="1"]');assert.ok(a!==await image());
  await click('.gd-blend summary');
  for(const i of [0,1,2])await el('[data-part="'+i+'"]').selectOption('3');
  assert.ok(await el('#gd-review').isDisabled());
  await el('[data-part="1"]').selectOption('1');
  await el('[data-part="0"]').selectOption('0');await el('[data-part="2"]').selectOption('2');
  await el('#gd-number').fill('81');await el('#gd-number').press('Tab');
  assert.match(await el('#gd-note').textContent(),/A · B · C/);
  const first=await image();await click('#gd-resample');assert.ok(first!==await image());
  await click('.gd-blend summary');await fit();
  await click('#gd-review');assert.ok(await el('#gd-finish').isDisabled());
  await el('#gd-confirm').check();await click('[data-draft="2"]');
  assert.ok(await el('#gd-check').isHidden());
  await click('#gd-review');assert.ok(await el('#gd-finish').isDisabled());
  await click('#gd-compare');assert.ok(await el('#lc-old').isVisible());await click('#gd-compare');
  const approved=await image();
  await el('#gd-confirm').check();await click('#gd-finish');
  await el('[data-branch="1"][aria-pressed=true]').waitFor();
  assert.equal(await el('[data-branch="1"] img').getAttribute('src')===approved,true);
  const [download]=await Promise.all([page.waitForEvent('download'),click('.lc-head [data-act="download"]')]);
  assert.equal(download.suggestedFilename(),'innerworld.png');
  await page.reload();await ready();await fit();
  assert.match(await el('.lc-head small').innerText(),/final/i);
  await el('.lc-head [data-act="download"]').waitFor();
  const diff=await page.evaluate(async()=>{
   const read=async img=>{
    await img.decode();
    const c=document.createElement('canvas'),g=c.getContext('2d');
    const w=c.width=img.naturalWidth,h=c.height=img.naturalHeight;
    g.drawImage(img,0,0);return {w,h,p:g.getImageData(0,0,w,h).data};
   };
   const [a,b]=await Promise.all([...document.querySelectorAll('[data-branch] img')].map(read));
   if(a.w!==b.w||a.h!==b.h)throw Error('Frame changed');
   let leaks=0,changed=0;
   for(let y=0;y<a.h;y++)for(let x=0;x<a.w;x++){
    const k=(y*a.w+x)*4;
    if(a.p[k]===b.p[k]&&a.p[k+1]===b.p[k+1]&&a.p[k+2]===b.p[k+2]&&a.p[k+3]===b.p[k+3])continue;
    changed++;
    if(x>=Math.floor(a.w*.35)&&x<Math.ceil(a.w*.65)&&y>=Math.floor(a.h*.35)&&y<Math.ceil(a.h*.65))leaks++;
   }
   return {leaks,changed};
  });
  assert.equal(diff.leaks,0);assert.ok(diff.changed>500);
  assert.match(await el('[data-branch="1"]').innerText(),/V2 ← V1/);
  assert.equal(await el('#lc-keep').inputValue(),'Keep the gaze');
  assert.ok(await el('#lc-frame').isDisabled());
  await click('[data-branch="0"]');await el('[data-branch="0"][aria-pressed=true]').waitFor();
  await click('#gd-start');await click('#gd-review');await click('#gd-back');
  await el('#lc-words').fill('Warm silk');await click('#gd-start');await el('[data-draft="0"]').waitFor();
  assert.ok(await el('#gd-check').isHidden());
  assert.deepEqual(calls,[]);assert.deepEqual(errors,[]);
  console.log('Drafts passed at '+width+' · '+diff.changed+' changed pixels, no protected changes, exact reviewed PNG, no API calls');
 }finally{await page.close()}
}

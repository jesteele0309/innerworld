import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';

const file=n=>fileURLToPath(new URL('../innerworlds-web/art/study-'+n+'.webp',import.meta.url));
export async function checkDirector(browser,port,width){
 const page=await browser.newPage({viewport:{width,height:860},hasTouch:width===390});
 const base='http://127.0.0.1:'+port+'/',calls=[],errors=[];
 const el=s=>page.locator(s),click=s=>el(s).click();
 const fit=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'director overflow at '+width);
 page.setDefaultTimeout(9000);
 page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
 const review={strength:'Clear shape',risk:'Busy edge',revision:'Simplify the distant edge.',interpretation:'Quiet energy',
  rows:Object.fromEntries(['composition','palette','light','values','edges','texture'].map(k=>[k,['Look at '+k,'Use '+k]]))};
 await page.route('**/api/**',async route=>{
  const request=route.request().postDataJSON();calls.push(request);
  return route.fulfill({json:request.action==='analyze'?review:{image:'art/study-4.webp',model:'test'}});
 });
 const open=async()=>{await click('.cp-anchor .adr-open');await el('[data-lens=palette]').waitFor();await fit()};
 const pixels=async inside=>page.evaluate(async inside=>{
  const versions=[...document.querySelectorAll('.thumbs [data-act^="version:"] img')];
  const read=async img=>{
   await img.decode();const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;
   const g=c.getContext('2d');g.drawImage(img,0,0);
   return {w:c.width,h:c.height,p:g.getImageData(0,0,c.width,c.height).data};
  };
  const a=await read(versions.at(-2)),b=await read(versions.at(-1));
  let changed=0,leaked=0;
  for(let y=0;y<a.h;y++)for(let x=0;x<a.w;x++){
   const i=(y*a.w+x)*4;
   if(a.p[i]===b.p[i]&&a.p[i+1]===b.p[i+1]&&a.p[i+2]===b.p[i+2]&&a.p[i+3]===b.p[i+3])continue;
   changed++;
   const central=x>=a.w*.35&&x<a.w*.65&&y>=a.h*.35&&y<a.h*.65;
   if(inside?!central:central)leaked++;
  }
  return {changed,leaked,sameSize:a.w===b.w&&a.h===b.h};
 },inside);
 try{
  await page.goto(base+'#director');await el('[data-lens=light]').waitFor();await fit();
  assert.equal(await el('#adr-words').inputValue(),'');
  await click('#adr-use');assert.match(await el('#adr-words').inputValue(),/Ivory horse/);
  await page.goto(base+'#studio');
  await el('#prompt').fill('An ivory horse');
  await el('#upload').setInputFiles([file(0),file(10)]);
  await el('dialog[open] .adr-open').click();await el('[data-lens=composition]').waitFor();
  await click('[data-lens=composition]');await click('[data-source-index="1"]');await click('[data-lens=palette]');
  assert.equal(await el('.adr-choice').count(),2);
  await el('#adr-palette').fill('Use small copper accents.');
  await el('#adr-keep').fill('Keep the gaze');
  assert.match(await el('#adr-prompt').textContent(),/Reference 1.*\n.*Reference 2.*copper/);
  await click('#adr-apply');await el('#prompt').waitFor();await click('.ws [data-act=brief]');
  assert.match(await el('#brief').inputValue(),/copper accents/);await page.keyboard.press('Escape');
  await click('[data-act=undoPrompt]');await click('.ws [data-act=brief]');
  assert.doesNotMatch(await el('#brief').inputValue(),/copper accents|Keep the gaze/);await page.keyboard.press('Escape');
  await el('#import').setInputFiles(file(0));await el('.stage img').waitFor();
  await open();await click('#adr-add');
  // Temporary visual review of the isolated sample canvas.
  await page.evaluate(()=>scrollTo(0,0));
  const shot=(await page.screenshot({type:'jpeg',quality:62})).toString('base64');
  for(const chunk of shot.match(/.{1,6500}/g))console.log('empty-layout-'+width+' '+chunk);
  await click('#adr-local summary');await el('#adr-finish').selectOption('ink');
  await click('#adr-preview');await el('#adr-version').waitFor();await fit();
  await click('#adr-version');await el('.adr-confirm').waitFor();
  const first=await pixels(false);
  assert.ok(first.changed>500&&first.sameSize);assert.equal(first.leaked,0);assert.deepEqual(calls,[]);
  await open();await el('#adr-compare').filter({hasText:/percentage points/}).waitFor();
  await el('#adr-mode').selectOption('inside');
  await el('#adr-keep').fill('Preserve the eye');
  await click('#adr-ai summary');await el('#adr-aim').fill('More movement');
  await el('#adr-second').selectOption('1');await click('#adr-request');
  await el('#adr-origin').filter({hasText:'AI reading'}).waitFor();
  assert.equal(calls[0].purpose,'director');assert.equal(calls[0].refs.length,2);
  assert.equal(calls[0].protect,'Preserve the eye');
  assert.deepEqual(Object.keys(calls[0]).sort(),['action','aim','consent','imageConsent','protect','purpose','refs']);
  await click('[data-lens=edges]');await click('#adr-revise');await click('#adr-apply');
  assert.equal(await el('#prompt').inputValue(),review.revision);
  await click('[data-act=make]');await el('[data-act^="version:"]').nth(2).waitFor();
  assert.equal(calls[1].action,'edit');assert.equal(calls[1].area.mode,'inside');
  assert.match(calls[1].direction,/Use edges/);
  const second=await pixels(true);
  assert.ok(second.changed>500&&second.sameSize);assert.equal(second.leaked,0);
  await page.reload();await open();assert.equal(await el('#adr-mode').inputValue(),'inside');
  await click('#adr-delete');await click('#adr-apply');await el('#prompt').waitFor();
  await click('[data-act=undoPrompt]');await open();assert.equal(await el('#adr-mode').inputValue(),'inside');
  assert.equal(calls.length,2);assert.deepEqual(errors,[]);
  console.log('Art Director passed at '+width+' · '+(first.changed+second.changed)+' changed pixels, zero protected pixels changed');
 }finally{await page.close()}
}

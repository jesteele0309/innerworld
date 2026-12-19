import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';

export async function checkHome(browser,port,width){
 const page=await browser.newPage({viewport:{width,height:860},hasTouch:width<700});
 const errors=[],calls=[],base='http://127.0.0.1:'+port+'/';
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 page.setDefaultTimeout(8500);
 const el=s=>page.locator(s),click=s=>el(s).click();
 const fit=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Home overflow at '+width);
 const home=async()=>{await click('nav a[href="#home"]');await el('#ih-input').waitFor()};
 const close=async()=>{await click('#cp-close');await el('.cp-dialog').waitFor({state:'detached'})};
 await page.route('**/api/**',route=>{
  calls.push(route.request().postDataJSON());
  return route.fulfill({json:route.request().url().endsWith('/rewrites')?
   {ideas:['Frame the gesture','Crop the shadows','Mirror a contour']}:
   {quality:'Soft edges',observation:'Ink bleeds into the paper.',exercise:'Try dry and wet paper.',draft:'Feather one edge.'}});
 });
 try{
  await page.goto(base);await el('#ih-palette').waitFor();await fit();
  const field=el('#ih-input'),idea=()=>field.getAttribute('placeholder');
  assert.equal(await field.inputValue(),'');
  assert.ok((await idea()).length>20);assert.ok(await el('#ih-apply').isHidden());
  const ideas=new Set();
  for(let i=0;i<3;i++){await click('[data-ih-mode="'+i+'"]');ideas.add(await idea())}
  assert.equal(ideas.size,3);
  await click('#ih-next');assert.ok(!ideas.has(await idea()));
  const chosen=await idea();await click('#ih-use');assert.equal(await field.inputValue(),chosen);
  await field.fill('A copper feather');await click('[data-ih-mode="0"]');
  assert.equal(await field.inputValue(),'A copper feather');
  await click('nav a[href="#today"]');await el('#journal').fill('PRIVATE diary');
  await home();assert.equal(await field.inputValue(),'A copper feather');
  await click('#ih-apply');await el('#prompt').waitFor();
  assert.equal(await el('#prompt').inputValue(),'A copper feather');
  await home();assert.equal(await field.inputValue(),'');
  await field.fill('Frayed linen');await click('#ih-apply');
  assert.equal(await el('#prompt').inputValue(),'A copper feather\nFrayed linen');
  await click('[data-act=undoPrompt]');assert.equal(await el('#prompt').inputValue(),'A copper feather');
  await home();await click('#ih-palette');assert.match(await field.inputValue(),/#[a-f0-9]{6}/i);
  await click('#ih-clear');assert.equal(await field.inputValue(),'');
  await click('.ih-tools');await el('.iw-directory input').fill('blind');
  assert.equal(await el('.iw-directory a:visible').count(),1);
  await el('.iw-directory input').press('Enter');await el('#vl-demo').waitFor();await fit();
  await click('#canvas-context a');assert.equal(await el('#prompt').inputValue(),'A copper feather');
  assert.deepEqual(calls,[]);
  await home();await click('#ih-ai summary');await click('#ih-request');
  await el('#ih-status').filter({hasText:'Three suggestions'}).waitFor();
  assert.equal(await field.inputValue(),'');assert.equal(await idea(),'Frame the gesture');
  await click('#ih-next');assert.equal(await idea(),'Crop the shadows');assert.equal(calls.length,1);
  await click('[data-act="companion:idea"]');
  assert.match(await el('#cp-question').getAttribute('placeholder'),/Crop the shadows/);
  assert.equal(await el('#cp-question').inputValue(),'');await close();
  assert.equal(await idea(),'Crop the shadows');assert.equal(calls.length,1);
  await click('nav a[href="#today"]');await el('#journal').waitFor();await click('.cp-open');
  assert.equal(await el('[data-goal=technique]').getAttribute('aria-pressed'),'true');
  await el('#cp-pin').check();await el('#cp-question').fill('How should I work with ink?');await click('#cp-send');
  await el('#cp-result').waitFor();await el('#cp-question').fill('Where can I try this?');await close();
  await home();await click('.cp-open');
  assert.equal(await el('#cp-turns details').count(),1);assert.ok(!await el('#cp-follow').isChecked());
  assert.equal(await el('#cp-question').inputValue(),'Where can I try this?');
  await click('#cp-send');await el('#cp-turns details').nth(1).waitFor();
  assert.ok(!calls.at(-1).last);assert.doesNotMatch(JSON.stringify(calls),/PRIVATE diary/);
  await close();await page.reload();await el('#ih-resume').waitFor();await click('.cp-open');
  assert.equal(await el('#cp-turns details').count(),0);await close();
  await click('#ih-resume');assert.equal(await el('#prompt').inputValue(),'A copper feather');
  await el('#import').setInputFiles(fileURLToPath(new URL('../innerworlds-web/art/study-0.webp',import.meta.url)));
  await el('.ws .stage img').first().waitFor();await home();await fit();
  await el('#ih-input').fill('Crop closer');await click('#ih-apply');
  assert.equal(await el('#prompt').inputValue(),'Crop closer');
  await home();await click('.iw-home [data-act=keep]');await el('#name').fill('Copper & paper');await click('[data-act=saved]');
  await el('.ih-plate h2').filter({hasText:'Copper & paper'}).waitFor();
  assert.deepEqual(errors,[]);assert.equal(calls.length,3);
  console.log('Creative home, Companion continuity, Studio handoff and Folio save passed at '+width);
 }finally{await page.close()}
}

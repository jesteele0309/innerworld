import assert from 'node:assert/strict';

export async function checkDesign(browser,port,width){
 const page=await browser.newPage({viewport:{width,height:830},hasTouch:width<700,reducedMotion:'reduce'});
 const errors=[],paid=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 page.setDefaultTimeout(6500);
 await page.route('**/api/**',route=>{
  if(/\/(paint|rewrites|train|companion)/.test(route.request().url()))paid.push(route.request().url());
  return route.abort();
 });
 const el=s=>page.locator(s),click=s=>el(s).click();
 const fit=async label=>{
  await page.evaluate(()=>document.fonts.ready);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),label+' overflow at '+width);
  assert.equal(await el('header nav a[aria-current]').count(),1);
 };
 const go=async (id,target)=>{
  await click('nav a[href="#'+id+'"]');
  await el(target).waitFor();await fit(id);
 };
 try{
  await page.goto('http://127.0.0.1:'+port+'/#home');
  await el('#ih-palette').waitFor();await fit('Home');
  assert.equal(await el('header nav a:visible').count(),5);
  if(width<700){
   const plateTop=()=>el('#ih-image').evaluate(img=>Math.round(img.getBoundingClientRect().top+scrollY));
   const before=await plateTop(),input=el('#ih-input');
   await input.fill('A local study');
   assert.equal(await plateTop(),before,'typing must not shift the artwork');
   await input.fill('');
   const start=el('#ih-visual');
   await start.evaluate(a=>a.scrollIntoView({block:'center'}));
   const action=await start.boundingBox(),nav=await el('header nav').boundingBox();
   assert.ok(action.y>=0&&action.y+action.height<=nav.y,'Start with images clears mobile navigation');
  }
  const open=el('.iw-enlarge');
  await open.press('Enter');await el('.iw-viewer[open] img').waitFor();
  assert.equal(await el('.iw-viewer img').getAttribute('src'),await el('#ih-image').evaluate(i=>i.src));
  const pane=el('.iw-window'), img=el('.iw-viewer img');
  await img.evaluate(i=>i.decode());
  const fits=()=>pane.evaluate(p=>p.scrollWidth<=p.clientWidth+1&&p.scrollHeight<=p.clientHeight+1);
  assert.ok(await fits());
  for(const zoom of [2,3]){
   await click('[data-scale="'+zoom+'"]');
   assert.ok(await pane.evaluate(p=>p===document.activeElement));
   assert.ok(!(await fits()));
   assert.equal(await img.getAttribute('src'),await el('#ih-image').evaluate(i=>i.src));
   await fit('Viewer');
  }
  await click('[data-scale="1"]');assert.ok(await fits());
  await page.keyboard.press('Escape');
  assert.ok(await open.evaluate(b=>b.matches(':focus')));
  await page.keyboard.press('/');await el('.iw-directory input').waitFor();
  await click('[data-category="Develop"]');await el('.iw-directory [href="#train"]').waitFor();
  assert.ok(await el('.iw-directory [href="#studio"]').isHidden());
  const search=el('.iw-directory input');
  await search.fill('xyzxyzxyz');assert.equal(await el('.iw-directory a:visible').count(),0);
  await search.fill('offline palette');await search.press('ArrowDown');
  assert.ok(await el('.iw-directory [href="#canvas"]').evaluate(b=>b.matches(':focus')));
  await page.keyboard.press('Escape');
  for(const term of ['journal','bookmarks']){
   await click('.ih-tools');await search.fill(term);await search.press('Enter');
   await el('.iw-switch [href="#'+term+'"][aria-current]').waitFor();
   await fit(term);
  }
  await go('studio','#prompt');
  if(width<700){
   await click('.iw-browse');
   assert.ok(await el('.ws-tab[aria-pressed=true]').evaluate(b=>b.matches(':focus')));
  }
  await go('today','#journal');
  const note='private ochre sketch';
  await el('#journal').fill(note);
  await go('folio','.iw-collection');
  assert.equal(await el('main').textContent().then(t=>t.includes(note)),false);
  await click('.iw-switch [href="#journal"]');await el('.iw-notes .card').waitFor();await fit('Journal');
  assert.ok((await el('.iw-notes').innerText()).includes(note));
  const filter=el('.iw-collection-bar input');
  await filter.fill('blue');assert.equal(await el('.iw-notes article:visible').count(),0);
  await filter.fill('SKETCH ochre');await click('.iw-notes .card');
  assert.equal(await el('dialog[open] .note').textContent(),note);
  await page.keyboard.press('Escape');await click('.iw-switch [href="#bookmarks"]');
  await el('.iw-switch [href="#bookmarks"][aria-current]').waitFor();await fit('Bookmarks');
  assert.equal(await el('.iw-notes').count(),0);
  await page.goBack();await el('.iw-notes').waitFor();
  await go('atlas','.dna-title');
  await click('.dna-title [href="#signature"]');await el('.signature').waitFor();await fit('Signature');
  assert.equal(await el('header nav [aria-current]').getAttribute('href'),'#atlas');
  await go('atlas','.dna-title');
  await click('#utilities [data-act=comfort]');
  await click('[data-quiet]');
  assert.ok(await el('.comfort-panel [name=simple]').isChecked());
  await click('[data-quiet]');
  assert.ok(!await el('.comfort-panel [name=simple]').isChecked());
  await click('[data-quiet]');await click('.comfort-panel [type=submit]');
  await el('.dna-title .iw-reveal').waitFor();
  assert.ok(await el('#dna-routes').isHidden());
  await click('.dna-title .iw-reveal');await el('#dna-routes').waitFor();
  await page.reload();await el('.dna-title .iw-reveal').waitFor();
  await go('studio','#prompt');
  assert.ok(await el('.ws-directory').isHidden());
  await click('#utilities [data-act=comfort]');await click('[data-defaults]');
  await click('.comfort-panel [type=submit]');await el('.ws-directory').waitFor();
  assert.deepEqual(errors,[]);assert.deepEqual(paid,[]);
  console.log('Design passed at '+width+'px including artwork, keyboard, search, journal isolation and history');
 }finally{await page.close()}
}

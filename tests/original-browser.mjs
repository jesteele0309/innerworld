import assert from 'node:assert/strict';

export async function checkOriginal(browser,port,width){
 const page=await browser.newPage({viewport:{width,height:884},reducedMotion:'reduce'});
 page.setDefaultTimeout(8000);
 const errors=[],jobs=[],crops=[],base='http://127.0.0.1:'+port;
 page.on('pageerror',e=>errors.push(e.message));
 let png;
 await page.route('**/*',route=>{
  const req=route.request(),url=new URL(req.url());
  if(url.origin===base&&!url.pathname.startsWith('/api/'))return route.continue();
  if(req.url()==='http://127.0.0.1:17861/api/local-original'){
   const headers={'access-control-allow-origin':base,'access-control-allow-headers':'content-type,x-iw-pair','access-control-allow-methods':'POST'};
   if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
   jobs.push([req.headers()['x-iw-pair'],req.postDataJSON()]);
   return route.fulfill({status:jobs.length===1?403:200,headers,contentType:'image/png',body:png});
  }
  if(req.url()==='http://127.0.0.1:17861/api/local-face'){
   const headers={'access-control-allow-origin':base,'access-control-allow-headers':'content-type,x-iw-pair','access-control-allow-methods':'POST'};
   if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
   crops.push([req.headers()['x-iw-pair'],req.headers()['content-type'],req.postDataBuffer().length]);
   return route.fulfill({status:crops.length===1?503:200,headers,contentType:'application/octet-stream',body:Buffer.alloc(512*512*3,188)});
  }
  errors.push(url.pathname);return route.abort();
 });
 const fit=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'From words overflow '+width);
 try{
  await page.goto(base+'/#studio');
  await page.locator('.cp-anchor a[href="#original"]').first().click();
  await page.waitForSelector('#og-make');await fit();
  png=Buffer.from(await page.evaluate(()=>{
   const c=document.createElement('canvas');c.width=384;c.height=512;
   c.getContext('2d').fillRect(0,0,384,512);return c.toDataURL().split(',')[1];
  }),'base64');
  await page.click('#og-sample');
  await page.fill('#og-key','test-only');
  await page.fill('#og-seed','4294967296');
  await page.click('#og-make');
  await page.getByText(/Choose a seed/).waitFor();
  assert.equal(jobs.length,0);
  await page.fill('#og-seed','99');
  const prompt=await page.inputValue('#og-prompt');
  await page.click('#og-make');
  await page.getByText(/Check the code in Terminal/).waitFor();
  assert.ok(await page.isHidden('#og-actions'));
  await page.click('#og-make');
  await page.waitForSelector('#og-open:enabled');
  assert.deepEqual(jobs,[1,2].map(()=>['test-only',{prompt,shape:'portrait',seed:99}]));
  assert.ok((await page.getAttribute('#og-actions a','href')).startsWith('data:image/png'));
  await fit();
  const basePNG=await page.getAttribute('#og-actions a','href');
  await page.click('#dt summary');
  await page.waitForFunction(()=>document.querySelector('#dt-before').width===77);
  await page.click('#dt-run');
  await page.getByText(/Check that both eyes/).waitFor();
  assert.equal(crops.length,0);
  await page.check('#dt-ready');
  await page.click('#dt-run');
  await page.getByText(/Preview unavailable/).waitFor();
  await page.click('#dt-run');
  await page.waitForSelector('#dt-accept:enabled');
  assert.deepEqual(crops,[1,2].map(()=>['test-only','application/octet-stream',786432]));
  await fit();
  assert.ok(await page.isHidden('#dt-save a'));
  await page.check('#dt-accept');
  assert.ok(await page.isVisible('#dt-save a'));
  assert.notEqual(await page.getAttribute('#dt-save a','href'),basePNG);
  assert.equal(await page.getAttribute('#og-actions a','href'),basePNG);
  await page.locator('#dt-mix').press('ArrowLeft');
  assert.ok(await page.isHidden('#dt-save a'));
  if(process.env.GITHUB_EVENT_NAME==='pull_request'&&width!==320){
   const shot=await page.locator('#dt').screenshot({type:'jpeg',quality:55});
   for(const part of shot.toString('base64').match(/.{1,4000}/g))console.log('iw-detail-'+width+' '+part);
  }
  await page.locator('#dt-x').press('ArrowRight');
  assert.ok(await page.isHidden('#dt-save'));
  assert.ok(!await page.isChecked('#dt-ready'));
  await page.click('#dt summary');
  await page.click('details.sf summary');
  const fixture={name:'test.png',mimeType:'image/png',buffer:png};
  const ref=await page.evaluate(()=>{
   const c=document.createElement('canvas');c.width=128;c.height=128;
   const g=c.getContext('2d');g.fillStyle='#dcbb86';g.fillRect(0,0,128,128);
   g.fillStyle='#a36653';g.fillRect(0,0,64,128);
   return c.toDataURL().split(',')[1];
  });
  await page.setInputFiles('#sf-file',{...fixture,name:'private.png',buffer:Buffer.from(ref,'base64')});
  await page.waitForSelector('#sf-apply');
  await page.fill('#sf-keep','the outer curve');
  await page.click('#sf-apply');
  assert.ok((await page.inputValue('#og-prompt')).includes('Keep the outer curve.'));
  await page.click('#sf-undo');assert.equal(await page.inputValue('#og-prompt'),prompt);
  await page.selectOption('#sf-mode','one');
  await page.locator('#sf-amount').press('End');
  assert.notEqual(await page.getAttribute('#og-actions a','href'),basePNG);
  await fit();
  await page.click('#sf-lock summary');await page.click('#adr-add');
  await fit();
  const protectedProof=await page.locator('#og-image').evaluate(async im=>{
   await im.decode();
   const c=document.createElement('canvas');c.width=384;c.height=512;
   const g=c.getContext('2d');g.drawImage(im,0,0);
   return [g.getImageData(192,256,1,1).data[0],g.getImageData(16,16,1,1).data[0]];
  });
  assert.equal(protectedProof[0],0);assert.ok(protectedProof[1]>0);
  await page.click('#sf-lock summary');
  await page.click('#sf-review');
  await page.waitForSelector('#vl-next');await fit();
  assert.equal(await page.locator('.vl .fal-key').count(),0);
  if(width===390){
   for(let i=0;i<10;i++){
    await page.locator('input[name=side0][value="5"]').check();
    await page.locator('input[name=side1][value="1"]').check();
    await page.click('#vl-next');
   }
   await page.click('[data-choice="A"]');
   assert.equal(await page.locator('.vl-panel tbody tr').count(),10);
   await page.click('#vl-return');
  }else await page.click('#vl-exit');
  await page.click('#sf-reset');
  assert.equal(await page.getAttribute('#og-actions a','href'),basePNG);
  await page.click('#sf-clear');
  assert.equal(await page.locator('#sf-ref').getAttribute('src'),null);
  assert.ok(await page.isHidden('#sf-mode'));
  assert.ok(await page.isHidden('#sf-amount'));
  assert.ok(await page.isVisible('#sf-lock summary'));
  assert.ok(await page.isVisible('#dt summary'));
  assert.equal(jobs.length,2);
  if(width===320){
   await page.setInputFiles('#sf-file',{...fixture,buffer:Buffer.from(ref,'base64')});
   await page.waitForSelector('#sf-apply');
   page.on('dialog',d=>d.accept());
   await page.setInputFiles('#sf-draft',fixture);
   await page.locator('#sf-note').filter({hasText:'Draft ready'}).waitFor();
   assert.ok(await page.isHidden('#og-repeat'));
   await page.check('#sf-clean');
   await page.click('#sf-clear');
   await page.setInputFiles('#sf-draft',fixture);
   await page.locator('#sf-note').filter({hasText:'Draft ready'}).waitFor();
   assert.ok(await page.isHidden('#sf-mode'));
   assert.ok(await page.isVisible('#dt summary'));
   assert.equal(jobs.length,2);
  }
  assert.deepEqual(errors,[]);
  await page.click('#og-open');
  await page.waitForSelector('#gd-start:enabled');
  await page.waitForSelector('[data-branch="0"]');
  assert.equal(page.url(),base+'/#canvas');
  assert.deepEqual(errors,[]);
 }finally{await page.close()}
}

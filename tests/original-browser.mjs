import assert from 'node:assert/strict';

export async function checkOriginal(browser,port,width){
 const page=await browser.newPage({viewport:{width,height:884},reducedMotion:'reduce'});
 page.setDefaultTimeout(8000);
 const errors=[],jobs=[],base='http://127.0.0.1:'+port;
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
  await page.fill('#og-seed','99');
  if(process.env.GITHUB_EVENT_NAME==='pull_request'&&width!==320){
   const jpg=await page.screenshot({type:'jpeg',quality:63,fullPage:true});
   for(const part of jpg.toString('base64').match(/.{1,4000}/g))console.log('iw151-'+width+' '+part);
  }
  const prompt=await page.inputValue('#og-prompt');
  await page.click('#og-make');
  await page.getByText(/Check the code in Terminal/).waitFor();
  assert.ok(await page.isHidden('#og-actions'));
  await page.click('#og-make');
  await page.waitForSelector('#og-open:enabled');
  assert.deepEqual(jobs,[1,2].map(()=>['test-only',{prompt,shape:'portrait',seed:99}]));
  assert.ok((await page.getAttribute('#og-actions a','href')).startsWith('data:image/png'));
  await fit();
  await page.click('#og-open');
  await page.waitForSelector('#gd-start:enabled');
  await page.waitForSelector('[data-branch="0"]');
  assert.equal(page.url(),base+'/#canvas');
  assert.deepEqual(errors,[]);
 }finally{await page.close()}
}

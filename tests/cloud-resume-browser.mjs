// Optional real-browser regression. Run with Playwright installed; no provider,
// Vercel account, Blob token, external network or user artwork is needed.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {cloudStore} from './cloud-store.js';
const {chromium}=createRequire(import.meta.url)('playwright');
const root=new URL('../innerworlds-web/',import.meta.url);
let cloud,uploads=[];
const server=createServer(async(req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname;
 try{
  if(path==='/'){res.writeHead(200,{'Content-Type':'text/html'}).end('<!doctype html><title>Local sync regression</title>');return}
  if(path==='/api/cloud'||path==='/api/sync'){
   const chunks=[];for await(const c of req)chunks.push(c);
   const body=Buffer.concat(chunks),input=JSON.parse(body.toString());
   if(input.action==='upload')uploads.push(input.part);
   const response=await cloud.send(path,{method:req.method,headers:req.headers,body});
   res.writeHead(response.status,Object.fromEntries(response.headers)).end(await response.text());return;
  }
  if(!/^\/[\w-]+\.js$/.test(path))throw Error('Not found');
  res.writeHead(200,{'Content-Type':'text/javascript'}).end(await readFile(new URL(path.slice(1),root)));
 }catch{res.writeHead(404).end()}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin='http://127.0.0.1:'+server.address().port;
cloud=cloudStore(origin);
const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox']});
try{
 const a=await browser.newContext(),page=await a.newPage();await page.goto(origin);
 const code=await page.evaluate(async()=>{
  const {newKey,credentials,snapshot}=await import('/account-data.js');
  const {exchange}=await import('/account.js');
  const code=newKey();await exchange(await credentials(code),'create',snapshot(),null);return code;
 });
 const data={s:{id:'piece',format:1,draft:'Studio sample',refs:[],versions:[]},boards:[],taste:[],projects:[],
  pins:Array.from({length:23},(_,i)=>'data:image/webp;base64,art'+i)};
 const first=await page.evaluate(async({code,data})=>{
  const {credentials}=await import('/account-data.js'),{plan,transfer}=await import('/cloud.js');
  let uploads=0;
  const interrupted=async(path,options)=>{
   const response=await fetch(path,options);
   if(JSON.parse(options.body).action==='upload'&&++uploads===10)throw Error('Simulated disconnect after upload');
   return response;
  };
  try{await transfer(await credentials(code),await plan(data),{etag:null},{send:interrupted});return 'unexpected success'}
  catch(e){return e.message}
 },{code,data});
 assert.equal(first,'Simulated disconnect after upload');assert.equal(uploads.length,10);
 // The browser reload destroys the module's memory. Real IndexedDB must recover.
 await page.reload();
 const saved=await page.evaluate(async({code,data})=>{
  const {credentials}=await import('/account-data.js'),{plan,transfer}=await import('/cloud.js');
  return (await transfer(await credentials(code),await plan(data),{etag:null})).state;
 },{code,data});
 assert.ok(saved.etag);assert.equal(uploads.length,24);assert.equal(new Set(uploads).size,24);
 const b=await browser.newContext(),other=await b.newPage();await other.goto(origin);
 const restored=await other.evaluate(async code=>{
  const {credentials}=await import('/account-data.js'),{plan,transfer}=await import('/cloud.js');
  const blank={s:{id:'piece',format:1,draft:'',refs:[],versions:[]},boards:[],taste:[],projects:[],pins:[]};
  return (await transfer(await credentials(code),await plan(blank),{etag:null},{empty:true})).studio;
 },code);
 assert.deepEqual(restored,data);
 const count=await page.evaluate(async()=>{
  const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('innerworld.cloud-resume.1',1);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
  const rows=await new Promise((resolve,reject)=>{const r=db.transaction('pending').objectStore('pending').count();r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
  db.close();return rows;
 });
 assert.equal(count,0);
 console.log('PASS: actual Chromium reload + IndexedDB checkpoint, 10 interrupted parts + 14 new parts, second isolated browser context restores, local checkpoint cleared.');
 await a.close();await b.close();
}finally{await browser.close();await new Promise(resolve=>server.close(resolve))}

import {createHash,timingSafeEqual} from 'node:crypto';
import {buildPrompt} from '../atelier-state.js';

export const config = { maxDuration: 120 };
const API='https://ai-gateway.vercel.sh/v1';
const MAX=3_700_000;
const model='openai/gpt-image-2.6-flare';
const vision='openai/gpt-5-mini';
const reply=(status,body)=>Response.json(body,{status,headers:{'cache-control':'no-store'}});
function equal(a,b) {
  const hash=v=>createHash('sha256').update(v).digest();
  return timingSafeEqual(hash(a),hash(b));
}
function picture(src) {
  const m=typeof src==='string' && /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(src);
  if(!m || m[2].length>2_900_000 || m[2].length%4!==0) return null;
  const b=Buffer.from(m[2],'base64');
  if((m[1]==='jpeg' && !(b[0]===0xff&&b[1]===0xd8&&b[2]===0xff)) ||
     (m[1]==='png' && !b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) ||
     (m[1]==='webp' && !(b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP'))) return null;
  return {src,mime:'image/'+m[1],extension:m[1]==='jpeg'?'jpg':m[1],bytes:b};
}
async function boundedText(request) {
  const reader=request.body?.getReader();
  if(!reader) return '';
  let length=0;
  const decoder=new TextDecoder();
  let body='';
  while(true){
    const {done,value}=await reader.read();
    if(done) return body+decoder.decode();
    length+=value.byteLength;
    if(length>MAX){await reader.cancel();return null;}
    body+=decoder.decode(value,{stream:true});
  }
}
const wording=(v,min)=>typeof v==='string'&&v.trim().length>=min;
export function makeHandler({key,token,fetcher=fetch}={}) {
  let recent=[];
  return async function handle(request,requestKey=key){
    if(request.method!=='POST') return reply(405,{error:'method'});
    const rawOrigin=request.headers.get('origin');
    if(!rawOrigin || rawOrigin!==new URL(request.url).origin) return reply(403,{error:'origin'});
    if(!requestKey||!token) return reply(503,{error:'pilot_unavailable'});
    if(!equal(request.headers.get('x-atelier-access')||'',token)) return reply(401,{error:'pilot_access'});
    if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type')||'')) return reply(415,{error:'type'});
    let body;
    try{const raw=await boundedText(request);if(raw===null)return reply(413,{error:'size'});body=JSON.parse(raw);}
    catch{return reply(400,{error:'body'});}
    if(!body || !['analyze','generate','edit'].includes(body.action) || !Array.isArray(body.refs) || body.refs.length>7) return reply(400,{error:'inputs'});
    const refs=body.refs.map(r=>picture(r?.image));
    const parent=picture(body.parent);
    if(refs.some(x=>!x) || (body.action==='analyze' && !refs.length) ||
       (body.action==='edit' && (!parent || !wording(body.change,3))) ||
       (body.action==='generate' && !wording(body.intent,3))) return reply(400,{error:'inputs'});
    const now=Date.now();
    recent=recent.filter(t=>t>now-3600000);
    if(recent.length>=12) return reply(429,{error:'limit'});
    recent.push(now);
    const prompt=buildPrompt({...body,refs:body.refs});
    const visual=body.action==='analyze';
    const pics=body.action==='edit'?[parent,...refs]:refs;
    const headers={authorization:'Bearer '+requestKey};
    let payload,path;
    if(visual) {
      path='/responses';
      headers['content-type']='application/json';
      payload=JSON.stringify({model:vision,store:false,max_output_tokens:1100,input:[{role:'user',content:[
        {type:'input_text',text:prompt},...pics.map(p=>({type:'input_image',image_url:p.src,detail:'low'}))
      ]}]});
    } else {
      const aspect={portrait:'1024x1536',square:'1024x1024',landscape:'1536x1024'}[body.aspect]||'auto';
      const quality=body.quality==='high'?'high':'medium';
      path=pics.length?'/images/edits':'/images/generations';
      headers['content-type']='application/json';
      payload=JSON.stringify({
        model,prompt,n:1,size:aspect,response_format:'b64_json',
        ...(pics.length?{images:pics.map(p=>({image_url:p.src}))}:{}),
        providerOptions:{openai:{quality,outputFormat:'jpeg',outputCompression:86}}
      });
    }
    try{
      const upstream=await fetcher(API+path,{method:'POST',headers,body:payload,signal:AbortSignal.timeout(100000)});
      if(!upstream.ok)return reply(upstream.status===429?429:502,{error:'provider',providerStatus:upstream.status});
      const data=await upstream.json();
      if(visual) {
        const direction=data.output?.flatMap(x=>x.content||[]).filter(x=>x.type==='output_text').map(x=>x.text).join('\n');
        return direction ?reply(200,{direction:direction.slice(0,3200),model:vision}):reply(502,{error:'empty'});
      }
      const image=data.data?.[0]?.b64_json;
      const result=typeof image==='string' && ['jpeg','png','webp'].map(type=>picture('data:image/'+type+';base64,'+image)).find(Boolean);
      return result ?reply(200,{image:result.src,model}):reply(502,{error:'empty'});
    } catch {return reply(502,{error:'provider'});}
  };
}
// Live inference is deliberately disabled unless an authorized operator
// explicitly opts the protected Preview into metered requests.
export function makePreviewHandler({env,fetcher=fetch}){
  const token=env.INNERWORLD_ATELIER_TOKEN;
  const live=env.VERCEL_ENV==='preview' && env.INNERWORLD_ATELIER_LIVE==='1' && Boolean(token);
  const handle=makeHandler({token,fetcher});
  return request=>{
    const key=live && (request.headers.get('x-vercel-oidc-token')||env.VERCEL_OIDC_TOKEN);
    if(request.method==='GET')return reply(200,{live:Boolean(key),provider:'vercel-ai-gateway'});
    if(!key)return reply(503,{error:'pilot_unavailable'});
    return handle(request,key);
  };
}
const preview=makePreviewHandler({env:process.env});
export const GET=preview;
export const POST=preview;

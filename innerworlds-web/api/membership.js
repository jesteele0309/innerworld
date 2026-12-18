import {credits} from '../credits.js';
import {daily,actions} from '../plans.js';
export async function GET(request){
 const configured=!!process.env.BLOB_READ_WRITE_TOKEN;
 // Public readiness check. Never return an individual's usage or a storage key.
 const result={daily,actions,purchases:false,configured};
 if(request&&new URL(request.url).searchParams.has('health')){
  const probe=await credits(new Request(request.url));
  result.readable=probe.ok;
 }
 return Response.json(result,{headers:{'cache-control':'no-store'}});
}
export async function POST(request){
 const origin=request.headers.get('origin');
 if(!origin||origin!==new URL(request.url).origin||!/^application\/json(?:;|$)/i.test(request.headers.get('content-type')||''))return new Response(null,{status:403});
 const body=await request.json().catch(()=>null);
 if(!['status','checkout','portal'].includes(body?.action))return new Response(null,{status:400});
 return credits(request,{action:body.action});
}

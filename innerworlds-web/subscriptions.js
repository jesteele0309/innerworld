// The initial integration supports Stripe sandboxes only. No webhook or
// redirect grants access. Recheck the subscription with Stripe on every use.
import {createHash} from 'node:crypto';
const hash=s=>createHash('sha256').update(s).digest('hex');
export function sandbox(env){
 const {STRIPE_TEST_SECRET_KEY:key,STRIPE_TEST_PRICE:price,STRIPE_TEST_ORIGIN:origin}=env;
 if(env.VERCEL_ENV==='production'||!/^sk_test_[a-zA-Z0-9]+$/.test(key)||!/^price_[A-Za-z0-9]+$/.test(price)||
  !/^https:\/\/[a-z0-9.-]+$/.test(origin))return null;
 return {key,price,origin};
}
export async function subscription({config,account,store,action='status',send=fetch}){
 const basic={plan:'free',billing:'closed'};
 if(!config)return basic;
 if(!account)return {...basic,billing:'link'};
 const {key,price,origin}=config;
 const path='members-test/'+hash(key+'|'+account)+'.json';
 async function stripe(endpoint,fields,idem){
  const headers={Authorization:'Bearer '+key,'Stripe-Version':'2025-06-30.basil'};
  if(idem)headers['Idempotency-Key']=idem;
  const reply=await send('https://api.stripe.com/v1/'+endpoint,{headers,redirect:'error',
   signal:AbortSignal.timeout(8000),...(fields?{method:'POST',body:new URLSearchParams(fields)}:{})});
  if(!reply.ok)throw Error('billing');
  const body=await reply.json();
  if(body.livemode===true)throw Error('billing');
  return body;
 }
 let customer=(await store.read(path))?.value.customer;
 if(!customer&&action==='checkout'){
  const created=await stripe('customers',{},'member-'+hash(path));
  if(!/^cus_[a-zA-Z0-9]+$/.test(created.id))throw Error('customer');
  customer=created.id;
  await store.write(path,{customer});
 }
 if(!customer)return {...basic,billing:'test'};
 if(!/^cus_[a-zA-Z0-9]+$/.test(customer))throw Error('customer');
 const returnUrl=origin+'/#membership';
 if(action==='portal'){
  const session=await stripe('billing_portal/sessions',{customer,return_url:returnUrl});
  if(!session.url?.startsWith('https://billing.stripe.com/'))throw Error('portal');
  return {url:session.url};
 }
 const list=await stripe('subscriptions?customer='+customer+'&status=all&limit=100');
 if(!Array.isArray(list.data)||list.has_more)throw Error('subscriptions');
 const ongoing=list.data.filter(x=>!['canceled','incomplete_expired'].includes(x.status));
 const active=ongoing.find(x=>x.livemode===false&&x.customer===customer&&x.status==='active'&&
  x.items?.data?.some(item=>item.price?.id===price&&item.quantity>0));
 if(action==='checkout'&&!ongoing.length){
  // Reuse open sessions across devices, and use the same key for racing requests.
  const open=await stripe('checkout/sessions?customer='+customer+'&status=open&limit=5');
  const prior=open.data.find(s=>s.mode==='subscription'&&s.customer===customer&&s.metadata?.iwPrice===price);
  const session=prior||await stripe('checkout/sessions',{customer,mode:'subscription',
   'line_items[0][price]':price,'line_items[0][quantity]':'1','metadata[iwPrice]':price,
   success_url:returnUrl,cancel_url:returnUrl},'checkout-'+hash(path+price+origin+Math.floor(Date.now()/1800000)));
  if(!session.url?.startsWith('https://checkout.stripe.com/'))throw Error('checkout');
  return {url:session.url};
 }
 return {plan:active?'studio':'free',billing:ongoing.length?'manage':'test',ending:!!active?.cancel_at_period_end};
}

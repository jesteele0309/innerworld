import {test} from 'node:test';
import assert from 'node:assert/strict';
import {describePixels,assess,signature,proposal} from '../innerworlds-web/curator.js';
import {parseReview} from '../innerworlds-web/curator-vision.js';
import {handle} from '../innerworlds-web/api/paint.js';

function example(color,scale=900,alternate=color){
 const pixels=new Uint8ClampedArray(64*64*4);
 for(let i=0;i<4096;i++)pixels.set([...(i%2?alternate:color),255],4*i);
 return {stats:describePixels(pixels,scale)};
}
test('local signature points to recurring choices, separates value from color and avoids invented recurrences',()=>{
 const works=[example([148,75,41]),example([195,142,91]),example([190,116,60]),example([0,12,21],900,[220,242,255])];
 const rows=assess(works);
 const {traits,colors}=signature(rows);
 assert.ok(colors.every(c=>/^#[0-9a-f]{6}$/.test(c)));
 assert.deepEqual(new Map(traits).get('Warm palette'),[0,1,2]);
 assert.equal(rows[3].choice,'review');
 assert.deepEqual(signature(rows.slice(0,1)).traits,[]);
 assert.deepEqual(signature([]),{traits:[],colors:[]});
 assert.deepEqual([...proposal(rows,-1)].sort(),[0,1,2]);
});
test('near copies favor larger examples unless the artist anchors the other version',()=>{
 const pair=[example([185,82,73],400),example([186,83,74],1050)];
 const rows=assess(pair);
 assert.equal(rows[0].twin,1);assert.equal(rows[0].choice,'hold');
 assert.deepEqual([...proposal(rows,-1)],[1]);
 const pinned=assess(pair,0);
 assert.equal(pinned[1].twin,0);assert.deepEqual([...proposal(pinned,0)],[0]);
});
test('shortlists respect capacity, the pinned example and the exact reviewed subset',()=>{
 const group=Array.from({length:24},(_,i)=>example([50+i*6,30+i*6,10+i*6]));
 const rows=assess(group,23);
 const shortlist=proposal(rows,23);
 assert.ok(shortlist.has(23));assert.ok(shortlist.size<=12);
 const ai={pieces:[{index:0,choice:'keep'},{index:2,choice:'hold'},{index:23,choice:'keep'}]};
 assert.deepEqual([...proposal(rows,23,ai)],[23,0]);
});
const review={signature:'Soft borders meet a few hard cuts.',next:'Vary the subject and keep the edges.',traits:[{name:'Hard cuts',works:[1,2]}],
 pieces:[{work:2,choice:'review',reason:'A second subject fills the margin.'},{work:1,choice:'keep',reason:'Strong repeated contour.'}]};
test('vision review rejects fabricated evidence, missing or repeated votes and attempts to override an anchor',()=>{
 const accept=(patch,anchor=1)=>parseReview(JSON.stringify({...review,...patch}),2,anchor);
 assert.deepEqual(accept({}),review);
 assert.equal(accept({},2),null);
 for(const patch of [{traits:[{name:'edge',works:[1,3]}]},{traits:[{name:'edge',works:[1,1]}]},
  {signature:' '},{pieces:[review.pieces[0]]},{pieces:[review.pieces[1],review.pieces[1]]},
  {pieces:[null,null]},{pieces:[review.pieces[1],{work:2,choice:'delete',reason:'test'}]}])assert.equal(accept(patch),null);
});
test('only consented, bounded JPEG previews and the anchor enter the vision request',async()=>{
 const refs=['/9j/AA==','/9j/AQ=='].map(s=>({image:'data:image/jpeg;base64,'+s,details:'PRIVATE'}));
 const body={action:'curate',refs,anchor:1,consent:true,note:'PRIVATE',intent:'PRIVATE',key:'PRIVATE'};
 let calls=0;
 const request=patch=>handle(new Request('https://studio.test/api/paint',{method:'POST',
  headers:{origin:'https://studio.test','content-type':'application/json'},body:JSON.stringify({...body,...patch})}),'fixture',async(url,opts)=>{
   calls++;
   assert.match(opts.body,/previously favored warm colors/);
   assert.ok(url.endsWith('/responses'));assert.doesNotMatch(opts.body,/PRIVATE/);
   const data=JSON.parse(opts.body);
   assert.equal(data.store,false);assert.equal(data.text.format.strict,true);
   assert.deepEqual(data.input[0].content.filter(c=>c.type==='input_image').map(p=>p.image_url),refs.map(r=>r.image));
   return Response.json({output:[{content:[{type:'output_text',text:calls===1?JSON.stringify(review):'malformed'}]}]});
  });
 for(const patch of [{guidance:['PRIVATE']},{guidance:[0]},{guidance:[1,2,3,4]},{consent:false},{refs:refs.slice(1)},{refs:Array(13).fill(refs[0])},{anchor:3},{anchor:'1'},
  {refs:[refs[0],{image:'https://example.org'}]},{refs:[refs[0],{image:'data:image/jpeg;base64,'+'a'.repeat(156000)}]}]){
  assert.equal((await request(patch)).status,400);
 }
 assert.equal(calls,0);
 assert.deepEqual(await (await request({anchor:0,guidance:[1]})).json(),review);
 assert.equal((await request({anchor:0,guidance:[1]})).status,502);
 assert.equal(calls,2);
});

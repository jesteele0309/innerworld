import test from 'node:test';
import assert from 'node:assert/strict';
import { localProvider, makeProof, reviseProof } from '../src/atelier.js';

const reference = {width:4,height:4,data:new Uint8ClampedArray(64).fill(110)};
const settings = {notes:' directional strokes ', locks:'framing', mark:'grain',
  pigments:[{name:'Indigo', reason:'private-canary'}], response:'private-canary', feelings:['private-canary']};
const region = {x:1,y:1,width:2,height:2};

test('mock paint and edit receive only visual inputs; a localized change preserves its parent', async () => {
  const calls = [];
  const provider = {
    async paint(args) {calls.push(args); return structuredClone(reference);},
    async edit(args) {calls.push(args); return args.patch.fill(230);},
  };
  const parent = await makeProof(provider, reference, settings);
  const child = await reviseProof(provider, parent, region, 'Fine strokes');
  assert.deepEqual(Object.keys(calls[0]).sort(), ['recipe','reference']);
  assert.deepEqual(Object.keys(calls[1]).sort(), ['change','height','patch','recipe','width']);
  assert.ok(!JSON.stringify(calls).includes('private-canary'));
  assert.deepEqual(parent.changes, []);
  assert.deepEqual(parent.pixels, reference);
  for (let y=0;y<4;y++) for(let x=0;x<4;x++) {
    const expected = x>=1 && x<=2 && y>=1 && y<=2 ? 230 : 110;
    assert.deepEqual([...child.pixels.data.slice(4*(4*y+x),4*(4*y+x)+4)],Array(4).fill(expected));
  }
  assert.deepEqual(child.changes,[{region,change:'Fine strokes'}]);
});

test('malformed edits and invalid selections leave the parent usable', async () => {
  const parent = await makeProof(localProvider, reference, settings);
  const original = structuredClone(parent);
  await assert.rejects(reviseProof({edit:async()=>new Uint8ClampedArray(1)}, parent, region,'Fine strokes'));
  await assert.rejects(reviseProof({},parent,{...region,x:-1},'Fine strokes'),/inside/);
  await assert.rejects(reviseProof({edit:async()=>{throw Error('unavailable')}}, parent,region,'Fine strokes'));
  assert.deepEqual(parent, original);
});

test('local reference analysis and selected treatment work without a remote provider', async () => {
  const warm = { width:1,height:1,data:new Uint8ClampedArray([230,140,40,255]) };
  assert.match(await localProvider.analyze({reference:warm}),/warm/);
  const a = await makeProof(localProvider,warm,settings);
  const b = await makeProof(localProvider,warm,{...settings,mark:'wash'});
  assert.notDeepEqual(a.pixels.data,b.pixels.data);
  assert.equal(a.pixels.data[3],255);
});

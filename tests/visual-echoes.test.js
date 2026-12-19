import assert from 'node:assert/strict';
import test from 'node:test';
import {compareAppearance, earlierWorks} from '../innerworlds-web/visual-echoes.js';
import {describePixels} from '../innerworlds-web/curator.js';

test('Folio compares only earlier saved projects and takes the saved active image', () => {
  const project = id => ({id, title:id, day:'2026-12-18', active:'v2',
    reflection:'private',versions:[{id:'v1',image:'draft'},{id:'v2',image:id}]});
  const list = ['later','selected','prior','missing','first'].map(project);
  list[3].active = null;
  assert.deepEqual(earlierWorks(list,'selected'), ['prior','first'].map(id => ({
    id, title:id, day:'2026-12-18', image:id
  })));
  assert.deepEqual(earlierWorks(list,'first'), []);
  assert.deepEqual(earlierWorks(list,'absent'), []);
});

test('color placement distinguishes compositions with the same palette and tone', () => {
  function study(reverse, offset) {
    const pixels = new Uint8ClampedArray(64*64*4);
    for (let i=0;i<4096;i++) {
      const tone = ((i%64<32)!==reverse) ? 44 : 190;
      pixels.set([tone+offset,tone,tone,255],i*4);
    }
    return describePixels(pixels,64);
  }
  const anchor=study(false,0);
  const twin=compareAppearance(anchor,study(false,3));
  const flipped=compareAppearance(anchor,study(true,0));
  assert.ok(twin.distance<flipped.distance);
  assert.equal(compareAppearance(anchor,anchor).distance,0);
  assert.ok(twin.shared.length>0 && twin.shared.every(t=>anchor.traits.includes(t)));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {collectMapWorks, clusterWorks, placeGroups, mapFeatures} from '../innerworlds-web/folio-map-layout.js';

test('map includes saved versions, earlier work, bookmarks and board images once, without journal fields',()=>{
  const versions=[{id:'x',image:'old'},{id:'y',image:'current'}];
  const data={projects:[{title:'Horse',versions,active:'y',reflection:'private'}],
    boards:[{title:'Studies',refs:[{image:'reference'},{image:'current'}]}],pins:[0]};
  const works=collectMapWorks(data,[{image:'early',reflection:'private'}],[{image:'museum',title:'Landscape'}]);
  assert.deepEqual(works.map(w=>w.image),['current','old','early','museum','reference']);
  assert.deepEqual(works.map(w=>w.source),['Saved work','Version 1','Earlier chapter','Bookmark','Board reference']);
  assert.ok(!JSON.stringify(works).includes('private'));
});

function item(index,tone) {
  const stats={map:new Float32Array(768).fill(tone*255),vector:[tone,.4,.5,tone,.3,.8],traits:[tone>.5?'Light values':'Dark values']};
  return {index,stats,features:mapFeatures(stats)};
}
test('similar images cluster together and every tile has a distinct, reachable position',()=>{
  const works=Array.from({length:180},(_,i)=>item(i,i%2?.9:.1));
  const tree=clusterWorks(works);
  for(const aspect of [.55,2.4]){
    const scene=placeGroups(tree,aspect);
    assert.equal(scene.groups.length,2);
    const positions=scene.groups.flatMap(g=>g.positions.map(p=>({i:p.work.index,x:g.x+p.x,y:g.y+p.y})));
    assert.equal(new Set(positions.map(p=>p.i)).size,works.length);
    assert.equal(new Set(positions.map(p=>[p.x,p.y].join(','))).size,works.length);
    assert.ok(positions.every(p=>p.x>=0&&p.y>=0&&p.x+88<=scene.width&&p.y+78<=scene.height));
    for(const group of scene.groups)assert.equal(new Set(group.positions.map(p=>p.work.stats.traits[0])).size,1);
  }
});
test('empty maps and visually identical or single works form no artificial divisions',()=>{
  assert.deepEqual(placeGroups(clusterWorks([]),1).groups,[]);
  for(const n of [1,11]){
    const groups=placeGroups(clusterWorks(Array.from({length:n},(_,i)=>item(i,.6))),1).groups;
    assert.equal(groups.length,1);assert.equal(groups[0].positions.length,n);
  }
});

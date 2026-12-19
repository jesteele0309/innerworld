import test from 'node:test';
import assert from 'node:assert/strict';
import {groups,destination} from '../innerworlds-web/journey.js';
import {navigation,currentSection,findTools} from '../innerworlds-web/wayfinding.js';

test('each tool has a unique primary location and remains discoverable',()=>{
 const routes=navigation.flatMap(([id,,children])=>[id,...children]);
 assert.equal(new Set(routes).size,routes.length);
 for(const [group,links] of groups){
  assert.deepEqual(findTools('',group),links.map(([id])=>id));
  for(const [id,title] of links){
   assert.ok(routes.includes(id),id);
   assert.ok(findTools(title).includes(id),title);
  }
 }
 assert.equal(currentSection('bookmarks'),'folio');
 assert.equal(destination('bookmarks')[0],'folio');
 assert.equal(currentSection('patterns'),'atlas');
 assert.equal(currentSection('birthday'),'today');
 assert.equal(currentSection('canvas'),'studio');
});
test('tool search works across groups with unordered words, aliases and no matches',()=>{
 assert.deepEqual(findTools('  storage   LOG IN ','Make'),['account']);
 assert.deepEqual(findTools('blind'),['validation']);
 assert.deepEqual(findTools('offline palette'),['canvas']);
 assert.deepEqual(findTools('zzzzzzzz'),[]);
});

test('private collections are direct destinations, with no content in directory search',()=>{
 for(const term of ['journal','diary','private reflections','journal entries'])
  assert.deepEqual(findTools(term,'Make'),['journal']);
 for(const term of ['bookmark','favorites','pinned','saved references'])
  assert.deepEqual(findTools(term,'Explore'),['bookmarks']);
 assert.deepEqual(findTools('private ochre sketch'),[]);
});

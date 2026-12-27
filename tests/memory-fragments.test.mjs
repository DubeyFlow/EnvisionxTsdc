import test from'node:test';
import assert from'node:assert/strict';
import {filterMemoryFragments,instagramEmbedUrl,memoryFragmentYear,validateMemoryFragments} from'../src/festival/MemoryFragments.js';

const memory=(overrides={})=>({
  id:'photo-one',
  imagePath:null,
  postUrl:'https://www.instagram.com/p/Abc123_XyZ/',
  mediaType:'photo',
  caption:'A verified caption.',
  alt:'A source-described photo.',
  eventName:'Verified event',
  categories:['Photography'],
  eventDate:null,
  publishedDate:'2026-08-27',
  attribution:'CSI TSDC / Instagram',
  ...overrides,
});

test('manifest accepts canonical Instagram posts and builds their official embed URL',()=>{
  const manifest=validateMemoryFragments({items:[memory()]});
  assert.equal(manifest.items.length,1);
  assert.equal(manifest.items[0].shortcode,'Abc123_XyZ');
  assert.equal(instagramEmbedUrl(manifest.items[0].postUrl),'https://www.instagram.com/p/Abc123_XyZ/embed/');
});

test('manifest rejects duplicate IDs, non-Instagram media URLs, and invalid dates',()=>{
  assert.throws(()=>validateMemoryFragments({items:[memory(),memory()]}),/Invalid Memory Fragments item/);
  assert.throws(()=>validateMemoryFragments({items:[memory({postUrl:'https://instagram-copy.example/p/Abc123/'})]}),/Invalid Memory Fragments item/);
  assert.throws(()=>validateMemoryFragments({items:[memory({publishedDate:'2026-02-30'})]}),/Invalid Memory Fragments item/);
  assert.throws(()=>instagramEmbedUrl('https://cdn.instagram.com/photo.jpg'),/canonical post or reel URL/);
});

test('filters use verified event dates first and otherwise the source post year',()=>{
  const items=[
    memory({id:'post-year',eventDate:null,publishedDate:'2026-08-27',categories:['Hackathon']}),
    memory({id:'event-year',eventDate:'2025-11-12',publishedDate:'2026-08-27',categories:['Workshop']}),
    memory({id:'undated',eventDate:null,publishedDate:null,categories:['Workshop']}),
  ];
  assert.equal(memoryFragmentYear(items[0]),'2026');
  assert.equal(memoryFragmentYear(items[1]),'2025');
  assert.deepEqual(filterMemoryFragments(items,{year:'2025'}).map(item=>item.id),['event-year']);
  assert.deepEqual(filterMemoryFragments(items,{category:'Workshop'}).map(item=>item.id),['event-year','undated']);
});

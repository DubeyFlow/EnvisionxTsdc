import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {fitScale} from '../src/city/billboards/ScreenMaterial.js';
import {billboards} from '../src/city/billboards/config.js';
import {BillboardManager} from '../src/city/billboards/BillboardManager.js';
import {DESTINATIONS} from '../src/city/config.js';
const context=new Proxy({},{get:()=>()=>{}});
function setup(){globalThis.window=new EventTarget();globalThis.document=Object.assign(new EventTarget(),{baseURI:'http://localhost/',hidden:false,createElement:()=>({width:0,height:0,getContext:()=>context})});const manager=new BillboardManager();return{manager,close(){manager.dispose();delete globalThis.window;delete globalThis.document;}};}
test('one unique, existing configurable poster belongs to each registry store',async()=>{
  const {stat}=await import('node:fs/promises');assert.deepEqual(Object.keys(billboards).sort(),DESTINATIONS.map(d=>d.id).sort());assert.equal(new Set(Object.values(billboards).map(b=>b.src)).size,8);
  for(const config of Object.values(billboards)){assert.equal(config.type,'image');assert.equal(config.fit,'contain');assert.ok((await stat('.'+config.src)).size>1000);}
});
test('contain letterboxes portrait/wide media and cover crops without stretching',()=>{
  assert.deepEqual(fitScale(1,4,'contain'),[4,1]);assert.deepEqual(fitScale(8,4,'contain'),[1,2]);assert.deepEqual(fitScale(1,4,'cover'),[1,.25]);assert.deepEqual(fitScale(8,4,'cover'),[.5,1]);assert.deepEqual(fitScale(4,4),[1,1]);
});
test('quality/config changes reject stale poster results and dispose screen geometry',async()=>{
  const s=setup();try{const r=s.manager.add('hq','HQ',20,4),mesh=new THREE.Mesh(new THREE.PlaneGeometry(20,4));s.manager.attach('hq',mesh);let disposed=0;mesh.geometry.addEventListener('dispose',()=>disposed++);const resolves=[];s.manager.image=()=>new Promise(resolve=>resolves.push(resolve));
    const old=s.manager.requestPoster(r);s.manager.size=1024;const next=s.manager.requestPoster(r);const latest=new THREE.Texture({width:1024,height:256}),stale=new THREE.Texture({width:512,height:128});resolves[1](latest);await next;resolves[0](stale);await old;assert.equal(r.posterTexture,latest);assert.equal(r.material.emissiveMap,latest);
    s.manager.size=256;const outdated=s.manager.requestPoster(r);s.manager.configure('hq',{type:'image',src:'/new.webp',fit:'cover'});resolves[2](stale);await outdated;assert.equal(r.material.emissiveMap,latest);s.manager.dispose();assert.equal(disposed,1);assert.equal(mesh.parent,null);
  }finally{s.close();}
});
test('concurrent consumers keep a shared image alive until all poster requests settle',async()=>{
  const s=setup();try{const a=s.manager.add('hq','HQ',20,4),b=s.manager.add('events','EVENTS',20,4);s.manager.configure('events',billboards.hq);const texture=new THREE.Texture({width:512,height:128,close(){throw Error('retained bitmap closed');}});let resolve;s.manager.images.set('shared',{texture});s.manager.image=()=>new Promise(r=>resolve?resolve.push(r):resolve=[r]);const pa=s.manager.requestPoster(a),pb=s.manager.requestPoster(b);resolve[0](texture);await pa;assert.ok(s.manager.images.has('shared'));resolve[1](texture);await pb;assert.equal(a.posterTexture,b.posterTexture);texture.image.close=()=>{};
  }finally{s.close();}
});

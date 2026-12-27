import test from 'node:test';
import assert from 'node:assert/strict';
import {advanceJourney,cameraZ,JOURNEY,openingSeparation,frameSeparation} from '../src/festival/spatial/journey.js';

test('The spatial journey maps native scroll to a bounded forward/reverse world-space path',()=>{
 assert.equal(cameraZ(0),18);assert.equal(cameraZ(1),-59);assert.equal(cameraZ(-1),18);assert.equal(cameraZ(2),-59);
 let previous=cameraZ(0);for(let i=1;i<=100;i++){const z=cameraZ(i/100);assert.ok(z<previous);previous=z;}
});
test('Camera damping bounds speed, settles without overshooting and reverses without jumping',()=>{
 const run=hz=>{let p=0,v=0;for(let i=0;i<4*hz;i++){const next=advanceJourney(p,v,1,1/hz);assert.ok(next.progress>=p&&next.progress<=1);assert.ok(next.progress-p<=JOURNEY.maxSpeed/hz*1.03);p=next.progress;v=next.velocity;}return p;};
 assert.ok(run(60)>.999);assert.ok(Math.abs(run(60)-run(120))<.0001);
 let p=.8,v=.1;for(let i=0;i<300;i++){const next=advanceJourney(p,v,0,1/60);assert.ok(Number.isFinite(next.progress)&&next.progress>=0);assert.ok(Math.abs(next.progress-p)<.01);p=next.progress;v=next.velocity;}assert.ok(p<.0001);
});
test('Typography and gates open before the camera crosses and restore deterministically in reverse',()=>{
 assert.equal(openingSeparation(18),0);assert.equal(openingSeparation(0),1);assert.equal(frameSeparation(20,0),0);assert.equal(frameSeparation(2,0),1);
 const outward=[18,12,8,4,0].map(openingSeparation),back=[0,4,8,12,18].map(openingSeparation).reverse();assert.deepEqual(outward,back);
});

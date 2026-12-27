import test from 'node:test';
import assert from 'node:assert/strict';
import {impactAt} from '../src/festival/intro/broadcast/ImpactPlate.js';
import {BREAK_CUE,EDIT_DURATION,FINAL_BEATS,GRAB_CONTACT,GRAB_END,RULE_BARRIERS,SCREEN_CROSS,
  editTime,sceneTime,steppedPoseTime} from '../src/festival/intro/broadcast/CameraTiming.js';

test('Signalverse uses held poses only in walking cuts and keeps the grip and pull clocks continuous',()=>{
  for(const t of [1.45,9,13.22,GRAB_CONTACT,GRAB_END,SCREEN_CROSS]){
    assert.equal(steppedPoseTime(t),t);
  }
  for(const anchor of [1.95,3.54]){
    const a=sceneTime(anchor+.091),b=sceneTime(anchor+.139),c=sceneTime(anchor+.180);
    assert.equal(steppedPoseTime(a),steppedPoseTime(b));
    assert.ok(steppedPoseTime(c)>steppedPoseTime(b));
  }
  assert.ok(Math.abs(sceneTime(editTime(GRAB_CONTACT))-GRAB_CONTACT)<1e-9);
  assert.equal(EDIT_DURATION,17.15);
});

test('the impact starts at contact, uses one envelope and resolves before the camera push',()=>{
  assert.equal(impactAt(GRAB_CONTACT-.0001),0);
  assert.equal(impactAt(GRAB_CONTACT),0);
  assert.equal(impactAt(GRAB_CONTACT+.06),1);
  assert.ok(impactAt(GRAB_CONTACT+.13)<1);
  assert.equal(impactAt(GRAB_CONTACT+.22),0);
  assert.ok(RULE_BARRIERS.every((time,i)=>time<(RULE_BARRIERS[i+1]??BREAK_CUE)));
  assert.ok(BREAK_CUE<FINAL_BEATS.logo&&FINAL_BEATS.logo<FINAL_BEATS.handoff);
});

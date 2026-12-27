import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {CampusNavigation,starts} from '../src/campus/level06/navigation.js';
import {CampusCrowd} from '../src/campus/level06/crowd.js';
import {compileActivities,readActivity} from '../src/campus/level06/activity.js';
import {mergeCampusSchedule} from '../src/campus/level06/organizer.js';
import {rooms,roomCenter} from '../src/campus/level06/layout.js';

const data=JSON.parse(readFileSync(new URL('../data/festival-events.json',import.meta.url)));
const graph=new CampusNavigation();
const compiled=compileActivities(data);
const preview=time=>readActivity(compiled,{mode:'prototype',day:'day-2',time}).events;
const allocated=events=>events.filter(entry=>['scheduled','gathering','live'].includes(entry.state)&&entry.roomId);

test('all traced classrooms and hall are reachable from all three manual origins',()=>{
  assert.equal(graph.rooms.size,15);
  for(const id of graph.rooms.keys())for(const origin of Object.keys(starts)){
    const path=graph.wayfind(origin,id);
    assert.ok(path.length>1,origin+' to '+id);
    for(let i=1;i<path.length;i++)assert.ok(graph.segment(path[i-1],path[i]));
  }
  for(const room of rooms.filter(item=>['lift','stairs','unconfirmed'].includes(item.kind))) {
    const [x,z]=roomCenter(room);
    assert.equal(graph.clear({x,z}),false,room.id);
  }
});

test('preview mode gathers, runs simultaneous events and disperses while official locations stay pending',()=>{
  assert.equal(preview(589).find(e=>e.event.id==='bgmi').state,'gathering');
  const open=allocated(preview(620));
  assert.deepEqual(open.map(e=>e.roomId).sort(),['exam-hall','middle-west-1','upper-east-1','upper-west-2']);
  assert.equal(preview(679).find(e=>e.event.id==='bgmi').state,'completed');
  const official=readActivity(compiled,{mode:'official'});
  assert.equal(official.preEvent,true);
  assert.equal(official.rooms.size,0);
  assert.ok(official.events.every(e=>!e.roomId&&['pending','tentative'].includes(e.state)));
});

test('organizer approval controls dates, Indian Standard Time, delay, relocation and cancellation',()=>{
  const input={sessionId:'bgmi-day-2',roomId:'middle-west-2',date:'2027-04-01',
    start:'10:00',end:'11:00',verified:true,delayMinutes:30,capacity:9,popularity:2};
  const hour=(edit,time)=>{
    const shared=mergeCampusSchedule(data,{version:1,sessions:[{...input,...edit}]});
    const instant=Date.parse('2027-04-01T'+time+':00+05:30');
    return readActivity(compileActivities(shared),{mode:'official'},instant).events.find(e=>e.event.id==='bgmi');
  };
  assert.equal(hour({},'10:10').state,'delayed');
  assert.equal(hour({},'10:18').crowdState,'gathering');
  assert.equal(hour({},'10:32').state,'scheduled');
  assert.equal(hour({},'11:32').state,'completed');
  assert.equal(hour({status:'cancelled'},'10:32').state,'cancelled');
  assert.equal(hour({status:'live'},'10:32').state,'live');
  assert.equal(hour({},'10:32').venue,'Room 608');
  assert.equal(hour({},'10:32').capacity,9);
  assert.equal(hour({verified:false},'10:32').roomId,null);
  assert.equal(hour({date:'2027-02-31',delayMinutes:0},'10:32').state,'pending');
  assert.equal(hour({roomId:null},'10:32').roomId,null);
  assert.equal(data.events.find(e=>e.id==='bgmi').sessions[0].roomId,null);
});

test('crowd avoids solid obstacles, disperses, relocates and withdraws cancelled allocations',()=>{
  const crowd=new CampusCrowd(graph,36);
  crowd.setActivity(preview(620));
  const run=steps=>{
    for(let i=0;i<steps;i++) {
      const before=crowd.snapshot();
      crowd.step(1/20);
      for(const [index,a] of crowd.snapshot().entries()) {
        assert.ok(Math.hypot(a.x-before[index].x,a.z-before[index].z)<.28,'actor continuity');
        if(!a.transferring&&a.pose!=='seated')assert.ok(graph.clear(a),'walkable floor');
      }
    }
  };
  run(880);
  const assigned=crowd.snapshot();
  assert.equal(new Set(assigned.map(a=>a.room).filter(Boolean)).size,4);
  assert.ok(assigned.some(a=>!a.room));
  assert.ok(assigned.some(a=>a.pose==='seated'));
  crowd.setActivity(preview(689));
  run(460);
  assert.ok(crowd.snapshot().every(a=>!a.event?.includes('bgmi')));
  const bgmi=preview(620).find(item=>item.event.id==='bgmi');
  crowd.setActivity([bgmi]);
  run(620);
  assert.ok(crowd.snapshot().some(a=>a.room==='upper-west-2'));
  crowd.setActivity([{...bgmi,roomId:'middle-west-2'}]);
  run(740);
  assert.ok(crowd.snapshot().some(a=>a.room==='middle-west-2'));
  assert.ok(crowd.snapshot().every(a=>a.room!=='upper-west-2'));
  crowd.setActivity([{...bgmi,roomId:'middle-west-2',state:'cancelled'}]);
  run(420);
  assert.ok(crowd.snapshot().every(a=>!a.event));
});

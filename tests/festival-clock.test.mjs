import test from 'node:test';
import assert from 'node:assert/strict';
import {festivalClock} from '../src/festival/home/FestivalClock.js';

const first={id:'day-1',date:'2027-02-03'},second={id:'day-2',date:'2027-02-04'};
const ist=time=>Date.parse(time+'+05:30');

test('countdown is anchored to midnight in Asia/Kolkata',()=>{
  assert.deepEqual(festivalClock([first,second],ist('2027-02-02T22:54:56')).digits,[0,1,5,4]);
  assert.equal(festivalClock([first,second],ist('2027-02-03T00:00:00')).state,'underway');
  assert.equal(festivalClock([first,second],ist('2027-02-04T23:59:59')).state,'underway');
  assert.equal(festivalClock([first,second],ist('2027-02-05T00:00:00')).state,'completed');
});

test('unconfirmed or invalid dates do not claim a countdown or festival completion',()=>{
  assert.equal(festivalClock([]).state,'pending');
  assert.equal(festivalClock([{...first,date:'2027-02-30'},second],ist('2027-01-01T00:00:00')).state,'pending');
  assert.equal(festivalClock([first,{...second,date:null}],ist('2027-02-05T00:00:00')).state,'pending');
});

test('a gap between announced days counts down to the next scheduled day',()=>{
  const status=festivalClock([first,{...second,date:'2027-02-06'}],ist('2027-02-04T08:00:00'));
  assert.equal(status.state,'upcoming');
  assert.deepEqual(status.digits,[1,16,0,0]);
});

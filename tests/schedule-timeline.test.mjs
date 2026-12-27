import test from'node:test';
import assert from'node:assert/strict';
import {groupScheduleRows,isConfirmedSessionActive} from '../src/festival/ScheduleTimeline.js';

test('timeline groups actual starts by local hour and leaves untimed occurrences pending',()=>{
  const rows=[
    {event:{id:'first'},session:{dayId:'day-1',start:'2027-01-01T09:10:00+05:30'}},
    {event:{id:'same-hour'},session:{dayId:'day-1',start:'2027-01-01T09:55:00+05:30'}},
    {event:{id:'next-hour'},session:{dayId:'day-1',start:'2027-01-01T10:05:00+05:30'}},
    {event:{id:'other-day'},session:{dayId:'day-2',start:'2027-01-01T09:10:00+05:30'}},
    {event:{id:'pending-one'},session:{dayId:'day-1',start:null}},
    {event:{id:'pending-two'},session:{dayId:'day-2',start:null}},
  ];
  const groups=groupScheduleRows(rows,'Asia/Kolkata');
  assert.deepEqual(groups.map(group=>[group.type,group.dayId,group.rows.map(row=>row.event.id)]),[
    ['time','day-1',['first','same-hour']],
    ['time','day-1',['next-hour']],
    ['time','day-2',['other-day']],
    ['pending','day-1',['pending-one']],
    ['pending','day-2',['pending-two']],
  ]);
  assert.match(groups[0].label,/\//);
  assert.equal(groups[3].label,'TIME / AWAITING ANNOUNCEMENT');
});

test('active highlighting requires a confirmed, bounded session and uses an exclusive end',()=>{
  const start='2027-01-01T09:00:00+05:30';
  const end='2027-01-01T10:00:00+05:30';
  const session={status:'confirmed',start,end};
  assert.equal(isConfirmedSessionActive(session,Date.parse(start)),true);
  assert.equal(isConfirmedSessionActive(session,Date.parse(end)-1),true);
  assert.equal(isConfirmedSessionActive(session,Date.parse(end)),false);
  assert.equal(isConfirmedSessionActive({...session,status:'tentative'},Date.parse(start)),false);
  assert.equal(isConfirmedSessionActive({...session,end:null},Date.parse(start)),false);
  assert.equal(isConfirmedSessionActive({...session,start:'2027-01-01T09:00:00'},Date.parse(start)),false);
});

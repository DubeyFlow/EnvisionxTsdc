import {classroomNumbers,roomFurnishing} from './roomNumbers.js';

// Horizontal x and downward z are tracing coordinates in the rectified photo.
// Bounds lie on wall centerlines, except for the two open stair treads.
export const source = {
  title: 'Thakur Polytechnic · Old Building · Level 06',
  hallInside: [529, 862, 934, 1019],
  hallMetres: [81.5 * .3048, 32 * .3048],
};

const [hx, hz, hr, hb] = source.hallInside;
export const scale = [source.hallMetres[0]/(hr-hx), source.hallMetres[1]/(hb-hz)];
export const world = ([x,z]) => [(x-537)*scale[0], (z-637)*scale[1]];
export const footprint = [[290,248],[690,248],[690,659],[938,659],[938,1023],
  [133,1023],[133,655],[290,655]];

const classroom = (id, bounds, board, furnishing = 'benches') => ({
  id, bounds, label: classroomNumbers[id], kind: 'classroom', board, furnishing:roomFurnishing[id]??furnishing,
});
const space = (id, bounds, label, kind) => ({id, bounds, label, kind});
export const rooms = [
  classroom('upper-west-1',[290,340,450,446],'north'),
  classroom('upper-west-2',[290,446,460,552],'south','studio'),
  classroom('upper-west-3',[290,552,460,655],'north'),
  classroom('upper-east-1',[535,340,690,446],'north'),
  classroom('upper-east-2',[526,446,690,552],'north','lab'),
  classroom('upper-east-3',[526,552,690,659],'north'),
  classroom('middle-west-1',[133,655,247,811],'west'),
  classroom('middle-west-2',[247,655,341,811],'east','studio'),
  classroom('middle-east-1',[631,659,737,811],'east'),
  classroom('middle-east-2',[737,659,844,811],'east','lab'),
  classroom('middle-east-3',[844,659,938,811],'east'),
  classroom('lower-west-1',[133,858,244,1023],'west'),
  classroom('lower-west-2',[244,858,357,1023],'west'),
  classroom('lower-west-3',[357,858,456,1023],'west','studio'),
  space('boys-washroom',[290,248,451,340],"Boys’ washroom",'washroom'),
  space('girls-washroom',[540,248,690,340],"Girls’ washroom",'washroom'),
  space('upper-stair',[450,350,535,425],'Upper staircase','stairs'),
  space('lower-stair',[456,887,526,996],'Lower staircase','stairs'),
  space('west-lift',[341,705,430,759],'LIFT 1','lift'),
  space('east-lift',[544,710,631,762],'LIFT 2','lift'),
  space('west-upper-service',[341,655,430,705],'','unconfirmed'),
  space('west-lower-service',[341,759,430,811],'','unconfirmed'),
  space('east-upper-service',[544,659,631,710],'','unconfirmed'),
  space('east-lower-service',[544,762,631,811],'','unconfirmed'),
  space('exam-hall',[526,858,938,1023],'EXAMINATION HALL','hall'),
];

// Disjoint corridor tiles, with the stairwells left clear for inset treads.
export const circulation = [
  [451,248,540,340], [450,340,535,350], [450,425,535,446],
  [460,446,526,655], [430,655,526,659],
  [430,659,544,811], [133,811,938,858],
  [456,858,526,887], [456,996,526,1023],
];

// All windows are exterior openings visible in the reference. The washrooms
// open into the shared north landing around the ends of the two short returns.
const wall = (axis, position, start, end, openings = [], exterior = false) => ({
  axis, position, start, end, openings, exterior,
});
const door = (start,end,direction) => ({start,end,type:'door',direction});
const window = (start,end) => ({start,end,type:'window'});
const liftDoor = (start,end,direction) => ({start,end,type:'lift',direction});

export const walls = [
  wall('x',248,290,690,[],true),
  wall('z',290,248,655,[window(350,436),window(456,544)],true),
  wall('z',690,248,659,[],true),
  wall('z',451,248,300), wall('z',540,248,300),
  wall('x',340,290,450), wall('x',340,535,690),
  wall('z',450,340,446,[door(420,442,-1)]),
  wall('z',535,340,446,[door(419,442,1)]),
  wall('x',446,290,460), wall('x',446,526,690),
  wall('z',460,446,655,[door(455,476,-1),door(630,652,-1)]),
  wall('z',526,446,659,[door(530,550,1),door(632,654,1)]),
  wall('x',552,290,460), wall('x',552,526,690),
  wall('x',655,133,430,[window(148,242),window(256,334)],true),
  wall('x',655,430,460),
  wall('x',659,526,938,[window(746,823),window(853,925)],true),
  wall('z',133,655,1023,[],true), wall('z',938,659,1023,[],true),
  ...[247,341].map(x => wall('z',x,655,811)),
  ...[631,737,844].map(x => wall('z',x,659,811)),
  wall('z',430,655,811,[door(660,680,-1),liftDoor(717,747,-1),door(785,805,-1)]),
  wall('z',544,659,811,[door(663,683,1),liftDoor(720,750,1),door(787,807,1)]),
  wall('x',705,341,430), wall('x',759,341,430),
  wall('x',710,544,631), wall('x',762,544,631),
  wall('x',811,133,430,[door(215,239,-1),door(311,334,-1)]),
  wall('x',811,544,938,[door(638,660,-1),door(746,767,-1),door(855,876,-1)]),
  wall('x',858,133,456,[door(214,237,1),door(328,350,1),door(421,443,1)]),
  wall('x',858,526,938,[door(534,555,1),door(735,757,1),door(910,930,1)]),
  ...[244,357,456,526].map(x => wall('z',x,858,1023)),
  wall('x',1023,133,456,[window(139,235),window(253,350),window(364,449)],true),
  wall('x',1023,526,938,[],true),
];

export const roomCenter = room => world([(room.bounds[0]+room.bounds[2])/2, (room.bounds[1]+room.bounds[3])/2]);
export const roomSize = room => [(room.bounds[2]-room.bounds[0])*scale[0], (room.bounds[3]-room.bounds[1])*scale[1]];

export function wallSegments(wall) {
  const parts = [];
  let cursor = wall.start;
  for (const opening of wall.openings) {
    if (opening.start > cursor) parts.push({start:cursor, end:opening.start, type:'solid'});
    parts.push(opening);
    cursor = opening.end;
  }
  if (cursor < wall.end) parts.push({start:cursor,end:wall.end,type:'solid'});
  return parts;
}

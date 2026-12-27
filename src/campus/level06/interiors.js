// Furnishing is illustrative. Room bounds and door openings stay independent.
function localBox(box,x,z,yaw) {
  const cos = Math.cos(yaw), sin = Math.sin(yaw);
  return (material,u,y,v,w,h,d,turn=0) =>
    box(material,x+cos*u+sin*v,y,z-sin*u+cos*v,w,h,d,yaw+turn);
}

function worktable(box,m,x,z,w,d) {
  box(m.desk,x,.76,z,w,.075,d);
  box(m.wood,x,.65,z+.16,w-.08,.15,.08);
  for (const dx of [-w/2+.09,w/2-.09]) {
    for (const dz of [-d/2+.08,d/2-.08]) box(m.metal,x+dx,.37,z+dz,.046,.73,.051);
  }
}

function chair(box,m,x,z,w=.43) {
  box(m.seat,x,.46,z,w,.08,.44);
  box(m.seat,x,.70,z+.19,w,.37,.058);
  for (const dx of [-w/2+.054,w/2-.054]) {
    for (const dz of [-.15,.15]) box(m.metal,x+dx,.23,z+dz,.04,.45,.042);
  }
}

function screen(box,m,x,z,index) {
  box(m.metal,x,1.01,z-.105,.53,.33,.071);
  box(m.screen,x,1.015,z-.065,.46,.264,.015);
  box(index%2?m.canvas:m.signal,x+.083,1.02,z-.054,.20,.105,.012);
  box(m.metal,x,.81,z-.089,.20,.065,.17);
  box(m.metal,x,.803,z+.175,.34,.021,.13);
}

export function furnishClassroom(box,m,room,x,z,width,depth) {
  const directions = {north:0,east:-Math.PI/2,south:Math.PI,west:Math.PI/2};
  const yaw = directions[room.board], turned = room.board==='east'||room.board==='west';
  const w = turned?depth:width, d = turned?width:depth;
  const place = localBox(box,x,z,yaw);
  const front = -d/2+.27, cols = Math.min(4,Math.max(2,Math.floor((w-1.8)/1.72)));
  const rowCount = Math.min(4,Math.max(2,Math.floor((d-2.25)/1.23)));
  const bench = room.furnishing==='benches', computer = room.furnishing==='lab';
  const span = Math.min(1.36,(w-1.58)/cols-.18);
  const boardWidth = Math.min(w*.53,3.72);
  place(m.slate,0,.89,front,boardWidth,.58,.12);
  place(m.paper,0,.89,front+.08,boardWidth-.13,.46,.036);
  place(m.seam,-boardWidth*.11,.87,front+.102,boardWidth*.48,.018,.013);
  place(m.plate,boardWidth*.28,.80,front+.10,.30,.047,.025);
  worktable(place,m,w*.19,front+1.0,1.19,.54);
  place(m.plate,w*.19,.816,front+.93,.31,.025,.23);
  place(m.rail,-w*.23,.45,front+.075,.55,.76,.15);
  place(m.paper,-w*.23,.78,front+.165,.48,.16,.035);
  // Narrow fabric noticeboard and clipped paper near the teaching area.
  place(m.plate,-w*.29,.98,front,.86,.31,.092);
  for(const dx of [-.24,0,.24])place(m.paper,-w*.29+dx,.98,front+.053,.14,.19,.019);
  if(room.furnishing==='open'){
    for(const x of [-w*.37,w*.37])for(const v of [-.4,d*.26])chair(place,m,x,v,.76);
    return;
  }
  for (let row=0; row<rowCount; row++) {
    const v = front+2.11+row*(d-3.20)/Math.max(rowCount,1);
    for (let col=0; col<cols; col++) {
      const u = (col-(cols-1)/2)*(span+.28);
      worktable(place,m,u,v,span,computer?.61:.48);
      if (bench) chair(place,m,u,v+.54,span*.87);
      else {
        chair(place,m,u-span*.23,v+.53);
        if (span>1.18 && !computer) chair(place,m,u+span*.23,v+.53);
      }
      if (computer) screen(place,m,u,v,col+row);
      else if ((col+row)%3!==0) {
        place(m.paper,u-.22,.812,v,.29,.018,.20,(col-row)*.08);
        place((col+row)%2?m.plate:m.signal,u+.23,.814,v+.02,.144,.035,.16);
      }
    }
  }
}

export function furnishHall(box,m,x,z,w,d) {
  // The long corridor wall keeps all three photographed doorways clear.
  box(m.wood,x+w*.34,.21,z,w*.21,.32,d*.61);
  box(m.slate,x+w*.36,.382,z,w*.16,.025,d*.46);
  for(const dz of [-.23,-.115,0,.115,.23])box(m.footlights,x+w*.24,.345,z+d*dz,.15,.09,.26);
  box(m.plate,x+w*.435,1.03,z,.18,1.32,d*.52);
  box(m.paper,x+w*.426,1.05,z,.028,1.06,d*.35);
  for (const side of [-1,1]) {
    box(m.metal,x+w*.40,.83,z+side*d*.238,.40,.92,.30);
    box(m.signal,x+w*.363,.86,z+side*d*.238,.032,.11,.065);
  }
  const seat = localBox(box,x-w*.035,z,Math.PI/2);
  for (let row=0; row<8; row++) {
    const v = -5+row*1.17;
    for (const bank of [-1,1]) for (let i=0; i<4; i++) {
      chair(seat,m,bank*(.66+i*.57),v,.46);
    }
  }
  worktable(box,m,x-w*.38,z+d*.215,1.24,.66);
  box(m.paper,x-w*.38,.813,z+d*.215,.44,.017,.32);
}

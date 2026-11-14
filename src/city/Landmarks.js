import * as THREE from 'three';
import { box, cylinder, rounded } from './MeshPrimitives.js';

function profile(parent, material, points, depth, z = 0) {
  const shape = new THREE.Shape(); points.forEach(([x, y], i) => i ? shape.lineTo(x, y) : shape.moveTo(x, y)); shape.closePath();
  const mesh = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: .04, bevelThickness: .04, bevelSegments: 1, steps: 1 }), material);
  mesh.position.z = z - depth / 2; mesh.castShadow = mesh.receiveShadow = true; parent.add(mesh); return mesh;
}
function beam(parent, material, a, b, thickness = .16) {
  const delta = new THREE.Vector3().subVectors(b, a), mesh = new THREE.Mesh(new THREE.BoxGeometry(thickness, delta.length(), thickness), material);
  mesh.position.copy(a).add(b).multiplyScalar(.5); mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize()); mesh.castShadow = true; parent.add(mesh);
}
function hull(root, m, w, depth, height, material = m.paper) {
  // Open doorway: split front walls, recessed inner wall and a real threshold.
  const f = depth / 2;
  box(root, m.concrete, w, .35, depth, 0, .175);
  box(root, material, .35, height, depth, -w / 2 + .175, height / 2);
  box(root, material, .35, height, depth, w / 2 - .175, height / 2);
  box(root, material, w, height, .35, 0, height / 2, -f + .175);
  for (const side of [-1, 1]) box(root, material, (w - 4.5) / 2, height, .35, side * (w + 4.5) / 4, height / 2, f - .175);
  box(root, material, 4.5, Math.max(.3, height - 3.7), .35, 0, 3.7 + Math.max(.3, height - 3.7) / 2, f - .175);
  box(root, m.ink, .16, 3.7, .8, -2.25, 1.85, f - .3); box(root, m.ink, .16, 3.7, .8, 2.25, 1.85, f - .3);
  // Two recessed sliding leaves; retained as rig nodes through static batching.
  const doors = new THREE.Group(); doors.name = 'EntranceDoors'; doors.userData.dynamic = true; root.add(doors);
  for (const s of [-1,1]) {
    const leaf = new THREE.Group(); leaf.name = s < 0 ? 'DoorLeft' : 'DoorRight'; leaf.position.x = s * 1.06; doors.add(leaf);
    box(leaf,m.ink,2.08,3.5,.13,0,1.8,f-1.5); box(leaf,m.glass,1.91,3.28,.15,0,1.8,f-1.41);
    cylinder(leaf,m.steel,.035,.65,-s*.82,1.7,f-1.26,8);
  }
  box(root, m.yellow, 4.8, .04, 1.7, 0, .38, f - .2);
  return f;
}
function windows(root, m, w, f, y = 3.2) {
  for (const side of [-1, 1]) for (let i = 0; i < 2; i++) {
    const x = side * (w * .25 + i * w * .11);
    box(root, m.ink, w * .15, 2.65, .12, x, y, f + .02);
    box(root, m.glass, w * .15 - .16, 2.4, .15, x, y, f + .1);
    box(root,m.paper,w*.15+.22,.12,.38,x,y-1.34,f+.16);
    box(root,m.steel,.05,2.4,.19,x,y,f+.15);
  }
}
function sign(root, m, text, subtitle, width, y, z, background = '#F2EBDD', color = '#242729') {
  box(root, m.ink, width + .3, width / 6 + .25, .2, 0, y, z);
  for(const s of[-1,1])box(root,m.steel,.10,width/6+1.1,.16,s*width*.35,y-.5,z-.17);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, width / 6), m.sign(text, { subtitle, background, color })); mesh.position.set(0, y, z + .18); root.add(mesh);
  mesh.name = 'StoreSign';
}

const builders = {
  printworks(root, m, w, depth, d) {
    const f = hull(root, m, w, depth, 7.6); windows(root, m, w, f, 4.7);
    for (const s of [-1, 1]) profile(root, m.roof, [[s * w / 2, 8], [s * w / 2, 9.2], [0, 10.4], [0, 8]], depth + .2);
    box(root, m.red, 14, .25, 3.4, -1, 4.2, f + .2).rotation.z = -.06;
    for (const x of [-7, 5]) cylinder(root, m.red, .12, 4.2, x, 2.1, f + 1.4);
    for(const x of[-10,-5,0,5,10]){box(root,m.ink,3.8,.75,.12,x,8.65,f+.19);box(root,m.glass,3.6,.56,.13,x,8.65,f+.27);}
    sign(root, m, d.sign, d.subtitle, 18, 7.35, f + .3, '#E83F36', '#F2EBDD');
  },
  'truss-hall'(root, m, w, depth, d) {
    const f = hull(root, m, w, depth, 9, m.brick || m.red); windows(root, m, w, f, 4.5);
    profile(root, m.roof, [[-w / 2 - .3, 9], [-w * .17, 14.8], [w / 2 + .3, 10.2], [w / 2 + .3, 9]], depth + .5);
    const v = (x, y) => new THREE.Vector3(x, y, f + .4);
    beam(root, m.paper, v(-w / 2, 9), v(-w * .17, 14.5), .22); beam(root, m.paper, v(-w * .17, 14.5), v(w / 2, 10), .22); beam(root, m.ink, v(-w / 2, 9), v(w / 2, 9), .22);
    for (let x = -w / 2 + 3; x < w / 2; x += 5) beam(root, m.steel, v(x, 9), v(-w * .17, 14.3), .1);
    for (const x of [-3.5, 3.5]) box(root, m.ink, 1.5, 5.5, .4, x, 2.75, f + .3);
    sign(root, m, d.sign, d.subtitle, 23, 7, f + .6);
  },
  'ticket-pavilion'(root, m, w, depth, d) {
    const f = hull(root, m, w, depth, 5.6); windows(root, m, w, f, 2.8);
    // Rounded canopy ends and scalloped leading edge give the ticket house a low civic silhouette.
    box(root, m.yellow, w - 2, .35, depth + 1, 0, 6.2);
    for (const s of [-1, 1]) cylinder(root, m.yellow, 1.1, .35, s * (w / 2 - 1), 6.2, 0, 24).scale.z = depth / 2;
    for (let x = -w / 2 + 2; x < w / 2 - 1; x += 3.8) {
      box(root, m.yellow, 3.6, .2, 2.8, x, 4, f + .4); cylinder(root, m.red, .09, 4, x - 1.5, 2, f + 1.6);
    }
    sign(root, m, d.sign, d.subtitle, 21, 7.3, f + .2);
  },
  'folded-roof'(root, m, w, depth, d) {
    const f = hull(root, m, w, depth, 6.8); box(root, m.glass, w - 1, 3.1, .1, 0, 4.9, f + .1);
    for (let x = -w / 2 + 1; x < w / 2; x += 4) box(root, m.sage, .22, 7.8, 2, x, 3.9, f + .4);
    profile(root, m.paper, [[-w / 2 - .2, 8], [-w / 2 - .2, 10.8], [0, 8.6], [0, 8]], depth + .4);
    profile(root, m.paper, [[0, 8], [0, 8.6], [w / 2 + .2, 10.8], [w / 2 + .2, 8]], depth + .4);
    box(root, m.yellow, 6, .2, 3, 0, 4, f + .25);
    sign(root, m, d.sign, d.subtitle, 20, 7.9, f + .6);
  },
  'station-mast'(root, m, w, depth, d) {
    const f = hull(root, m, w, depth, 5.7); windows(root, m, w, f, 3);
    box(root, m.roof, w + .4, .32, depth + .5, 0, 6.1);
    box(root, m.yellow, w - 2, .2, 3.2, 0, 4.1, f + .3);
    box(root, m.ink, 2.3, 16.3, 2.3, w / 2 - 2.5, 8.15, -depth / 2 + 2);
    box(root, m.yellow, 1, 13.8, 2.5, w / 2 - 2.5, 8, -depth / 2 + 2);
    sign(root, m, d.sign, d.subtitle, 20, 7.8, f + .3);
    const board = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 1.12), m.sign('DATE TBA')); board.position.set(-w / 2 + 4, 2.8, f + .2); root.add(board);
  },
  'garage-loft'(root, m, w, depth, d) {
    const f = hull(root, m, w, depth, 5.8, m.sage);
    for (const x of [-w * .31, w * .31]) {
      box(root, m.ink, 5.4, 4.7, .2, x, 2.5, f + .08);
      for (let y = .6; y < 4.8; y += .5) box(root, m.roof, 5, .38, .12, x, y, f + .2);
    }
    box(root, m.paper, w * .5, 3, depth * .55, -w * .2, 7.6, -depth * .18);
    box(root, m.glass, w * .43, 1.8, .12, -w * .2, 7.6, depth * .095);
    box(root, m.roof, w * .55, .25, depth * .6, -w * .2, 9.2, -depth * .18);
    box(root, m.sage, w, .3, 2.5, 0, 5.9, f + .4).rotation.x = .12;
    sign(root, m, d.sign, d.subtitle, Math.min(17, w - 1), 6.9, f + .5,'#8DAE9B');
  },
  sawtooth(root, m, w, depth, d) {
    const f = hull(root, m, w, depth, 6.7); windows(root, m, w, f, 3.6);
    for (let i = 0; i < 3; i++) { const a = -w / 2 + w / 3 * i, b = a + w / 3; profile(root, i % 2 ? m.sage : m.roof, [[a, 7], [a, 10.7], [b, 7.8], [b, 7]], depth + .3); }
    for (let i = 0; i < 10; i++) for (let row = 0; row < 2; row++) box(root, (i + row) % 2 ? m.ink : m.paper, 1.2, .03, .9, (i - 4.5) * 1.2, .2, f + .5 + row * .9);
    sign(root, m, d.sign, d.subtitle, Math.min(21, w - 1), 7.3, f + .4, '#F2D44B');
    box(root, m.red, .25, 5.5, 1.5, w / 2 - .7, 6.5, f + 1);
  },
  'terraced-pavilion'(root, m, w, depth, d) {
    const f = hull(root, m, w, depth, 6.2); windows(root, m, w, f, 3.2);
    box(root, m.sage, w * .72, 3.3, depth * .7, -w * .08, 7.8, -depth * .1);
    box(root, m.paper, w * .4, 2.4, depth * .45, -w * .14, 10.5, -depth * .22);
    box(root,m.ink,w*.63,1.7,.14,-w*.08,7.8,depth*.25+.08);box(root,m.glass,w*.61,1.5,.15,-w*.08,7.8,depth*.25+.17);
    box(root,m.ink,w*.33,1.25,.14,-w*.14,10.5,depth*.005+.08);box(root,m.glass,w*.31,1.05,.15,-w*.14,10.5,depth*.005+.17);
    for(let x=-w*.34;x<w*.23;x+=2.4)box(root,m.paper,.09,1.7,.2,x,7.8,depth*.25+.23);
    for (const x of [-w / 2 + 1, -w / 4, w / 4, w / 2 - 1]) box(root, m.paper, .35, 4, 2, x, 2, f + .6);
    box(root, m.paper, w, .28, 2.6, 0, 4.1, f + .4);
    for (let i = 0; i < 3; i++) box(root, m.concrete, 8, .12, 1.8 - i * .4, 0, .08 + i * .1, f + .5);
    sign(root, m, d.sign, 'COLLEGE INFORMATION / FICTIONAL PAVILION', 19, 6.5, f + .5);
  },
};

export function buildLandmark(d, m) {
  const root = new THREE.Group(); root.name = `store:${d.id}`; root.position.set(d.x, 0, d.z);
  root.rotation.y = { S: 0, N: Math.PI, E: Math.PI / 2, W: -Math.PI / 2 }[d.front];
  const side = ['E', 'W'].includes(d.front), w = side ? d.depth : d.width, depth = (side ? d.width : d.depth) - 4;
  Object.assign(root.userData, { storeId: d.id, architecture: d.architecture, artStatus: d.artStatus });
  const build = builders[d.architecture]; if (!build) throw Error(`Missing architecture: ${d.architecture}`); build(root, m, w, depth, d);
  facadeDetails(root,m,w,depth,d);
  const entrance = new THREE.Object3D(); entrance.name = 'Entrance'; entrance.position.set(0, .14, depth / 2); root.add(entrance);
  return root;
}

function placard(root,m,text,sub,x,y,z,width=4,background='#F2EBDD') {
  rounded(root,m.ink,width+.12,width/4+.12,.12,.03,x,y,z);
  const face=new THREE.Mesh(new THREE.PlaneGeometry(width,width/4),m.sign(text,{subtitle:sub,background}));face.position.set(x,y,z+.075);root.add(face);return face;
}
function facadeDetails(root,m,w,depth,d) {
  const f=depth/2,accent=({hq:m.red,events:m.red,registration:m.yellow,campus:m.sage,schedule:m.yellow,media:m.sage,arcade:m.red,tsdc:m.sage})[d.id];
  // Continuous plinth, shadow reveals and rainwater hardware ground each elevation.
  for(const s of[-1,1]) {
    box(root,m.concrete,(w-5)/2,.45,.46,s*(w+5)/4,.57,f-.12);
    cylinder(root,m.roof,.07,5.3,s*(w/2-.48),2.9,f+.09,10);
    box(root,m.roof,.42,.14,.32,s*(w/2-.48),.38,f+.15);
    for(let z=-depth/2+2;z<f-1;z+=4)box(root,m.concrete,.07,4.8,.06,s*(w/2+.01),2.8,z);
  }
  rounded(root,m.ink,4.7,.16,.7,.035,0,3.72,f-.6);
  placard(root,m,'ENTER ↗','PARK / PRESS E',0,3.32,f-.5,2.8,'#F2D44B');
  const threshold=new THREE.Group();threshold.name='InteractionThreshold';threshold.userData.dynamic=true;root.add(threshold);
  const thresholdPaint=m.assets.material(accent.clone());thresholdPaint.emissive.copy(thresholdPaint.color);thresholdPaint.emissiveIntensity=0;
  for(const s of[-1,1]){const stripe=box(threshold,thresholdPaint,.08,.025,1.9,s*2.45,.41,f-.1);stripe.name='ThresholdStripe';}
  // Door-side printed identity and information are original artwork, not fake event posters.
  placard(root,m,'ENVISION','TAKE YOUR OWN ROUTE',-w/2+2.8,2.2,f+.25,3.5);
  placard(root,m,String(d.id==='hq'?'01':d.id==='events'?'02':d.id==='registration'?'03':d.id==='campus'?'04':d.id==='schedule'?'05':d.id==='media'?'06':d.id==='arcade'?'07':'08'),'DISTRICT DIRECTORY',w/2-2.5,1.5,f+.25,2.6);
  if(d.id==='hq') {
    for(let x=-w/2+1;x<w/2;x+=1.7)box(root,m.steel,.08,.13,depth+.3,x,8.16);
    for(const x of[-9,9]){box(root,m.red,.18,1.5,.16,x,6.8,f+.3);box(root,m.red,1.5,.18,.16,x,6.8,f+.3);}
    placard(root,m,'IDEAS LIVE HERE','ABOUT / VISION',-7.2,1.5,f+.26,5.2,'#E83F36');
  } else if(d.id==='events') {
    for(const x of[-w/2+1.2,w/2-1.2]){box(root,m.red,1.0,6.8,.35,x,4,f+.25);box(root,m.yellow,.14,6,.37,x-.22,4,f+.25);}
    for(const s of[-1,1])for(let i=0;i<5;i++)box(root,m.ink,.04,2.3,.20,s*(w*.25)+i*.27,4.5,f+.2);
  } else if(d.id==='registration') {
    for(const s of[-1,1]){const ring=new THREE.Mesh(new THREE.TorusGeometry(.78,.10,8,32),m.red);ring.position.set(s*6.4,2.65,f+.34);root.add(ring);box(root,m.paper,2.3,.18,1.3,s*6.4,1.7,f+.5);}
    placard(root,m,'MAKE YOUR MARK','REGISTRATION',0,5.15,f+.25,8,'#F2D44B');
  } else if(d.id==='campus') {
    for(let x=-w/2+1;x<w/2;x+=4)box(root,m.steel,.05,3.1,.12,x+1.6,4.9,f+.22);
    // A symbolic directory graphic; it deliberately contains no fictional campus layout.
    placard(root,m,'FIND YOUR WAY','FLOORS / ROOMS / VENUES',-7,1.5,f+.3,5,'#8DAE9B');
    box(root,m.yellow,.18,1.9,.18,w*.28,2.4,f+.35);box(root,m.yellow,1.9,.18,.18,w*.28,2.4,f+.35);
  } else if(d.id==='schedule') {
    for(let i=0;i<4;i++)box(root,i%2?m.sage:m.ink,4.4,.12,.15,-w/2+4,1.1+i*.28,f+.22);
    placard(root,m,'NEXT UP','OFFICIAL TIMES PENDING',w*.25,2.3,f+.26,5,'#F2D44B');
  } else if(d.id==='media') {
    for(let x=-w*.4;x<w*.05;x+=1.8)box(root,m.ink,.07,1.8,.19,x,7.6,depth*.095+.1);
    for(const x of[-w*.31,w*.31]){cylinder(root,m.steel,.07,5,x-2.8,2.5,f+.35,10);box(root,m.yellow,5.6,.15,.25,x,5.0,f+.25);}
    placard(root,m,'COLLECT THE MOMENT','PHOTO / FILM',0,4.7,f+.3,6,'#8DAE9B');
  } else if(d.id==='arcade') {
    for(const x of[-w*.29,w*.29]){profile(root,m.red,[[x-1,0.5],[x-1,2.8],[x+.65,3.1],[x+1,2.3],[x+1,.5]],.7,f-.7);box(root,m.ink,1.3,.85,.08,x,2.18,f-.25);box(root,m.yellow,.8,.07,.35,x,1.5,f-.02);}
    placard(root,m,'PRESS / PLAY','ORIGINAL MINI-GAMES',0,5.3,f+.3,8,'#F2D44B');
  } else if(d.id==='tsdc') {
    for(const s of[-1,1]){box(root,m.concrete,4,.6,1.0,s*w*.27,.5,f+1);for(let i=0;i<5;i++)cylinder(root,m.sage,.22,.65,s*w*.27-1.4+i*.7,1.1,f+1,8);}
    for(let x=-w*.4;x<w*.3;x+=2.2)box(root,m.ink,.06,.65,depth*.3,x,9.6,-depth*.1);
    placard(root,m,'TSDC / MUMBAI','FICTIONAL CITY PAVILION',0,4.9,f+.31,8);
  }
}

import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import {FurnitureFactory} from '../live/FurnitureFactory.js';
import {footprint, circulation, rooms, wallSegments, walls, world, roomCenter, roomSize} from './layout.js';
import {furnishClassroom, furnishHall} from './interiors.js';
import {buildSigns} from './signage.js';

const shape = points => new THREE.Shape(points.map(point => {
  const [x,z] = world(point);
  return new THREE.Vector2(x,-z);
}));
const rectangle = ([x,z,right,bottom]) => [[x,z],[right,z],[right,bottom],[x,bottom]];
const wallHeight = 1.23;

function tiles(color, joint, metre) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const g = canvas.getContext('2d');
  g.fillStyle = color;
  g.fillRect(0,0,128,128);
  g.fillStyle = '#ffffff22';
  g.fillRect(2,2,60,60);
  g.fillRect(66,66,60,60);
  g.fillStyle = '#6357480c';
  g.fillRect(66,2,60,60);
  g.fillRect(2,66,60,60);
  g.strokeStyle = joint;
  g.lineWidth = 1.3;
  g.strokeRect(0,0,64,64);
  g.strokeRect(64,64,64,64);
  const pixels = g.getImageData(0,0,128,128);
  for (let i=0; i<pixels.data.length; i+=4) {
    const grain = (Math.imul(i+31,0x85ebca6b) >>> 28) - 7;
    for (let c=0; c<3; c++) pixels.data[i+c] += grain*.64;
  }
  g.putImageData(pixels,0,0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(.5/metre,.5/metre);
  texture.anisotropy = 4;
  return texture;
}

export function buildArchitecture(scene) {
  const root = new THREE.Group();
  root.name = 'Level 06 cutaway';
  scene.add(root);
  const resources = new Set();
  const mat = (color, props={}) => {
    const value = new THREE.MeshStandardMaterial({color,roughness:.82,...props});
    resources.add(value);
    return value;
  };
  const tileMat = (color, joint, metre) => {
    const map = tiles(color,joint,metre);
    resources.add(map);
    return mat('#ffffff',{map});
  };
  const m = {
    base:mat('#274456'), layer:mat('#ccd5cf'), plaster:mat('#f3e9d6'),
    coping:mat('#fff4db'), skirting:mat('#819295'), seam:mat('#aac0bc'),
    floor:tileMat('#e2cda9','#ab9380',.68), hall:tileMat('#c6d6c6','#8aab9e',.78),
    circulation:tileMat('#d4cebb','#a8a59a',.66), wet:tileMat('#afc2bd','#8faaa9',.48),
    slate:mat('#607c7b'), wood:mat('#a46f46'), desk:mat('#c18d56'),
    metal:mat('#3d4f52',{metalness:.28}), seat:mat('#446967'),
    paper:mat('#f3efdf'), glass:mat('#afcfce',{transparent:true,opacity:.48,depthWrite:false,roughness:.22}),
    plate:mat('#12385d'), rail:mat('#9ba8a8',{metalness:.46}), lift:mat('#b4b7af',{metalness:.55,roughness:.47}),
    screen:mat('#284d66',{emissive:'#285f7a',emissiveIntensity:.2}),
    signal:mat('#e9af42'), muted:mat('#a26f55'), canvas:mat('#c0d4cb'), ceramic:mat('#eeede4'),
    footlights:mat('#c38d43',{emissive:'#ffba52',emissiveIntensity:.13}),
  };
  // One merged floor per finish. Rooms keep independent data for later picking.
  const floorShape = (polygons, material, height) => {
    const geometry = new THREE.ShapeGeometry(polygons.map(shape));
    geometry.rotateX(-Math.PI/2);
    const floor = new THREE.Mesh(geometry,material);
    floor.position.y = height;
    floor.receiveShadow = true;
    root.add(floor);
    resources.add(geometry);
  };
  const slab = (top,depth,material) => {
    const geometry = new THREE.ExtrudeGeometry(shape(footprint),{depth,bevelEnabled:false});
    geometry.rotateX(-Math.PI/2);
    const mesh = new THREE.Mesh(geometry,material);
    mesh.position.y = top-depth;
    mesh.receiveShadow = mesh.castShadow = true;
    root.add(mesh);
    resources.add(geometry);
  };
  slab(-.04,.78,m.base);
  slab(.045,.14,m.layer);
  floorShape(circulation.map(rectangle),m.circulation,.052);
  for (const [kind, material] of [['classroom',m.floor],['hall',m.hall],['washroom',m.wet],['lift',m.slate],['unconfirmed',m.circulation]]) {
    floorShape(rooms.filter(room => room.kind===kind).map(room=>rectangle(room.bounds)),material,.054);
  }

  const batch = new FurnitureFactory(root,resources);
  const box = batch.box.bind(batch);
  const wallsForSection=[];
  function along(wall,start,end) {
    const at = value => world(wall.axis==='x' ? [value,wall.position] : [wall.position,value]);
    const [ax,az] = at(start), [bx,bz] = at(end);
    return {x:(ax+bx)/2,z:(az+bz)/2,length:Math.hypot(bx-ax,bz-az),yaw:wall.axis==='x'?0:Math.PI/2};
  }
  for (const wall of walls) {
    const thickness = wall.exterior ? .28 : .20;
    for (const part of wallSegments(wall)) {
      const {x,z,length,yaw} = along(wall,part.start,part.end);
      if (part.type==='solid') {
        wallsForSection.push({x,z,length,thickness,yaw,axis:wall.axis});
        box(m.skirting,x,.14,z,length,.20,thickness+.04,yaw);
      } else if (part.type==='window') {
        box(m.plaster,x,.31,z,length,.62,thickness,yaw);
        box(m.skirting,x,.14,z,length,.20,thickness+.04,yaw);
        box(m.rail,x,.63,z,length,.06,thickness+.05,yaw);
        box(m.glass,x,.88,z,length,.46,.04,yaw);
        box(m.rail,x,1.125,z,length,.055,.085,yaw);
        for (let i=0; i<=Math.ceil(length/.92); i++) {
          const dx = length*(i/Math.ceil(length/.92)-.5);
          box(m.rail,x+Math.cos(yaw)*dx,.88,z-Math.sin(yaw)*dx,.047,.50,.075,yaw);
        }
      } else {
        const c = Math.cos(yaw), s = Math.sin(yaw), lift = part.type==='lift';
        for (const side of [-1,1]) {
          const offset = side*(length/2-.035);
          box(lift?m.rail:m.wood,x+c*offset,.67,z-s*offset,.068,1.25,thickness+.03,yaw);
        }
        box(lift?m.lift:m.rail,x,.06,z,length,.028,.26,yaw);
        if (lift) {
          box(m.lift,x,.67,z,length-.12,1.17,.08,yaw);
          box(m.metal,x,.67,z,.016,1.14,.10,yaw);
          box(m.signal,x,.89,z+.63,.10,.18,.17,yaw);
        } else {
          const offset = length*.42;
          const direction = part.direction*.5*length;
          const hinge = part.direction*offset;
          box(m.wood,x+c*hinge+s*direction,.55,z-s*hinge+c*direction,.065,1,length*.83,yaw);
          box(m.rail,x+c*hinge+s*direction*1.66,.69,z-s*hinge+c*direction*1.66,.105,.06,.055,yaw);
        }
      }
    }
  }

  const monitors=new Map();
  for (const room of rooms) {
    const [x,z] = roomCenter(room);
    const [w,d] = roomSize(room);
    if (room.kind==='classroom') {
      const screen=room.furnishing==='lab'?mat('#284d66',{emissive:'#2a83b3',emissiveIntensity:.11}):m.screen;
      if(room.furnishing==='lab')monitors.set(room.id,screen);
      furnishClassroom(box,{...m,screen},room,x,z,w,d);
    }
    if (room.kind==='hall') furnishHall(box,m,x,z,w,d);
    if (room.kind==='stairs') {
      box(m.slate,x,.075,z,w,.07,d);
      for (let step=0; step<9; step++) {
        const offset = (step-4)*d/9, height = .19+step*.095;
        box(m.layer,x-w*.247,height/2,z+offset,w*.46,height,d/9+.015);
        box(m.layer,x+w*.247,height/2,z-offset,w*.46,height,d/9+.015);
      }
      for (const dx of [-w*.48,0,w*.48]) {
        box(m.rail,x+dx,1.21,z,.063,.07,d+.10);
        for (const dz of [-d*.44,0,d*.44]) box(m.rail,x+dx,.69,z+dz,.055,1.03,.055);
      }
    }
    // Generic sink fittings are illustrative. Partitions and cubicles await an interior reference.
    if (room.kind==='washroom') {
      for (let i=-1; i<=1; i++) {
        box(m.layer,x+i*.84,.45,z-d*.36,.64,.80,.51);
        box(m.ceramic,x+i*.84,.89,z-d*.36,.68,.10,.55);
        box(m.rail,x+i*.84,.99,z-d*.36-.21,.065,.13,.065);
      }
    }
  }
  for (const point of [[481,543],[494,755],[293,835],[677,835],[792,835]]) {
    const [x,z] = world(point);
    const rotate = point[1]===835;
    box(m.signal,x,.059,z,.09,.008,.50,rotate?Math.PI/2:0);
    box(m.signal,x+(rotate?.21:0),.060,z-(rotate?0:.21),.075,.009,.24,Math.PI/4);
    box(m.signal,x+(rotate?.21:0),.060,z-(rotate?0:.21),.075,.009,.24,-Math.PI/4);
  }
  for (const point of [[134,833],[937,833],[530,910]]) {
    const [x,z] = world(point);
    box(m.muted,x,.67,z,.12,.44,.36);
    box(m.paper,x,.70,z+.17,.10,.22,.018);
  }
  batch.finish();
  buildSigns(root,resources);
  const flagCanvas=document.createElement('canvas');
  flagCanvas.width=256;flagCanvas.height=80;
  const flagInk=flagCanvas.getContext('2d');
  flagInk.fillStyle='#075698';flagInk.fillRect(0,0,256,80);
  flagInk.fillStyle='#ffce66';flagInk.fillRect(0,0,17,80);
  flagInk.fillStyle='#fff4de';flagInk.font='bold 29px sans-serif';flagInk.fillText('ENVISION',38,47);
  flagInk.fillStyle='#d8eaf5';flagInk.fillRect(39,57,143,3);
  const flagInkMap=new THREE.CanvasTexture(flagCanvas);
  flagInkMap.colorSpace=THREE.SRGBColorSpace;
  const flagMaterial=new THREE.MeshBasicMaterial({map:flagInkMap,side:THREE.DoubleSide});
  const flagGeometry=new THREE.PlaneGeometry(1.35,.42);
  const activityFlags=new Map();
  for(const room of rooms.filter(r=>['classroom','hall'].includes(r.kind))) {
    const [x,z]=roomCenter(room);
    const [,roomDepth]=roomSize(room);
    const flag=new THREE.Mesh(flagGeometry,flagMaterial);
    flag.position.set(x-.88,.76,z+roomDepth/2-.155);
    flag.rotation.y=Math.PI;
    flag.visible=false;
    root.add(flag);activityFlags.set(room.id,flag);
  }
  for(const resource of [flagInkMap,flagMaterial,flagGeometry])resources.add(resource);
  function setActivity(entries) {
    const active=new Map(entries.filter(e=>['scheduled','live','gathering'].includes(e.crowdState))
      .map(e=>[e.roomId,e]));
    for(const [id,flag] of activityFlags)flag.visible=active.has(id);
    for(const [id,monitor] of monitors)monitor.emissiveIntensity=active.get(id)?.behavior==='gaming'?.9:.11;
    m.footlights.emissiveIntensity=active.get('exam-hall')?.behavior==='performance'?1.05:.13;
  }
  const wallGeometry=new THREE.BoxGeometry(1,1,1);
  const plaster=new THREE.InstancedMesh(wallGeometry,m.plaster,wallsForSection.length);
  const coping=new THREE.InstancedMesh(wallGeometry,m.coping,wallsForSection.length);
  for(const mesh of [plaster,coping]){mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);}
  const transform=new THREE.Object3D();
  const sectionMatrix=(mesh,i,w,height,y,depth)=>{
    transform.position.set(w.x,y,w.z);
    transform.rotation.set(0,w.yaw,0);
    transform.scale.set(w.length+.024,height,depth);
    transform.updateMatrix();
    mesh.setMatrixAt(i,transform.matrix);
  };
  let sectionKey;
  function section(id,camera) {
    const xSide=Math.sign(camera?.position.x??1),zSide=Math.sign(camera?.position.z??1);
    const key=[id,xSide,zSide].join('|');
    if(sectionKey===key)return false;
    sectionKey=key;
    const selected=rooms.find(room=>room.id===id);
    const left=selected?world(selected.bounds):null,right=selected?world(selected.bounds.slice(2)):null;
    wallsForSection.forEach((wall,index)=>{
      let cut=false;
      if(selected) {
        const edge=wall.axis==='x'?(zSide>0?right[1]:left[1]):(xSide>0?right[0]:left[0]);
        const across=wall.axis==='x'?wall.z:wall.x,along=wall.axis==='x'?wall.x:wall.z;
        const i=wall.axis==='x'?0:1;
        cut=Math.abs(across-edge)<.1&&along>left[i]-.18&&along<right[i]+.18;
      }
      const h=cut?.66:wallHeight;
      sectionMatrix(plaster,index,wall,h,h/2,wall.thickness);
      sectionMatrix(coping,index,wall,.05,h+.025,wall.thickness+.032);
    });
    plaster.instanceMatrix.needsUpdate=coping.instanceMatrix.needsUpdate=true;
    return true;
  }
  section(null);
  plaster.computeBoundingSphere();coping.computeBoundingSphere();
  resources.add(wallGeometry);
  return {
    root,section,setActivity,
    dispose() {
      root.traverse(mesh => { if (mesh.isInstancedMesh) mesh.dispose(); });
      for (const resource of resources) resource.dispose();
      root.removeFromParent();
    },
  };
}

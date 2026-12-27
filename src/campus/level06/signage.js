import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import {rooms, roomCenter, walls, world} from './layout.js';

export function buildSigns(root,resources) {
  const columns=4, rows=6, tileWidth=180, tileHeight=62;
  const canvas = document.createElement('canvas');
  canvas.width = columns*tileWidth;
  canvas.height = rows*tileHeight;
  const ctx = canvas.getContext('2d');
  const positions=[], uvs=[], indices=[];

  function sign(text,x,z,width,depth,{yellow=false,yaw=0,height=.070}={}) {
    const index = positions.length/12;
    const col = index%columns, row = Math.floor(index/columns);
    const u = col*tileWidth, v = row*tileHeight;
    ctx.fillStyle = yellow?'#f4c361':'#1c3b51';
    ctx.fillRect(u+3,v+3,tileWidth-6,tileHeight-6);
    ctx.strokeStyle = yellow?'#a97835':'#b9cac6';
    ctx.strokeRect(u+6,v+6,tileWidth-12,tileHeight-12);
    ctx.fillStyle = yellow?'#152b3e':'#fff2d6';
    ctx.font = `bold ${text.length<7?37:text.length<14?23:17}px system-ui`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text,u+tileWidth/2,v+tileHeight/2,tileWidth-20);
    for (const [px,pz] of [[-width/2,-depth/2],[-width/2,depth/2],[width/2,depth/2],[width/2,-depth/2]]) {
      positions.push(x+Math.cos(yaw)*px+Math.sin(yaw)*pz,height,z-Math.sin(yaw)*px+Math.cos(yaw)*pz);
    }
    const left = (u+3)/canvas.width, right = (u+tileWidth-3)/canvas.width;
    const top = 1-(v+3)/canvas.height, bottom = 1-(v+tileHeight-3)/canvas.height;
    uvs.push(left,top,left,bottom,right,bottom,right,top);
    const start = index*4;
    indices.push(start,start+1,start+2,start,start+2,start+3);
  }

  for (const room of rooms.filter(room=>room.kind==='classroom')) {
    const [x,z,right,bottom] = room.bounds;
    // Position the number plate beside that room's measured doorway.
    const wall = walls.find(wall=>wall.openings.some(part=>isEntrance(wall,part)));
    const entrance = wall.openings.find(part=>isEntrance(wall,part));
    const xWall = wall.axis==='x', center = (entrance.start+entrance.end)/2;
    const [px,pz] = world(xWall?[center,wall.position]:[wall.position,center]);
    const step = entrance.direction*.54;
    sign(room.label,px+(xWall?0:step),pz+(xWall?step:0),.72,.32,{yellow:true,yaw:xWall?0:Math.PI/2});
    function isEntrance(wall,part) {
      if (part.type!=='door') return false;
      const horizontal = wall.axis==='x';
      const shared = part.direction===1?(horizontal?z:x):(horizontal?bottom:right);
      return wall.position===shared&&part.start>=(horizontal?x:z)&&part.end<=(horizontal?right:bottom);
    }
  }
  for (const room of rooms.filter(room=>room.kind==='lift'||room.kind==='washroom')) {
    const [x,z] = roomCenter(room);
    sign(room.label.toUpperCase(),x,z,room.kind==='lift'?1.86:3.12,room.kind==='lift'?.53:.72);
  }
  for (const [text,point] of [['LIFT LOBBY',[489,744]],['MAIN CORRIDOR',[552,832]],['UPPER STAIR',[492,433]],['LOWER STAIR',[491,873]]]) {
    const [x,z] = world(point);
    sign(text,x,z,2.32,.61);
  }
  const atlas = new THREE.CanvasTexture(canvas);
  atlas.colorSpace = THREE.SRGBColorSpace;
  atlas.minFilter = THREE.LinearFilter;
  atlas.anisotropy = 4;
  const material = new THREE.MeshBasicMaterial({map:atlas});
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
  geometry.setIndex(indices);
  const mesh = new THREE.Mesh(geometry,material);
  mesh.name = 'Photographed wayfinding and provisional classroom plates';
  root.add(mesh);
  for (const resource of [atlas,material,geometry]) resources.add(resource);
}

import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import {FurnitureFactory} from './FurnitureFactory.js';
export class FloorBuilder{
 constructor(scene,config){this.config=config;this.root=new THREE.Group();this.root.name='PrototypeSixthFloor';scene.add(this.root);this.resources=new Set();this.walls=[];this.fans=[];this.rooms=new Map();
  const mat=(color,other={})=>{const m=new THREE.MeshStandardMaterial({color,roughness:.82,...other});this.resources.add(m);return m;};
  this.materials={slab:mat('#697d89'),tile:mat('#eee7d8'),corridor:mat('#c9d8d4'),wall:mat('#f8f1e1'),trim:mat('#89a9b2'),wood:mat('#b7804c'),metal:mat('#40515d',{metalness:.2}),seat:mat('#32616d'),paper:mat('#faf8ef'),screen:mat('#184774',{emissive:'#0866a4',emissiveIntensity:.3}),glass:mat('#9fc8d9',{transparent:true,opacity:.45,metalness:.1}),blue:mat('#046af8'),yellow:mat('#fbbc3c'),sage:mat('#8dae9b')};const m=this.materials;
  // Small raster pattern supplies grout without thousands of individual tile meshes.
  const tile=document.createElement('canvas');tile.width=tile.height=128;const g=tile.getContext('2d');g.fillStyle='#e6e3d8';g.fillRect(0,0,128,128);g.strokeStyle='#bec4be';g.lineWidth=2;g.strokeRect(0,0,128,128);g.strokeStyle='#f8f6ec';g.lineWidth=1;g.strokeRect(3,3,122,122);this.tileTexture=new THREE.CanvasTexture(tile);this.tileTexture.colorSpace=THREE.SRGBColorSpace;this.tileTexture.wrapS=this.tileTexture.wrapT=THREE.RepeatWrapping;this.tileTexture.repeat.set(43,27);m.tile.map=this.tileTexture;this.resources.add(this.tileTexture);
  const batch=new FurnitureFactory(this.root,this.resources),b=batch.box.bind(batch);b(m.slab,0,-.28,0,config.dimensions.width,.55,config.dimensions.depth);b(m.tile,0,.015,0,config.dimensions.width-.4,.05,config.dimensions.depth-.4);
  for(const c of config.corridors)b(m.corridor,c.x,.057,c.z,c.width,.06,c.depth);
  for(const room of config.rooms){const hit=new THREE.Mesh(new THREE.PlaneGeometry(room.width,room.depth),new THREE.MeshBasicMaterial({color:'#046af8',transparent:true,opacity:0,depthWrite:false}));hit.rotation.x=-Math.PI/2;hit.position.set(room.x,.085,room.z);hit.userData.roomId=room.id;this.root.add(hit);this.resources.add(hit.geometry);this.resources.add(hit.material);this.rooms.set(room.id,{hit,room});
   for(const wall of room.walls){const geom=new THREE.BoxGeometry(wall.axis==='x'?wall.length:.18,1,wall.axis==='z'?wall.length:.18);const mesh=new THREE.Mesh(geom,m.wall);mesh.position.set(wall.x,room.height/2,wall.z);mesh.scale.y=room.height;mesh.castShadow=mesh.receiveShadow=true;this.root.add(mesh);this.resources.add(geom);this.walls.push({mesh,room,wall});b(m.trim,wall.x,.14,wall.z,wall.axis==='x'?wall.length:.22,.2,wall.axis==='z'?wall.length:.22);}
   const door=room.door,cos=Math.cos(door.yaw),sin=Math.sin(door.yaw);for(const dx of[-door.width/2-.08,door.width/2+.08])b(m.wood,door.x+cos*dx,1.16,door.z-sin*dx,.13,2.32,.24,door.yaw);b(m.wood,door.x,2.38,door.z,door.width+.3,.14,.25,door.yaw);
   // Door leaves remain open into the room, clear of the central passage.
   b(m.wood,door.x+cos*(door.width/2-.03)-sin*.5,1.05,door.z-sin*(door.width/2-.03)-cos*.5,.08,2.05,1.05,door.yaw);
   for(const win of room.windows){b(m.glass,win.x,1.75,win.z,win.width,1.3,.12);for(const dx of[-win.width/2,0,win.width/2])b(m.trim,win.x+dx,1.75,win.z,.07,1.42,.2);for(const h of[1.06,2.44])b(m.trim,win.x,h,win.z,win.width,.07,.2);}
   // Far walls carry the board; near walls cut down with the viewing angle.
   b(m.trim,room.x,1.65,room.z+room.side*(room.depth/2-.15),4.5,1.25,.08);b(m.paper,room.x,1.65,room.z+room.side*(room.depth/2-.25),4.3,1.1,.035);
   b(m.wood,room.x,.78,room.z+room.side*(room.depth/2-1.45),2.4,.14,.8);for(const dx of[-.95,.95])b(m.metal,room.x+dx,.39,room.z+room.side*(room.depth/2-1.45),.08,.78,.6);
   room.desks.forEach(p=>batch.desk(p,m,room.furniture==='computer'||room.furniture==='design'));
   if(room.furniture==='performance'){b(m.wood,room.x,.2,room.z+room.side*(room.depth/2-1.6),4.8,.35,1.4);b(m.metal,room.x,1.25,room.side*8.7,.05,1.9,.05);}
   if(room.furniture==='puzzle')for(const dx of[-3.7,3.7]){b(m.wood,room.x+dx,.9,room.side*8,1.2,1.8,.7);for(const h of[.4,.9,1.4])b(m.paper,room.x+dx,h,room.side*7.6,.9,.12,.1);}
   // Room plate above the open portal, original type only.
   this.sign(`${room.number}`,room.x,2.72,room.door.z,1.3,.45,room.side<0?0:Math.PI);
   this.sign('DEMO / '+room.furniture.toUpperCase(),room.x+3,1.65,room.door.z-room.side*.12,2,.7,room.side<0?0:Math.PI);
   const fan=new THREE.Group();fan.position.set(room.x,2.7,room.z);const pole=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,.65,6),m.metal);pole.position.y=.25;fan.add(pole);this.resources.add(pole.geometry);for(let i=0;i<3;i++){const blade=new THREE.Mesh(new THREE.BoxGeometry(1.3,.035,.16),m.metal);blade.rotation.y=i*Math.PI*2/3;blade.position.set(Math.cos(blade.rotation.y)*.45,0,Math.sin(blade.rotation.y)*.45);fan.add(blade);this.resources.add(blade.geometry);}this.root.add(fan);this.fans.push(fan);
  }
  for(const stair of config.stairs){for(let i=0;i<stair.steps;i++)b(m.trim,stair.x,.08+i*.1,stair.z+2.2-i*.38,stair.width,.16,.45);for(const dx of[-1.5,1.5]){b(m.metal,stair.x+dx,.7,0,.06,.06,5.1);for(const z of[-2,-1,0,1,2])b(m.metal,stair.x+dx,.35,z,.05,.7,.05);}this.sign('STAIRS / DEMO',stair.x,1,-2.5,2.7,.55);}
  for(const e of config.elevators){b(m.metal,e.x,.12,e.z,e.width,.24,e.depth);b(m.trim,e.x+e.width/2,1.3,e.z,.16,2.6,e.depth);for(const side of[-1,1])b(m.trim,e.x,.65,e.z+side*e.depth/2,e.width,1.3,.15);b(m.metal,e.x-e.width/2,1.05,e.z,.12,2.1,2.3);b(m.paper,e.x-e.width/2-.07,1.05,e.z,.025,2.1,.035);b(m.yellow,e.x-e.width/2-.1,1.1,e.z+1.5,.1,.25,.2);this.sign('LIFT',e.x-e.width/2-.12,2.4,e.z,1.5,.3,Math.PI/2);}
  for(const x of[-20,20]){b(m.metal,x,.8,11.9,.07,.07,2.1);for(const z of[11,11.8,12.7])b(m.metal,x,.42,z,.06,.85,.06);}for(const z of[-12.5,12.5]){b(m.trim,0,.3,z,40,.6,.18);b(m.metal,0,.8,z,40,.06,.06);for(let x=-20;x<=20;x+=2)b(m.metal,x,.45,z,.045,.9,.045);}
  b(m.wood,-19.5,1.1,3.25,2.9,1.25,.12);for(const dx of[-.9,-.3,.3,.9])b(m.paper,-19.5+dx,1.15,3.33,.45,.8,.015);this.sign('NOTICE / DEMO',-19.5,1.85,3.33,2.8,.3);this.sign('ENVISION / LIVE CAMPUS',0,.6,13.55,12,.7,0);batch.finish();
 }
 sign(text,x,y,z,width,height,yaw=0){const c=document.createElement('canvas');c.width=512;c.height=128;const g=c.getContext('2d');g.fillStyle='#03275c';g.fillRect(0,0,512,128);g.fillStyle='#fbbc3c';g.font='bold 42px sans-serif';g.textAlign='center';g.fillText(text,256,82,490);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const material=new THREE.MeshBasicMaterial({map:t,side:THREE.DoubleSide});const geo=new THREE.PlaneGeometry(width,height),mesh=new THREE.Mesh(geo,material);mesh.position.set(x,y,z);mesh.rotation.y=yaw;this.root.add(mesh);for(const r of[t,geo,material])this.resources.add(r);}
 update(camera,dt,states,selected,hover,reduced){for(const w of this.walls){const near=(w.wall.x-w.room.x)*camera.position.x+(w.wall.z-w.room.z)*camera.position.z>.5,target=near?.62:w.wall.window?.95:w.room.height;w.mesh.scale.y+=(target-w.mesh.scale.y)*(reduced?1:1-Math.exp(-dt*8));w.mesh.position.y=w.mesh.scale.y/2;}
  for(const s of states){const r=this.rooms.get(s.room.id);const active=['scheduled','live'].includes(s.state);r.hit.material.color.set(s.state==='tentative'?'#fbbc3c':active?'#046af8':'#8cd4fc');r.hit.material.opacity=selected===s.room.id?.24:hover===s.room.id?.17:active?.12:s.state==='upcoming'?.05:0;}
  if(!reduced)for(const fan of this.fans)fan.rotation.y+=dt*.45;
 }
 dispose(){this.root.removeFromParent();for(const r of this.resources)r.dispose();this.resources.clear();}
}

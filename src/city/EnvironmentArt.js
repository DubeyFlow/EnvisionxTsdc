import * as THREE from 'three';
import { box,rounded,cylinder } from './MeshPrimitives.js';

// Authored positions keep props away from the shared drivable surface/proxies.
export function buildEnvironment(root,m,{legacyBackground=true}={}) {
  const crownMatrices=[],windowGeometry=new THREE.BoxGeometry(1.15,1.55,.06),matrix=new THREE.Object3D();
  for(const x of[-68,68])for(const z of[-32,20]) {
    box(root,m.concrete,.7,.14,.7,x,.1,z);box(root,m.steel,.18,.18,.18,x,4.5,z);
    const bracket=box(root,m.ink,1.5,.07,.12,x+.55,4.5,z);bracket.rotation.z=-.10;
  }
  // Street drainage and restrained surface repair: no obstacles on the road.
  for(const x of[-71.8,71.8])for(const z of[-28,28])for(let i=0;i<6;i++)box(root,m.ink,.32,.008,.055,x,.033,z+i*.13);
  for(const [x,z]of[[-22,-50],[28,50],[-75,17],[75,-19]]) {
    const cover=cylinder(root,m.roof,.40,.018,x,.035,z,24);cover.castShadow=false;
    for(const s of[-1,1])box(root,m.ink,.05,.009,.17,x+s*.18,.048,z);
  }
  // Original wayfinding, with no invented event advertising.
  for(const [x,z,rotation]of[[-54,40,0],[54,-40,Math.PI]]) {
    const sign=new THREE.Group();sign.position.set(x,0,z);sign.rotation.y=rotation;root.add(sign);
    cylinder(sign,m.ink,.065,3.0,0,1.5,0,10);
    const face=new THREE.Mesh(new THREE.PlaneGeometry(3.6,.9),m.sign('TAKE A TURN',{subtitle:'DISCOVER THE DISTRICT',background:'#F2D44B'}));face.position.set(0,2.6,.08);sign.add(face);
    box(sign,m.ink,3.7,1,.12,0,2.6);
  }
  if(legacyBackground){
  // Branching, layered crowns replace a single faceted oval; subtle colour variation.
  for(const [x,z]of[[-58,25],[58,25],[-58,-25],[58,-25],[-16,-26],[16,-26],[20,30],[-20,30]]) {
    cylinder(root,m.concrete,1.6,.24,x,.12,z,32);
    for(const s of[-1,1]){const branch=cylinder(root,m.roof,.10,1.8,x+s*.38,3.1,z,10);branch.rotation.z=s*.5;}
    for(const [dx,dy,dz,r]of[[-.9,4.0,0,1.45],[.9,4.3,.2,1.6],[0,5.2,0,1.6],[0,4.2,-.8,1.35]]) {
      matrix.position.set(x+dx,dy,z+dz);matrix.scale.set(r,r*.88,r);matrix.updateMatrix();crownMatrices.push(matrix.matrix.clone());
    }
  }
  const crowns=new THREE.InstancedMesh(new THREE.SphereGeometry(1,12,8),m.sage,crownMatrices.length);crowns.name='TreeCrowns';crowns.castShadow=crowns.receiveShadow=true;crownMatrices.forEach((v,i)=>crowns.setMatrixAt(i,v));crowns.computeBoundingSphere();root.add(crowns);
  // Background architecture is distant context, not destinations or campus replicas.
  for(const [x,z,w,h,d]of[[-143,-104,18,23,22],[-116,-113,24,31,18],[-86,-119,18,18,20],[-51,-120,26,27,16],[0,-123,28,35,20],[45,-119,22,21,18],[81,-117,18,29,20],[126,-106,25,25,20],[-151,-50,18,32,21],[151,-42,18,27,20],[-151,50,18,21,18],[150,52,18,35,20]]) {
    const group=new THREE.Group();group.position.set(x,0,z);group.scale.y=.7;group.userData.contextOnly=true;root.add(group);
    rounded(group,m.concrete,w,h,d,.18,0,h/2);box(group,m.paper,w+.5,.4,d+.5,0,h+.2);
    box(group,m.roof,w*.45,2,d*.55,-w*.12,h+1.2);
    const positions=[];for(let y=3;y<h-1;y+=3)for(let a=-w/2+1.5;a<w/2-1;a+=2.5)positions.push([a,y,d/2+.04]);
    const windows=new THREE.InstancedMesh(windowGeometry,m.windowLight||m.glass,positions.length);windows.name='BackgroundWindows';
    positions.forEach(([a,y,z],i)=>{matrix.position.set(a,y,z);matrix.scale.set(1,1,1);matrix.updateMatrix();windows.setMatrixAt(i,matrix.matrix);if(m.windowLight)windows.setColorAt(i,new THREE.Color(i%7<2?'#243343':i%5?'#f1c68c':'#4d9fbb'));});windows.computeBoundingSphere();
    const lod=new THREE.LOD();lod.name='BackgroundDetail';lod.addLevel(windows,0);lod.addLevel(new THREE.Group(),125,.1);group.add(lod);
  }
  }
  // Grounded plaza furnishings: slatted seat backs and restrained litter bins.
  for(const x of[-13,13])for(let i=0;i<3;i++)rounded(root,m.sage,5,.09,.10,.02,x,.88+i*.13,28.48);
  for(const x of[-17,17]){rounded(root,m.ink,.5,.85,.5,.06,x,.53,30);rounded(root,m.steel,.52,.07,.52,.025,x,.99,30);box(root,m.ink,.26,.01,.18,x,1.03,30);}
}

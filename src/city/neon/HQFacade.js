import * as THREE from 'three';
import { box, rounded, cylinder } from '../MeshPrimitives.js';
import { batch } from '../StaticBatch.js';
import { createNeonMaterials } from './NeonMaterials.js';
import { BroadcastGraphics } from './BroadcastGraphics.js';
import { HQ_ASSET } from './district-config.js';

export class HQFacade {
  constructor(destination, materials, billboards=null) {
    this.destination = destination; this.m = materials; this.n = createNeonMaterials(materials); this.root = new THREE.Group(); this.root.name = 'store:hq'; this.root.position.set(destination.x, 0, destination.z); this.root.rotation.y = Math.PI;
    this.root.userData = { storeId: 'hq', architecture: 'broadcast-house', artStatus: 'megakit-shell-with-authored-facade' };
    const root = this.root, n = this.n, fixed = new THREE.Group(); root.add(fixed);
    // A six-metre open entrance slot sits between two imported masonry towers.
    // All geometry stays inside the existing 30 x 22 m registered footprint.
    for (const side of [-1,1]) {
      rounded(fixed,n.metal,.65,5.8,2.0,.09,side*3.05,2.9,8);
      box(fixed,n.cyan,.065,5.2,.07,side*2.67,2.8,9.02).castShadow=false;
      box(fixed,n.concrete,5.8,.34,6.2,side*9,.17,5.9);
      for(let i=0;i<3;i++)box(fixed,n.metal,1.4,.10,5,side*(11.2+i*.45),4.5,6.2).rotation.z=side*.09;
    }
    rounded(fixed,n.metal,6.9,.65,2.5,.09,0,5.7,7.75); box(fixed,n.cyan,5.6,.07,.1,0,5.28,9.04).castShadow=false;
    box(fixed,n.dark,5.25,4.8,.35,0,2.5,5.6); box(fixed,n.concrete,5.7,.16,3.8,0,.08,7.2);
    // Cantilevered broadcast bridge and ribs, not an emissive box building.
    rounded(fixed,n.metal,26.6,.65,3.2,.12,0,10.1,6.65);
    for(let x=-12;x<=12;x+=3) { box(fixed,n.dark,.18,3.0,1.1,x,11.6,6.0); box(fixed,n.cyan,.045,2.1,.07,x,11.7,6.61).castShadow=false; }
    box(fixed,n.dark,21.8,4.4,.65,0,13,8.0);
    this.broadcast=billboards?null:new BroadcastGraphics(materials.assets);const screen=new THREE.Mesh(new THREE.PlaneGeometry(20.6,4.0),billboards?billboards.add('hq','ENVISION HQ',20.6,4).material:this.broadcast.material);screen.name='StoreSign';screen.position.set(0,13,8.4);screen.material.userData.text='ENVISION HQ';root.add(screen);if(billboards)billboards.attach('hq',screen);this.screen=screen;
    // Offset signal fin gives the HQ a recognisable skyline silhouette.
    rounded(fixed,n.metal,1.35,23.2,1.55,.09,-12.5,11.6,3.0);
    box(fixed,n.magenta,.10,21.8,.12,-13.2,12,3.82).castShadow=false;
    for(const [y,w]of[[23.0,4.7],[20.7,3.6],[18.4,4.7]]) { rounded(fixed,n.red,w,.6,1.2,.07,-10.9,y,3.35); box(fixed,n.magenta,w-.3,.06,.08,-10.9,y+.34,4.0).castShadow=false; }
    cylinder(fixed,n.metal,.055,3.4,-12.5,25,3,8); box(fixed,n.cyan,.12,.32,.12,-12.5,26.75,3).castShadow=false;
    this.sign('HQ / ARCHIVE','ABOUT · VISION · COMMUNITY',5.3,1.32,0,4.5,9.12,'#39d9ef');
    this.sign('01','ENVISION DISTRICT',2.6,1.8,10.4,2.4,8.62,'#ffc66d');
    this.sign('MAKE A SIGNAL','IDEAS LIVE HERE',5.5,2.6,-9.7,4.0,8.63,'#f16aaf');
    this.sign('ENTER ↗','PARK / PRESS E',2.8,.7,0,3.35,7.2,'#f3f0e7');
    const doors = new THREE.Group(); doors.userData.dynamic = true; doors.name = 'EntranceDoors'; root.add(doors);
    for(const side of[-1,1]) { const leaf = new THREE.Group(); leaf.name = side<0?'DoorLeft':'DoorRight'; leaf.position.x=side*1.06; doors.add(leaf); rounded(leaf,n.metal,2.08,3.5,.12,.025,0,1.8,6.6); box(leaf,n.glass,1.93,3.25,.14,0,1.8,6.72); box(leaf,n.amber,.035,.75,.06,-side*.78,1.7,6.84).castShadow=false; }
    const threshold = new THREE.Group(); threshold.userData.dynamic=true; root.add(threshold);
    this.thresholdMaterial=materials.assets.material(n.cyan.clone()); this.thresholdMaterial.emissiveIntensity=.45;
    for(const side of[-1,1]){ const stripe=box(threshold,this.thresholdMaterial,.08,.035,2.4,side*2.55,.18,7.8); stripe.name='ThresholdStripe'; stripe.castShadow=false; }
    const entrance = new THREE.Object3D(); entrance.name='Entrance'; entrance.position.set(0,.14,9); root.add(entrance);
    batch(fixed); this.fixed=fixed;
  }
  sign(text, subtitle, width, height, x, y, z, color) {
    const mat=this.m.sign(text,{subtitle,color,background:'#10212e'}); mat.toneMapped=false; mat.userData.environmentGraphic=true;
    const face=new THREE.Mesh(new THREE.PlaneGeometry(width,height),mat); face.position.set(x,y,z); face.name=text==='ENVISION'?'StoreSign':'HQGraphic'; this.fixed?.add(face);
    // During construction fixed has not yet been assigned.
    if(!face.parent)this.root.children[0].add(face); return face;
  }
  install(source,pool=null) {
    source.updateMatrixWorld(true); const bounds=new THREE.Box3().setFromObject(source,true), size=bounds.getSize(new THREE.Vector3()), center=bounds.getCenter(new THREE.Vector3());
    if(size.x>14||size.z>16||size.y<10)throw Error('HQ shell bounds differ from the validated asset');
    source.traverse(o=>{if(!o.isMesh)return;const mats=[].concat(o.material);for(const mat of mats){mat.roughness=Math.max(.45,mat.roughness); if(/FakeInterior/.test(mat.name)){mat.emissive.set('#f4c089');mat.emissiveMap=mat.map;mat.emissiveIntensity=.5;} mat.envMapIntensity=.35;}o.castShadow=!mats.some(m=>/Glass|FakeInterior/.test(m.name));o.receiveShadow=true;});
    this.shells=[];
    for(const [x,scale]of[[-8.6,1.0],[8.6,.83]]) {
      const holder=new THREE.Group(), model=source.clone(true); model.position.set(-center.x,-bounds.min.y,-center.z); holder.add(model); holder.scale.setScalar(scale); holder.position.set(x,0,8.4-size.z*scale/2); holder.name='MegaKit_HQ_Tower'; this.root.add(holder); this.shells.push(holder);if(pool){this.root.updateMatrixWorld(true);pool.add('small','full',new THREE.Matrix4().multiplyMatrices(holder.matrixWorld,model.matrix),{storeId:'hq'});model.visible=false;}
    }
    this.loaded=true; this.root.userData.asset=HQ_ASSET;
  }
  update(time,reduced,highlighted,near=true) { this.thresholdMaterial.emissiveIntensity=highlighted?1.4:.45; this.n.magenta.emissiveIntensity=reduced?2.4:2.4+Math.sin(time*.8)*.1;this.broadcast?.update(time,reduced,near); }
}

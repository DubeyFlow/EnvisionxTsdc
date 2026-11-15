import * as THREE from 'three';
import {box,rounded,cylinder} from '../MeshPrimitives.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {batch} from '../StaticBatch.js';
import {createNeonMaterials} from './NeonMaterials.js';
import {DESTINATION_ART} from './CityArtConfig.js';

function beam(root,m,a,b,t=.16){const d=new THREE.Vector3().subVectors(new THREE.Vector3(...b),new THREE.Vector3(...a)),mesh=new THREE.Mesh(new THREE.BoxGeometry(t,d.length(),t),m);mesh.position.fromArray(a).add(new THREE.Vector3(...b)).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());mesh.castShadow=true;root.add(mesh);return mesh;}
function profile(root,m,points,depth,z=0){const shape=new THREE.Shape();points.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));shape.closePath();const mesh=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false,steps:1}),m);mesh.position.z=z-depth/2;mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);return mesh;}
function leafGeometry(){const group=new THREE.Group(),palette=[new THREE.Color('#253b49'),new THREE.Color('#183c4c'),new THREE.Color('#ffc66d')];box(group,null,2.08,3.5,.12,0,1.8,0);box(group,null,1.88,3.24,.14,0,1.8,.08);box(group,null,.035,.75,.08,-.78,1.7,.17);const geometries=group.children.map((o,i)=>{o.updateMatrix();const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(o.matrix);const colors=new Float32Array(g.attributes.position.count*3);for(let j=0;j<colors.length;j+=3)palette[i].toArray(colors,j);g.setAttribute('color',new THREE.BufferAttribute(colors,3));o.geometry.dispose();return g;});const merged=mergeGeometries(geometries);geometries.forEach(g=>g.dispose());return merged;}

export class DestinationFacade {
  constructor(destination,materials,billboards){
    this.d=destination;this.art=DESTINATION_ART[destination.id];this.n=createNeonMaterials(materials);const n=this.n,a=this.art,d=destination,side=['E','W'].includes(d.front),w=side?d.depth:d.width,depth=(side?d.width:d.depth)-4,f=depth/2,accent=n[a.accent];
    const root=this.root=new THREE.Group();root.name='store:'+d.id;root.position.set(d.x,0,d.z);root.rotation.y={N:Math.PI,S:0,E:Math.PI/2,W:-Math.PI/2}[d.front];root.userData={storeId:d.id,architecture:a.style,artStatus:'imported-megakit-city'};const fixed=new THREE.Group();root.add(fixed);this.fixed=fixed;
    // Original entrance frame aligned with the immutable registry's entrance.
    for(const s of[-1,1]){rounded(fixed,n.metal,.48,4.5,1.8,.06,s*2.7,2.25,f-.7);box(fixed,accent,.05,4.0,.07,s*2.43,2.18,f+.24).castShadow=false;}
    rounded(fixed,n.metal,5.9,.4,2.2,.06,0,4.4,f-.65);box(fixed,accent,5.0,.055,.08,0,4.17,f+.26).castShadow=false;box(fixed,n.concrete,5.5,.16,3,0,.08,f-1.4);
    const doors=new THREE.Group();doors.name='EntranceDoors';doors.userData.dynamic=true;root.add(doors);n.door ||= materials.assets.material(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.36,metalness:.35}));const geometry=leafGeometry();
    for(const s of[-1,1]){const leaf=new THREE.Group();leaf.name=s<0?'DoorLeft':'DoorRight';leaf.position.x=s*1.06;const panel=new THREE.Mesh(geometry,n.door);panel.position.z=f-1.45;panel.receiveShadow=true;leaf.add(panel);doors.add(leaf);}
    const threshold=materials.assets.material(accent.clone());threshold.emissiveIntensity=.35;this.thresholdMaterial=threshold;for(const s of[-1,1]){const stripe=box(root,threshold,.075,.035,2.1,s*2.4,.18,f-.5);stripe.name='ThresholdStripe';stripe.userData.dynamic=true;stripe.castShadow=false;}
    const entrance=new THREE.Object3D();entrance.name='Entrance';entrance.position.set(0,.14,f);root.add(entrance);
    const [bx,by,bz,bw,bh]=a.board;rounded(fixed,n.metal,bw+.45,bh+.4,.45,.06,bx,by,bz-.3);box(fixed,accent,bw,.045,.06,bx,by+bh/2+.10,bz-.02).castShadow=false;
    const screen=new THREE.Mesh(new THREE.PlaneGeometry(bw,bh),billboards.add(d.id,d.title,bw,bh).material);screen.position.set(bx,by,bz);root.add(screen);billboards.attach(d.id,screen);this.screen=screen;
    const label=materials.sign(d.sign,{subtitle:'ENVISION / '+d.section,color:'#e6f4f0',background:'#122733'});label.userData.environmentGraphic=true;const sign=new THREE.Mesh(new THREE.PlaneGeometry(Math.min(w-4,17),1.8),label);sign.position.set(0,5.6,f+.25);fixed.add(sign);
    for(const s of[-1,1]){rounded(fixed,n.concrete,2.4,.55,1.1,.05,s*(w/2-2),.35,f-.25);for(let i=0;i<4;i++)cylinder(fixed,n.metal,.035,.75,s*(w/2-2)-.75+i*.5,1.0,f-.25,6);}
    if(a.style==='arena'){
      profile(fixed,n.dark,[[-w/2,12],[-w*.24,18.3],[w*.15,18.3],[w/2,12.8],[w/2,12]],3.0,f-1.5);
      for(const z of[f-3,f+.12]){beam(fixed,accent,[-w/2+1,11,z],[-w*.23,17.6,z],.11);beam(fixed,accent,[-w*.23,17.6,z],[w*.14,17.6,z],.11);beam(fixed,accent,[w*.14,17.6,z],[w/2-1,12,z],.11);}
      for(const s of[-1,1]){box(fixed,n.metal,2.1,10.8,2.4,s*(w/2-2),5.4,f-1.8);for(let y=2;y<10;y+=1.4)box(fixed,n.amber,.9,.12,.08,s*(w/2-2),y,f-.53).castShadow=false;}
    }else if(a.style==='access'){
      rounded(fixed,n.metal,w-1,.35,5.0,.12,0,10.5,f-2);for(const s of[-1,1])for(let i=0;i<4;i++){box(fixed,n.concrete,.24,8.2,3,s*(5.5+i*1.6),4.4,f-1.7);box(fixed,accent,.06,7.0,.08,s*(5.5+i*1.6),4.7,f-.12).castShadow=false;}
      for(const x of[-7,7]){rounded(fixed,n.dark,3.2,1.2,.3,.08,x,3.0,f+.05);box(fixed,n.amber,2.7,.08,.08,x,3.1,f+.24).castShadow=false;}
    }else if(a.style==='command'){
      profile(fixed,n.metal,[[-w/2,10.8],[-w/2,13.5],[0,11.6],[w/2,13.5],[w/2,10.8]],depth+.2,-.3);
      for(const s of[-1,1]){beam(fixed,accent,[s*14,11.6,f+.3],[0,10.8,f+.3],.09);for(let i=0;i<4;i++)box(fixed,n.dark,2.2,.5,.2,s*9,2.0+i*.7,f+.1);}
      const grid=new THREE.GridHelper(5.5,7,'#39d9ef','#36677a');grid.rotation.x=Math.PI/2;grid.position.set(-8,4.3,f+.25);grid.material.transparent=true;grid.material.opacity=.65;fixed.add(grid);
    }else if(a.style==='transit'){
      rounded(fixed,n.metal,w-1,.38,4.6,.1,0,7.5,f-1.3);box(fixed,n.dark,2.3,18.8,2.2,w/2-2.0,9.4,-1.8);for(let y=3;y<19;y+=1.25)box(fixed,accent,1.3,.11,2.35,w/2-2.0,y,-1.8).castShadow=false;
      for(const s of[-1,1])beam(fixed,n.metal,[s*11,.2,f-1],[s*10,7.5,f-1],.2);
      for(let i=0;i<8;i++)box(fixed,accent,1.4,.07,.1,-10+i*2.3,6.7,f+.2).castShadow=false;
    }else if(a.style==='depot'){
      for(const s of[-1,1]){box(fixed,n.dark,6.8,4.2,.3,s*7.6,2.3,f-1.4);for(let y=.5;y<4.3;y+=.45)box(fixed,n.metal,6.3,.21,.2,s*7.6,y,f-1.15);}
      profile(fixed,n.metal,[[-w/2,10.2],[-w/2,12.5],[w/2-3,11.3],[w/2,10.2]],4,f-2.2);
      for(let i=0;i<9;i++){box(fixed,n.concrete,.55,.44,.12,-9.7+i*2.4,11.9,f-.02);box(fixed,accent,.12,1.5,.08,-9.7+i*2.4,7.2,f+.1).castShadow=false;}
    }else if(a.style==='arcade'){
      for(let i=0;i<3;i++){const x=-w/2+i*w/3;profile(fixed,n.metal,[[x,10.5],[x,14.4],[x+w/3,11],[x+w/3,10.5]],5.5,f-2.6);beam(fixed,accent,[x,14.4,f+.2],[x+w/3,11,f+.2],.1);}
      for(const s of[-1,1])for(let i=0;i<4;i++){box(fixed,i%2?n.cyan:accent,.3,1.3,.2,s*(6.5+i*1.2),4+(i%2)*.6,f+.1).castShadow=false;}
    }else if(a.style==='civic'){
      for(const x of[-11,-7,7,11]){cylinder(fixed,n.concrete,.28,6.4,x,3.3,f-1.0,12);cylinder(fixed,n.metal,.40,.2,x,6.6,f-1.0,12);}
      rounded(fixed,n.concrete,w-.5,.6,4,.06,0,7.0,f-1.2);rounded(fixed,n.metal,23,.45,5.0,.08,0,15.6,0);box(fixed,n.cyan,20,.07,.09,0,15.9,2.55).castShadow=false;
      for(const s of[-1,1])for(let i=0;i<3;i++)box(fixed,n.concrete,5,.12,2.7-i*.55,s*8,.1+i*.12,f-.1);
    }
    // Compact rooftop service detail anchors the futuristic cladding to a real building.
    rounded(fixed,n.metal,2.3,.8,1.8,.05,-w*.25,Math.min(a.roof-1,10.9),-depth*.2);for(let i=0;i<5;i++)box(fixed,n.dark,1.8,.055,.08,-w*.25,Math.min(a.roof-1,10.9)+i*.10,-depth*.2+.94);
    batch(fixed);this.shellCount=0;
  }
  install(library,pool){this.root.updateMatrixWorld(true);const roofs=this.roofs=new THREE.Group();this.root.add(roofs);for(const [asset,variant,x,y,z,scale]of this.art.shells){const prototype=library.get(asset,variant);if(!prototype)continue;const local=new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion(),new THREE.Vector3(scale,scale,scale)),matrix=new THREE.Matrix4().multiplyMatrices(this.root.matrixWorld,local);pool.add(asset,variant,matrix,{storeId:this.d.id});const bounds=new THREE.Box3().setFromObject(prototype,true),size=bounds.getSize(new THREE.Vector3());box(roofs,this.n.metal,size.x*scale+.08,.14,size.z*scale+.08,x,y+size.y*scale+.02,z);this.shellCount++;}batch(roofs);this.loaded=this.shellCount===this.art.shells.length;this.root.userData.importedAssets=this.art.shells.map(s=>s[0]+'/'+s[1]);}
  update(time,reduced,highlighted){this.thresholdMaterial.emissiveIntensity=highlighted?1.0:.35;}
}

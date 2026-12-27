import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
const SHIRTS=['#046af8','#dda54e','#668e82','#edf1e9','#b46d62','#6d83a8'],SKINS=['#a96d47','#ce9465','#e7b48a','#7d503d'];
const CAMPUS=['#3d6174','#ad8058','#627753','#b8aba1','#904d49','#5b526c','#d8d3b6','#1d4952'];
// Articulated miniature humans rendered as shared instanced body parts, not 46 skeletons.
export class NPCManager{
 constructor(scene,crowd,{miniature=false}={}){this.crowd=crowd;this.miniature=miniature;this.root=new THREE.Group();scene.add(this.root);this.resources=new Set();this.count=crowd.actors.length;this.parts=new Map();this.object=new THREE.Object3D();this.base=new THREE.Matrix4();this.local=new THREE.Matrix4();this.joint=new THREE.Matrix4();this.result=new THREE.Matrix4();
  const box=new THREE.BoxGeometry(1,1,1),sphere=new THREE.SphereGeometry(1,10,7),material=new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.88});for(const r of[box,sphere,material])this.resources.add(r);
  const shirts=miniature?CAMPUS:SHIRTS;
  const parts=['torso','hips','head','hair','armL','armR','handL','handR','thighL','thighR','shinL','shinR','shoeL','shoeR'];
  if(miniature)parts.push('backpack','strapL','strapR','fringe');
  for(const name of parts){const mesh=new THREE.InstancedMesh(['head','hair','fringe'].includes(name)?sphere:box,material,this.count);mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);mesh.castShadow=!miniature&&(name==='torso'||name==='head');mesh.boundingSphere=new THREE.Sphere(new THREE.Vector3(),50);this.root.add(mesh);this.parts.set(name,mesh);crowd.actors.forEach((a,i)=>mesh.setColorAt(i,new THREE.Color(name==='torso'||name.startsWith('arm')?shirts[i%shirts.length]:name==='head'||name.startsWith('hand')?SKINS[i%SKINS.length]:name==='hair'||name==='fringe'?['#292627','#422e24','#242424'][i%3]:name.startsWith('shoe')?'#e1ded2':'#334655')));}
  if(miniature) {
    const canvas=document.createElement('canvas');canvas.width=canvas.height=32;
    const context=canvas.getContext('2d'),gradient=context.createRadialGradient(16,16,1,16,16,16);
    gradient.addColorStop(0,'#17253988');gradient.addColorStop(1,'#17253900');
    context.fillStyle=gradient;context.fillRect(0,0,32,32);
    const texture=new THREE.CanvasTexture(canvas);
    const geometry=new THREE.PlaneGeometry(.68,.49).rotateX(-Math.PI/2);
    const material=new THREE.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false});
    const shadow=new THREE.InstancedMesh(geometry,material,this.count);
    shadow.boundingSphere=new THREE.Sphere(new THREE.Vector3(),50);
    shadow.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.root.add(shadow);this.parts.set('shadow',shadow);
    for(const resource of [geometry,material,texture])this.resources.add(resource);
  }
  this.update(0,false);
 }
 part(name,i,position,scale,angle=0,pivot=null){const o=this.object;o.position.set(...position);o.scale.set(...scale);o.rotation.set(angle,0,0);o.updateMatrix();if(pivot){this.joint.makeTranslation(...pivot);this.local.multiplyMatrices(this.joint,o.matrix);}else this.local.copy(o.matrix);this.result.multiplyMatrices(this.base,this.local);this.parts.get(name).setMatrixAt(i,this.result);}
 update(time,motion=true){for(const a of this.crowd.actors){const sit=a.role==='participant'&&!['performing','standing'].includes(a.pose),blend=a.sitBlend??Number(sit),walk=['walking','entering','leaving'].includes(a.state)&&a.path.length&&!a.blocked,cheer=a.state==='cheering',phase=motion?a.phase*7:0,swing=walk&&motion?Math.sin(phase)*.5:0,bob=motion&&!sit?Math.sin(a.phase*2)*.012:0,hip=.77-.17*blend;
  this.object.position.set(a.x,(a.y||0)+bob,a.z);this.object.rotation.set(0,a.yaw+(motion&&a.state==='waiting'?Math.sin(a.phase)*.1:0),0);this.object.scale.setScalar(.95+(a.id%3)*.025);this.object.updateMatrix();this.base.copy(this.object.matrix);
  const glance=motion&&!walk?Math.sin(a.phase*.83)*.015:0;
  this.part('torso',a.id,[0,hip+.27,0],[.38+(a.id%3)*.022,.5,.24]);this.part('hips',a.id,[0,hip-.01,0],[.32,.18,.23]);this.part('head',a.id,[glance,hip+.66,0],[.145,.18,.14]);this.part('hair',a.id,[glance,hip+.75,.015],[.15,.10+(a.id%4)*.014,.143]);
  if(this.miniature){const bag=a.id%3!==1&&blend<.5;
    this.part('shadow',a.id,[0,.075-a.y-bob,0],[1,1,1]);
    this.part('backpack',a.id,[0,hip+.29,.17],bag?[.28,.35,.14]:[0,0,0]);
    for(const [dx,side]of[[-.13,'L'],[.13,'R']])this.part('strap'+side,a.id,[dx,hip+.31,-.123],bag?[.031,.29,.021]:[0,0,0]);
    this.part('fringe',a.id,[glance+(a.id%2?.042:-.046),hip+.74,-.095],a.id%4===0?[.12,.063,.075]:[.086,.038,.06]);
  }
  for(const[side,letter]of[[-1,'L'],[1,'R']]){const gesturing=motion&&!walk&&!sit&&(a.pose==='performing'||a.id%4===0);const arm=cheer&&motion?(-2.35+Math.sin(phase)*.15):sit?(-.75+(a.active&&motion&&['creative','gaming'].includes(a.activity)?Math.sin(phase)*.09:0)):gesturing&&side>0?-.2-Math.max(0,Math.sin(a.phase*1.42))*.65:swing*side;const y=hip+.42;this.part('arm'+letter,a.id,[0,-.19,0],[.12,.39,.12],arm,[side*.25,y,0]);this.part('hand'+letter,a.id,[side*.25,y-Math.cos(arm)*.42,-Math.sin(arm)*.42],[.105,.12,.1]);
   if(blend>.001){this.part('thigh'+letter,a.id,[side*.1,hip-.05-.17*(1-blend),-.16*blend],[.14,.32-.18*blend,.14+.22*blend]);this.part('shin'+letter,a.id,[side*.1,hip-.26-.22*(1-blend),-.32*blend],[.12,.36,.12]);this.part('shoe'+letter,a.id,[side*.1,hip-.46-.23*(1-blend),-.055-.325*blend],[.16,.12-.02*blend,.27-.03*blend]);}
   else{const angle=-swing*side;this.part('thigh'+letter,a.id,[0,-.16,0],[.14,.32,.14],angle,[side*.1,hip-.06,0]);this.part('shin'+letter,a.id,[side*.1,hip-.48,Math.sin(angle)*-.23],[.12,.34,.12],angle*.6);this.part('shoe'+letter,a.id,[side*.1,.08,Math.sin(angle)*-.25-.055],[.16,.12,.27],angle*.3);}
  }
 }for(const mesh of this.parts.values())mesh.instanceMatrix.needsUpdate=true;}
 dispose(){this.root.removeFromParent();for(const mesh of this.parts.values())mesh.dispose();for(const r of this.resources)r.dispose();this.parts.clear();}
}

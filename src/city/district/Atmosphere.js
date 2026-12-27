import * as THREE from 'three';
import { batch } from '../StaticBatch.js';
import { BRAND, GUARDIAN, beam, block, board, box, dial, graphic, profile, subset } from './Design.js';

export class DistrictLight {
  constructor(scene) {
    scene.background=new THREE.Color('#345875');
    scene.fog=new THREE.FogExp2('#526b83',.0052);
    const sky=new THREE.Mesh(new THREE.SphereGeometry(390,24,12),new THREE.ShaderMaterial({
      side:THREE.BackSide,depthWrite:false,
      uniforms:{horizon:{value:new THREE.Color('#8a9bad')},top:{value:new THREE.Color('#132644')},bright:{value:new THREE.Color('#e3bd97')}},
      vertexShader:'varying vec3 vDirection;void main(){vDirection=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader:`varying vec3 vDirection;uniform vec3 horizon,top,bright;
      void main(){vec3 p=normalize(vDirection);float height=smoothstep(-.055,.57,p.y);
      float bank=pow(max(0.0,dot(p,normalize(vec3(.9,.08,-.2)))),7.0);
      float veil=exp(-abs(p.y-.08)*16.0)*(.63+.37*sin(p.z*8.5+p.x*3.0));
      vec3 col=mix(horizon,top,height)+bright*(bank*.28+veil*.066)*(1.0-height);
      gl_FragColor=vec4(col,1.0);
      #include <colorspace_fragment>
      }`,
    }));
    sky.frustumCulled=false;scene.add(sky);
    this.sun=this.moon=new THREE.DirectionalLight('#ffe5cb',2.62);
    this.sun.position.set(-71,64,56);this.sun.castShadow=true;
    Object.assign(this.sun.shadow.camera,{left:-43,right:43,top:43,bottom:-43,near:1,far:190});
    this.sun.shadow.bias=-.00024;this.sun.shadow.normalBias=.12;
    const bounce=new THREE.DirectionalLight('#a6c6f5',1.15);bounce.position.set(46,38,-65);
    scene.add(new THREE.HemisphereLight('#bed4ed','#53616b',1.79),this.sun,this.sun.target,bounce);
    this.entry=new THREE.PointLight('#b0e1ff',16,12,2);scene.add(this.entry);
    this.plaza=new THREE.PointLight('#a5c7f8',35,17,2);this.plaza.position.set(-103,5.6,7.4);scene.add(this.plaza);
    this.anchor=new THREE.Vector3();
  }
  setQuality({level}) {this.plaza.visible=level!=='low';this.entryPower=level==='low'?9:16;}
  update(time,reduced,camera,landmarks) {
    const x=Math.round(camera.position.x/9)*9;
    const z=Math.round(camera.position.z/9)*9;
    if(this.anchor.x!==x||this.anchor.z!==z){this.anchor.set(x,0,z);this.sun.position.set(x-71,64,z+56);this.sun.target.position.set(x,0,z);}
    let nearest=null,distance=Infinity;
    for(const root of landmarks.values()){
      const d=Math.hypot(root.position.x-camera.position.x,root.position.z-camera.position.z);
      if(d<distance){nearest=root;distance=d;}
    }
    if(nearest){this.entry.position.set(nearest.position.x,4.3,nearest.position.z+3*Math.cos(nearest.rotation.y));this.entry.intensity=(distance<60?(this.entryPower??16):3)*(reduced?1:1+Math.sin(time*.65)*.035);}
  }
}

function skyline(root,m) {
  const outer=subset(root,'Distant skyline');
  const building=new THREE.BoxGeometry(1,1,1),test=new THREE.Object3D();
  const data=[];
  let seed=185;
  const random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};
  for(let arc=0;arc<3;arc++)for(let i=0;i<32;i++){
    const angle=(i+random()*.7)*Math.PI/16,radius=[122,164,213][arc]+random()*21;
    const x=Math.cos(angle)*radius,z=Math.sin(angle)*radius;
    const height=21+random()*56+(i%9===0?33:0),width=7+random()*13;
    data.push({x,z,y:height/2-2,h:height,w:width,d:9+random()*13,style:(i+arc)%3});
  }
  for(const [index,mat] of [m.sky1,m.sky2,m.sky3].entries()){
    const items=data.filter(b=>b.style===index),mesh=new THREE.InstancedMesh(building,mat,items.length*2);
    for(const [i,b] of items.entries()) {
      test.position.set(b.x,b.y,b.z);test.scale.set(b.w,b.h,b.d);test.updateMatrix();mesh.setMatrixAt(i*2,test.matrix);
      test.position.set(b.x+b.w*.13,b.h-2+b.h*.1,b.z);test.scale.set(b.w*.56,b.h*.2,b.d*.63);test.updateMatrix();mesh.setMatrixAt(i*2+1,test.matrix);
    }
    mesh.computeBoundingSphere();outer.add(mesh);
  }
  const litData=data.filter((_,i)=>i%3!==0);
  const windows=new THREE.InstancedMesh(building,m.hazeGlass,litData.length*5);
  for(const [i,b] of litData.entries())for(let j=0;j<5;j++){
    test.position.set(b.x,b.h*(.34+j*.113),b.z+(b.z>=0?-1:1)*b.d*.507);test.scale.set(b.w*.49,.35,.13);test.updateMatrix();windows.setMatrixAt(i*5+j,test.matrix);
  }
  windows.computeBoundingSphere();outer.add(windows);
  const transit=subset(root,'High-level monorail');
  for(const z of [-72,85]){
    beam(transit,m.ink,[-150,28,z],[173,28,z],1.24,2.4);
    beam(transit,m.dim,[-149,28.36,z],[170,28.36,z],.085,2.42);
    for(let x=-134;x<173;x+=26)beam(transit,m.panel,[x,-1,z],[x+4,28,z],1.4,1.5);
  }
  batch(transit);
  return {outer,windows};
}

const holoVertex=`varying vec3 vWorld;varying vec3 vNormal;varying vec3 vEye;
void main(){vec4 world=modelMatrix*vec4(position,1.0);vWorld=world.xyz;vec4 eye=modelViewMatrix*vec4(position,1.0);
vNormal=normalize(normalMatrix*normal);vEye=-eye.xyz;gl_Position=projectionMatrix*eye;}`;
const holoFragment=`varying vec3 vWorld;varying vec3 vNormal;varying vec3 vEye;uniform float clock;uniform float rupture;
void main(){float rim=pow(1.0-abs(dot(normalize(vNormal),normalize(vEye))),2.0);
float line=smoothstep(.72,.98,sin(vWorld.y*24.0))*.12;
float pixel=(1.0-smoothstep(.1,.29,length(fract(vWorld.xy*1.9)-.5)))*.17;
float stripe=1.0-smoothstep(.15,.46,abs(fract(vWorld.y*.078-clock*.16)-.5));
float cutout=step(.46,sin(vWorld.y*13.8+2.0))*rupture;
vec3 midnight=vec3(.025,.085,.25);vec3 electric=vec3(.035,.45,.93);vec3 whiteBlue=vec3(.66,.9,1.0);
vec3 color=mix(midnight,electric,.20+rim*.52+stripe*.22)+whiteBlue*(line+pixel*.55+rim*.22);
gl_FragColor=vec4(color*(1.0-cutout*.58),.91+rim*.085);
#include <colorspace_fragment>
}`;

function guardian(root,m,assets) {
  const rig=subset(root,'Signal Guardian',GUARDIAN.x,0,GUARDIAN.z,-2.04);
  const body=subset(rig,'Projected figure',0,6,0);
  const shell=assets.material(new THREE.ShaderMaterial({vertexShader:holoVertex,fragmentShader:holoFragment,
    transparent:true,uniforms:{clock:{value:0},rupture:{value:0}}}));
  const structure=subset(rig,'Projection machinery');
  block(structure,m.concrete,12.6,10.8,1.2,2.1,0,0,0);
  block(structure,m.blue,9.4,8.6,2,1.4,0,1.2,0);
  const platform=dial(structure,m.signal,4.48,.16,0,3.27,0,40);platform.rotation.x=Math.PI/2;
  for(const x of [-4.1,4.1])beam(structure,m.panel,[x,.3,0],[x*.75,5.6,0],.9,.85);
  for(const side of [-1,1]) {
    const wing=[[-9.5,17],[-9,20.6],[-5.1,24],[-2.25,24.5],[-2.8,18.6],[-6,14.3]].map(([x,y])=>[x*side,y]);
    profile(body,shell,wing,2.11,0,0,-.76);
    const arm=[[-10.2,16.1],[-8.3,15],[-7.2,9.4],[-7.75,3.7],[-9,4],[-11.05,10.1]].map(([x,y])=>[x*side,y]);
    profile(body,shell,arm,1.45,0,0,-.55);
    beam(body,m.signal,[8.4*side,14.3,1.02],[8.65*side,7.9,.99],.08);
    beam(body,m.cyan,[9.1*side,19.2,1.41],[6.64*side,21.9,1.42],.12);
    beam(body,m.dim,[5.4*side,24.6,-1.3],[5.9*side,28.2,-1.3],.055);
  }
  profile(body,shell,[[-2.5,6],[-4.6,13],[-4.8,19.2],[-3,22.3],[3,22.3],[4.8,19.2],[4.6,13],[2.5,6]],3.5,0,0,-1.65);
  const head=subset(body,'Guardian visor',0,23.5,0);
  profile(head,shell,[[-3.27,2.7],[-2.2,6.64],[2.2,6.64],[3.27,2.7],[1.52,-.4],[-1.52,-.4]],3.25,0,0,-1.43);
  profile(head,m.ink,[[-2.64,3.3],[-2.05,4.47],[2.05,4.47],[2.64,3.3],[1.67,2.28],[-1.67,2.28]],.12,0,0,1.84);
  beam(head,m.white,[-1.96,3.66,2.02],[1.96,3.66,2.02],.13,.06);
  beam(head,m.signal,[0,4.82,1.86],[0,6.08,1.86],.12,.06);
  const icon=dial(body,m.cyan,2.1,.18,0,16,1.96,30,Math.PI*1.74);icon.rotation.z=.3;
  const screen=graphic(assets,1024,192,(g,w,h)=>{
    g.fillStyle='#07162d';g.fillRect(0,0,w,h);g.fillStyle=BRAND;g.fillRect(0,7,15,172);
    g.fillStyle='#aee1fc';g.font='72px EnvisionDisplay';g.fillText('SIGNAL GUARDIAN',40,93);
    g.fillStyle='#87bee5';g.font='30px monospace';g.fillText('06 / TRANSMISSION INDEPENDENT',42,152);
  },{lit:true});
  board(structure,screen,12,2.25,0,1.75,5.55);
  batch(structure);batch(body);return {body,shell};
}

function traffic(root,m) {
  const hull=new THREE.CylinderGeometry(.48,.85,3.2,6,1);hull.rotateX(Math.PI/2);
  const pod=new THREE.InstancedMesh(hull,m.frost,8);
  pod.name='Flying transportation hulls';
  const wing=new THREE.InstancedMesh(new THREE.BoxGeometry(2.25,.18,1.18),m.blue,8);
  const glow=new THREE.InstancedMesh(new THREE.BoxGeometry(1.46,.13,.38),m.cyan,8);
  const railcar=subset(root,'Elevated transport car');
  block(railcar,m.glass,9.2,2.4,1.1,.48,0,0,0);box(railcar,m.white,8.8,.16,2.42,0,.9,0);batch(railcar);
  for(const i of [pod,wing,glow]){i.frustumCulled=false;i.instanceMatrix.setUsage(THREE.DynamicDrawUsage);root.add(i);}
  const test=new THREE.Object3D();
  function advance(time,count) {
    for(const mesh of [pod,wing,glow])mesh.count=count;
    for(let i=0;i<count;i++) {
      const t=i*2.399+time*(.16+(i%4)*.018),rx=i<3?125:109+i*9,rz=i<3?3.7:51+i*6;
      test.position.set(Math.cos(t)*rx,(i<3?31+i*4:85+i*4)+Math.sin(t*.6)*1.6,Math.sin(t)*rz);
      test.rotation.set(0,Math.atan2(-Math.sin(t)*rx,Math.cos(t)*rz),.11);
      test.updateMatrix();pod.setMatrixAt(i,test.matrix);wing.setMatrixAt(i,test.matrix);
      test.translateZ(-1.5);test.position.y-=.15;test.updateMatrix();glow.setMatrixAt(i,test.matrix);
    }
    for(const mesh of [pod,wing,glow])mesh.instanceMatrix.needsUpdate=true;
    railcar.position.set(((time*8+44)%310)-150,28.7,-72);
  }
  return advance;
}

function fragments(root,m) {
  const assembly=subset(root,'Reality Break',-42,12,-7);
  const plates=[];
  const broken=[[-7,0,.1,3.1,1.22],[-2.4,2,0,4.2,1.64],[1.9,.8,.33,3.2,1.2],[5.7,-.58,-.1,2.85,1.65],[.4,-1.48,.65,2.96,.65],[-4.8,-2.2,-.32,2.85,1.2]];
  for(const [i,[x,y,z,w,h]] of broken.entries()){
    const g=subset(assembly,`Rift plate ${i}`,x,y,z);
    profile(g,i%2===0?m.frost:m.blue,[[-w/2,0],[-w*.28,h],[w*.5,h],[w*.4,-h*.6]],.32,0,0,0);
    beam(g,m.cyan,[-w*.28,h+.025,.33],[w*.5,h+.025,.33],.055);
    profile(g,m.dim,[[-w/2,0],[-w*.28,h],[w*.5,h],[w*.4,-h*.6]],.075,-.17,-.17,-.15);
    batch(g);plates.push({g,x,y,z,phase:i*.71});
  }
  return {assembly,plates};
}

export function buildAtmosphere(root,m,assets) {
  const ranges=skyline(root,m),guard=guardian(root,m,assets),flies=traffic(root,m),rift=fragments(root,m);
  let beat=0,active=false;
  return {
    exposeRift(){active=true;beat=.05;},
    update(time,dt,reduced,quality,car){
      const low=quality?.level==='low';ranges.windows.visible=!low;
      flies(reduced?0:time,low?3:quality?.level==='high'?8:5);
      const close=Math.hypot(car.x+42,car.z+6)<15;
      if(close&&!active&&time%18<.06&&time>1&&!reduced){active=true;beat=.01;}
      if(active)beat+=dt;
      if(beat>=3.8){active=false;beat=0;}
      const amount=active&&!reduced?Math.sin(Math.min(1,beat/3.8)*Math.PI)**2:0;
      const motion=reduced?0:time;
      guard.body.rotation.y=Math.sin(motion*.29)*.115;guard.body.position.y=6+Math.sin(motion*.68)*.41;
      guard.shell.uniforms.clock.value=motion;guard.shell.uniforms.rupture.value=amount*.72;
      rift.assembly.visible=amount>.02;
      for(const {g,x,y,z,phase} of rift.plates){g.position.set(x*(1+amount*.61),y+Math.sin(phase)*amount*3.4,z+amount*(1.7+Math.cos(phase)));g.rotation.set(amount*Math.sin(phase)*.4,amount*.8*Math.cos(phase),amount*.25*Math.sin(phase));}
    },
  };
}

import * as THREE from 'three';
import { rounded,box,cylinder } from './MeshPrimitives.js';
import { reducedMotion } from './MotionPreference.js';
const name=(object,value)=>{object.name=value;return object;};
function profile(parent,material,points,width,x=0){const shape=new THREE.Shape();points.forEach(([z,y],i)=>i?shape.lineTo(-z,y):shape.moveTo(-z,y));shape.closePath();const geometry=new THREE.ExtrudeGeometry(shape,{depth:width,bevelEnabled:true,bevelSize:.025,bevelThickness:.025,bevelSegments:2,steps:1});geometry.rotateY(Math.PI/2);const mesh=new THREE.Mesh(geometry,material);mesh.position.x=x-width/2;mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);return mesh;}
function pane(parent,material,vertices){const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices.flat(),3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));geometry.setIndex([0,1,2,0,2,3]);geometry.computeVertexNormals();const mesh=new THREE.Mesh(geometry,material);parent.add(mesh);return mesh;}
export function authorFieldCar(m){
  const root=new THREE.Group();root.name='ENVISION_Field_Car';const body=name(new THREE.Group(),'Body'),cockpit=name(new THREE.Group(),'Cockpit');root.add(body,cockpit);
  const paint=m.carPaint||m.paper,red=m.carRed||m.red;
  rounded(body,m.ink,1.3,.16,3.8,.06,0,.46);
  rounded(body,paint,1.68,.43,1.12,.12,0,.77,-1.38);rounded(body,paint,1.7,.47,.64,.10,0,.78,1.61);
  profile(body,paint,[[-.86,.93],[-.46,1.46],[-.27,1.52],[.72,1.52],[1.37,1.03],[1.38,.93]],1.45);
  const side=[[-1.98,.46],[-1.98,.83],[-1.7,.96],[-.8,1.01],[.9,1.02],[1.82,.98],[1.98,.9],[1.98,.46]];
  for(const center of[1.25,-1.25]){side.push([center+.43,.46]);for(let j=0;j<=16;j++){const a=j*Math.PI/16;side.push([center+Math.cos(a)*.43,.35+Math.sin(a)*.43]);}side.push([center-.43,.46]);}side.push([-1.98,.46]);
  for(const s of[-1,1]){
    profile(body,paint,side,.035,s*.84);
    profile(body,m.glass,[[-.77,1.04],[-.41,1.43],[.10,1.43],[.10,1.04]],.012,s*.754);
    profile(body,m.glass,[[.20,1.04],[.20,1.44],[.67,1.44],[1.19,1.04]],.012,s*.754);
    rounded(body,m.ink,.045,.42,.07,.018,s*.777,1.24,.15);
    rounded(body,m.ink,.045,.045,.19,.012,s*.866,.91,.55);
    rounded(body,m.ink,.055,.045,1.65,.015,s*.87,.58,.1);
    rounded(body,paint,.12,.13,.25,.04,s*.88,1.12,-.56);rounded(body,m.glass,.012,.09,.18,.005,s*.945,1.12,-.56);
  }
  pane(body,m.glass,[[-.66,1.055,-.85],[.66,1.055,-.85],[.61,1.45,-.46],[-.61,1.45,-.46]]);
  pane(body,m.glass,[[.64,1.05,1.35],[-.64,1.05,1.35],[-.61,1.45,.74],[.61,1.45,.74]]);
  rounded(body,m.ink,1.70,.16,.13,.04,0,.53,-1.98);rounded(body,m.ink,1.70,.16,.13,.04,0,.53,1.98);
  for(const x of[-.58,.58])rounded(body,m.lamp||m.white,.42,.13,.08,.035,x,.83,-1.96);
  const brake=m.assets.material(new THREE.MeshStandardMaterial({color:'#9f2924',emissive:'#E83F36',emissiveIntensity:.04,roughness:.3}));brake.name='BrakeLightMaterial';
  const reverse=m.assets.material(new THREE.MeshStandardMaterial({color:'#e8e5d8',emissive:'#fff4df',emissiveIntensity:0,roughness:.3}));reverse.name='ReverseLightMaterial';
  for(const x of[-.62,.62]){name(rounded(body,brake,.31,.16,.07,.025,x,.85,1.96),'BrakeLight');name(rounded(body,reverse,.10,.06,.08,.012,x*.7,.73,1.96),'ReverseLight');}
  rounded(body,brake,.58,.045,.06,.01,0,1.41,.92);
  rounded(body,red,.22,.024,1.05,.006,-.35,1.001,-1.37);rounded(body,red,.24,.024,1.12,.006,-.3,1.556,.16);
  for(const s of[-1,1])rounded(body,red,.02,.29,.38,.006,s*.868,.81,1.62);
  const plate=name(new THREE.Mesh(new THREE.PlaneGeometry(.72,.16),m.sign('ENVISION')),'RearPlate');plate.position.set(0,.69,2.056);body.add(plate);
  for(const s of[-1,1]){const label=name(new THREE.Mesh(new THREE.PlaneGeometry(.64,.16),m.sign('ENVISION')),'SideBrand');label.rotation.y=s*Math.PI/2;label.position.set(s*.878,.84,.77);body.add(label);}
  for(const x of[-.80,.80])for(const z of[-1.25,1.25]){
    const id=(z<0?'F':'R')+(x<0?'L':'R'),pivot=name(new THREE.Group(),'Pivot_'+id),wheel=name(new THREE.Group(),'Wheel_'+id);pivot.position.set(x,.34,z);root.add(pivot);pivot.add(wheel);
    const tyre=new THREE.Mesh(new THREE.CylinderGeometry(.34,.34,.21,32).rotateZ(Math.PI/2),m.rubber);tyre.castShadow=true;wheel.add(tyre);
    const rim=new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,.215,24).rotateZ(Math.PI/2),m.steel);wheel.add(rim);
    for(const side of[-1,1])for(let i=0;i<6;i++){const a=i*Math.PI/3;const spoke=rounded(wheel,m.ink,.012,.035,.34,.005,side*.111,0,0);spoke.rotation.x=a;}
    const hub=new THREE.Mesh(new THREE.CylinderGeometry(.065,.065,.23,16).rotateZ(Math.PI/2),paint);wheel.add(hub);
  }
  rounded(cockpit,m.ink,1.43,.22,.46,.06,0,1.07,-.86);
  rounded(cockpit,m.ink,.30,.13,.05,.018,.38,1.21,-.76);
  const dashboard=m.dashboard?.()||{material:m.ink,update(){}};const instrument=name(new THREE.Mesh(new THREE.PlaneGeometry(.27,.105),dashboard.material),'Instrument');instrument.position.set(.38,1.21,-.73);instrument.rotation.x=-.12;cockpit.add(instrument);
  for(const x of[-.38,.38]){rounded(cockpit,m.seat||m.sage,.52,.15,.52,.06,x,.55,.28);const back=rounded(cockpit,m.seat||m.sage,.52,.59,.15,.06,x,.89,.51);back.rotation.x=-.12;rounded(cockpit,m.ink,.33,.17,.13,.04,x,1.23,.57);}
  for(const x of[-.75,.75]){const pillar=rounded(cockpit,paint,.065,.65,.07,.016,x,1.35,-.55);pillar.rotation.x=.5;}
  const steering=name(new THREE.Group(),'SteeringWheel');steering.userData.dynamic=true;steering.position.set(.38,1.16,-.56);steering.rotation.x=-.3;cockpit.add(steering);
  steering.add(new THREE.Mesh(new THREE.TorusGeometry(.16,.024,8,32),m.ink));rounded(steering,m.ink,.035,.27,.04,.01);rounded(steering,m.ink,.27,.035,.04,.01);rounded(steering,paint,.07,.07,.06,.015);
  rounded(cockpit,m.ink,.2,.34,.35,.04,0,.65,-.1);const gear=cylinder(cockpit,m.steel,.02,.2,0,.91,-.05);gear.rotation.x=.15;rounded(cockpit,m.ink,.07,.055,.07,.02,0,1.02,-.035);
  cockpit.visible=false;root.userData.asset='Original ENVISION Field Car / authored mesh';return root;
}
export function bindFieldCar(root,m){
  const body=root.getObjectByName('Body'),cockpit=root.getObjectByName('Cockpit'),steering=root.getObjectByName('SteeringWheel');
  if(!body||!cockpit||!steering)throw Error('Field Car asset is missing required rig nodes.');
  const wheels=['FL','FR','RL','RR'].map(id=>({pivot:root.getObjectByName('Pivot_'+id),wheel:root.getObjectByName('Wheel_'+id),front:id.startsWith('F')}));
  const brake=[],reverse=[];root.traverse(o=>{if(o.material?.name==='BrakeLightMaterial')brake.push(o.material);if(o.material?.name==='ReverseLightMaterial')reverse.push(o.material);if(m[o.material?.name]?.isMaterial)o.material=m[o.material.name];if(o.isMesh)o.castShadow=o.receiveShadow=true;if(o.name==='RearPlate'||o.name==='SideBrand')o.material=m.sign('ENVISION');});
  const dashboard=m.dashboard?.()||{material:m.ink,update(){}};root.getObjectByName('Instrument').material=dashboard.material;
  let pitch=0,roll=0;
  return{root,update(pose,firstPerson,dt){root.position.set(pose.x,.03,pose.z);root.rotation.y=-pose.yaw;body.visible=!firstPerson;cockpit.visible=firstPerson;
    const reduced=reducedMotion(),settle=reduced?1:1-Math.exp(-Math.max(0,dt)*9);pitch+=((reduced?0:Math.max(-.026,Math.min(.026,(pose.acceleration||0)*.003)))-pitch)*settle;roll+=((reduced?0:Math.max(-.035,Math.min(.035,(pose.steer||0)*(pose.speed||0)*.006)))-roll)*settle;body.rotation.x=pitch;body.rotation.z=roll;
    wheels.forEach(w=>{w.pivot.rotation.y=w.front?-(pose.steer||0):0;w.wheel.rotation.x=-(pose.wheel||0);});steering.rotation.z=-(pose.steer||0)*2;brake.forEach(mat=>mat.emissiveIntensity=pose.braking?1.1:.04);reverse.forEach(mat=>mat.emissiveIntensity=pose.speed<-.08?.75:0);if(firstPerson)dashboard.update(pose);
  }};
}
export const buildFieldCar=m=>bindFieldCar(authorFieldCar(m),m);

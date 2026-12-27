import * as THREE from 'three';
import {smooth} from './config.js';
/** One shared film clock: sweep → catch → track → return → mural hold. */
export function createSecuritySpotlight(scene){
 const light=new THREE.SpotLight(0xffe5b0,0,38,.30,.65,2);light.position.set(-6.5,4.5,6);light.target.position.set(-4,1.6,0);light.castShadow=true;light.shadow.mapSize.setScalar(innerWidth<700?512:1024);light.shadow.camera.near=.2;light.shadow.camera.far=38;light.shadow.bias=-.00035;light.shadow.normalBias=.025;scene.add(light,light.target);
 const opacity={value:0},beam=new THREE.Mesh(new THREE.ConeGeometry(1,1,32,1,true),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{strength:opacity},vertexShader:'varying vec2 vUv;varying vec3 vNormal;varying vec3 vWorld;void main(){vUv=uv;vNormal=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vWorld=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:'varying vec2 vUv;varying vec3 vNormal;varying vec3 vWorld;uniform float strength;void main(){float facing=abs(dot(normalize(vNormal),normalize(cameraPosition-vWorld)));float fade=pow(max(0.,sin(vUv.y*3.14159)),.8);gl_FragColor=vec4(1.,.84,.53,strength*fade*(.15+.85*facing));}'}));scene.add(beam);
 const target=new THREE.Vector3(),from=new THREE.Vector3(),direction=new THREE.Vector3(),mural=new THREE.Vector3(0,2.55,.075),catchPoint=new THREE.Vector3(-1.7,1.6,1.1);
 function update(t,actor){
  const envelope=smooth(3.06,3.32,t);target.copy(new THREE.Vector3(-6,1.8,.1)).lerp(catchPoint,smooth(3.1,3.55,t));
  if(t>4.5&&actor)target.lerp(new THREE.Vector3(actor.position.x,1.45,actor.position.z),smooth(4.5,4.9,t));
  if(t>6.5){from.set(5,1.45,1.02);target.copy(from).lerp(mural,smooth(6.5,8.15,t));}
  light.target.position.copy(target);light.angle=THREE.MathUtils.lerp(.24,.34,smooth(7.6,8.5,t));light.intensity=envelope*THREE.MathUtils.lerp(160,300,smooth(7.5,8.6,t));light.castShadow=t>3.06;opacity.value=envelope*.045;
  const distance=light.position.distanceTo(target);beam.position.copy(light.position).add(target).multiplyScalar(.5);direction.subVectors(light.position,target).normalize();beam.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),direction);const radius=Math.tan(light.angle)*distance;beam.scale.set(radius,distance,radius);
 }
 return {light,beam,update,target};
}

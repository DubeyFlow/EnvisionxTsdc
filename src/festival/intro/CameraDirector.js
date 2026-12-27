import * as THREE from 'three';
import {smooth} from './config.js';
const v=(x,y,z)=>new THREE.Vector3(x,y,z);
export class CameraDirector{
  constructor(camera){this.camera=camera;this.position=new THREE.Vector3();this.target=new THREE.Vector3();}
  update(t,actor,aspect){
    const mobile=aspect<.85;
    this.position.copy(v(4.5,3.1,mobile?10:7.8)).lerp(v(3.45,2.9,mobile?8.8:6.6),smooth(0,3.1,t));
    this.target.set(-.6,1.95,.2);
    if(t>3.1){const alert=smooth(3.1,3.5,t)*(1-smooth(4.1,4.55,t));this.position.x+=alert*.22;this.position.y+=alert*.12;}
    if(t>4.5){const p=smooth(4.5,5.15,t);this.position.lerp(v(actor.position.x-2.8,2.45,mobile?9.6:7.1),p);this.target.lerp(v(actor.position.x+2.4,1.35,2.3),p);}
    if(t>7){const p=smooth(7,8.45,t);this.position.lerp(v(.25,2.75,mobile?15.6:8.5),p);this.target.lerp(v(0,2.55,.07),p);}
    if(t>9.1){const p=smooth(9.1,10.8,t);this.position.lerp(v(0,2.55,.76),p);this.target.lerp(v(0,2.55,.07),p);}
    this.camera.position.copy(this.position);this.camera.fov=mobile?48:43;this.camera.lookAt(this.target);this.camera.updateProjectionMatrix();this.camera.updateMatrixWorld(true);
  }
}

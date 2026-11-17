// Browser renderer test double only. Production CityScene is never replaced.
import { DrivingCamera } from '../../src/city/DrivingCamera.js';
import { STORES } from '../../src/city/config.js';
class Vector {
  constructor(x=0,y=0,z=0){this.set(x,y,z);}set(x,y,z){Object.assign(this,{x,y,z});return this;}
  copy(p){return this.set(p.x,p.y,p.z);}clone(){return new Vector(this.x,this.y,this.z);}
  add(p){return this.set(this.x+p.x,this.y+p.y,this.z+p.z);}addScaledVector(p,s){return this.set(this.x+p.x*s,this.y+p.y*s,this.z+p.z*s);}
}
export class CityScene {
  constructor(container,roads,collision,onLost,{onProgress=()=>{}}={}){
    this.cityStatus='ready';this.renders=0;this.enhancements=0;this.camera={position:new Vector(),fov:50,updateProjectionMatrix(){},lookAt(){}};
    this.rig=new DrivingCamera(this.camera,false,collision);this.onLost=onLost;
    for(const d of STORES)collision.addBox(d.x,d.z,d.width,d.depth,d.height+3);onProgress('Test first frame prepared');
  }
  render(pose,dt){this.rig.update(pose,dt);this.renders++;}highlight(){}
  loadOptionalAssets(){this.enhancements++;return Promise.resolve();}dispose(){this.disposed=true;}
}

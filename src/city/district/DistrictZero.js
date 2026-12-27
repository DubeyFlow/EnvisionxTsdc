import { DESTINATIONS } from '../config.js';
import { OBSERVATION, logoMaterial, materials, subset } from './Design.js';
import { buildAtmosphere } from './Atmosphere.js';
import { buildDestination, buildNeighborhood, buildPlaza, buildStreet } from './Architecture.js';
import { dressDistrict } from './KitDetails.js';

export class DistrictZero {
  constructor(scene,roads,facades,assets) {
    this.root=subset(scene,'ENVISION — District Zero');
    this.assets=assets;
    this.materials=materials(assets);
    const m=this.materials.palette,logo=logoMaterial(assets);
    this.rotors=[];
    this.gates=new Map();
    buildStreet(this.root,roads,m,assets);
    buildNeighborhood(this.root,m);
    for(const [i,d] of DESTINATIONS.entries())this.gates.set(d.id,buildDestination(facades.get(d.id),d,i,m,assets,logo,this.rotors));
    buildPlaza(this.root,m,assets,logo);
    this.atmosphere=buildAtmosphere(this.root,m,assets);
    this.rotorTime=0;
    this.root.updateMatrixWorld(true);
  }
  load() {
    // Progressive exterior maps are independent of the geometry and playable routes.
    const {apply}=this.materials;
    apply('road','road-color.jpg','map',true);
    apply('road','road-normal.jpg','normalMap');
    apply('road','road-roughness.jpg','roughnessMap');
    apply('concrete','concrete-color.jpg','map',true);
    apply('concrete','concrete-normal.jpg','normalMap');
    apply('tile','paving-color.jpg','map',true);
    apply('tile','paving-normal.jpg','normalMap');
    apply('panel','metal-color.jpg','map',true);
    apply('panel','metal-arm.jpg',['roughnessMap','metalnessMap']);
    this.detailPromise=dressDistrict(this.root,this.assets);
    return true;
  }
  update(time,dt,reduced,quality,pose,highlighted) {
    this.atmosphere.update(time,dt,reduced,quality,pose);
    if(!reduced)this.rotorTime+=dt;
    for(const part of this.rotors)part.rotation.z=-this.rotorTime*.47;
    for(const [id,dim] of this.gates)dim(id===highlighted?(reduced?.85:.79+.17*Math.sin(time*2.35)):0);
  }
  observationView() {
    return {position:{x:OBSERVATION.x-17,y:48.9,z:OBSERVATION.towerZ-4.05},target:{x:-47,y:17.2,z:-5},fov:54};
  }
}

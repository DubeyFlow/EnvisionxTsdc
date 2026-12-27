import * as THREE from 'three';
import { DESTINATIONS } from '../config.js';
import { OBSERVATION, PLAZA } from './Design.js';

const assetBase='/district-zero-assets/optimized/';
const matrix=new THREE.Matrix4(),origin=new THREE.Matrix4(),rotation=new THREE.Euler();
const placement=new THREE.Object3D();

function install(root,model,instances,tint) {
  model.updateMatrixWorld(true);
  const bounds=new THREE.Box3().setFromObject(model),center=bounds.getCenter(new THREE.Vector3());
  origin.makeTranslation(-center.x,-bounds.min.y,-center.z);
  const tinted=new Set();
  model.traverse(part=>{
    if(!part.isMesh)return;
    for(const material of [].concat(part.material)) {
      if(tinted.has(material))continue;
      tinted.add(material);
      material.color?.multiply(new THREE.Color(tint));
      if(material.roughness!=null)material.roughness=Math.max(.55,material.roughness);
    }
    const batch=new THREE.InstancedMesh(part.geometry,part.material,instances.length);
    batch.receiveShadow=true;
    for(const [i,[x,y,z,scale,yaw=0,tip=0]] of instances.entries()) {
      placement.position.set(x,y,z);placement.scale.setScalar(scale);
      placement.quaternion.setFromEuler(rotation.set(tip,yaw,0,'YXZ'));placement.updateMatrix();
      matrix.multiplyMatrices(placement.matrix,origin).multiply(part.matrixWorld);
      batch.setMatrixAt(i,matrix);
    }
    batch.computeBoundingSphere();root.add(batch);
  });
}

export async function dressDistrict(root,assets) {
  const terminals=DESTINATIONS.slice(0,6).map(d=>[d.x-4.04,2.7,d.z+(d.front==='S'?.46:-.46),.89,d.front==='S'?Math.PI/2:-Math.PI/2]);
  const vents=DESTINATIONS.flatMap(d=>[-6.25,6.25].map(offset=>[d.x+offset,1.35,d.z+(d.front==='S'?.40:-.40),.91,d.front==='S'?0:Math.PI,Math.PI/2]));
  const consoles=[[OBSERVATION.x-2.65,.15,OBSERVATION.towerZ-2.4,.86,Math.PI],[PLAZA.x-6.4,.14,PLAZA.z-5.4,.85,Math.PI],[PLAZA.x+8.6,.14,PLAZA.z-5.4,.85,Math.PI]];
  const plan=[
    ['props/control-console.glb',consoles,'#bedaff'],
    ['props/access-terminal.glb',terminals,'#cadff5'],
    ['props/heat-exchanger.glb',vents,'#b9d2ed'],
    ['architecture/curved-stanchion.glb',[[PLAZA.x-7,.166,PLAZA.z+3,1.22,0],[PLAZA.x+7,.166,PLAZA.z+3,1.22,Math.PI]],'#9cbded'],
    ['props/survey-dish.glb',[[24.8,13.43,-12.2,2.45,-.65],[-94.2,45.4,14.8,1.2,.8]],'#abcffa'],
  ];
  const models=await Promise.all(plan.map(([path])=>assets.model(assetBase+path)));
  if(assets.disposed)return 0;
  let placed=0;
  models.forEach((model,index)=>{
    if(!model)return;
    const [name,instances,tint]=plan[index],group=new THREE.Group();group.name=name;root.add(group);
    install(group,model,instances,tint);placed+=instances.length;
  });
  return placed;
}

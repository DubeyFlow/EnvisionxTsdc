import * as THREE from 'three';
import {blue} from '../../../../signalverse/Palette.js';
import {PREVIEW_CUE, GRAB_END, GRAB_START} from './CameraTiming.js';
import {TAKEOVER_TIME} from './BroadcastProgram.js';
import {canvasTexture} from './Surfaces.js';

const {smoothstep}=THREE.MathUtils;
export function makeAnomalies(scene,grab) {
  const group=new THREE.Group();
  const anchor=grab.aperture;
  group.position.copy(anchor);
  scene.add(group);
  const positions=new Float32Array([-.51,-.065,0,.41,.103,0,.23,-.093,0,
    -.48,-.09,0,.20,-.12,0,-.18,-.18,0]);
  const fragment=new THREE.BufferGeometry();
  fragment.setAttribute('position',new THREE.BufferAttribute(positions,3));
  const material=new THREE.MeshBasicMaterial({color:blue.logoIce,side:THREE.DoubleSide,transparent:true,depthWrite:false,
    clippingPlanes:[grab.plane],toneMapped:false});
  const parts=new THREE.InstancedMesh(fragment,material,9);
  parts.frustumCulled=false;
  group.add(parts);
  const form=new THREE.Object3D();
  for(let i=0;i<9;i++)parts.setColorAt(i,new THREE.Color(i%3===0?blue.ice:i%3===1?blue.cyan:blue.mark));
  const lettering=canvasTexture(768,160,ctx=>{
    ctx.font='126px EnvisionDisplay, Impact, sans-serif';
    ctx.textAlign='center';
    ctx.fillStyle=blue.mark;ctx.fillText('SYSTEM HIJACKED.',390,123,714);
    ctx.fillStyle=blue.ice;ctx.fillText('SYSTEM HIJACKED.',383,117,714);
    ctx.fillStyle=blue.cyan;ctx.fillRect(34,137,166,3);ctx.fillRect(610,137,112,3);
  });
  const reliefMaterial=new THREE.MeshBasicMaterial({map:lettering,transparent:true,depthWrite:false,
    side:THREE.DoubleSide,toneMapped:false});
  const relief=new THREE.Mesh(new THREE.PlaneGeometry(2.14,.45),reliefMaterial);
  group.add(relief);
  return (time,quiet)=>{
    const takeover=time-PREVIEW_CUE-TAKEOVER_TIME;
    const at=time-GRAB_START;
    const fault=smoothstep(takeover,.15,.39)*(1-smoothstep(takeover,.77,1.20));
    relief.visible=fault>.01&&!quiet;
    reliefMaterial.opacity=fault*.83;
    relief.position.set(-.03+.06*fault,.46+.51*fault,.09+.48*fault);
    relief.rotation.set(-.09,.12*(1-fault),-.075*fault);
    const peel=smoothstep(at,-.10,.49)*(1-smoothstep(time,GRAB_END-.47,GRAB_END+.06));
    const strength=Math.max(peel,fault*.67);
    parts.visible=strength>.01&&!quiet;
    if(!parts.visible)return;
    material.opacity=.51*strength;
    for(let i=0;i<9;i++){
      const side=i%2?1:-1,band=(i-4)*.120;
      form.position.set(side*(.61+strength*(.2+(i%3)*.11)),band*(1.1+strength),.08+strength*(.17+(i%4)*.17));
      form.rotation.set(.27*band,.22*side,band*1.76+side*.31);
      form.scale.setScalar(.15+(.07*(i%4))+.14*strength);
      form.updateMatrix();parts.setMatrixAt(i,form.matrix);
    }
    parts.instanceMatrix.needsUpdate=true;
  };
}

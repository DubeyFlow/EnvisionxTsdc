import * as THREE from 'three';
import {box} from '../MeshPrimitives.js';
import {batch} from '../StaticBatch.js';
// Small replaceable tenancy fittings. The imported architecture remains untouched.
export class DenseEntrance {
  constructor(d,m,billboards){
    this.root=new THREE.Group();this.root.name=`SourceFrontage-${d.id}`;this.root.position.set(d.x,0,d.z);this.root.rotation.y=d.front==='N'?Math.PI:0;
    this.loaded=true;this.fixed=new THREE.Group();this.root.add(this.fixed);
    const accent=new THREE.MeshStandardMaterial({color:d.accent,emissive:d.accent,emissiveIntensity:.25,roughness:.5}),ink=new THREE.MeshStandardMaterial({color:'#18232d',metalness:.5,roughness:.4});
    // Portal thickness is architectural trim, never another building shell.
    box(this.fixed,ink,5.6,.35,1.3,0,5.1,0);for(const x of[-2.5,2.5]){box(this.fixed,ink,.3,5.2,.7,x,2.6,0);box(this.fixed,accent,.07,4.7,.08,x,2.7,.4);}
    const doors=new THREE.Group();doors.name='EntranceDoors';this.root.add(doors);
    const glass=new THREE.MeshStandardMaterial({color:'#234352',metalness:.7,roughness:.24});
    for(const [name,x]of[['DoorLeft',-1.06],['DoorRight',1.06]]){const door=box(doors,glass,2.05,3.6,.14,x,1.9,.08);door.name=name;box(door,accent,.035,.8,.07,0,0,.11);}
    const sign=billboards.add(d.id,d.sign,9.6,2.4),screen=new THREE.Mesh(new THREE.PlaneGeometry(9.6,2.4),sign.material);screen.position.set(0,6.5,.18);billboards.attach(d.id,screen);this.root.add(screen);
    this.thresholdMaterial=accent;const threshold=box(this.root,accent,5,.025,.35,0,.09,1);threshold.name='ThresholdStripe';threshold.castShadow=false;
    const text=new THREE.Mesh(new THREE.PlaneGeometry(5.1,.6),m.sign(d.section,{subtitle:'PARK ON STREET / E TO ENTER'}));text.position.set(0,4.5,.4);this.root.add(text);
    // A thin guide connects the visible frontage to its registered pull-over.
    const guide=new THREE.Group();guide.name='StoreApproachGuide';const length=Math.abs(d.z-d.bay.z)-2;
    for(let z=2;z<length;z+=2.5)box(guide,accent,.12,.012,.65,0,.09,z);
    batch(this.fixed);batch(guide);this.root.add(guide);this.bounds=new THREE.Box3().setFromObject(this.root,true);
  }
  update(){}
}

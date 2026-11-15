import * as THREE from 'three';
export class RoadSurface {
  constructor(scene, materials, destinations=[]) {
    const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const g=canvas.getContext('2d');g.fillStyle='#bdbdbd';g.fillRect(0,0,256,256);let seed=912;
    const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
    for(let i=0;i<26;i++){g.save();g.translate(random()*256,random()*256);g.scale(3+random()*10,8+random()*19);const gradient=g.createRadialGradient(0,0,0,0,0,1);gradient.addColorStop(0,'rgba(105,105,105,.85)');gradient.addColorStop(1,'rgba(105,105,105,0)');g.fillStyle=gradient;g.fillRect(-1,-1,2,2);g.restore();}
    const roughness=new THREE.CanvasTexture(canvas);roughness.wrapS=roughness.wrapT=THREE.RepeatWrapping;roughness.repeat.set(.08,.08);roughness.colorSpace=THREE.NoColorSpace;materials.road.roughnessMap=roughness;materials.road.roughness=.72;materials.road.metalness=0;
    // Authored streaked reflected-light approximations, not a live scene mirror.
    const reflection=document.createElement('canvas');reflection.width=256;reflection.height=512;const ctx=reflection.getContext('2d'),pixels=ctx.createImageData(256,512);
    for(let y=0;y<512;y++){const band=random()>.18?random():.02;for(let x=0;x<256;x++){const i=(y*256+x)*4,cyan=x>130,edge=Math.exp(-Math.pow((x-(cyan?205:45))/31,2)),fade=Math.pow(1-y/512,1.6);pixels.data[i]=cyan?57:241;pixels.data[i+1]=cyan?217:106;pixels.data[i+2]=cyan?239:175;pixels.data[i+3]=Math.floor(75*edge*fade*band*(random()>.15?1:.05));}}
    ctx.putImageData(pixels,0,0);const map=new THREE.CanvasTexture(reflection);map.colorSpace=THREE.SRGBColorSpace;
    this.material=materials.assets.material(new THREE.MeshBasicMaterial({map,transparent:true,opacity:.24,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));
    this.patch=new THREE.Mesh(new THREE.PlaneGeometry(21,5.0),this.material);this.patch.rotation.x=-Math.PI/2;this.patch.position.set(-38,.028,61.8);this.patch.name='HQReflectedLight';scene.add(this.patch);
    // Restrained light streaks at the other entrances share this one texture.
    const stores=destinations.filter(d=>d.id!=='hq'),geometry=this.patch.geometry;if(stores.length){const patches=new THREE.InstancedMesh(geometry,this.material,stores.length),transform=new THREE.Object3D();stores.forEach((d,i)=>{transform.rotation.set(-Math.PI/2,0,['E','W'].includes(d.front)?Math.PI/2:0);transform.position.set(d.bay.x,.028,d.bay.z);transform.updateMatrix();patches.setMatrixAt(i,transform.matrix);});patches.name='StoreReflectedLights';patches.computeBoundingSphere();scene.add(patches);}
  }
  setQuality(quality){this.material.opacity=quality.level==='low'?.12:.24;}
}

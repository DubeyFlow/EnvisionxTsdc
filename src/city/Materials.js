import * as THREE from 'three';
import { surfaceTexture } from './SurfaceTextures.js';
export class Materials {
  constructor(assets) {
    this.assets=assets;this.signs=[];this.signSize=512;this.anisotropy=2;
    const plaster=surfaceTexture('plaster'),concrete=surfaceTexture('concrete'),brick=surfaceTexture('brick'),brickBump=surfaceTexture('brick',{data:true}),roof=surfaceTexture('roof'),fabric=surfaceTexture('fabric');
    for(const [name,color]of Object.entries({paper:'#F2EBDD',red:'#E83F36',yellow:'#F2D44B',sage:'#8DAE9B',ink:'#242729',white:'#f6f0df'}))this[name]=assets.material(new THREE.MeshStandardMaterial({color,map:plaster,roughness:.78}));
    this.concrete=assets.material(new THREE.MeshStandardMaterial({map:concrete,roughness:.95}));
    this.brick=assets.material(new THREE.MeshStandardMaterial({map:brick,bumpMap:brickBump,bumpScale:.012,roughness:.91}));
    this.roof=assets.material(new THREE.MeshStandardMaterial({color:'#737b72',map:roof,roughness:.64,metalness:.35}));
    this.glass=assets.material(new THREE.MeshStandardMaterial({color:'#78928f',roughness:.18,metalness:.28,envMapIntensity:.85,side:THREE.DoubleSide}));
    this.steel=assets.material(new THREE.MeshStandardMaterial({color:'#a9aea5',roughness:.36,metalness:.8}));
    this.rubber=assets.material(new THREE.MeshStandardMaterial({color:'#222724',roughness:.94}));
    this.lawn=assets.material(new THREE.MeshStandardMaterial({color:'#a2b391',map:plaster,roughness:1}));
    this.road=assets.material(new THREE.MeshStandardMaterial({map:surfaceTexture('asphalt'),roughness:.98}));
    this.carPaint=assets.material(new THREE.MeshPhysicalMaterial({color:'#F2EBDD',roughness:.25,metalness:.2,clearcoat:.65,clearcoatRoughness:.23}));
    this.carRed=assets.material(new THREE.MeshStandardMaterial({color:'#E83F36',roughness:.31,metalness:.15}));
    this.seat=assets.material(new THREE.MeshStandardMaterial({color:'#6f8d7b',map:fabric,roughness:.98}));
    this.lamp=assets.material(new THREE.MeshStandardMaterial({color:'#fff4d7',emissive:'#fff0cc',emissiveIntensity:.15,roughness:.24}));
  }
  sign(text,{color='#242729',background='#F2EBDD',subtitle=''}={}){
    const canvas=document.createElement('canvas');const paint=()=>{canvas.width=this.signSize;canvas.height=this.signSize/4;const g=canvas.getContext('2d');g.scale(this.signSize/1024,this.signSize/1024);
    g.fillStyle=background;g.fillRect(0,0,1024,256);g.fillStyle=color;g.textAlign='center';g.textBaseline='middle';
    let size=100;g.font='400 '+size+'px EnvisionDisplay, Arial, sans-serif';while(g.measureText(text).width>960&&size>38){size-=2;g.font='400 '+size+'px EnvisionDisplay, Arial, sans-serif';}g.fillText(text,512,subtitle?103:130);
    if(subtitle){g.font='600 25px monospace';g.fillText(subtitle,512,204,965);}};paint();
    const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=this.anisotropy;
    const material=this.assets.material(new THREE.MeshBasicMaterial({map,side:THREE.DoubleSide}));material.userData.text=text;this.signs.push({canvas,paint,material});return material;
  }
  setQuality({signSize,anisotropy}){
    if(this.signSize!==signSize){this.signSize=signSize;for(const {canvas,paint,material}of this.signs){const previous=material.map;paint();const next=new THREE.CanvasTexture(canvas);next.colorSpace=THREE.SRGBColorSpace;next.anisotropy=anisotropy;material.map=next;material.needsUpdate=true;previous.dispose();}}
    if(this.anisotropy!==anisotropy){this.anisotropy=anisotropy;const textures=new Set();for(const mat of this.assets.materials)for(const value of Object.values(mat))if(value?.isTexture)textures.add(value);for(const texture of textures){texture.anisotropy=anisotropy;texture.needsUpdate=true;}}
  }
  dashboard(){
    const canvas=document.createElement('canvas');canvas.width=256;canvas.height=128;const ctx=canvas.getContext('2d'),map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
    const material=this.assets.material(new THREE.MeshBasicMaterial({map}));let last='';
    return {material,update(pose){const value=Math.round(Math.abs(pose.speed)*3.6)+' / '+(pose.speed<-.08?'R':Math.abs(pose.speed)<.05?'P':'D');if(value===last)return;last=value;ctx.fillStyle='#242729';ctx.fillRect(0,0,256,128);ctx.fillStyle='#F2EBDD';ctx.font='bold 62px monospace';ctx.textAlign='center';ctx.fillText(value.split(' / ')[0],105,80);ctx.fillStyle='#F2D44B';ctx.font='24px monospace';ctx.fillText(value.split(' / ')[1],215,75);ctx.font='12px monospace';ctx.fillText('KM/H / ENVISION',128,112);map.needsUpdate=true;}};
  }
}

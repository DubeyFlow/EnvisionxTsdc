// Original project-authored geometry; no downloaded vehicle or manufacturer design.
import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { writeFile,mkdir } from 'node:fs/promises';
import { authorFieldCar } from '../src/city/FieldCar.js';
globalThis.FileReader=class { readAsArrayBuffer(blob){blob.arrayBuffer().then(result=>{this.result=result;this.onloadend?.();});} readAsDataURL(blob){blob.arrayBuffer().then(result=>{this.result='data:'+blob.type+';base64,'+Buffer.from(result).toString('base64');this.onloadend?.();});} };
const m={};for(const [key,color]of Object.entries({paper:'#F2EBDD',carPaint:'#F2EBDD',carRed:'#E83F36',red:'#E83F36',ink:'#242729',sage:'#8DAE9B',seat:'#6f8d7b',glass:'#78928f',rubber:'#222724',steel:'#a9aea5',white:'#fff4d7',lamp:'#fff4d7'}))m[key]=new THREE.MeshStandardMaterial({color,roughness:key==='glass'?.18:key==='carPaint'?.25:.75,metalness:key==='steel'?.8:.15,side:key==='glass'?THREE.DoubleSide:THREE.FrontSide});
for(const [key,material]of Object.entries(m))material.name=key;
m.assets={material:value=>value};m.sign=text=>{const material=new THREE.MeshBasicMaterial({color:'#F2EBDD',side:THREE.DoubleSide});material.name='Runtime_label_'+text;return material;};
const root=authorFieldCar(m);root.updateMatrixWorld(true);let triangles=0;root.traverse(o=>{if(o.isMesh)triangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;});
const binary=await new GLTFExporter().parseAsync(root,{binary:true,onlyVisible:false});
if(binary.byteLength>2000000||triangles>35000)throw Error(`Field Car exceeds its production budget: ${binary.byteLength} bytes / ${triangles} triangles.`);
await mkdir('assets/models/envision',{recursive:true});await writeFile('assets/models/envision/field-car.glb',Buffer.from(binary));
console.log(JSON.stringify({file:'assets/models/envision/field-car.glb',bytes:binary.byteLength,triangles,authorship:'Original ENVISION geometry',externalModelsDownloaded:false}));

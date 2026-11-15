// Read-only source inspection; never writes or transforms the supplied GLB.
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {Matrix4,Vector3} from 'three';
import {mkdir,writeFile} from 'node:fs/promises';
import {inspectGltf} from './neon/inspect-gltf.mjs';
const source='assets/cyberpunk/buildings/cyberpunk_city.glb',doc=await new NodeIO().registerExtensions(ALL_EXTENSIONS).read(source),root=doc.getRoot(),scene=root.getDefaultScene(),bounds={min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]},meshes=[];
const extend=(box,v)=>{for(let j=0;j<3;j++){box.min[j]=Math.min(box.min[j],v[j]);box.max[j]=Math.max(box.max[j],v[j]);}};
let geometryBytes=0,vertexCount=0;const accessors=new Set();
scene.traverse(node=>{if(!node.getMesh())return;const matrix=new Matrix4().fromArray(node.getWorldMatrix()),box={min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]},parts=[];
  for(const p of node.getMesh().listPrimitives()){
    const pos=p.getAttribute('POSITION'),indices=p.getIndices()?.getArray()||Uint32Array.from({length:pos.getCount()},(_,i)=>i),parents=Array.from({length:pos.getCount()},(_,i)=>i),find=i=>{while(parents[i]!==i)i=parents[i]=parents[parents[i]];return i;},join=(a,b)=>parents[find(a)]=find(b),seen=new Map();
    vertexCount+=pos.getCount();for(const a of[...p.listAttributes(),p.getIndices()].filter(Boolean))if(!accessors.has(a)){accessors.add(a);geometryBytes+=a.getArray().byteLength;}
    for(let i=0;i<pos.getCount();i++){const local=pos.getElement(i,[]),key=local.map(v=>Math.round(v*1e5)).join(',');if(seen.has(key))join(i,seen.get(key));else seen.set(key,i);const v=new Vector3().fromArray(local).applyMatrix4(matrix).toArray();extend(box,v);extend(bounds,v);}
    for(let i=0;i<indices.length;i+=3){join(indices[i],indices[i+1]);join(indices[i],indices[i+2]);}
    const islands=new Map();for(let i=0;i<indices.length;i+=3){const k=find(indices[i]);if(!islands.has(k))islands.set(k,{triangles:0,min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]});const island=islands.get(k);island.triangles++;for(let j=0;j<3;j++)extend(island,new Vector3().fromArray(pos.getElement(indices[i+j],[])).applyMatrix4(matrix).toArray());}
    parts.push({material:p.getMaterial()?.getName(),triangles:indices.length/3,vertices:pos.getCount(),semantics:p.listSemantics(),components:islands.size,largestComponents:[...islands.values()].sort((a,b)=>b.triangles-a.triangles).slice(0,8)});
  }meshes.push({node:node.getName(),mesh:node.getMesh().getName(),worldMatrix:node.getWorldMatrix(),bounds:box,parts});
});
const textures=root.listTextures().map(t=>({name:t.getName(),mime:t.getMimeType(),size:t.getSize(),bytes:t.getImage()?.byteLength})),materials=root.listMaterials().map(m=>({name:m.getName(),alpha:m.getAlphaMode(),doubleSided:m.getDoubleSided(),metalness:m.getMetallicFactor(),roughness:m.getRoughnessFactor(),emission:m.getEmissiveFactor(),textures:['BaseColor','Normal','MetallicRoughness','Emissive','Occlusion'].filter(k=>m['get'+k+'Texture']?.()).map(k=>({slot:k,texture:root.listTextures().indexOf(m['get'+k+'Texture']())})),extensions:m.listExtensions().map(e=>({name:e.extensionName,strength:e.getEmissiveStrength?.()}))}));
const report={...await inspectGltf(source),bounds:{...bounds,size:bounds.max.map((v,i)=>v-bounds.min[i])},vertexCount,geometryBytes,textures,estimatedRgbaTextureBytesWithMips:textures.reduce((n,t)=>n+t.size[0]*t.size[1]*4*4/3,0),materials,meshDetails:meshes};
await mkdir('artifacts/new-city',{recursive:true});await writeFile('artifacts/new-city/inspection.json',JSON.stringify(report,null,2));console.log(JSON.stringify({bytes:report.bytes,bounds:report.bounds,triangles:report.triangles,vertexCount,geometryBytes,textures,materials:materials.length,largestMeshes:meshes.map(m=>({node:m.node,triangles:m.parts.reduce((n,p)=>n+p.triangles,0),components:m.parts.reduce((n,p)=>n+p.components,0),bounds:m.bounds})).sort((a,b)=>b.triangles-a.triangles).slice(0,12)}));

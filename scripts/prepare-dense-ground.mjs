// Reproducible exact CPU surface data, extracted without modifying the GLB.
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {Matrix4,Vector3} from 'three';
import {writeFile} from 'node:fs/promises';
const doc=await new NodeIO().registerExtensions(ALL_EXTENSIONS).read('assets/cyberpunk/buildings/cyberpunk_city.glb');
const node=doc.getRoot().listNodes().find(n=>n.getName()==='Object_32'),p=node.getMesh().listPrimitives()[0],a=p.getAttribute('POSITION'),ix=p.getIndices().getArray(),matrix=new Matrix4().fromArray(node.getWorldMatrix());
const vertices=Array.from({length:a.getCount()},(_,i)=>new Vector3().fromArray(a.getElement(i,[])).applyMatrix4(matrix)),road=[],pavement=[];
for(let i=0;i<ix.length;i+=3){const t=[vertices[ix[i]],vertices[ix[i+1]],vertices[ix[i+2]]];if(t.every(v=>Math.abs(v.y)<.001))road.push(t);else if(t.every(v=>Math.abs(v.y-.009)<.001))pavement.push(t);}
const pack=t=>t.flatMap(v=>[+v.x.toFixed(6),+v.z.toFixed(6)]);
await writeFile('src/city/neon/DenseGroundData.js','// Extracted from supplied Object_32 world triangles; fictional city, not TSDC.\nexport const GROUND='+JSON.stringify({source:'Object_32',road:road.map(pack),pavement:pavement.map(pack)})+';\n');
console.log({road:road.length,pavement:pavement.length});

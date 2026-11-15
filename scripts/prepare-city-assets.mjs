// Selected, already validated MegaKit sources only. No network or source edits.
import {NodeIO,PropertyType} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {dequantize,weld,prune,dedup,meshopt,simplifyPrimitive} from '@gltf-transform/functions';
import {MeshoptEncoder,MeshoptDecoder,MeshoptSimplifier} from 'meshoptimizer';
import {Matrix4,Matrix3,Vector3} from 'three';
import {mkdir,writeFile} from 'node:fs/promises';
import {inspectGltf} from './neon/inspect-gltf.mjs';
await Promise.all([MeshoptEncoder.ready,MeshoptDecoder.ready,MeshoptSimplifier.ready]);
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder});
await mkdir('assets/models/neon/city',{recursive:true});const reports=[];
for(const [id,source,cut]of[['small','assets/models/neon/hq-shell.glb',10.5],['medium','assets/models/neon/hq-context.glb',14.0],['large','assets/models/neon-validation/Building_Large_2.glb',15.3]]){
  const doc=await io.read(source);await doc.transform(dequantize());const buffer=doc.createBuffer(),scene=doc.getRoot().getDefaultScene(),full=doc.createMesh(id+'-full'),v=new Vector3(),min=new Vector3(Infinity,Infinity,Infinity),max=new Vector3(-Infinity,-Infinity,-Infinity);
  const accessor=(type,array)=>doc.createAccessor().setType(type).setArray(array).setBuffer(buffer);
  const originals=[];scene.traverse(n=>{if(n.getMesh())originals.push(n);});
  for(const node of originals){const matrix=new Matrix4().fromArray(node.getWorldMatrix()),normal=new Matrix3().getNormalMatrix(matrix);
    for(const prim of node.getMesh().listPrimitives()){
      const next=doc.createPrimitive().setMaterial(prim.getMaterial());
      for(const semantic of prim.listSemantics()){const a=prim.getAttribute(semantic),values=new Float32Array(a.getCount()*a.getElementSize());for(let i=0;i<a.getCount();i++){const e=a.getElement(i,[]);if(semantic==='POSITION'){v.fromArray(e).applyMatrix4(matrix);v.toArray(e);min.min(v);max.max(v);}if(semantic==='NORMAL'||semantic==='TANGENT'){v.fromArray(e).applyMatrix3(normal).normalize();e[0]=v.x;e[1]=v.y;e[2]=v.z;}values.set(e,i*a.getElementSize());}next.setAttribute(semantic,accessor(a.getType(),values));}
      if(prim.getIndices())next.setIndices(accessor('SCALAR',new Uint32Array(prim.getIndices().getArray())));full.addPrimitive(next);
    }
  }
  const center=min.clone().add(max).multiplyScalar(.5);
  for(const p of full.listPrimitives()){const a=p.getAttribute('POSITION'),array=a.getArray();for(let i=0;i<array.length;i+=3){array[i]-=center.x;array[i+1]-=min.y;array[i+2]-=center.z;}a.setArray(array);}
  const podium=doc.createMesh(id+'-podium');
  for(const p of full.listPrimitives()){
    const semantics=p.listSemantics(),out=Object.fromEntries(semantics.map(s=>[s,[]])),indices=p.getIndices()?.getArray(),count=indices?.length||p.getAttribute('POSITION').getCount();
    const vertex=index=>Object.fromEntries(semantics.map(s=>[s,p.getAttribute(s).getElement(index,[])]));
    for(let i=0;i<count;i+=3){const polygon=[0,1,2].map(j=>vertex(indices?indices[i+j]:i+j)),clipped=[];
      for(let j=0;j<polygon.length;j++){const a=polygon[j],b=polygon[(j+1)%polygon.length],insideA=a.POSITION[1]<=cut,insideB=b.POSITION[1]<=cut;if(insideA)clipped.push(a);if(insideA!==insideB){const t=(cut-a.POSITION[1])/(b.POSITION[1]-a.POSITION[1]),c={};for(const s of semantics)c[s]=a[s].map((v,k)=>v+(b[s][k]-v)*t);clipped.push(c);}}
      for(let j=1;j<clipped.length-1;j++)for(const point of[clipped[0],clipped[j],clipped[j+1]])for(const s of semantics)out[s].push(...point[s]);
    }
    if(!out.POSITION.length)continue;const next=doc.createPrimitive().setMaterial(p.getMaterial());for(const s of semantics)next.setAttribute(s,accessor(p.getAttribute(s).getType(),new Float32Array(out[s])));podium.addPrimitive(next);
  }
  for(const child of scene.listChildren())scene.removeChild(child);
  scene.addChild(doc.createNode('full').setMesh(full));scene.addChild(doc.createNode('podium').setMesh(podium));
  await doc.transform(prune(),weld({cleanup:false}));
  const counts={};
  for(const [name,mesh]of[['full',full],['podium',podium]]){
    const low=doc.createMesh(id+'-low-'+name);
    for(const p of mesh.listPrimitives()){const copy=doc.createPrimitive().setMaterial(p.getMaterial());for(const s of p.listSemantics()){const a=p.getAttribute(s);copy.setAttribute(s,accessor(a.getType(),new Float32Array(a.getArray())));}if(p.getIndices())copy.setIndices(accessor('SCALAR',new Uint32Array(p.getIndices().getArray())));simplifyPrimitive(copy,{simplifier:MeshoptSimplifier,ratio:.35,error:.004,lockBorder:true});low.addPrimitive(copy);}
    scene.addChild(doc.createNode('low-'+name).setMesh(low));counts[name]=mesh.listPrimitives().reduce((s,p)=>s+(p.getIndices()?.getCount()||p.getAttribute('POSITION').getCount())/3,0);counts['low-'+name]=low.listPrimitives().reduce((s,p)=>s+(p.getIndices()?.getCount()||p.getAttribute('POSITION').getCount())/3,0);
  }
  await doc.transform(dedup({propertyTypes:[PropertyType.ACCESSOR,PropertyType.MATERIAL]}),meshopt({encoder:MeshoptEncoder,level:'medium',quantizePosition:16,quantizeNormal:12,quantizeTexcoord:14}));
  const target=`assets/models/neon/city/${id}.glb`;await io.write(target,doc);reports.push({id,source,podiumCutMetres:cut,sourceBounds:{size:max.clone().sub(min).toArray()},triangles:counts,output:await inspectGltf(target)});
}
await writeFile('assets/models/neon/city/build.json',JSON.stringify({sourcesUnchanged:true,method:'World-transform bake; source-derived podium cut preserving UV/materials and floor scale; independent meshoptimizer LODs. Roof caps are authored facade components.',models:reports},null,2));console.log(JSON.stringify(reports.map(r=>({id:r.id,bytes:r.output.bytes,triangles:r.triangles})),null,2));

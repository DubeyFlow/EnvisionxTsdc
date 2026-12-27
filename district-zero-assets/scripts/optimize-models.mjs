import {readFile,readdir,stat,writeFile,mkdir} from 'node:fs/promises';
import {dirname,extname,basename,resolve,relative,isAbsolute,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {dedup,prune,meshopt,getBounds} from '@gltf-transform/functions';
import {MeshoptDecoder,MeshoptEncoder} from 'meshoptimizer';

const root=fileURLToPath(new URL('../',import.meta.url));
const plan=[
  ['architecture','modular-scifi','Column_MetalSupport_Curve.gltf','curved-stanchion.glb'],
  ['architecture','modular-scifi','Prop_AccessPoint.gltf','access-terminal.glb','props'],
  ['architecture','modular-scifi','Prop_Vent_Wide.gltf','heat-exchanger.glb','props'],
  ['architecture','modular-scifi','Prop_Computer.gltf','control-console.glb','props'],
  ['props','scifi-essentials','Prop_SatelliteDish.gltf','survey-dish.glb'],
];

async function descend(dir) {
  const results=[];
  for(const entry of await readdir(dir,{withFileTypes:true})) {
    const path=join(dir,entry.name);
    if(entry.isDirectory())results.push(...await descend(path));
    else if(entry.isFile())results.push(path);
  }
  return results;
}

function inspect(document) {
  const model=document.getRoot(),meshes=model.listMeshes();
  let triangles=0;
  for(const m of meshes)for(const p of m.listPrimitives()){
    if(p.getMode()!==4)continue;
    const position=p.getAttribute('POSITION');triangles+=(p.getIndices()?.getCount()??position.getCount())/3;
  }
  return {triangles,primitives:meshes.reduce((sum,m)=>sum+m.listPrimitives().length,0),materials:model.listMaterials().length,skins:model.listSkins().length,
    textures:model.listTextures().map(t=>({name:t.getName(),size:t.getSize(),mimeType:t.getMimeType()})),
    animations:model.listAnimations().map(a=>a.getName()),uvSets:[...new Set(meshes.flatMap(m=>m.listPrimitives().flatMap(p=>p.listSemantics().filter(s=>s.startsWith('TEXCOORD_')))))],
    bounds:getBounds(model.getDefaultScene()??model.listScenes()[0])};
}

await Promise.all([MeshoptEncoder.ready,MeshoptDecoder.ready]);
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder});
const results=[];

for(const [category,folder,original,target,runtimeCategory=category] of plan){
  const sourceRoot=join(root,'originals',category,folder);
  const sources=await descend(sourceRoot);
  const source=sources.find(file=>basename(file)===original);
  if(!source)throw Error(`Expected source geometry missing: ${original}`);
  const spec=JSON.parse(await readFile(source,'utf8'));
  const refs=[...spec.buffers,...(spec.images??[])].map(i=>i.uri).filter(Boolean);
  const resources={};
  let originalBytes=(await stat(source)).size;
  for(const entry of new Set(refs)) {
    if(entry.startsWith('data:'))continue;
    const path=resolve(dirname(source),decodeURIComponent(entry)),within=relative(sourceRoot,path);
    if(isAbsolute(within)||within.startsWith('..')||!['.bin','.png','.jpg','.jpeg','.webp'].includes(extname(path).toLowerCase()))throw Error(`External asset rejected: ${entry}`);
    let resolved=path;
    if(!sources.includes(path)) {
      // The pack stores shared texture leaves in its separate Textures folder.
      const matches=sources.filter(file=>basename(file)===basename(path));
      if(matches.length!==1)throw Error(`Unresolved packaged resource: ${entry}`);
      resolved=matches[0];
    }
    resources[entry]=await readFile(resolved);originalBytes+=resources[entry].length;
  }
  for(const image of spec.images??[]){
    const uri=basename(decodeURIComponent(image.uri)).replace(/\.[^.]+$/,'.jpg');
    delete resources[image.uri];image.uri=uri;image.mimeType='image/jpeg';
    resources[uri]=await readFile(join(root,'previews','decoded-maps',folder,uri));
  }
  const model=await io.readJSON({json:spec,resources}),details=inspect(model);
  await model.transform(dedup(),prune(),meshopt({encoder:MeshoptEncoder,level:'medium'}));
  const destination=join(root,'optimized',runtimeCategory,target);
  await mkdir(dirname(destination),{recursive:true});await io.write(destination,model);
  const validated=inspect(await io.read(destination));
  if(validated.triangles!==details.triangles||validated.skins!==details.skins||validated.animations.join()!==details.animations.join())throw Error(`Unexpected conversion change in ${target}`);
  results.push({name:original.replace('.gltf','').replaceAll('_',' '),original:relative(root,source).replaceAll('\\','/'),file:relative(root,destination).replaceAll('\\','/'),
    creator:'Quaternius',source:`https://quaternius.itch.io/${folder==='scifi-essentials'?'sci-fi-essentials-kit':'modular-sci-fi-megakit'}`,license:'CC0-1.0',
    originalBytes,bytes:(await stat(destination)).size,...validated});
}

await writeFile(join(root,'reports/models.json'),JSON.stringify(results,null,2)+'\n');
console.table(results.map(({name,originalBytes,bytes,triangles})=>({name,originalBytes,bytes,triangles})));

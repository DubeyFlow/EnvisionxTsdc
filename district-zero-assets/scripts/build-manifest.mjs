import {readFile,writeFile,stat} from 'node:fs/promises';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
async function report(name) {
  try {return [].concat(JSON.parse(await readFile(join(root,'reports',name+'.json'),'utf8'))??[]);}
  catch(error){if(error.code==='ENOENT')return [];throw error;}
}
const category=['architecture','architecture','architecture','architecture','architecture','vehicles','vehicles','vehicles','vehicles','props','props','guardian','characters'];
const substitute=['District Zero architectural cores','Original skyline','Original angled facades','The Frame monument','Elevated bridges and lift',
  'Authored background flight hulls','Existing credited supercar and authored background flight hulls','Authored background flight hulls','Original elevated railcar',
  'Modular Sci-Fi MegaKit fittings','Custom machinery and street furniture','Original Signal Guardian','Existing licensed Quaternius pedestrians'];
const sketchfab=(await report('sketchfab-status')).map((r,i)=>({name:r.title,category:category[i],creator:r.creator,source:r.publicUrl,license:r.licenseUrl,
  attribution:r.license==='by-sa'?'Attribution and ShareAlike on adaptations':'Attribution required under the source license',
  original:null,optimized:null,format:null,bytes:null,trianglesReportedBySource:r.triangles,textureResolution:null,animations:null,
  downloadStatus:r.downloadStatus===401?'sign-in required':'authorized endpoint unavailable on this run',optimizationStatus:'not processed',usage:substitute[i]}));
const packRecords=[...await report('quaternius-downloads'),...await report('kenney-download'),...await report('cyberpunk-download'),...await report('ambientcg-download')];
const packs=packRecords.map(item=>({...item,format:'ZIP',downloadStatus:item.status,optimizationStatus:'See individual models and validation report',usage:item.category==='architecture'?'Selected fitted modules':'Evaluation archive unless an individual optimized asset is listed',attribution:'Optional credit under CC0'}));
if(!packs.some(p=>p.name==='Cyberpunk Game Kit'))packs.push({name:'Cyberpunk Game Kit',category:'characters',creator:'Quaternius',source:'https://quaternius.com/packs/cyberpunkgamekit.html',license:'CC0-1.0',downloadStatus:'No validated local download',optimizationStatus:'not processed',usage:'Existing licensed pedestrians'});
const optimized=await report('textures');
const textures=[...await report('poly-haven-downloads'),...await report('poly-haven-supplement')].map(item=>{
  const output=optimized.find(r=>r.original===item.name);
  const hdri=item.asset==='modern_evening_street';
  return {...item,category:item.map==='hdri'?'hdri':'textures',format:item.name.split('.').at(-1).toUpperCase(),downloadStatus:'downloaded',attribution:'Optional credit under CC0',
    optimized:output?'optimized/textures/'+output.file:hdri?'optimized/hdri/evening-street.hdr':null,
    optimizedBytes:output?.bytes??(hdri?item.size:null),textureResolution:output?[output.width,output.height]:hdri?[1024,512]:null,
    optimizationStatus:output?'resized and recompressed':hdri?'1K source retained':'source only',usage:output?'District Zero PBR material':hdri?'High preset reflections':'Reference'};
});
const models=(await report('models')).map(item=>({...item,category:item.file.split('/')[1],optimized:item.file,format:'GLB',downloadStatus:'validated source archive',
  optimizationStatus:'self-contained Meshopt GLB with resized PBR maps',usage:'Instanced installed detail and developer preview',attribution:'Optional credit under CC0'}));
const retained=[['Cyberpunk car','vehicles','4d_Bob','https://sketchfab.com/3d-models/cyberpunk-car-b4301ff99d214d16a7a43708a5866bf0','CC BY 4.0','assets/models/supercar/supercar.glb'],
  ['Modular men','characters','Quaternius','https://quaternius.com/packs/ultimatemodularcharacters.html','CC0-1.0','assets/models/npcs/man-punk.glb'],
  ['Modular women','characters','Quaternius','https://quaternius.com/packs/ultimatemodularwomen.html','CC0-1.0','assets/models/npcs/woman-punk.glb']];
for(const [name,cat,creator,source,license,path] of retained) {
  const byteLength=(await stat(join(root,'..',path))).size;
  models.push({name,category:cat,creator,source,license,file:path,bytes:byteLength,format:'GLB',
    downloadStatus:'existing verified local asset',optimizationStatus:'existing production asset',usage:'Preserved runtime vehicle or pedestrian rig'});
}

const manifest={version:1,project:'ENVISION District Zero',
  originalArchitecture:{author:'ENVISION',format:'Procedural Three.js',source:'src/city/district/',includes:['district structures','The Frame','Signal Guardian','Reality Break','skyline','traffic', 'placards']},
  runtimeAssetRoot:'district-zero-assets/optimized/',assets:[...models,...textures,...packs,...sketchfab]};
await writeFile(join(root,'asset-manifest.json'),JSON.stringify(manifest,null,2)+'\n');

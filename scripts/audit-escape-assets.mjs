import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {NodeIO} from '@gltf-transform/core';
import {ESCAPE} from '../src/festival/intro/config.js';
const report=[];await mkdir('artifacts/intro3',{recursive:true});
for(const [kind,url] of Object.entries({sourceCharacter:ESCAPE.characterSource,character:ESCAPE.character,can:ESCAPE.can})){
 const file=decodeURIComponent(url.slice(1)),bytes=await readFile(file),json=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12))),doc=await new NodeIO().readBinary(bytes);
 report.push({kind,file,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex'),metadata:json.asset,meshes:json.meshes.length,triangles:json.meshes.reduce((sum,m)=>sum+m.primitives.reduce((n,p)=>n+json.accessors[p.indices??p.attributes.POSITION].count/3,0),0),skins:json.skins?.length||0,animations:json.animations?.map(a=>a.name)||[],textures:doc.getRoot().listTextures().map(t=>({mime:t.getMimeType(),size:t.getSize()})),externalDependencies:[...(json.buffers||[]),...(json.images||[])].filter(o=>o.uri&&!o.uri.startsWith('data:')).map(o=>o.uri),nodes:(json.nodes||[]).map(n=>n.name)});
}
await writeFile('artifacts/intro3/asset-audit.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));

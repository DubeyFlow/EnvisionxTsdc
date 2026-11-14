// Promote only the already validated Small 1 shell. No network or source edits.
import { readFile, writeFile, copyFile, mkdir } from 'node:fs/promises';
import { NodeIO, PropertyType } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, weld, meshopt } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import { launchBrowser } from './browser-harness.mjs';
import { inspectGltf, sha256 } from './neon/inspect-gltf.mjs';
const source = 'assets-source/neon-rebellion', stage = '.test-cache/hq-build', output = 'assets/models/neon';
for (const folder of [stage, output, 'artifacts/milestone-c']) await mkdir(folder, { recursive: true });
const json = JSON.parse(await readFile(`${source}/buildings/Building_Small_1.gltf`, 'utf8'));
await copyFile(`${source}/buildings/Building_Small_1.bin`, `${stage}/Building_Small_1.bin`);
const browser = await launchBrowser(), textures = [];
try {
  const page = await browser.newPage(); await page.route('**/*', r => r.abort());
  for (const image of json.images) {
    const original = image.uri, bytes = await readFile(`${source}/textures/${original}`), data = /_(Normal|ORM)\.png$/i.test(original);
    const limit = /T_(RedBrick|Trim|MetalConcrete)_BaseColor/.test(original) ? 1024 : 512;
    const result = await page.evaluate(async ({ base64, data, limit }) => {
      const image = new Image(); image.src = 'data:image/png;base64,' + base64; await image.decode();
      const c = document.createElement('canvas'), ratio = Math.min(1, limit / Math.max(image.width, image.height)); c.width = Math.round(image.width * ratio); c.height = Math.round(image.height * ratio); c.getContext('2d').drawImage(image, 0, 0, c.width, c.height);
      const blob = await new Promise(resolve => c.toBlob(resolve, data ? 'image/png' : 'image/webp', .88));
      const array = new Uint8Array(await blob.arrayBuffer()); let binary = ''; for (const n of array) binary += String.fromCharCode(n);
      return { base64: btoa(binary), width: c.width, height: c.height, mimeType: blob.type };
    }, { base64: bytes.toString('base64'), data, limit });
    image.uri = original.replace(/\.png$/, data ? '.png' : '.webp'); image.mimeType = result.mimeType;
    const encoded = Buffer.from(result.base64, 'base64'); await writeFile(`${stage}/${image.uri}`, encoded);
    textures.push({ original, sha256: sha256(bytes), width: result.width, height: result.height, bytes: encoded.length, format: result.mimeType });
  }
} finally { await browser.close(); }
await writeFile(`${stage}/hq.gltf`, JSON.stringify(json));
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder }), doc = await io.read(`${stage}/hq.gltf`);
await doc.transform(weld({ cleanup: false }), dedup({ propertyTypes: [PropertyType.ACCESSOR, PropertyType.MESH, PropertyType.MATERIAL] }), meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizePosition: 16, quantizeNormal: 12, quantizeTexcoord: 14 }));
await io.write(`${output}/hq-shell.glb`, doc); await copyFile(`${source}/License_Standard.txt`, `${output}/License_Standard.txt`);
const contextName='Building_Medium_2_001',contextJson=JSON.parse(await readFile(`${source}/buildings/${contextName}.gltf`,'utf8'));
await copyFile(`${source}/buildings/${contextName}.bin`,`${stage}/${contextName}.bin`);
for(const image of contextJson.images){const data=/_(Normal|ORM)\.png$/i.test(image.uri);image.uri=image.uri.replace(/\.png$/,data?'.png':'.webp');image.mimeType=data?'image/png':'image/webp';}
await writeFile(`${stage}/context.gltf`,JSON.stringify(contextJson));const contextDoc=await io.read(`${stage}/context.gltf`);
await contextDoc.transform(weld({cleanup:false}),dedup({propertyTypes:[PropertyType.ACCESSOR,PropertyType.MESH,PropertyType.MATERIAL]}),meshopt({encoder:MeshoptEncoder,level:'medium',quantizePosition:16,quantizeNormal:12,quantizeTexcoord:14}));
await io.write(`${output}/hq-context.glb`,contextDoc);
const report = { source: `${source}/buildings/Building_Small_1.gltf`, contextSource:`${source}/buildings/${contextName}.gltf`,textures, output: await inspectGltf(`${output}/hq-shell.glb`), contextOutput:await inspectGltf(`${output}/hq-context.glb`),license: 'CC0 1.0 / Quaternius Downtown City MegaKit Standard', modifications: 'Three close-view colour maps at 1K, other colour/data maps at 512px; Meshopt geometry, originals unchanged.' };
await writeFile(`${output}/hq-shell.json`, JSON.stringify(report, null, 2)); console.log(JSON.stringify({ output: report.output.file, bytes: report.output.bytes, triangles: report.output.triangles, textures: textures.length }));

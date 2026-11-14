// Explicit, offline source selection. No asset downloads or production registry edits.
import { readFile, writeFile, mkdir, copyFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { NodeIO, PropertyType } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, weld, meshopt } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { launchBrowser } from './browser-harness.mjs';
import { parseCharacter, selectCharacter, skinSamples } from './neon/character-pipeline.mjs';
import { inspectGltf, sha256 } from './neon/inspect-gltf.mjs';

const mega = process.argv.find(a => a.startsWith('--megakit='))?.slice(10);
if (!mega) throw Error('Supply --megakit=<local Downtown City MegaKit[Standard] folder>. This tool never downloads assets.');
const exportsDir = path.join(mega, 'Exports', 'glTF (Godot)'), sourceDir = 'assets-source/neon-rebellion', output = 'assets/models/neon-validation', stage = '.test-cache/neon-build';
for (const folder of [sourceDir, output, stage, 'artifacts/phase12']) await mkdir(folder, { recursive: true });
const provenance = [], builds = [], catalog = [], textures = new Map();
const license = await readFile(path.join(mega, 'License_Standard.txt'), 'utf8');
if (!license.includes('CC0 1.0')) throw Error('MegaKit licence did not match the inspected CC0 source');
await writeFile(`${sourceDir}/License_Standard.txt`, license);
await copyFile(path.join(mega, 'License_Standard.txt'), `${output}/License_Standard.txt`);
async function preserve(file, name) {
  const bytes = await readFile(file), target = path.join(sourceDir, name);
  await mkdir(path.dirname(target), { recursive: true });
  try { if (sha256(await readFile(target)) !== sha256(bytes)) throw Error(`Source snapshot changed: ${target}. Preserve it under a new revision.`); }
  catch (error) { if (error.code !== 'ENOENT') throw error; await copyFile(file, target); }
  provenance.push({ original: file, snapshot: target.replaceAll('\\', '/'), bytes: bytes.length, sha256: sha256(bytes) }); return bytes;
}
const buildings = ['Building_Small_1', 'Building_Medium_2_001', 'Building_Large_2'];
for (const name of buildings) {
  const projectFile = `assets/cyberpunk/buildings/${name}.gltf`, original = await preserve(projectFile, `buildings/${name}.gltf`);
  const json = JSON.parse(original), downloaded = await readFile(path.join(exportsDir, `${name}.gltf`));
  const bin = await preserve(`assets/cyberpunk/buildings/${name}.bin`, `buildings/${name}.bin`);
  const downloadedBin = await readFile(path.join(exportsDir, `${name}.bin`));
  if (sha256(bin) !== sha256(downloadedBin) || JSON.stringify(json) !== JSON.stringify(JSON.parse(downloaded))) throw Error(`MegaKit model mismatch: ${name}`);
  await copyFile(`${sourceDir}/buildings/${name}.bin`, `${stage}/${name}.bin`);
  for (const image of json.images || []) {
    if (path.basename(image.uri) !== image.uri) throw Error('Unexpected texture dependency path');
    if (!textures.has(image.uri)) {
      const bytes = await preserve(path.join(exportsDir, image.uri), `textures/${image.uri}`);
      textures.set(image.uri, bytes);
    }
  }
}
// Use a temporary headless browser only as an image encoder. No network sources,
// plug-ins, Python, Blender install, or changes to the original images are needed.
const browser = await launchBrowser(), textureReport = [];
try {
  const page = await browser.newPage(); await page.route('**/*', route => route.abort());
  for (const [name, bytes] of textures) {
    const dataMap = /_(Normal|ORM)\.png$/i.test(name), type = dataMap ? 'image/png' : 'image/webp';
    const encoded = await page.evaluate(async ({ base64, type }) => {
      const image = new Image(); image.src = 'data:image/png;base64,' + base64; await image.decode();
      const scale = Math.min(1, 512 / Math.max(image.width, image.height)), canvas = document.createElement('canvas');
      canvas.width = Math.round(image.width * scale); canvas.height = Math.round(image.height * scale);
      const ctx = canvas.getContext('2d'); ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise(resolve => canvas.toBlob(resolve, type, .86));
      if (!blob || blob.type !== type) throw Error('Requested image encoder unavailable');
      const buffer = new Uint8Array(await blob.arrayBuffer()); let binary = ''; for (const byte of buffer) binary += String.fromCharCode(byte);
      return { base64: btoa(binary), width: canvas.width, height: canvas.height, sourceWidth: image.width, sourceHeight: image.height };
    }, { base64: bytes.toString('base64'), type });
    const target = name.replace(/\.png$/i, dataMap ? '.png' : '.webp'), result = Buffer.from(encoded.base64, 'base64');
    await writeFile(`${stage}/${target}`, result);
    textureReport.push({ source: name, target, role: dataMap ? 'linear data / lossless PNG' : 'sRGB colour / WebP q86', width: encoded.width, height: encoded.height, sourceWidth: encoded.sourceWidth, sourceHeight: encoded.sourceHeight, beforeBytes: bytes.length, afterBytes: result.length });
  }
} finally { await browser.close(); }
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
async function optimize(source, target) {
  const doc = await io.read(source);
  await doc.transform(weld({ cleanup: false }), dedup({ propertyTypes: [PropertyType.ACCESSOR, PropertyType.MESH, PropertyType.MATERIAL] }), meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizePosition: 16, quantizeNormal: 12, quantizeTexcoord: 14 }));
  await io.write(target, doc); return inspectGltf(target);
}
for (const name of buildings) {
  const json = JSON.parse(await readFile(`${sourceDir}/buildings/${name}.gltf`, 'utf8'));
  for (const image of json.images) { const t = textureReport.find(t => t.source === image.uri); image.uri = t.target; image.mimeType = t.target.endsWith('.webp') ? 'image/webp' : 'image/png'; }
  const file = `${stage}/${name}.gltf`; await writeFile(file, JSON.stringify(json));
  const target = `${output}/${name}.glb`, report = await optimize(file, target); builds.push(report);
  catalog.push({ id: name, label: name.replaceAll('_', ' '), kind: 'building', src: target, scale: 1, license: 'CC0 1.0 — Quaternius', source: 'https://quaternius.com/packs/downtowncitymegakit.html', note: 'Selected MegaKit building; 512px validation textures. Original floor/window fake-interior shader is not part of glTF.' });
}
globalThis.FileReader = class {
  readAsArrayBuffer(blob) { blob.arrayBuffer().then(result => { this.result = result; this.onloadend?.(); }); }
  readAsDataURL(blob) { blob.arrayBuffer().then(result => { this.result = `data:${blob.type};base64,${Buffer.from(result).toString('base64')}`; this.onloadend?.(); }); }
};
const characters = [];
for (const [id, file, source] of [['man-punk', 'Humans_Master.fbx', 'https://quaternius.com/packs/ultimatemodularcharacters.html'], ['woman-punk', 'modular-women.fbx', 'https://quaternius.com/packs/ultimatemodularwomen.html']]) {
  const bytes = await preserve(`assets/characters/${file}`, `characters/${file}`), { root, report } = parseCharacter(bytes);
  const selected = selectCharacter(root), samples = Object.fromEntries(root.animations.map(c => [c.name, skinSamples(root, c.name)]));
  const binary = await new GLTFExporter().parseAsync(root, { binary: true, onlyVisible: false, animations: root.animations });
  const intermediate = `${stage}/${id}.glb`; await writeFile(intermediate, Buffer.from(binary));
  const target = `${output}/${id}.glb`, result = await optimize(intermediate, target); builds.push(result);
  characters.push({ id, source: file, ...report, selection: selected.parts.map(p => p.name), joints: selected.joints, exportedClips: root.animations.map(c => c.name), skinSamplesMetres: samples });
  catalog.push({ id, label: id === 'man-punk' ? 'Modular man · Punk' : 'Modular woman · Punk', kind: 'character', src: target, scale: 1, license: 'CC0 1.0 — Quaternius', source, note: 'Four selected modular parts / one shared 62-joint skin; real source clips only. Vertex colours, no texture dependency.' });
}
const car = await preserve('assets/vehicles/cyberpunk_car.glb', 'vehicles/cyberpunk_car.glb'), carReport = await inspectGltf(`${sourceDir}/vehicles/cyberpunk_car.glb`);
const expected = 'https://sketchfab.com/3d-models/cyberpunk-car-b4301ff99d214d16a7a43708a5866bf0';
if (carReport.metadata.extras?.source !== expected || !carReport.metadata.extras?.license?.startsWith('CC-BY-4.0')) throw Error('Unverified car provenance: no validation derivative generated');
builds.push(await optimize(`${sourceDir}/vehicles/cyberpunk_car.glb`, `${output}/cyberpunk-car.glb`));
catalog.push({ id: 'sports-car', label: 'Cyberpunk car · 4d_Bob', kind: 'car', src: `${output}/cyberpunk-car.glb`, scale: 1, license: 'CC BY 4.0 — 4d_Bob', source: expected, note: 'Source metadata matches title, author, URL and licence. Single static mesh; wheels and cockpit are not rigged. Validation only.' });
await writeFile('data/neon-assets.json', JSON.stringify({ status: 'validation-only', textureLimit: 512, assets: catalog }, null, 2) + '\n');
await writeFile('artifacts/phase12/asset-build.json', JSON.stringify({ generatedAt: new Date().toISOString(), tools: { three: '0.170.0', gltfTransform: '4.2.1', meshoptimizer: '0.22.0', blender: 'not found in PATH or standard Program Files / Local Programs directories; not installed by this task' }, provenance, textureReport, characters, car: carReport, builds }, null, 2) + '\n');
console.log(JSON.stringify({ selectedAssets: catalog.length, sourceFiles: provenance.length, textures: textureReport.length, outputs: builds.map(b => ({ file: b.file, bytes: b.bytes, triangles: b.triangles, skins: b.skins, clips: b.clips })) }, null, 2));

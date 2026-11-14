import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
export const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
export async function inspectGltf(file) {
  const bytes = await readFile(file), binary = bytes.readUInt32LE(0) === 0x46546c67;
  const json = binary ? JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString()) : JSON.parse(bytes.toString());
  const dependencies = [];
  for (const item of [...(json.buffers || []), ...(json.images || [])]) if (item.uri && !item.uri.startsWith('data:')) {
    if (/^[a-z]+:/i.test(item.uri)) throw Error('Remote asset dependency rejected');
    const target = path.resolve(path.dirname(file), decodeURIComponent(item.uri));
    try { dependencies.push({ uri: item.uri, exists: true, bytes: (await stat(target)).size }); } catch { dependencies.push({ uri: item.uri, exists: false }); }
  }
  return { file, bytes: bytes.length, sha256: sha256(bytes), metadata: json.asset, extensions: json.extensionsUsed || [], meshes: json.meshes?.length || 0, primitives: json.meshes?.reduce((n,m) => n + m.primitives.length, 0) || 0, triangles: json.meshes?.reduce((n,m) => n + m.primitives.reduce((s,p) => s + (json.accessors[p.indices ?? p.attributes.POSITION]?.count || 0) / 3,0),0) || 0, nodes: (json.nodes || []).map(n => n.name || ''), skins: json.skins?.map(s => ({ joints: s.joints.length })) || [], clips: json.animations?.map(a => a.name) || [], images: json.images?.length || 0, dependencies };
}

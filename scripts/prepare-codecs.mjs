// Local production assets copied from pinned development dependencies. No build
// tool or Node server is required by the deployed website.
import { mkdir,copyFile,writeFile } from 'node:fs/promises';
await mkdir('assets/vendor/meshopt',{recursive:true});await mkdir('assets/vendor/basis',{recursive:true});
for(const name of ['meshopt_decoder.module.js','LICENSE.md'])await copyFile('node_modules/meshoptimizer/'+name,'assets/vendor/meshopt/'+name);
for(const name of ['basis_transcoder.js','basis_transcoder.wasm','README.md'])await copyFile('node_modules/three/examples/jsm/libs/basis/'+name,'assets/vendor/basis/'+name);
const licenseUrl='https://raw.githubusercontent.com/BinomialLLC/basis_universal/master/LICENSE',response=await fetch(licenseUrl);if(!response.ok)throw Error('Basis licence unavailable');
const licence=await response.text();if(!licence.includes('Apache License'))throw Error('Unexpected Basis licence');await writeFile('assets/vendor/basis/LICENSE.txt',licence);
await writeFile('assets/vendor/SOURCE.md','# Runtime codecs\n\nMeshoptimizer 0.22.0 decoder: pinned npm meshoptimizer package; MIT licence retained.\n\nBasis Universal transcoder: Three.js 0.170.0 examples/jsm/libs/basis; Apache 2.0 licence from '+licenseUrl+'. The transcoder/worker loads only when a supplied KTX2 texture needs decoding. GLTFLoader/KTX2Loader stay pinned to the existing Three r170 import map.\n\nNo campus scan, room model or final material artwork is supplied by these codecs.\n');
console.log('Copied Meshopt and Basis runtime codecs with licences.');

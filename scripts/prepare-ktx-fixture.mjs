// Decoder test only. This sample is never requested by the production city.
import { mkdir,writeFile,copyFile } from 'node:fs/promises';
const source='https://raw.githubusercontent.com/mrdoob/three.js/r170/examples/textures/compressed/2d_etc1s.ktx2';
const response=await fetch(source);if(!response.ok)throw Error(`KTX2 fixture ${response.status}`);const bytes=Buffer.from(await response.arrayBuffer());
if(!bytes.subarray(0,12).equals(Buffer.from([171,75,84,88,32,50,48,187,13,10,26,10]))||bytes.length>524288)throw Error('Unexpected KTX2 sample');
await mkdir('tests/fixtures/ktx2',{recursive:true});await writeFile('tests/fixtures/ktx2/codec-etc1s.ktx2',bytes);await copyFile('node_modules/three/LICENSE','tests/fixtures/ktx2/LICENSE.txt');
await writeFile('tests/fixtures/ktx2/SOURCE.md','# KTX2 decoder fixture\n\nThree.js r170 example, '+source+'\n\nMIT licence retained. Used solely for automated transcoder/upload/disposal tests. Not ENVISION material artwork and not loaded by the city.\n');console.log(JSON.stringify({source,bytes:bytes.length,testOnly:true}));

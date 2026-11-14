// Optional art-production task, never a runtime fetch. Saves only font data and
// its redistribution licence from the official Google Fonts source repository.
import { mkdir,writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
const base='https://raw.githubusercontent.com/google/fonts/main/ofl/anton/';
const [fontResponse,licenseResponse]=await Promise.all(['Anton-Regular.ttf','OFL.txt'].map(file=>fetch(base+file)));
if(!fontResponse.ok||!licenseResponse.ok)throw Error('Official font source unavailable.');
const font=Buffer.from(await fontResponse.arrayBuffer()),license=await licenseResponse.text();
if(font.readUInt32BE(0)!==65536||font.length>250000||!license.includes('SIL OPEN FONT LICENSE'))throw Error('Unexpected font or licence.');
await mkdir('assets/fonts/anton',{recursive:true});await writeFile('assets/fonts/anton/Anton-Regular.ttf',font);await writeFile('assets/fonts/anton/OFL.txt',license);
const provenance={font:'Anton Regular',source:base+'Anton-Regular.ttf',licence:base+'OFL.txt',retrieved:new Date().toISOString(),bytes:font.length,sha256:createHash('sha256').update(font).digest('hex'),modified:false};
await writeFile('assets/fonts/anton/SOURCE.json',JSON.stringify(provenance,null,2));console.log(JSON.stringify(provenance));

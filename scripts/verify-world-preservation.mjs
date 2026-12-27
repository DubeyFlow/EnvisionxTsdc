import {readFile,writeFile}from'node:fs/promises';import{createHash}from'node:crypto';import assert from'node:assert/strict';
const intro=JSON.parse(await readFile('backups/functional-world-2026-12-13/intro-hashes.json'));
const original=JSON.parse(await readFile('backups/hack-the-system-2026-12-13/protected.json'));
const protectedRows=original.filter(r=>/^(assets\/|logo\.png$|src\/city\/(CarController|VehicleTuning|DrivingCamera|CollisionWorld|InputManager|AutoNavigator)\.js|src\/city\/npc\/)/.test(r.file));
const changes=[];for(const r of intro)if(createHash('sha256').update(await readFile(r.Path)).digest('hex').toUpperCase()!==r.Hash)changes.push(r.Path);
for(const r of protectedRows)if(createHash('sha256').update(await readFile(r.file)).digest('hex')!==r.sha256)changes.push(r.file);
const result={introSourceFiles:intro.length,protectedAssetAndDrivingFiles:protectedRows.length,changes};await writeFile('artifacts/functional-world/preservation.json',JSON.stringify(result,null,2));assert.deepEqual(changes,[]);console.log(result);

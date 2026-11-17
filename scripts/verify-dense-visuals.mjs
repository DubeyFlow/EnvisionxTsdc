// Isolated local capture/profile run. Screenshots are actual WebGL output.
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {launchBrowser,localContext,openCity,disposeCity} from './browser-harness.mjs';
const out='artifacts/dense-city',captureOnly=process.argv.includes('--captures-only');await mkdir(out+'/destinations',{recursive:true});
const browser=await launchBrowser(),result={captures:[],profiles:[],errors:[]};
async function frame(page){await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));}
async function capture(page,name,view){
 await page.evaluate(view=>{const a=window.__cityQA.app;a.pause();if(view.car){Object.assign(a.car.state,view.car);a.car.previous={...a.car.state};}a.scene.rig.scripted=view.camera;a.startLoop();},view);await page.waitForTimeout(500);await frame(page);await page.screenshot({path:out+'/'+name+'.png'});result.captures.push({name,...view});
}
async function profile(page,label,preset,rate=1){
 const cdp=await page.context().newCDPSession(page);await cdp.send('Emulation.setCPUThrottlingRate',{rate});
 await page.evaluate(preset=>{const a=window.__cityQA.app;a.pause();a.car.reset(true);a.scene.rig.scripted=null;a.scene.rig.firstPerson=false;a.scene.rig.initial=true;a.performance.setPreset(preset);a.driveTo('campus');},preset);await page.waitForTimeout(1500);
 const measurement=await page.evaluate(()=>new Promise(resolve=>{const a=window.__cityQA.app;a.performance.resetMetrics();const start=performance.now(),cpu=[],calls=[],triangles=[];let last=-1;
  function sample(now){const f=a.scene.renderer.info.render.frame;if(f!==last){last=f;cpu.push(a.scene.cpuRenderMs);calls.push(a.scene.renderer.info.render.calls);triangles.push(a.scene.renderer.info.render.triangles);}if(now-start<15000){requestAnimationFrame(sample);return;}cpu.sort((a,b)=>a-b);resolve({elapsedMs:now-start,performance:a.performance.report(),cpuP95Ms:cpu[Math.ceil(cpu.length*.95)-1],maxDrawCalls:Math.max(...calls),maxTriangles:Math.max(...triangles),scene:a.scene.stats(),autoStatus:a.auto.status});}requestAnimationFrame(sample);
 }));const surfaces=await page.evaluate(()=>{const meshes=window.__cityQA.app.scene.cyberDistrict.meshes;return{total:meshes.length,visible:meshes.filter(m=>m.visible).length};});assert.equal(surfaces.visible,surfaces.total);result.profiles.push({label,preset,cpuThrottle:rate,architecturalSurfaces:surfaces,...measurement});await cdp.send('Emulation.setCPUThrottlingRate',{rate:1});await cdp.detach();console.log('Measured '+label+' '+preset);
}
try{
 const desktop=await localContext(browser,{viewport:{width:1440,height:900}}),{page,errors}=await openCity(desktop.context);await page.evaluate(()=>window.__cityQA.app.scene.npcPromise);
 const stores=await page.evaluate(async()=>{const{DESTINATIONS}=await import('/src/city/config.js');return DESTINATIONS;});
 result.modelRequests=desktop.requests.filter(u=>u.endsWith('.glb'));assert.ok(result.modelRequests.some(u=>u.endsWith('/cyber-district/district.glb')));assert.equal(result.modelRequests.filter(u=>/\/neon\/(city|hq)/.test(u)).length,0);
 result.scene=await page.evaluate(()=>{const s=window.__cityQA.app.scene;return{landmarks:[...s.landmarks].map(([id,root])=>({id,name:root.name,position:root.position.toArray()})),districtTransform:{scale:s.cyberDistrict.root.scale.toArray(),position:s.cyberDistrict.root.position.toArray()},stats:s.stats()};});
 assert.equal(result.scene.landmarks.length,8);assert.ok(result.scene.landmarks.every(l=>l.name.startsWith('SourceFrontage-')));
 result.agent=await page.evaluate(()=>{const gl=window.__cityQA.app.scene.renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');return{userAgent:navigator.userAgent,renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)};});
 await capture(page,'after-wide',{camera:{position:{x:150,y:135,z:180},target:{x:0,y:25,z:0},fov:50}});
 await capture(page,'after-street',{car:{x:-70,z:0,yaw:Math.PI/2},camera:{position:{x:-77.2,y:3.2,z:0},target:{x:-66,y:.9,z:0},fov:50}});
 await capture(page,'after-overview',{camera:{position:{x:195,y:185,z:220},target:{x:0,y:55,z:0},fov:50}});
 await capture(page,'after-opposite',{camera:{position:{x:-185,y:135,z:-185},target:{x:0,y:48,z:0},fov:50}});
 for(const d of stores){const front=d.front==='S'?1:-1;
  await capture(page,'destinations/'+d.id+'-entrance',{car:d.bay,camera:{position:{x:d.x-5,y:3.2,z:d.z+front*12},target:{x:d.x,y:3.3,z:d.z},fov:58}});
  await capture(page,'destinations/'+d.id+'-building',{car:d.bay,camera:{position:{x:d.x-9,y:6,z:front*2},target:{x:d.x,y:20,z:d.z-front*10},fov:70}});
 }
 if(!captureOnly)for(const preset of['high','medium','low'])await profile(page,'Desktop 1440×900 / DPR1',preset);
 result.errors.push(...errors);result.desktopCleanup=await disposeCity(page);assert.equal(Object.values(result.desktopCleanup).some(Boolean),false);await desktop.context.close();
 const mobile=await localContext(browser,{viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true}),m=await openCity(mobile.context);await m.page.evaluate(()=>window.__cityQA.app.scene.npcPromise);
 await m.page.screenshot({path:out+'/mobile-street-final.png',scale:'css'});
 if(!captureOnly)for(const preset of['high','low','auto'])await profile(m.page,'Touch 390×844 / DPR2 / CPU×4 emulation',preset,4);
 result.errors.push(...m.errors);result.mobileCleanup=await disposeCity(m.page);assert.equal(Object.values(result.mobileCleanup).some(Boolean),false);await mobile.context.close();
 const lab=await localContext(browser,{viewport:{width:1600,height:1050}}),p=await lab.context.newPage();p.on('pageerror',e=>result.errors.push(e.message));await p.goto('http://127.0.0.1:8000/new-city-preview.html');await p.waitForFunction(()=>window.__newCityPreview?.ready,null,{timeout:60000});
 for(const angle of['overview','top','street','opposite']){await p.locator('[data-view='+angle+']').click();await frame(p);await p.screenshot({path:out+'/source-lab-'+angle+'.png'});}
 result.lab=await p.evaluate(()=>{const a=window.__newCityPreview,r={scale:a.scale,metrics:a.metrics()};a.dispose();r.cleanup={pending:a.loop.pending,geometries:a.renderer.info.memory.geometries,textures:a.renderer.info.memory.textures};return r;});await lab.context.close();assert.deepEqual(result.errors,[]);
}catch(e){result.failure=e.stack;process.exitCode=1;console.error(e);}
finally{await writeFile(out+(captureOnly?'/visual-capture-results.json':'/visual-performance-results.json'),JSON.stringify(result,null,2));await browser.close();}

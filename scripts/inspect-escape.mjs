import {mkdir,writeFile} from 'node:fs/promises';
import {launchBrowser,localContext} from './browser-harness.mjs';
await mkdir('artifacts/intro3',{recursive:true});const browser=await launchBrowser(),report=[];
try{const {context}=await localContext(browser,{viewport:{width:1440,height:900}}),page=await context.newPage();let errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 for(const t of[1.5,3.7,5.7,8.7,10.7]){
  await page.goto('http://127.0.0.1:8000/?intro=1&introTime='+t);await page.waitForFunction(()=>document.querySelector('.escape-intro')?.dataset.mode==='inspection',null,{timeout:20000});
  await page.screenshot({path:`artifacts/intro3/shot-${t}.png`});report.push(await page.evaluate(()=>{const s=document.querySelector('.escape-intro')._escape;return{time:s.elapsed,metadata:s.actor.metadata,drawCalls:s.renderer.info.render.calls,triangles:s.renderer.info.render.triangles,nozzle:s.nozzle.toArray(),can:s.actor.can.getWorldPosition(s.nozzle.clone()).toArray(),camera:s.camera.position.toArray(),mural:s.logoRect()};}));
 }
 await page.goto('http://127.0.0.1:8000/?intro=1&introTime=1.5');await page.waitForFunction(()=>document.querySelector('.escape-intro')?.dataset.mode==='inspection');
 // Diagnostic frontal view of the real downloaded character for orientation/attachment review.
 await page.evaluate(()=>{const s=document.querySelector('.escape-intro')._escape;s.actor.root.rotation.set(0,0,0);s.actor.root.position.set(0,0,3);s.camera.position.set(0,1.4,7);s.camera.lookAt(0,1.3,3);s.scene.updateMatrixWorld(true);s.renderer.render(s.scene,s.camera);});await page.screenshot({path:'artifacts/intro3/character-front.png'});
 report.push({errors});await context.close();}finally{await writeFile('artifacts/intro3/inspection.json',JSON.stringify(report,null,2));await browser.close();}console.log(JSON.stringify(report,null,2));

import {launchBrowser,localContext,openCity,disposeCity} from './browser-harness.mjs';
import assert from 'node:assert/strict';import {writeFile} from 'node:fs/promises';
const browser=await launchBrowser();try{
  const introTest=process.argv.includes('--intro');
  const touchTest=introTest||process.argv.includes('--adaptive');
  const {context}=await localContext(browser,touchTest?{viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2}:{viewport:{width:1440,height:900}}),{page,errors,warnings}=await openCity(context);
  await page.locator('#skip-driving').focus();await page.keyboard.press('Enter');await page.locator('#browse-list [data-store=hq]').focus();await page.keyboard.press('Enter');
  await page.evaluate(()=>new Promise(r=>setTimeout(r,1400)));
  const snapshot=await page.evaluate(()=>{const a=window.__cityQA.app;return{state:a.flow.state,elapsed:a.flow.elapsed,duration:a.flow.duration,loop:a.loop.running,pending:a.loop.pending,hidden:document.hidden,focus:document.activeElement.id,paused:a.destinations.paused,renderTick:a.performance.renderTick,lastRender:a.performance.actualRender,render:a.scene.renderer.info.render.frame};});assert.equal(snapshot.state,'STORE_PAGE');console.log(JSON.stringify(snapshot));
  if(introTest){
    await page.locator('#exit-store').click();await page.waitForFunction(()=>window.__cityQA.app.loop.running);await page.locator('#camera').click();await page.waitForFunction(()=>window.__cityQA.app.scene.rig.firstPerson&&window.__cityQA.app.scene.rig.switchTime<=0);
    const car=await page.evaluate(()=>JSON.stringify(window.__cityQA.app.car.state));
    await page.locator('#help-open').click();await page.locator('#replay-intro').click();await page.waitForFunction(()=>window.__cityQA.intro.state==='complete'&&window.__cityQA.app.flow.canDrive,null,{timeout:30000});
    const full=await page.evaluate(()=>({elapsed:window.__cityQA.intro.elapsed,first:window.__cityQA.app.scene.rig.firstPerson,car:JSON.stringify(window.__cityQA.app.car.state),canvases:document.querySelectorAll('#city canvas').length}));assert.equal(full.elapsed,9);assert.equal(full.first,true);assert.equal(full.car,car);assert.equal(full.canvases,1);await page.screenshot({path:'artifacts/phase11/intro-handoff.png',scale:'css'});
    await page.locator('#help-open').click();await page.locator('#replay-intro').click();await page.waitForFunction(()=>window.__cityQA.intro.elapsed>3.6);await page.locator('#intro-skip').click();assert.equal(await page.evaluate(()=>window.__cityQA.app.flow.canDrive),true);
    assert.deepEqual(errors,[]);assert.deepEqual(warnings,[]);await writeFile('artifacts/phase11/intro-results.json',JSON.stringify({full,skippedDuringStreet:true,errors,warnings},null,2));console.log('Full mobile intro, cockpit handoff and mid-sequence skipping passed.');
  }
  if(process.argv.includes('--adaptive')){
    const adaptive=await page.evaluate(()=>{const a=window.__cityQA.app;a.pauseLoop();a.performance.setPreset('auto');const initial=a.scene.renderer.getPixelRatio();for(let i=0;i<=160;i++)a.performance.frame(i*50);const after=a.scene.renderer.getPixelRatio(),managed=a.performance.dpr;a.performance.setPreset('auto');a.performance.resetMetrics();return{initial,after,managed,syntheticPressure:true};});
    assert.ok(adaptive.after<adaptive.initial);assert.equal(adaptive.after,adaptive.managed);await writeFile('artifacts/phase11/adaptive-results.json',JSON.stringify(adaptive,null,2));console.log(JSON.stringify(adaptive));
  }
  console.log(JSON.stringify(errors));await disposeCity(page);
}finally{await browser.close();}

import { mkdir,writeFile } from 'node:fs/promises';
import { launchBrowser,localContext,openCity,disposeCity } from './browser-harness.mjs';
const out='artifacts/phase11';await mkdir(out,{recursive:true});const browser=await launchBrowser();
try{
  const {context,requests}=await localContext(browser,{viewport:{width:1440,height:900}}),{page,errors,warnings}=await openCity(context);
  await page.screenshot({path:out+'/desktop.png'});
  const snapshot=await page.evaluate(()=>{const a=window.__cityQA.app;return {quality:a.performance.report(),render:a.scene.renderer.info.render,vehicle:a.scene.vehicleAsset};});
  await page.locator('#help-open').click();await page.locator('#settings-open').click();await page.locator('#graphics-quality').selectOption('low');await page.locator('#motion-setting').selectOption('reduce');
  await page.locator('#settings .close').click();await page.waitForFunction(()=>window.__cityQA.app.loop.running);
  const low=await page.evaluate(()=>{const a=window.__cityQA.app;return{shadows:a.scene.renderer.shadowMap.enabled,shadow:a.scene.sun.shadow.mapSize.x,dpr:a.scene.renderer.getPixelRatio(),motion:a.scene.rig.reduced};});
  if(low.shadows||!low.motion)throw Error('Settings not applied');
  await page.locator('#browse-open').click();await page.locator('#browse-list [data-store=campus]').click();await page.waitForFunction(()=>document.body.dataset.appState==='STORE_PAGE');
  if(await page.evaluate(()=>window.__cityQA.app.loop.running))throw Error('City loop runs behind content');
  await page.locator('#exit-store').click();await page.waitForFunction(()=>window.__cityQA.app.flow.canDrive&&window.__cityQA.app.loop.running);
  await page.setViewportSize({width:390,height:844});await page.screenshot({path:out+'/mobile.png'});
  const cleanup=await disposeCity(page);if(Object.values(cleanup).some(Boolean))throw Error('Cleanup '+JSON.stringify(cleanup));
  const result={errors,warnings,snapshot,low,cleanup,optimizedRequests:requests.filter(v=>v.endsWith('field-car-optimized.glb')).length};await writeFile(out+'/browser-smoke.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));if(errors.length)process.exitCode=1;
}finally{await browser.close();}

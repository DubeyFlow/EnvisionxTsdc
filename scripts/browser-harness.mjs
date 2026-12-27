import { chromium } from 'playwright-core';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
export async function launchBrowser(){return chromium.launch({executablePath:process.env.ENVISION_BROWSER_PATH||'C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe',headless:true,args:['--no-first-run','--disable-default-apps']});}
export async function localContext(browser,options={}){
  const context=await browser.newContext(options),requests=[];
  await context.route('**/*',async route=>{
    const url=route.request().url();requests.push(url);const base='https://cdn.jsdelivr.net/npm/three@0.170.0/';
    if(url.startsWith(base)){const file=url.slice(base.length);if(file.includes('..'))return route.abort();return route.fulfill({contentType:'text/javascript',body:await readFile(path.join(process.cwd(),'node_modules/three',file),'utf8')});}
    if(url==='https://cdn.jsdelivr.net/npm/gsap@3.12.5/+esm')return route.fulfill({contentType:'text/javascript',body:"export { gsap } from 'http://127.0.0.1:8000/node_modules/gsap/index.js';"});
    if(url==='http://127.0.0.1:8000/src/city/main.js')return route.fulfill({contentType:'text/javascript',body:await readFile('src/city/main.js','utf8')+'\nwindow.__cityQA={get app(){return app},intro,destinations,settings};'});
    if(url.startsWith('http://127.0.0.1:8000/')||url.startsWith('blob:http://127.0.0.1:8000/'))return route.continue();return route.abort();
  });return {context,requests};
}
export async function openCity(context,{path='/world/'}={}){
  const page=await context.newPage(),errors=[],warnings=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());if(m.type()==='warning')warnings.push(m.text());});
  await page.goto('http://127.0.0.1:8000'+(path.startsWith('/?')?'/world/'+path.slice(1):path),{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__cityQA?.app||document.body.dataset.graphics==='unavailable',null,{timeout:30000});
  if(!await page.evaluate(()=>!!window.__cityQA.app))throw Error('City failed to start: '+errors.join('\n'));
  if(await page.locator('#intro-skip').isVisible())await page.locator('#intro-skip').click();await page.waitForFunction(()=>window.__cityQA.app.flow.canDrive);
  if(await page.locator('#tutorial-dismiss').isVisible())await page.locator('#tutorial-dismiss').click();
  await page.waitForFunction(()=>['field-car-optimized.glb','supercar.glb'].includes(window.__cityQA.app.scene.vehicleAsset),null,{timeout:30000});
  await page.waitForFunction(()=>window.__cityQA.app.scene.cityStatus==='ready',null,{timeout:60000});
  return {page,errors,warnings};
}
export async function disposeCity(page){return page.evaluate(()=>{const {app,intro,destinations,settings}=window.__cityQA;app.dispose();intro.dispose();destinations.dispose();settings.dispose();return{running:app.loop.running,pending:app.loop.pending,canvases:document.querySelectorAll('#city canvas').length,geometries:app.scene.renderer.info.memory.geometries,textures:app.scene.renderer.info.memory.textures,audioNodes:app.audio.nodes.length};});}

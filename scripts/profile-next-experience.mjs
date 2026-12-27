import {launchBrowser,localContext} from './browser-harness.mjs';
import {writeFile} from 'node:fs/promises';
const browser=await launchBrowser();
try{
 const {context}=await localContext(browser,{viewport:{width:1440,height:900}});const page=await context.newPage();await page.goto('http://127.0.0.1:8000/?intro=0');await page.waitForFunction(()=>document.querySelector('[data-experience-stage]')?.experience?.scene?.texture);
 const result=await page.evaluate(async()=>{
  const e=document.querySelector('[data-experience-stage]').experience,intervals=[];let last=0;
  await new Promise(resolve=>{let i=0;function step(now){if(last)intervals.push(now-last);last=now;const t=i/179;scrollTo({top:(e.root.offsetHeight-e.stage.offsetHeight)*(.5-.5*Math.cos(t*Math.PI*2)),behavior:'instant'});if(++i<180)requestAnimationFrame(step);else resolve();}requestAnimationFrame(step);});
  const gl=e.scene.renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info'),ordered=[...intervals].sort((a,b)=>a-b);
  return{viewport:[innerWidth,innerHeight],browser:navigator.userAgent,renderer:debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):'Unavailable',samples:intervals.length,medianFrameIntervalMs:ordered[Math.floor(ordered.length*.5)],p95FrameIntervalMs:ordered[Math.floor(ordered.length*.95)],intervalsOver33ms:ordered.filter(n=>n>33).length,drawCalls:e.scene.renderer.info.render.calls,triangles:e.scene.renderer.info.render.triangles,pixelRatio:e.scene.renderer.getPixelRatio(),geometries:e.scene.renderer.info.memory.geometries,textures:e.scene.renderer.info.memory.textures,note:'Headless browser native-scroll stress test. Frame intervals include browser scheduling and are not a physical desktop/mobile FPS certification.'};
 });await page.waitForFunction(()=>document.querySelector('[data-experience-stage]').experience.raf===0);result.idlePendingRAF=await page.evaluate(()=>document.querySelector('[data-experience-stage]').experience.raf);await writeFile('artifacts/next/performance.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
}finally{await browser.close();}

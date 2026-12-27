import {launchBrowser,localContext} from './browser-harness.mjs';
import {writeFile} from 'node:fs/promises';
const browser=await launchBrowser();
try{
 const{context}=await localContext(browser,{viewport:{width:1440,height:900}}),page=await context.newPage();await page.goto('http://127.0.0.1:8000/?intro=0');await page.waitForFunction(()=>document.querySelector('[data-dimension]')?.experience?.scene);
 const result=await page.evaluate(async()=>{
  const e=document.querySelector('[data-dimension]').experience,s=e.scene,intervals=[],draws=[],triangles=[];let last=0;
  await new Promise(resolve=>{let i=0;function step(now){if(last)intervals.push(now-last);last=now;const progress=.5-.5*Math.cos(i/239*Math.PI*2);e.jump(progress);draws.push(s.renderer.info.render.calls);triangles.push(s.renderer.info.render.triangles);if(++i<240)requestAnimationFrame(step);else resolve();}requestAnimationFrame(step);});
  const sorted=intervals.sort((a,b)=>a-b),gl=s.renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info');
  return{viewport:[innerWidth,innerHeight],renderer:debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):'Unavailable',samples:sorted.length,medianFrameIntervalMs:sorted[Math.floor(sorted.length*.5)],p95FrameIntervalMs:sorted[Math.floor(sorted.length*.95)],intervalsOver33ms:sorted.filter(v=>v>33).length,maxDrawCalls:Math.max(...draws),maxTriangles:Math.max(...triangles),pixelRatio:s.renderer.getPixelRatio(),resources:{...s.renderer.info.memory},atlases:s.type.textures.map(t=>[t.image.width,t.image.height]),note:'Headless native-scroll stress diagnostic; not a physical desktop/mobile FPS guarantee.'};
 });await page.waitForFunction(()=>document.querySelector('[data-dimension]').experience.raf===0);result.cleanup=await page.evaluate(()=>{const e=document.querySelector('[data-dimension]').experience,renderer=e.scene.renderer;const disposal=e.dispose();return{disposal,gpuAfter:{...renderer.info.memory}};});await writeFile('artifacts/infinite-phase1/performance.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
}finally{await browser.close();}

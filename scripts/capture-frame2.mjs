// Development-only capture. Uses the browser's MediaRecorder, without a production dependency.
import {writeFile} from 'node:fs/promises';
import {launchBrowser,localContext as baseContext} from './browser-harness.mjs';
async function localContext(browser,options){const result=await baseContext(browser,options);await result.context.addInitScript(()=>sessionStorage.setItem('envision.great-escape.v1','1'));return result;}
const browser=await launchBrowser();
try{
 const {context,requests}=await localContext(browser,{viewport:{width:1280,height:900},deviceScaleFactor:1}),page=await context.newPage();
 await page.addInitScript(()=>{window.__metrics={shifts:[],longTasks:[],lcp:0};new PerformanceObserver(list=>{for(const x of list.getEntries())if(!x.hadRecentInput)window.__metrics.shifts.push(x.value);}).observe({type:'layout-shift',buffered:true});new PerformanceObserver(list=>{for(const x of list.getEntries())window.__metrics.longTasks.push(x.duration);}).observe({type:'longtask',buffered:true});new PerformanceObserver(list=>{window.__metrics.lcp=list.getEntries().at(-1).startTime;}).observe({type:'largest-contentful-paint',buffered:true});});
 const recording=await context.newPage();await recording.setContent('<canvas id="capture" width="1280" height="900"></canvas>');
 const supported=await recording.evaluate(()=>MediaRecorder.isTypeSupported('video/webm;codecs=vp9'));
 if(supported)await recording.evaluate(()=>{window.chunks=[];const canvas=document.querySelector('canvas');window.paint=canvas.getContext('2d');paint.fillStyle='#F5F7FC';paint.fillRect(0,0,1280,900);window.recorder=new MediaRecorder(canvas.captureStream(15),{mimeType:'video/webm;codecs=vp9',videoBitsPerSecond:1600000});recorder.ondataavailable=e=>chunks.push(e.data);recorder.start();});
 await page.goto('http://127.0.0.1:8000/');
 const start=Date.now();let metrics;
 while(Date.now()-start<9000){
  const elapsed=Date.now()-start;
  if(elapsed>2400&&elapsed<6500)await page.evaluate(value=>scrollTo({top:value,behavior:'instant'}),Math.min(1150,(elapsed-2400)/3.2));
  if(elapsed>7400)await page.evaluate(()=>scrollTo({top:2100,behavior:'instant'}));
  if(!metrics&&elapsed>2100)metrics=await page.evaluate(()=>({...window.__metrics,cls:window.__metrics.shifts.reduce((a,b)=>a+b,0),resourceCount:performance.getEntriesByType('resource').length,decodedResourceBytes:performance.getEntriesByType('resource').reduce((a,b)=>a+b.decodedBodySize,0)}));
  if(supported){const frame=(await page.screenshot({type:'jpeg',quality:72})).toString('base64');await recording.evaluate(async data=>{const frame=new Image();frame.src='data:image/jpeg;base64,'+data;await frame.decode();paint.drawImage(frame,0,0,1280,900);},frame);}
  await new Promise(resolve=>setTimeout(resolve,70));
 }
 if(supported){const data=await recording.evaluate(()=>new Promise(resolve=>{recorder.onstop=async()=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);reader.readAsDataURL(new Blob(chunks,{type:'video/webm'}));};recorder.stop();}));await writeFile('artifacts/frame2/opening-and-scroll.webm',Buffer.from(data,'base64'));}
 metrics={...metrics,environment:'Local headless Brave, 1280×900, no network/CPU throttling; intercepted GSAP modules. Diagnostic sample, not a real-device performance benchmark.',heavyWorldRequests:requests.filter(u=>/\.glb|three@|CityApp|NPCManager/.test(u)).length,recording:supported};
 await writeFile('artifacts/frame2/performance-sample.json',JSON.stringify(metrics,null,2));console.log(JSON.stringify(metrics,null,2));
 await context.close();
}finally{await browser.close();}

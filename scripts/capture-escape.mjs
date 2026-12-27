import {mkdir,writeFile} from 'node:fs/promises';
import {launchBrowser,localContext} from './browser-harness.mjs';
await mkdir('artifacts/intro3',{recursive:true});const browser=await launchBrowser();
try{
 const {context}=await localContext(browser,{viewport:{width:1280,height:800},deviceScaleFactor:1}),page=await context.newPage(),rec=page;
 await page.addInitScript(()=>document.addEventListener('escape:finished',e=>window.__captureFinish=e.detail));await page.goto('http://127.0.0.1:8000/?intro=1');await page.bringToFront();await page.waitForFunction(()=>document.querySelector('.escape-intro')?._escape?.actor);
 await rec.evaluate(()=>{const c=document.createElement('canvas');c.width=1280;c.height=800;window.paint=c.getContext('2d');window.chunks=[];window.recorder=new MediaRecorder(c.captureStream(15),{mimeType:'video/webm;codecs=vp9',videoBitsPerSecond:2500000});recorder.ondataavailable=e=>chunks.push(e.data);recorder.start();});const start=Date.now();let completed=0;
 while(Date.now()-start<26000){const frame=(await page.screenshot({type:'jpeg',quality:80})).toString('base64');await rec.evaluate(async src=>{const img=new Image();img.src='data:image/jpeg;base64,'+src;await img.decode();paint.drawImage(img,0,0,1280,800);},frame);if(!await page.locator('.escape-intro').count()){completed||=Date.now();if(Date.now()-completed>700)break;}await new Promise(r=>setTimeout(r,75));}
 const data=await rec.evaluate(()=>new Promise(resolve=>{recorder.onstop=()=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);reader.readAsDataURL(new Blob(chunks,{type:'video/webm'}));};recorder.stop();}));await writeFile('artifacts/intro3/the-great-escape.webm',Buffer.from(data,'base64'));await page.screenshot({path:'artifacts/intro3/final-home.png'});
 const outcome=await page.evaluate(()=>window.__captureFinish);console.log(JSON.stringify({outcome,overlayRemaining:await page.locator('.escape-intro').count(),home:await page.locator('.wall-title').innerText()}));if(outcome?.reason!=='complete')throw Error('Recording did not complete the cinematic');await context.close();
}finally{await browser.close();}

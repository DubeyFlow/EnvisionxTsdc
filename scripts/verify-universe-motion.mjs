import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import path from 'node:path'
import fs from 'node:fs/promises'
import assert from 'node:assert/strict'
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),origin='http://127.0.0.1:8236'
const server=spawn(process.execPath,['scripts/serve.mjs'],{cwd:root,env:{...process.env,ENVISION_PORT:'8236'},stdio:'ignore'})
let browser
async function run(){
 for(let i=0;i<60;i++){try{await fetch(origin);break}catch{await new Promise(r=>setTimeout(r,100))}}
 browser=await chromium.launch({executablePath:process.env.ENVISION_BROWSER_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--enable-unsafe-swiftshader']})
 const context=await browser.newContext({viewport:{width:1366,height:768}})
 await context.route('**/*',async route=>{
  const url=route.request().url(),prefix='https://cdn.jsdelivr.net/npm/three@0.170.0/'
  if(url.startsWith(origin)||url.startsWith('blob:')||url.startsWith('data:'))return route.continue()
  if(url.startsWith(prefix)&&!url.slice(prefix.length).includes('..'))return route.fulfill({contentType:'text/javascript',body:await fs.readFile(path.join(root,'node_modules/three',url.slice(prefix.length)))})
  if(url.includes('cdn.jsdelivr.net/npm/gsap@3.12.5/'))return route.fulfill({contentType:'text/javascript',body:"export {gsap} from '"+origin+"/node_modules/gsap/index.js'"})
  return route.abort()
 })
 await context.addInitScript(()=>{
  addEventListener('pagereveal',event=>{window.__transition=!!event.viewTransition})
 })
 const page=await context.newPage(),errors=[]
 page.on('pageerror',e=>errors.push(e.stack||e.message))
 await page.goto(origin+'/events/')
 await page.locator('.desktop-nav a[href="/schedule/"]').click()
 await page.locator('.tc-board-layout').waitFor()
 const transitioned=await page.evaluate(()=>window.__transition??false)
 await page.goBack()
 assert.equal(new URL(page.url()).pathname,'/events/')
 await page.goForward()
 assert.equal(new URL(page.url()).pathname,'/schedule/')
 await page.goto(origin+'/about/')
 if(process.env.ENVISION_SCREENSHOT_DIR)await page.screenshot({path:path.join(process.env.ENVISION_SCREENSHOT_DIR,'about.png')})
 await page.goto(origin+'/campus-map/',{waitUntil:'domcontentloaded',timeout:30000})
 await page.locator('[data-model] canvas').waitFor({timeout:30000})
 console.log('Map ready for sampling')
 const sample=await page.evaluate(async()=>{
  const frames=[]
  await new Promise(resolve=>{
   const tick=t=>{frames.push(t);if(frames.length>=30)resolve();else requestAnimationFrame(tick)}
   requestAnimationFrame(tick);
   setTimeout(resolve,2500)
  })
  const resources=performance.getEntriesByType('resource')
  return {sampleRafFps:frames.length>1?Math.round(1000*(frames.length-1)/(frames.at(-1)-frames[0])):null,
   resources:resources.length,transferBytes:resources.reduce((n,r)=>n+r.transferSize,0),
   failedImages:[...document.images].filter(i=>i.complete&&!i.naturalWidth).map(i=>i.src)}
 })
 console.log('Map sample complete',sample)
 await page.goto(origin+'/world/',{waitUntil:'domcontentloaded',timeout:30000})
 const skip=page.locator('#intro-skip')
 let skipped=false
 try { await skip.waitFor({state:'visible',timeout:15000});await skip.click();skipped=true }
 catch { /* Direct entry or graphics initialization may bypass the intro. */ }
 await page.waitForFunction(()=>document.querySelector('#city canvas')||document.body.dataset.graphics==='unavailable',null,{timeout:45000})
 console.log('World canvas ready')
 assert.ok(await page.locator('#city canvas').count())
 console.log(JSON.stringify({transitioned,worldCanvas:true,introSkipped:skipped,sample,errors},null,2))
 assert.deepEqual(errors,[])
 await context.close()
}
run().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{await browser?.close();server.kill()})






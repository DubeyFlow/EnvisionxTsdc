import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import path from 'node:path'
import fs from 'node:fs/promises'
import assert from 'node:assert/strict'
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..')
const origin='http://127.0.0.1:8235'
const server=spawn(process.execPath,['scripts/serve.mjs'],{cwd:root,env:{...process.env,ENVISION_PORT:'8235'},stdio:'ignore'})
const results=[]
let browser
async function main(){
 for(let i=0;i<60;i++){try{await fetch(origin);break}catch{await new Promise(r=>setTimeout(r,100))}}
 const executablePath=process.env.ENVISION_BROWSER_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
 browser=await chromium.launch({executablePath,headless:true,args:['--enable-unsafe-swiftshader']})
 for(const viewport of [{width:1920,height:1080},{width:1366,height:768},{width:768,height:1024},{width:390,height:844}]){
  const context=await browser.newContext({viewport,reducedMotion:'reduce',hasTouch:viewport.width<500})
  await context.route('**/*',async route=>{
   const url=route.request().url(),prefix='https://cdn.jsdelivr.net/npm/three@0.170.0/'
   if(url.startsWith(origin)||url.startsWith('blob:')||url.startsWith('data:'))return route.continue()
   if(url.startsWith(prefix)){
    const file=url.slice(prefix.length)
    if(file.includes('..'))return route.abort()
    return route.fulfill({contentType:'text/javascript',body:await fs.readFile(path.join(root,'node_modules/three',file))})
   }
   if(url.includes('cdn.jsdelivr.net/npm/gsap@3.12.5/'))return route.fulfill({contentType:'text/javascript',body:"export {gsap} from '"+origin+"/node_modules/gsap/index.js'"})
   return route.abort()
  })
  const page=await context.newPage(),errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  await page.goto(origin+'/events/')
  await page.locator('.editorial-heading h1').waitFor()
  await page.locator('#menu-open').evaluate(el=>getComputedStyle(el).display==='none'?null:el.click())
  if(await page.locator('#site-menu').evaluate(el=>el.open)){
   await page.locator('#menu-close').click()
   assert.equal(await page.locator('#site-menu').evaluate(el=>el.open),false)
  }
  await page.goto(origin+'/schedule/')
  await page.locator('.tc-board-layout').waitFor()
  await page.goto(origin+'/register/')
  await page.locator('[data-review]').click()
  assert.ok(await page.locator('[data-form-status]').innerText())
  await page.goto(origin+'/gallery/')
  await page.locator('[data-reset-filters]').waitFor()
  await page.locator('[data-reset-filters]').click()
  const open=page.locator('[data-open-fragment]').first()
  if(await open.count()){await open.click();await page.locator('[data-dialog-close]').click()}
  const broken=await page.locator('img').evaluateAll(images=>images.filter(i=>i.complete&&i.naturalWidth===0).map(i=>i.src))
  assert.deepEqual(broken,[])
  await page.goto(origin+'/campus-map/')
  await page.locator('[data-view=plan]').click()
  await page.locator('[data-plan-room]').first().click()
  await page.locator('[data-room-info]:not([hidden])').waitFor()
  await page.locator('[data-close-room]').click()
  assert.deepEqual(errors,[])
  results.push({viewport,passed:true})
  await context.close()
 }
 const context=await browser.newContext({viewport:{width:1280,height:800}})
 await context.route('**/*',async route=>{
  const url=route.request().url(),prefix='https://cdn.jsdelivr.net/npm/three@0.170.0/'
  if(url.startsWith(origin)||url.startsWith('blob:')||url.startsWith('data:'))return route.continue()
  if(url.startsWith(prefix))return route.fulfill({contentType:'text/javascript',body:await fs.readFile(path.join(root,'node_modules/three',url.slice(prefix.length)))})
  if(url.includes('cdn.jsdelivr.net/npm/gsap@3.12.5/'))return route.fulfill({contentType:'text/javascript',body:"export {gsap} from '"+origin+"/node_modules/gsap/index.js'"})
  return route.abort()
 })
 const page=await context.newPage()
 await page.goto(origin+'/world/')
 await page.waitForFunction(()=>document.querySelector('#city canvas')||document.body.dataset.graphics==='unavailable',null,{timeout:45000})
 if(await page.locator('#intro-skip').isVisible())await page.locator('#intro-skip').click()
 await page.waitForFunction(()=>document.querySelector('#city canvas'),null,{timeout:45000})
 results.push({worldCanvas:true})
 await context.close()
}
main().catch(error=>{console.error(error);process.exitCode=1}).finally(async()=>{
 console.log(JSON.stringify(results,null,2))
 await browser?.close();server.kill()
})



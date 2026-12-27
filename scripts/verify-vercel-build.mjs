import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../dist');
const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.avif':'image/avif','.glb':'model/gltf-binary','.gltf':'model/gltf+json','.wasm':'application/wasm','.ttf':'font/ttf','.woff2':'font/woff2','.ktx2':'image/ktx2','.mp3':'audio/mpeg','.webm':'video/webm'};
const server=http.createServer(async(req,res)=>{
  try{
    let url=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    if(url.endsWith('/'))url+='index.html';
    const file=path.resolve(root,'.'+url),rel=path.relative(root,file);
    if(rel.startsWith('..')||path.isAbsolute(rel))throw Error('Outside output');
    const body=await fs.readFile(file);res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'});res.end(body);
  }catch{res.writeHead(404);res.end('Not found');}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin='http://127.0.0.1:'+server.address().port;
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.ENVISION_BROWSER_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--enable-unsafe-swiftshader']});
  const context=await browser.newContext({viewport:{width:1366,height:768},reducedMotion:'reduce'});
  const errors=[],missing=[],external=[];
  await context.route('**/*',route=>{
    const url=route.request().url();
    if(url.startsWith(origin)||url.startsWith('blob:')||url.startsWith('data:'))return route.continue();
    if(!/^https:\/\/www\.instagram\.com\/(?:p|reel)\/[A-Za-z0-9_-]+\/embed\//.test(url))external.push(url);
    return route.abort();
  });
  const page=await context.newPage();
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{if(response.status()>=400)missing.push(response.url())});
  const checks=[['/','.site-header'],['/events/','.editorial-heading h1'],['/schedule/','.tc-board-layout'],['/register/','[data-review]'],['/gallery/','[data-reset-filters]'],['/campus-map/','[data-view=plan]'],['/world/','#city canvas']];
  for(const [url,selector] of checks){
    await page.goto(origin+url,{waitUntil:'domcontentloaded',timeout:60000});
    await page.locator(selector).first().waitFor({state:'attached',timeout:60000});
    if(url==='/'){
      const libraries=await page.evaluate(async()=>{
        const [three,gsap]=await Promise.all([import('three'),import('https://cdn.jsdelivr.net/npm/gsap@3.12.5/+esm')]);
        return [three.REVISION,gsap.gsap.version];
      });
      assert.deepEqual(libraries,['170','3.12.5']);
    }
    if(url==='/campus-map/'){
      await page.locator('[data-view=plan]').click();await page.locator('[data-plan-room]').first().click();
      await page.locator('[data-close-room]').click();
    }
    if(url==='/world/')await page.locator('#camera:not([disabled])').waitFor({state:'attached',timeout:120000});
    console.log('PASS',url);
  }
  assert.deepEqual(missing,[]);assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  await context.close();
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}

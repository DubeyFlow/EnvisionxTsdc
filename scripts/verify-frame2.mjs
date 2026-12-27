import assert from 'node:assert/strict';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {launchBrowser,localContext as baseContext,openCity,disposeCity} from './browser-harness.mjs';
async function localContext(browser,options){const result=await baseContext(browser,options);await result.context.addInitScript(()=>sessionStorage.setItem('envision.great-escape.v1','1'));return result;}
const folder='artifacts/frame2';await mkdir(folder,{recursive:true});
const browser=await launchBrowser(),report={checks:[],errors:[],accessibility:[],screenshots:[]};
function pass(text){report.checks.push(text);console.log('PASS',text);}
const base='http://127.0.0.1:8000';
try{
 const {context,requests}=await localContext(browser,{viewport:{width:1440,height:1000}}),page=await context.newPage();
 page.on('pageerror',err=>report.errors.push(err.message));
 const shot=async name=>{const path=`${folder}/${name}.png`;await page.screenshot({path,fullPage:false});report.screenshots.push(path);};
 await page.goto(base+'/');await page.waitForSelector('.intro-complete',{timeout:15000});await shot('after-home');
 assert.equal(await page.locator('.opening-flash').count(),0);pass('Opening resolves into the actual hero; no detached loader');
 await page.evaluate(()=>window.scrollTo({top:1150,behavior:'instant'}));await page.waitForTimeout(150);await shot('home-scroll');
 assert.equal(await page.locator('.wall-next').evaluate(el=>getComputedStyle(el).visibility),'visible');pass('Scroll score reveals the second composition');
 await page.locator('.poster-chapter').scrollIntoViewIfNeeded();await shot('home-posters');
 await page.goto(base+'/events/');await page.waitForSelector('[data-results] .event-poster');await shot('after-events');
 assert.equal(await page.locator('[data-results] .event-poster').count(),2);
 await page.getByRole('searchbox').fill('valorant');assert.equal(await page.locator('[data-results] .event-poster').count(),1);
 await page.getByRole('searchbox').fill('does not exist');await page.getByRole('button',{name:'Clear filters'}).click();assert.equal(await page.locator('[data-results] .event-poster').count(),2);
 await page.locator('[data-results] [data-event=bgmi]').click();await page.waitForURL('**/?event=bgmi');await page.waitForTimeout(650);
 assert.equal(await page.locator('[data-detail] h2').innerText(),'BGMI');await shot('event-detail');
 await page.goBack();await page.waitForTimeout(650);assert.equal(await page.locator('[data-detail]').isVisible(),false);
 await page.goForward();await page.waitForTimeout(650);assert.equal(await page.locator('[data-detail] h2').innerText(),'BGMI');
 await page.reload();await page.waitForSelector('[data-detail] h2');assert.equal(await page.locator('[data-detail] h2').innerText(),'BGMI');pass('Event search, empty results, clear, detail, direct URL, back/forward and refresh');
 await page.goto(base+'/register/?event=valorant');await page.waitForSelector('.festival-pass');
 assert.equal(await page.locator('[data-pass-event]').innerText(),'VALORANT');assert.equal(await page.locator('[data-submit]').isDisabled(),true);
 await page.locator('[data-review]').click();assert.equal(await page.locator('[name=name]').getAttribute('aria-invalid'),'true');
 await page.locator('[name=name]').fill('A Test Participant');await page.locator('[name=email]').fill('test@example.com');await page.locator('[name=college]').fill('Test Institution');
 await page.locator('[data-review]').click();assert.match(await page.locator('[data-form-status]').innerText(),/Draft checked/);
 assert.equal(await page.locator('[data-pass-name]').innerText(),'A Test Participant');assert.equal(await page.locator('[data-pass-college]').innerText(),'Test Institution');
 await page.locator('[name=name]').press('Enter');assert.equal(await page.locator('[data-pass-state]').innerText(),'DRAFT');
 await shot('after-register');pass('Draft pass updates, validation works and pending submission cannot confirm registration');
 await page.goto(base+'/schedule/');await page.waitForSelector('.schedule-row');assert.equal(await page.locator('.schedule-row').count(),2);await page.getByRole('combobox',{name:'Filter schedule by day'}).selectOption('pending');assert.equal(await page.locator('.schedule-row').count(),2);await shot('after-schedule');pass('Shared confirmed event data appears in the TBA schedule with filters');
 await page.goto(base+'/gallery/');await page.waitForSelector('.archive-placeholder');assert.equal(await page.locator('.archive-placeholder').count(),3);await page.getByRole('button',{name:'Films',exact:true}).click();assert.equal(await page.locator('.archive-placeholder').count(),1);await page.getByRole('button',{name:'All media',exact:true}).click();await shot('after-gallery');pass('Gallery pending artwork is labeled and filtered; no unapproved media shown');
 await page.goto(base+'/about/');await page.waitForTimeout(100);await shot('after-about');await page.locator('.about-wall').scrollIntoViewIfNeeded();await shot('about-wall');
 assert.equal(requests.filter(url=>/\.glb|three@|CityApp|NPCManager/.test(url)).length,0);pass('Main site loads no world renderer, GLB or NPC modules');
 const axe=await readFile('node_modules/axe-core/axe.min.js','utf8');
 for(const route of ['/','/about/','/events/','/register/','/schedule/','/gallery/','/experiences/','/campus-map/']){
  await page.goto(base+route);await page.waitForTimeout(350);await page.addScriptTag({content:axe});
  const result=await page.evaluate(async()=>{const r=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}});return r.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>({html:n.html,summary:n.failureSummary}))}));});report.accessibility.push({route,violations:result});
 }
 assert.ok(report.accessibility.every(a=>a.violations.length===0),'Accessibility violations: see browser-report.json');
 await context.close();
 const mobile=await localContext(browser,{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce'}),mp=await mobile.context.newPage();mp.on('pageerror',err=>report.errors.push(err.message));
 for(const route of ['/','/about/','/events/','/register/','/schedule/','/gallery/']){
  await mp.goto(base+route);await mp.waitForTimeout(300);const width=await mp.evaluate(()=>({content:document.documentElement.scrollWidth,viewport:innerWidth}));assert.ok(width.content<=width.viewport+1,`${route}: overflow ${JSON.stringify(width)}`);
  const name=route==='/'?'home':route.split('/')[1];await mp.screenshot({path:`${folder}/mobile-${name}.png`,fullPage:true});
 }
 await mp.goto(base+'/events/');await mp.getByRole('button',{name:'Menu',exact:false}).click();assert.equal(await mp.locator('#site-menu').evaluate(el=>el.open),true);await mp.keyboard.press('Escape');assert.equal(await mp.locator('#site-menu').evaluate(el=>el.open),false);
 await mp.locator('[data-results] [data-event=valorant]').click();assert.equal(await mp.locator('[data-detail] h2').innerText(),'VALORANT');pass('Six mobile layouts without horizontal overflow, native menu and event interaction');
 await mp.goto(base+'/register/?event=bgmi');await mp.waitForSelector('.pass-form');await mp.locator('[name=name]').fill('Mobile Participant');await mp.locator('[name=email]').fill('mobile@example.com');await mp.locator('[name=college]').fill('Mobile Institution');await mp.locator('[data-review]').click();assert.equal(await mp.locator('.pass-column').evaluate(el=>el===document.activeElement),true);await mp.locator('.pass-return').click();assert.equal(await mp.locator('[name=name]').inputValue(),'Mobile Participant');assert.equal(new URL(mp.url()).searchParams.get('event'),'bgmi');pass('Mobile draft review and return preserve form values and event selection');
 await mobile.context.close();
 const reduced=await localContext(browser,{viewport:{width:1440,height:1000},reducedMotion:'reduce'}),rp=await reduced.context.newPage();await rp.goto(base+'/');await rp.waitForTimeout(200);assert.equal(await rp.locator('.wall-stage').evaluate(el=>getComputedStyle(el).position),'relative');await rp.locator('.wall-next').scrollIntoViewIfNeeded();await rp.screenshot({path:`folder/reduced.png`.replace('folder',folder)});pass('Reduced motion has the complete story without pinning');await reduced.context.close();
 // Verified-data and API fixtures are test-only; production configuration stays unconfigured.
 const fixture=await localContext(browser,{viewport:{width:1440,height:1000},reducedMotion:'reduce'});let posted=0;
 await fixture.context.route('**/data/programme.json',route=>route.fulfill({json:{timezone:'Asia/Kolkata',categories:[{id:'test',label:'QA fixture'}],events:[{id:'qa-event',title:'QA fixture — not production',status:'verified',sourceUrl:'https://example.org/official',categoryId:'test',rules:['Fixture rule'],sessions:[{start:'2026-12-01T10:00:00+05:30',venue:'Fixture venue'}],registration:{status:'open'}}]}}));
 await fixture.context.route('**/data/registration.json',route=>route.fulfill({json:{mode:'api',verified:true,serviceLabel:'QA fixture',endpoint:'/api/qa-register',privacyUrl:'https://example.org/privacy'}}));
 await fixture.context.route('**/api/qa-register',route=>{posted++;return route.fulfill({json:{status:'confirmed',reference:'TEST-ONLY-REFERENCE'}});});
 const fp=await fixture.context.newPage();await fp.goto(base+'/events/?event=qa-event');await fp.waitForSelector('[data-detail] h2');assert.match(await fp.locator('[data-detail]').innerText(),/1 Dec 2026/);assert.match(await fp.locator('[data-detail]').innerText(),/Fixture venue/);
 await fp.goto(base+'/register/?event=qa-event');await fp.waitForSelector('.pass-form');await fp.locator('[name=name]').fill('QA Person');await fp.locator('[name=email]').fill('qa@example.com');await fp.locator('[name=college]').fill('QA Institution');await fp.locator('[name=consent]').check();await fp.locator('[data-submit]').click();await fp.waitForFunction(()=>document.querySelector('[data-pass-state]').textContent==='CONFIRMED');assert.equal(posted,1);assert.equal(await fp.locator('[data-pass-name]').innerText(),'QA Person');pass('TEST FIXTURE: existing registration contract yields confirmation only from a real response; verified schedule schema renders');await fixture.context.close();
 const gallery=await localContext(browser,{viewport:{width:1280,height:900},reducedMotion:'reduce'});
 await gallery.context.route('**/data/media.json',route=>route.fulfill({json:{slots:[{id:'fixture-one',src:'assets/posters/hq.webp',type:'image',status:'verified',credit:'QA fixture',rights:'Test only',caption:'QA image one',alt:'Test poster'},{id:'fixture-two',src:'assets/site/world-preview.webp',type:'image',status:'verified',credit:'QA fixture',rights:'Test only',caption:'QA image two',alt:'Test world screenshot'}]}}));
 const gp=await gallery.context.newPage();await gp.goto(base+'/gallery/');await gp.waitForSelector('[data-open-media]');const open=gp.locator('[data-open-media]').first();await open.click();assert.equal(await gp.locator('.media-lightbox').evaluate(el=>el.open),true);await gp.getByRole('button',{name:'Next media'}).click();assert.match(await gp.locator('[data-media-caption]').innerText(),/QA image two/);await gp.keyboard.press('Escape');assert.equal(await gp.locator('.media-lightbox').evaluate(el=>el.open),false);assert.equal(await open.evaluate(el=>el===document.activeElement),true);pass('TEST FIXTURE: approved-media gate, full-screen viewer, next, Escape and focus return');await gallery.context.close();
 const nojs=await localContext(browser,{viewport:{width:1440,height:1000},javaScriptEnabled:false}),np=await nojs.context.newPage();await np.goto(base+'/');assert.equal(await np.locator('.wall-next').evaluate(el=>getComputedStyle(el).visibility),'visible');await np.locator('.wall-next').scrollIntoViewIfNeeded();pass('No-JavaScript homepage keeps the full manifesto and native navigation');await nojs.context.close();
 const world=await localContext(browser,{viewport:{width:1280,height:900},reducedMotion:'reduce'});const city=await openCity(world.context);report.world={errors:city.errors,disposal:await disposeCity(city.page)};await world.context.close();pass('Preserved world loads its car/city, skips intro and disposes its loop');
 assert.deepEqual(report.errors,[]);
}finally{await writeFile(`${folder}/browser-report.json`,JSON.stringify(report,null,2));await browser.close();}
console.log(JSON.stringify({checks:report.checks.length,errors:report.errors,axe:report.accessibility.map(a=>({route:a.route,violations:a.violations.length})),world:report.world},null,2));

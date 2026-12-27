import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';
import {combineEvents} from '../src/festival/EventData.js';
import {mountRegistration,validateDraft} from '../src/festival/Registration.js';
import {validateParticipant} from '../src/city/content/RegistrationService.js';
const titles=JSON.parse(readFileSync(new URL('../data/festival-events.json',import.meta.url)));
test('Confirmed titles supplement official records without inventing facts or shadowing a verified record',()=>{
 const official={events:[{id:'bgmi',title:'BGMI official',status:'verified',sourceUrl:'https://example.org/official'},{id:'unverified',title:'Do not publish',status:'draft'}]};
 const data=combineEvents(official,titles);
 assert.equal(data.events.length,14);assert.equal(data.events[0].title,'BGMI official');assert.ok(data.events.some(e=>e.id==='street-fighter'));assert.equal(data.events.filter(e=>e.id==='bgmi').length,1);
 assert.equal(data.events[0].detailsStatus,'verified');
 for(const event of titles.events){assert.equal(event.registration.status,'pending');assert.ok(event.sessions.length>=1);for(const session of event.sessions){assert.equal(session.start,null);assert.equal(session.end,null);}for(const key of ['eligibility','fee','prizes'])assert.equal(event[key],null);}
});
test('A locally valid draft remains ineligible for the live registration contract',()=>{
 const values={eventId:'bgmi',name:'Test Person',email:'test@example.com',college:'Test College',phone:'',consent:true};
 assert.deepEqual(validateDraft(values,titles.events),{});
 assert.equal(validateParticipant(values,titles.events).valid,false);
 assert.deepEqual(Object.keys(validateDraft({...values,eventId:'missing',name:'',email:'bad',college:'',phone:'invalid'},titles.events)),['eventId','name','email','college','phone']);
});
test('Even forcing the pending form submit event cannot send or fabricate a confirmation',async()=>{
 const dom=new JSDOM('<div id="root"></div>',{url:'http://localhost/register/?event=bgmi'}),w=dom.window;
 const globals={document:w.document,location:w.location,FormData:w.FormData,CustomEvent:w.CustomEvent};let requests=0;
 globals.fetch=async url=>{requests++;assert.equal(url,'/data/registration.json');return{ok:true,json:async()=>({mode:'unconfigured',verified:false})};};
 const previous=new Map(Object.keys(globals).map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));for(const [k,value] of Object.entries(globals))Object.defineProperty(globalThis,k,{value,configurable:true,writable:true});
 try{
  const root=w.document.querySelector('#root'),controller=new w.AbortController();await mountRegistration(root,{...titles},{signal:controller.signal});
  const form=root.querySelector('form');assert.equal(form.dataset.registrationState,'locked');assert.equal(form.getAttribute('aria-busy'),'false');form.elements.name.value='Test Person';form.elements.email.value='test@example.com';form.elements.college.value='Test College';form.dispatchEvent(new w.Event('input',{bubbles:true}));
  assert.equal(root.querySelector('[data-pass-name]').textContent,'Test Person');
  root.querySelector('[data-submit]').disabled=false;form.dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));await Promise.resolve();
  assert.equal(requests,1);assert.equal(root.querySelector('[data-pass-state]').textContent,'DRAFT');assert.match(root.querySelector('[data-pass-validity]').textContent,/NOT VALID/);controller.abort();
 }finally{dom.window.close();for(const[k,value]of previous){if(value)Object.defineProperty(globalThis,k,value);else delete globalThis[k];}}
});
test('access terminal validates before sending, reports service failure, and confirms only a real-shaped receipt',async()=>{
 const dom=new JSDOM('<div id="root"></div>',{url:'http://localhost/register/'}),w=dom.window,controller=new w.AbortController();
 const config={mode:'api',verified:true,serviceLabel:'Test only service',endpoint:'/api/test-registration',privacyUrl:'https://example.org/privacy'};
 const programme=structuredClone(titles);programme.events=programme.events.map(event=>event.id==='life-size-ludo'?{...event,registration:{...event.registration,status:'open'}}:event);
 let finishFailure;const failure=new Promise(resolve=>{finishFailure=resolve;}),requests=[];
 const fetcher=async(url,options={})=>{if(url==='/data/registration.json')return{ok:true,json:async()=>config};requests.push(options);return requests.length===1?failure:{ok:true,json:async()=>({status:'confirmed',reference:'TEST-ACCESS-01'})};};
 const globals={document:w.document,location:w.location,FormData:w.FormData,CustomEvent:w.CustomEvent,fetch:fetcher};
 const previous=new Map(Object.keys(globals).map(key=>[key,Object.getOwnPropertyDescriptor(globalThis,key)]));for(const[key,value]of Object.entries(globals))Object.defineProperty(globalThis,key,{value,configurable:true,writable:true});
 try{
  const root=w.document.querySelector('#root');await mountRegistration(root,programme,{signal:controller.signal});
  const form=root.querySelector('form'),submit=()=>form.dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));
  assert.equal(form.dataset.registrationState,'ready');
  form.elements.eventId.value='life-size-ludo';form.elements.eventId.dispatchEvent(new w.Event('change',{bubbles:true}));
  submit();
  assert.equal(form.dataset.registrationState,'invalid');assert.equal(form.elements.name.getAttribute('aria-invalid'),'true');assert.match(root.querySelector('[data-form-status]').textContent,/Nothing has been sent/);assert.equal(requests.length,0);
  for(const[name,value]of Object.entries({name:'Test Person',email:'test@example.org',college:'Test College'})){form.elements[name].value=value;form.elements[name].dispatchEvent(new w.Event('input',{bubbles:true}));}
  form.elements.consent.checked=true;form.elements.consent.dispatchEvent(new w.Event('input',{bubbles:true}));
  assert.equal(form.dataset.registrationState,'ready');assert.equal(form.elements.name.hasAttribute('aria-invalid'),false);
  submit();assert.equal(form.dataset.registrationState,'sending');assert.equal(form.getAttribute('aria-busy'),'true');
  finishFailure({ok:false,status:503,json:async()=>({status:'unavailable'})});await new Promise(resolve=>setTimeout(resolve,0));
  assert.equal(form.dataset.registrationState,'error');assert.equal(form.getAttribute('aria-busy'),'false');assert.match(root.querySelector('[data-form-status]').textContent,/could not confirm/);assert.doesNotMatch(root.textContent,/Registration confirmed/);
  submit();await new Promise(resolve=>setTimeout(resolve,0));
  assert.equal(form.dataset.registrationState,'confirmed');assert.equal(root.querySelector('[data-pass-state]').textContent,'CONFIRMED');assert.match(root.querySelector('[data-form-status]').textContent,/TEST-ACCESS-01/);assert.equal(requests.length,2);assert.equal(requests[0].headers['Idempotency-Key'],requests[1].headers['Idempotency-Key']);
  controller.abort();
 }finally{dom.window.close();for(const[key,value]of previous){if(value)Object.defineProperty(globalThis,key,value);else delete globalThis[key];}}
});

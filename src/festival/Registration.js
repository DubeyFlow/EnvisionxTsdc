import {escapeHTML as e,readJSON} from './EventData.js';
import {registrationMode,submitRegistration,validateParticipant} from '../city/content/RegistrationService.js';
import {webUrl} from '../city/content/Html.js';
import {registrationContext} from './RegistrationContext.js';

// A draft is a local preview, never a receipt. The existing service owns live submission.
export function validateDraft(values,events){
  const errors={};
  if(!events.some(ev=>ev.id===values.eventId))errors.eventId='Choose an event.';
  if(values.name.trim().length<2||values.name.trim().length>100)errors.name='Enter your full name (2–100 characters).';
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())||values.email.length>254)errors.email='Enter a valid email address.';
  if(values.college.trim().length<2||values.college.trim().length>120)errors.college='Enter your college or institution (2–120 characters).';
  if(values.phone&&!/^\+?[\d ()-]{7,24}$/.test(values.phone))errors.phone='Enter a valid phone number or leave it blank.';
  return errors;
}
export async function mountRegistration(root,data,{signal}={}){
  const config=await readJSON('registration.json',signal),mode=registrationMode(config),open=data.events.filter(ev=>ev.registration?.status==='open'),live=mode==='api'&&open.length>0,external=mode==='external'&&open.length>0;
  const initial=new URLSearchParams(location.search).get('event')||'';
  const stamp=document.querySelector('.registration-stamp');if(stamp&&(live||external))stamp.textContent='DESK OPEN ↗';
  root.innerHTML=`<div class="pass-workshop"><aside class="pass-column" id="draft-pass" tabindex="-1" aria-label="Your draft festival pass"><div class="festival-pass" aria-label="Festival pass draft preview" data-tilt><div class="pass-top"><span>ENVISION / TSDC</span><span data-pass-state>DRAFT</span></div><div class="pass-logo"><img src="/logo.png" width="8423" height="3220" alt="ENVISION"></div><p class="pass-edition">BREAK THE FRAME</p><div class="pass-cut" aria-hidden="true"></div><div class="pass-body"><p>YOUR NEXT MOVE</p><h2 data-pass-event>CHOOSE<br>YOUR EVENT.</h2><div class="pass-person"><span>PARTICIPANT</span><strong data-pass-name>YOUR NAME HERE</strong></div><div class="pass-person"><span>INSTITUTION</span><strong data-pass-college>YOUR COLLEGE</strong></div></div><div class="pass-bottom"><span data-pass-validity>PREVIEW ONLY / NOT VALID FOR ENTRY</span><span aria-hidden="true">↗</span></div></div><p class="pass-caption">A preview of your place in the story.<br>Your details stay in this tab until you submit to a configured service.</p><a class="pass-return" href="${e(location.pathname+location.search)}#pass-form">BACK TO YOUR DETAILS ↑</a></aside><form class="pass-form" id="pass-form" tabindex="-1" novalidate><div class="desk-status"><span class="status-dot" aria-hidden="true"></span>${live?'REGISTRATION DESK OPEN':external?'OFFICIAL REGISTRATION SERVICE':'REGISTRATION OPENING SOON'}</div><h2>MAKE IT<br><em>YOURS.</em></h2><p>${live?'Choose your event. Check your details. Make your move.':external?'Preview your pass here, then complete registration with the official service.':'Build your draft pass. Official registration hasn’t opened yet; this preview reserves no place.'}</p><fieldset><legend><span>01</span> THE EVENT</legend><label for="pass-event">Choose your event</label><select id="pass-event" name="eventId" aria-describedby="error-eventId"><option value="">Select an event</option>${data.events.map(ev=>`<option value="${e(ev.id)}" ${ev.id===initial?'selected':''}>${e(ev.title)}${ev.registration?.status==='open'?'':' — Opening soon'}</option>`).join('')}</select><span id="error-eventId" class="field-error"></span></fieldset><fieldset><legend><span>02</span> THE PERSON</legend><div class="form-grid">${[['name','Full name','text','name',100],['email','Email address','email','email',254],['college','College / institution','text','organization',120],['phone','Phone (optional)','tel','tel',24]].map(([key,label,type,auto,max])=>`<div class="form-field"><label for="pass-${key}">${label}</label><input id="pass-${key}" name="${key}" type="${type}" autocomplete="${auto}" maxlength="${max}" ${key==='phone'?'':'required'} aria-describedby="error-${key}"><span id="error-${key}" class="field-error"></span></div>`).join('')}</div></fieldset>${live?`<label class="consent-field"><input name="consent" type="checkbox" aria-describedby="error-consent"><span>I have read the <a href="${e(webUrl(config.privacyUrl))}" target="_blank" rel="noopener">registration privacy notice</a> and consent to registration processing.</span></label><span id="error-consent" class="field-error"></span>`:''}<div class="form-actions"><button type="button" data-review class="action outline">CHECK MY DRAFT <span aria-hidden="true">↗</span></button><button type="submit" class="action" data-submit ${live?'':'disabled'}>${live?'SUBMIT REGISTRATION':'REGISTRATION OPENING SOON'}</button></div>${external?`<a class="action" href="${e(webUrl(config.formUrl))}" target="_blank" rel="noopener">Continue to ${e(config.serviceLabel)} ↗</a>`:''}<p data-form-status role="status" class="form-status">${live?'A pass is confirmed only after the registration service returns a reference.':'No submission is available. No information is sent by checking this draft.'}</p></form></div>`;
  const opening=document.querySelector('.registration-heading');
  opening?.classList.add('access-opening');
  const title=opening?.querySelector('h1');
  if(title)title.innerHTML='ACCESS<br><em>REQUEST.</em>';
  root.classList.add('access-registration');
  const workshop=root.querySelector('.pass-workshop'),form=root.querySelector('form'),status=root.querySelector('[data-form-status]'),submit=root.querySelector('[data-submit]');
  workshop.prepend(form);
  workshop.classList.add('access-workshop');
  form.classList.add('access-console');
  root.querySelector('.pass-column').classList.add('access-pass');
  const initialState=live?'ready':'locked';
  root.dataset.registrationState=initialState;
  form.dataset.registrationState=initialState;
  form.dataset.registrationMode=live?'api':external?'external':'unconfigured';
  form.setAttribute('aria-busy','false');
  status.id='registration-form-status';
  status.setAttribute('aria-live','polite');
  status.setAttribute('aria-atomic','true');
  form.setAttribute('aria-describedby',status.id);
  const fieldNames=new Set(['eventId','name','email','college','phone','consent']);
  let submitting=false,reference=null;const key=crypto.randomUUID();
  const context=registrationContext(form,data,config);
  const values=()=>({...Object.fromEntries(new FormData(form)),consent:form.elements.consent?.checked===true,team:context.payload()});
  const setState=state=>{form.dataset.registrationState=state;root.dataset.registrationState=state;};
  function update(){if(reference){submit.disabled=true;return;}const v=values(),ev=data.events.find(ev=>ev.id===v.eventId);context.update(v.eventId);root.querySelector('[data-pass-event]').textContent=ev?.title||'CHOOSE YOUR EVENT.';root.querySelector('[data-pass-name]').textContent=v.name.trim()||'YOUR NAME HERE';root.querySelector('[data-pass-college]').textContent=v.college.trim()||'YOUR COLLEGE';if(live)submit.disabled=submitting||ev?.registration?.status!=='open'||context.blocked(v.eventId);}
  function errorsFor(errors){form.querySelectorAll('.field-error').forEach(el=>el.textContent='');form.querySelectorAll('[aria-invalid]').forEach(el=>el.removeAttribute('aria-invalid'));for(const [field,message] of Object.entries(errors)){form.querySelector(`#error-${field}`).textContent=message;form.elements[field]?.setAttribute('aria-invalid','true');}const first=Object.keys(errors)[0];if(first){setState('invalid');form.elements[first]?.focus();}return !first;}
  function clearFieldError(event){const name=event.target.name;if(!fieldNames.has(name))return;const control=form.elements[name],message=root.querySelector(`#error-${name}`);if(!control||!message)return;const errors=live?validateParticipant(values(),data.events).errors:validateDraft(values(),data.events);if(errors[name])return;message.textContent='';control.removeAttribute('aria-invalid');if(form.dataset.registrationState==='invalid'&&!form.querySelector('[aria-invalid="true"]')){setState(live?'ready':'locked');status.textContent='';}}
  form.addEventListener('input',event=>{update();clearFieldError(event);},{signal});
  form.addEventListener('change',event=>{if(event.target.name!=='eventId')clearFieldError(event);},{signal});
  form.elements.eventId.addEventListener('change',()=>root.dispatchEvent(new CustomEvent('festival:pass-change',{bubbles:true})),{signal});
  form.addEventListener('click',ev=>{if(ev.target.closest('[data-review]')){const errors=validateDraft(values(),data.events),valid=errorsFor(errors);if(valid&&matchMedia('(max-width:900px)').matches){root.querySelector('.pass-column').focus({preventScroll:true});root.querySelector('.pass-column').scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});}status.textContent=valid?'Draft checked. This is a preview, not a registration. '+(live?'Review the privacy notice before submitting.':'Registration Opening Soon.'):'Check the highlighted fields. Nothing has been sent.';}},{signal});
  form.addEventListener('submit',async ev=>{
    ev.preventDefault();if(!live||submitting||reference)return;
    const v=values();if(context.blocked(v.eventId)){setState('error');status.textContent='The team submission contract is not configured. No information was sent.';return;}const checked=validateParticipant(v,data.events);if(!errorsFor(checked.errors)){status.textContent='Check the highlighted fields. Nothing has been sent.';return;}
    submitting=true;setState('sending');form.setAttribute('aria-busy','true');update();status.textContent='Waiting for the official registration service…';
    try{const result=await submitRegistration(config,v,data.events,{signal,key});if(signal.aborted)return;reference=result.reference;setState('confirmed');root.querySelector('[data-pass-state]').textContent='CONFIRMED';root.querySelector('[data-pass-validity]').textContent='CONFIRMATION / '+reference;status.textContent='Registration confirmed. Reference: '+reference;form.querySelectorAll('input,select,[data-review]').forEach(el=>el.disabled=true);}
    catch(error){if(!signal.aborted){setState('error');status.textContent=error.message;}}
    finally{submitting=false;if(!signal.aborted){form.setAttribute('aria-busy','false');update();}}
  },{signal});update();
}

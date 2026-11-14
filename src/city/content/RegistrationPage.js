import { esc, link, empty } from './Html.js';
import { openEvents } from './ProgrammeData.js';
import { registrationMode, validateParticipant, submitRegistration } from './RegistrationService.js';

export function mountRegistration(root, programme, config, { signal, eventId = '' }) {
  const events = openEvents(programme), mode = registrationMode(config), available = events.length > 0 && mode === 'api';
  root.innerHTML = `<div class="registration-hero" data-reveal><p class="eyebrow">03 / THE TICKET HOUSE</p><p class="store-lede">Bring your ideas.<br>Find your place.</p><p class="status-tag">${available ? 'REGISTRATION OPEN' : mode === 'external' ? 'OFFICIAL REGISTRATION SERVICE' : 'REGISTRATION NOT OPEN'}</p></div>
    <div class="registration-layout"><div>${mode === 'unconfigured' || mode === 'api' && !events.length ? empty('—', 'Not taking entries yet.', 'The approved event choices and registration service are still pending. Participant details cannot be submitted here until registration opens.') : ''}
    ${mode === 'external' ? `<section data-reveal><h2>Register with the organiser.</h2><p>Event selection, participant details and confirmation are handled by ${esc(config.serviceLabel)}. This website does not claim to track submissions made there.</p>${link(config.formUrl, 'Continue to official registration', 'text-action')}</section>` : `<form data-registration-form novalidate ${available ? '' : 'hidden'}><fieldset ${available ? '' : 'disabled'}><legend>01 / Choose an event</legend><label>Event<select name="eventId" required aria-describedby="error-eventId"><option value="">Choose an event</option>${events.map(e => `<option value="${esc(e.id)}" ${e.id === eventId ? 'selected' : ''}>${esc(e.title)}</option>`).join('')}</select><span id="error-eventId" class="field-error"></span></label><p data-event-eligibility class="source-line"></p><h2 class="form-step">02 / Your details</h2>
    ${[['name','Full name','text','name',100],['email','Email address','email','email',254],['college','College / institution','text','organization',120],['phone','Phone number (optional)','tel','tel',24]].map(([name,label,type,autocomplete,max]) => `<label>${label}<input name="${name}" type="${type}" autocomplete="${autocomplete}" maxlength="${max}" ${name === 'phone' ? '' : 'required'} aria-describedby="error-${name}"><span id="error-${name}" class="field-error"></span></label>`).join('')}
    <label class="consent-field"><input type="checkbox" name="consent" required aria-describedby="error-consent"><span>I have read the ${link(config.privacyUrl, 'registration privacy notice') || 'registration privacy notice (pending)'} and agree to send these details to ${esc(config.serviceLabel || 'the official registration service')}.</span></label><span id="error-consent" class="field-error"></span><button class="primary" type="submit">Review registration ↗</button></fieldset></form>
    <section data-registration-review hidden aria-labelledby="review-title"></section><p data-registration-status role="status" tabindex="-1"></p>`}</div>
    <aside class="registration-aside" data-reveal><span class="ticket-mark" aria-hidden="true">E / 01</span><h2>One clear confirmation.</h2><p>A registration is complete only when the official service returns a confirmation reference.</p><ol><li>Choose a confirmed event.</li><li>Check its eligibility and rules.</li><li>Review your details before sending.</li><li>Keep your confirmation reference.</li></ol><p class="source-line">No participant details are saved in browser storage. Leaving during submission may prevent receipt of a confirmation; check with the organiser before submitting again.</p></aside></div>`;
  if (!available) return;
  const form = root.querySelector('form'), review = root.querySelector('[data-registration-review]'), status = root.querySelector('[data-registration-status]');
  const fields = ['eventId', 'name', 'email', 'college', 'phone', 'consent'];
  let values, key, previousPayload, pending = false, confirmed = false;
  const read = () => Object.fromEntries(fields.map(name => [name, name === 'consent' ? form.elements[name].checked : form.elements[name].value]));
  const eligibility = () => { root.querySelector('[data-event-eligibility]').textContent = events.find(e => e.id === form.elements.eventId.value)?.eligibility || 'Read the official event eligibility before registering.'; };
  form.elements.eventId.addEventListener('change', eligibility, { signal }); eligibility();
  form.addEventListener('submit', event => {
    event.preventDefault(); if (pending || confirmed) return;
    const checked = validateParticipant(read(), events);
    for (const name of fields) { form.elements[name].setAttribute('aria-invalid', String(!!checked.errors[name])); root.querySelector(`#error-${name}`).textContent = checked.errors[name] || ''; }
    if (!checked.valid) { form.elements[Object.keys(checked.errors)[0]].focus(); status.textContent = 'Please correct the highlighted fields.'; return; }
    values = { ...checked.data, consent: true };
    const payload = JSON.stringify(values); if (previousPayload !== payload) { key = crypto.randomUUID(); previousPayload = payload; }
    form.hidden = true; review.hidden = false; status.textContent = '';
    review.innerHTML = `<h2 id="review-title" tabindex="-1">03 / Check your entry.</h2><dl class="review-details">${[['Event',events.find(e => e.id === values.eventId).title],['Name',values.name],['Email',values.email],['Institution',values.college],['Phone',values.phone || 'Not provided']].map(([label,value]) => `<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl><p>Send these details to ${esc(config.serviceLabel)}?</p><button data-edit-registration type="button">← Edit details</button> <button data-send-registration class="primary" type="button">Submit registration</button>`;
    review.querySelector('h2').focus({ preventScroll: true });
  }, { signal });
  root.addEventListener('click', async event => {
    const edit = event.target.closest('[data-edit-registration]'), send = event.target.closest('[data-send-registration]');
    if ((!edit && !send) || pending || confirmed) return;
    if (edit) { review.hidden = true; form.hidden = false; status.textContent = ''; form.elements.eventId.focus(); return; }
    pending = true; review.querySelectorAll('button').forEach(b => b.disabled = true); status.textContent = 'Sending to the official registration service…';
    try {
      const receipt = await submitRegistration(config, values, events, { signal, key }); if (signal.aborted) return;
      confirmed = true; form.reset(); review.innerHTML = `<section class="registration-confirmation"><p class="eyebrow">CONFIRMED BY ${esc(config.serviceLabel)}</p><h2>You're registered.</h2><p>Keep this confirmation reference:</p><strong class="receipt-reference">${esc(receipt.reference)}</strong></section>`; status.textContent = 'Registration confirmed. Keep your reference.'; status.focus(); values = null;
    } catch (error) { if (!signal.aborted) { status.textContent = error.message; status.focus(); } }
    finally { pending = false; if (!signal.aborted && !confirmed) review.querySelectorAll('button').forEach(b => b.disabled = false); }
  }, { signal });
  signal.addEventListener('abort', () => { values = null; previousPayload = null; form.reset(); }, { once: true });
}

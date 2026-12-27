import { webUrl } from './Html.js';

export function apiEndpoint(value) {
  if (typeof value === 'string' && /^\/api\/[a-z0-9_./-]+$/i.test(value) && !value.split('/').includes('..')) return value;
  return webUrl(value);
}
export function registrationMode(config) {
  if (!config?.verified || !config.serviceLabel) return 'unconfigured';
  if (config.mode === 'external' && webUrl(config.formUrl)) return 'external';
  if (config.mode === 'api' && apiEndpoint(config.endpoint) && webUrl(config.privacyUrl)) return 'api';
  return 'unconfigured';
}
export function validateParticipant(values, events) {
  const errors = {}, data = Object.fromEntries(['eventId', 'name', 'email', 'college', 'phone'].map(key => [key, String(values[key] || '').trim()]));
  if (!events.some(e => e.id === data.eventId && e.registration?.status === 'open')) errors.eventId = 'Choose an event with registration open.';
  if (data.name.length < 2 || data.name.length > 100) errors.name = 'Enter your full name (2–100 characters).';
  if (data.email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) errors.email = 'Enter a valid email address.';
  if (data.college.length < 2 || data.college.length > 120) errors.college = 'Enter your college or institution (2–120 characters).';
  if (data.phone && !/^\+?[\d ()-]{7,24}$/.test(data.phone)) errors.phone = 'Enter a valid phone number, or leave this optional field empty.';
  if (values.consent !== true) errors.consent = 'Confirm that you have read the registration privacy notice.';
  return { data, errors, valid: Object.keys(errors).length === 0 };
}
export class RegistrationError extends Error {
  constructor(message, code = 'unconfirmed') { super(message); this.code = code; }
}
export async function submitRegistration(config, values, events, { signal, key, fetcher = fetch } = {}) {
  if (registrationMode(config) !== 'api') throw new RegistrationError('Registration is not configured. No information was sent.', 'unconfigured');
  const checked = validateParticipant(values, events);
  if (!checked.valid) throw new RegistrationError('Please correct the highlighted participant details.', 'validation');
  const event=events.find(e=>e.id===values.eventId);
  if(event?.participationFormat){
    if(config.teamPayloadSchema!=='envision-team-v1')throw new RegistrationError('The team registration contract is not configured. No information was sent.','unconfigured');
    if(!values.team||typeof values.team.name!=='string'||values.team.name.trim().length<2||values.team.name.length>100||!Array.isArray(values.team.members)||values.team.members.some(name=>typeof name!=='string'||name.trim().length<2||name.length>100)||event.teamSize&&values.team.members.length!==event.teamSize)throw new RegistrationError('Check the team draft against the configured service requirements. No information was sent.','validation');
  }
  const controller = new AbortController(), cancel = () => controller.abort();
  if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
  signal?.addEventListener('abort', cancel, { once: true });
  const timeout = setTimeout(cancel, Math.max(1000, Math.min(30000, config.timeoutMs || 15000)));
  try {
    const response = await fetcher(apiEndpoint(config.endpoint), { method: 'POST', credentials: 'same-origin', signal: controller.signal,
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key || crypto.randomUUID() },
      body: JSON.stringify({ ...checked.data, consent: true,...(config.teamPayloadSchema==='envision-team-v1'&&events.find(e=>e.id===values.eventId)?.participationFormat?{team:values.team}:{} ) }) });
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
    let result; try { result = await response.json(); } catch { throw new RegistrationError('The service did not return a confirmation. Check with the organiser before retrying.'); }
    if (!response.ok) throw new RegistrationError(response.status === 422 ? 'The service rejected these details. Check eligibility and participant information, then try again.' : 'The service could not confirm registration. Check with the organiser before retrying.', response.status === 422 ? 'rejected' : 'unconfirmed');
    if (result?.status !== 'confirmed' || typeof result.reference !== 'string' || !result.reference.trim() || result.reference.length > 160) throw new RegistrationError('Your request was sent, but registration was not confirmed. Contact the organiser before retrying.');
    return { reference: result.reference.trim() };
  } catch (error) {
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
    if (error instanceof RegistrationError) throw error;
    throw new RegistrationError('Confirmation could not be received. Your request may have reached the organiser. Check with them before retrying.');
  } finally { clearTimeout(timeout); signal?.removeEventListener('abort', cancel); }
}

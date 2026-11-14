import { esc, link, empty, webUrl } from './Html.js';
import { verifiedEvents, categories, filterEvents, sessions, formatSession, dayKey, venueText } from './ProgrammeData.js';

const controls = (cats, extra = '') => `<div class="content-filters"><label>Search events<input type="search" data-event-search placeholder="Name or keyword" autocomplete="off"></label><label>Category<select data-category><option value="all">All categories</option>${cats.map(c => `<option value="${esc(c.id)}">${esc(c.label)}</option>`).join('')}</select></label>${extra}<button data-clear-filters>Clear filters</button></div>`;
export function eventDetail(event, timezone) {
  const times = sessions([event]);
  return `<article class="event-detail" data-reveal><p class="eyebrow">EVENT ARENA / OFFICIAL EVENT</p><h2 tabindex="-1" data-detail-heading>${esc(event.title)}</h2><p class="store-lede">${esc(event.description || 'Description awaiting confirmation.')}</p><div class="editorial-spread"><section><h3>Who can enter?</h3><p>${esc(event.eligibility || 'Eligibility awaiting confirmation. Contact the organiser before registering.')}</p><h3>Rules</h3>${event.rules?.length ? `<ol>${event.rules.map(rule => `<li>${esc(rule)}</li>`).join('')}</ol>` : '<p>Rules awaiting confirmation.</p>'}</section><section><h3>When & where</h3>${times.length ? times.map(s => `<p><time datetime="${esc(s.start)}">${esc(formatSession(s, timezone))}</time><br>${esc(venueText(s.venue))}${webUrl(s.venue?.url) ? `<br>${link(s.venue.url, 'Venue reference')}` : ''}</p>`).join('') : '<p>Date, time and venue awaiting confirmation.</p>'}<p class="source-line">Times shown in ${esc(timezone)}.</p>${event.registration?.status === 'open' ? `<button class="primary" data-register-event="${esc(event.id)}">Choose this event in Registration ↗</button>` : '<p class="status-tag">Registration is not open.</p>'}${event.registration?.status === 'open' && webUrl(event.registration.url) ? `<p>${link(event.registration.url, 'Official event registration')}</p>` : ''}<p class="source-line">${link(event.sourceUrl, 'Official event source')}</p></section></div></article>`;
}
export function mountProgramme(root, programme, { signal, schedule = false, onRegister = () => {} }) {
  const events = verifiedEvents(programme), cats = categories(programme, events), timezone = programme.timezone || 'Asia/Kolkata';
  const dated = sessions(events), days = [...new Set(dated.map(s => dayKey(s.start, timezone)))];
  root.innerHTML = `<div class="section-banner" data-reveal><p class="eyebrow">${schedule ? '05 / THE TIMETABLE HALL' : '02 / THE ASSEMBLY HALL'}</p><p class="store-lede">${schedule ? 'Your time.<br>Your line-up.' : 'Find your kind<br>of energy.'}</p><span class="edition-label">${esc(programme.edition || 'CURRENT PROGRAMME / PENDING')}</span></div>${controls(cats, schedule ? `<label>Day<select data-day><option value="all">All dates</option>${days.map(day => `<option value="${esc(day)}">${esc(day)}</option>`).join('')}</select></label>` : '')}<p data-result-count role="status" class="source-line"></p><div data-programme-results></div><section data-event-detail hidden></section>`;
  const search = root.querySelector('[data-event-search]'), category = root.querySelector('[data-category]'), day = root.querySelector('[data-day]'), results = root.querySelector('[data-programme-results]'), detail = root.querySelector('[data-event-detail]');
  let activeEvent = null;
  const draw = () => {
    if (activeEvent) closeDetail();
    const filtered = filterEvents(events, { query: search.value, category: category.value });
    let count = filtered.length;
    if (schedule) {
      const items = sessions(filtered).filter(s => day.value === 'all' || dayKey(s.start, timezone) === day.value); count = items.length;
      results.innerHTML = [...new Set(items.map(s => dayKey(s.start, timezone)))].map(date => `<section class="timeline-day"><h2>${esc(date)}</h2><ol>${items.filter(s => dayKey(s.start, timezone) === date).map(s => `<li><time datetime="${esc(s.start)}">${esc(formatSession(s, timezone))}</time><div><button class="event-title-button" data-detail="${esc(s.event.id)}">${esc(s.event.title)} ↗</button><p>${esc(venueText(s.venue))}</p>${s.note ? `<p>${esc(s.note)}</p>` : ''}</div></li>`).join('')}</ol></section>`).join('');
      const untimed = filtered.filter(e => !sessions([e]).length);
      if (untimed.length && day.value === 'all') results.innerHTML += `<section><h2>Timing to be confirmed</h2>${untimed.map(e => `<button class="event-row" data-detail="${esc(e.id)}">${esc(e.title)} ↗</button>`).join('')}</section>`;
    } else {
      results.innerHTML = filtered.map((e, i) => `<article class="event-row" data-reveal><span>${String(i + 1).padStart(2, '0')}</span><div><p class="eyebrow">${esc(cats.find(c => c.id === e.categoryId)?.label || 'OFFICIAL EVENT')}</p><h2>${esc(e.title)}</h2><p>${esc(e.description || 'Read the verified event details.')}</p></div><button data-detail="${esc(e.id)}" aria-label="View ${esc(e.title)} details">Details ↗</button></article>`).join('');
    }
    root.querySelector('[data-result-count]').textContent = `${count} ${schedule ? 'scheduled sessions' : 'events'} · ${timezone}`;
    if (!results.innerHTML) results.innerHTML = events.length ? empty('0', 'No matches.', 'Try a different search, category or date, or clear the filters.') : empty('—', schedule ? 'The timetable is still taking shape.' : 'The programme is on its way.', schedule ? 'Confirmed dates, times and venues have not been supplied. They will appear here once the organising team releases them.' : 'Confirmed events, categories, rules and eligibility have not been supplied. No sample events are presented as official.');
  };
  const closeDetail = () => { detail.hidden = true; results.hidden = false; root.querySelector(`[data-detail="${CSS.escape(activeEvent || '')}"]`)?.focus(); activeEvent = null; };
  search.addEventListener('input', draw, { signal }); category.addEventListener('change', draw, { signal }); day?.addEventListener('change', draw, { signal });
  root.addEventListener('click', event => {
    const target = event.target.closest('[data-detail],[data-back-events],[data-clear-filters],[data-register-event]'); if (!target) return;
    if (target.hasAttribute('data-detail')) {
      const chosen = events.find(e => e.id === target.dataset.detail); if (!chosen) return;
      activeEvent = chosen.id; detail.innerHTML = `<button data-back-events>← Back to ${schedule ? 'timeline' : 'events'}</button>${eventDetail(chosen, timezone)}`; detail.hidden = false; results.hidden = true; detail.querySelector('[data-detail-heading]').focus({ preventScroll: true }); detail.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
    if (target.hasAttribute('data-back-events')) closeDetail();
    if (target.hasAttribute('data-clear-filters')) { search.value = ''; category.value = 'all'; if (day) day.value = 'all'; closeDetail(); draw(); }
    if (target.hasAttribute('data-register-event')) onRegister(target.dataset.registerEvent);
  }, { signal });
  draw();
}

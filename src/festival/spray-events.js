// ENVISION Events — Spray-to-Reveal Experimental Exhibition
// Connects the Canvas 2D graffiti wall with the asymmetric poster exhibition,
// Day 1 / Day 2 navigation, category filters, GSAP motion, and event details.

import { escapeHTML as e, categoryLabel } from './EventData.js';
import { artwork } from './EventArtwork.js';
import { matchesDay, matchesCategory, dayLabel, phaseLabel, eventDays } from './EventSchedule.js';
import { formatSession, venueText } from '../city/content/ProgrammeData.js';
import { mountExtraToy } from './EventToys.js';
import { SprayStage } from './spray-stage.js';

const sessionStatus = (session) =>
  ({
    tentative: 'DAY 2 TENTATIVE',
    cancelled: 'CANCELLED',
    completed: 'COMPLETED',
    live: 'CONFIRMED LIVE',
    delayed: 'DELAYED',
  })[session.status] ||
  (session.delayMinutes
    ? 'REVISED SCHEDULE'
    : session.start
      ? 'SCHEDULED'
      : 'CONFIRMED DAY / DETAILS PENDING');

const unknown = (value) => value ?? 'To Be Announced';

let gsapPromise = null;
function loadGSAP() {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    return Promise.resolve(null);
  }
  if (!gsapPromise) {
    gsapPromise = import('https://cdn.jsdelivr.net/npm/gsap@3.12.5/+esm')
      .then((m) => m.gsap || m.default || null)
      .catch((error) => {
        console.warn('GSAP is unavailable; using the static exhibition layout.', error);
        return null;
      });
  }
  return gsapPromise;
}

function exhibitionPoster(event, data, index) {
  const num = String(index + 1).padStart(2, '0');
  const art = e(event.art || 'tactical');
  const cat = e(categoryLabel(data, event));
  const days = (event.days || [])
    .map((d) => e(data.days?.find((day) => day.id === d)?.label || d))
    .join(' / ');
  const tentative = event.id === 'escape-room-genjutsu' ? ' · DAY 2 TENTATIVE' : '';
  const format = event.participationFormat ? `<span class="poster-format">${e(event.participationFormat)}</span>` : '';

  return `
    <a class="exhibition-poster art-${art}" href="/events/?event=${encodeURIComponent(event.slug || event.id)}" data-event="${e(event.id)}" data-index="${num}">
      <span class="poster-index" aria-hidden="true">${num}</span>
      <span class="poster-layers" aria-hidden="true">
        <span class="poster-grid-lines"></span>
        <span class="poster-symbol">${artwork(event.art)}</span>
      </span>
      <span class="poster-meta">
        <span>${cat}</span>
        <span>${num} / ENV</span>
      </span>
      <span class="poster-body">
        <strong class="poster-title">${e(event.title)}</strong>
        <span class="poster-tags">
          <span class="poster-day">${days}${tentative}</span>
          ${format}
        </span>
      </span>
      <span class="poster-foot">
        <span>EXPLORE EXHIBITION</span>
        <span class="poster-arrow" aria-hidden="true">↗</span>
      </span>
    </a>`;
}

export function mountSprayExhibition(root, data, { signal } = {}) {
  let category = 'all';
  let day = 'all';
  let query = '';
  let sprayStage = null;
  let gsap = null;

  void loadGSAP().then((g) => {
    if (!signal?.aborted) gsap = g;
  });

  root.innerHTML = `
    <div class="spray-exhibition-shell">
      <div class="programme-toolbar exhibition-toolbar">
        <label class="search-box">
          <span>FIND YOUR EVENT</span>
          <input type="search" aria-label="Search events" placeholder="Search the official programme">
        </label>
        <div class="day-nav" role="group" aria-label="Programme day">
          <button type="button" data-day="all" aria-pressed="true">Both Days</button>
          ${(data.days || [])
            .map((d) => `<button type="button" data-day="${e(d.id)}" aria-pressed="false">${e(d.label)}</button>`)
            .join('')}
        </div>
        <div class="category-tabs" role="group" aria-label="Event categories">
          <button type="button" data-category="all" aria-pressed="true">All Events</button>
          ${(data.filterGroups || data.categories)
            .map((c) => `<button type="button" data-category="${e(c.id)}" aria-pressed="false">${e(c.label)}</button>`)
            .join('')}
        </div>
      </div>

      <div class="spray-hud" data-spray-hud>
        <div class="spray-progress" role="status" aria-live="polite">
          <div class="spray-bar"><div class="spray-fill" id="spray-fill"></div></div>
          <span class="spray-label" id="spray-label">SPRAY THE WALL — 0% REVEALED</span>
        </div>
        <div class="spray-controls">
          <button type="button" id="spray-reset" class="spray-btn secondary">Reset Wall</button>
          <button type="button" id="spray-reveal-all" class="spray-btn">Reveal All</button>
        </div>
      </div>

      <p class="result-count" role="status"></p>

      <div class="spray-wall-stage" id="spray-stage">
        <div class="exhibition-posters" data-results></div>
        <canvas class="spray-wall-canvas" data-spray-top aria-hidden="true"></canvas>
        <div class="spray-cursor" data-spray-cursor aria-hidden="true">
          <span class="spray-cursor-core"></span>
        </div>
      </div>

      <section data-detail hidden></section>
    </div>`;

  const shell = root.querySelector('.spray-exhibition-shell');
  const toolbar = root.querySelector('.exhibition-toolbar');
  const hud = root.querySelector('[data-spray-hud]');
  const stageEl = root.querySelector('#spray-stage');
  const results = root.querySelector('[data-results]');
  const detail = root.querySelector('[data-detail]');
  const count = root.querySelector('.result-count');
  const fillEl = root.querySelector('#spray-fill');
  const labelEl = root.querySelector('#spray-label');
  const resetBtn = root.querySelector('#spray-reset');
  const revealBtn = root.querySelector('#spray-reveal-all');

  const match = (ev) =>
    matchesCategory(ev, category) &&
    matchesDay(ev, day) &&
    [ev.title, ev.description, categoryLabel(data, ev)].join(' ').toLowerCase().includes(query);

  function animatePosters() {
    if (!gsap) return;
    const items = results.querySelectorAll('.exhibition-poster');
    if (!items.length) return;
    gsap.fromTo(
      items,
      { y: 28, opacity: 0, scale: 0.96 },
      { y: 0, opacity: 1, scale: 1, duration: 0.55, stagger: 0.045, ease: 'power3.out', clearProps: 'transform,opacity' }
    );
  }

  function draw({ animate = false } = {}) {
    const list = data.events.filter(match);
    count.textContent = `${list.length} ${list.length === 1 ? 'event' : 'events'} / Official programme in Asia/Kolkata. Unconfirmed times are marked pending.`;
    results.innerHTML = list.length
      ? list.map((ev, i) => exhibitionPoster(ev, data, i)).join('')
      : `<div class="no-results"><h2>TRY ANOTHER ANGLE.</h2><p>No matching events in this view.</p><button type="button" data-clear>Clear filters</button></div>`;

    if (animate) animatePosters();
    requestAnimationFrame(() => sprayStage?.refreshSize());
  }

  function updateProgress(pct) {
    const rounded = Math.round(pct);
    if (fillEl) fillEl.style.width = `${rounded}%`;
    if (labelEl) {
      labelEl.textContent =
        rounded >= 100
          ? 'WALL CLEARED — EXHIBITION REVEALED'
          : `SPRAY THE WALL — ${rounded}% REVEALED`;
    }
    shell.classList.toggle('is-revealed', rounded >= 100);
  }

  function initWall() {
    sprayStage = new SprayStage(stageEl, {
      onProgress: updateProgress,
      onComplete: ({ instant } = {}) => {
        shell.classList.add('is-revealed');
        if (!instant && gsap && sprayStage.canvas) {
          gsap.to(sprayStage.canvas, {
            opacity: 0,
            duration: 0.65,
            ease: 'power2.out',
            onComplete: () => {
              if (sprayStage.ctx && sprayStage.cleared) {
                sprayStage.ctx.clearRect(0, 0, sprayStage.w, sprayStage.h);
              }
            },
          });
          animatePosters();
        } else if (sprayStage.ctx) {
          sprayStage.ctx.clearRect(0, 0, sprayStage.w, sprayStage.h);
        }
      },
      onClickThrough: (clientX, clientY) => {
        if (!sprayStage?.canvas) return;
        sprayStage.canvas.style.pointerEvents = 'none';
        const target = document.elementFromPoint(clientX, clientY);
        if (!sprayStage.cleared) sprayStage.canvas.style.pointerEvents = 'auto';
        const link = target?.closest('a[data-event]');
        if (link) {
          navigate(link.dataset.event);
        }
      },
    });
  }

  function renderDetail(id, focus = false) {
    const ev = data.events.find((item) => item.id === id || item.slug === id);
    const isOpen = !!id;
    document.body.classList.toggle('event-is-open', isOpen);
    detail.hidden = !isOpen;
    stageEl.hidden = isOpen;
    toolbar.hidden = isOpen;
    hud.hidden = isOpen;
    count.hidden = isOpen;

    if (!isOpen) {
      document.title = 'Events — ENVISION';
      requestAnimationFrame(() => sprayStage?.refreshSize());
      return;
    }

    if (!ev) {
      detail.innerHTML = `<button type="button" data-back class="detail-back">← Back to Exhibition</button><h2>Event unavailable</h2>`;
      return;
    }

    document.title = `${ev.title} — ENVISION`;
    detail.innerHTML = `
      <button type="button" data-back class="detail-back">← Back to Exhibition</button>
      <article class="event-detail detail-${e(ev.art)}">
        <div class="detail-art">
          ${exhibitionPoster(ev, data, data.events.indexOf(ev))}
          ${ev.art === 'ludo' ? '<button type="button" data-toy="dice">Roll the graphic dice ◇</button><output data-toy-output aria-live="polite">Decorative toy / not event rules</output>' : ''}
          ${ev.art === 'remix' ? '<button type="button" data-toy="remix">Remix the signal ↗</button><output data-toy-output aria-live="polite">Original playful art / no competition tools implied</output>' : ''}
          ${ev.art === 'stage' ? '<button type="button" data-toy="curtain" aria-expanded="false">Reveal the stage ↗</button>' : ''}
        </div>
        <div class="detail-story">
          <p class="eyebrow">${e(categoryLabel(data, ev))}</p>
          <h2 tabindex="-1">${e(ev.title)}</h2>
          <p class="detail-status">OFFICIAL PROGRAMME / DETAILS STILL DEVELOPING</p>
          <p class="detail-lede">${e(ev.fullDescription || ev.description || 'Detailed format to be announced.')}</p>
          <dl class="event-facts">
            <div><dt>Scheduled</dt><dd>${eventDays(ev).map((dId) => e(dayLabel(data, dId))).join(' / ')}</dd></div>
            <div><dt>Participation format</dt><dd>${e(unknown(ev.participationFormat))}</dd></div>
            <div><dt>Team size</dt><dd>${e(unknown(ev.teamSize))}</dd></div>
            <div><dt>Fee</dt><dd>${e(unknown(ev.fee))}</dd></div>
            <div><dt>Prizes</dt><dd>${e(unknown(ev.prizes))}</dd></div>
            <div><dt>Coordinator</dt><dd>${e(ev.coordinators?.length ? ev.coordinators.map((c) => c.name).join(', ') : 'To Be Announced')}</dd></div>
          </dl>
          ${ev.id === 'back-to-pavilion' ? '<p class="restriction">NO AI — AI usage is prohibited.</p>' : ''}
          <section class="detail-section">
            <h3>WHEN / WHERE</h3>
            ${(ev.sessions || [])
              .map(
                (s) =>
                  `<p>${e(dayLabel(data, s.dayId))} ${e(phaseLabel(ev, s))} ${
                    s.status === 'tentative'
                      ? '<strong class="tentative">— TENTATIVE</strong>'
                      : s.organizerVerified
                        ? `<strong>— ${e(sessionStatus(s))}</strong>`
                        : ''
                  }<br>${s.start ? e(formatSession(s, data.timezone)) : 'Date and time: To Be Announced'}<br>${e(venueText(s.venue || ev.venue))}</p>`
              )
              .join('')}
          </section>
          <section class="detail-section">
            <h3>RULES / ELIGIBILITY</h3>
            ${ev.rules?.length ? `<ul>${ev.rules.map((r) => `<li>${e(r)}</li>`).join('')}</ul>` : '<p>Detailed rules: To Be Announced.</p>'}
            <p>${e(ev.eligibility || 'Eligibility: To Be Announced.')}</p>
          </section>
          ${
            ev.id === 'csi-got-latent'
              ? `<section class="latent-registration">
                  <h3>THE JUDGES</h3>
                  <p class="judge-names">${ev.judges.map(e).join(' / ')}</p>
                  <p>No faculty judges.</p>
                  <h3>BEFORE YOU TAKE THE STAGE</h3>
                  <ol>
                    <li>Advance registration through ENVISION is required.</li>
                    <li>Complete the required pre-event submission form.</li>
                  </ol>
                  <p>Form fields, URL, submission requirements and judging format are pending. No submission has been made here.</p>
                </section>`
              : ''
          }
          <a class="action" href="/register/?event=${encodeURIComponent(ev.id)}">${
            ev.id === 'csi-got-latent' ? 'PRE-EVENT REGISTRATION' : 'REGISTRATION / DRAFT PASS'
          } ↗</a>
          <p class="reg-note">Registration Opening Soon. No booking is confirmed.</p>
          <section class="detail-section">
            <h3>KEEP EXPLORING</h3>
            ${
              data.events
                .filter(
                  (other) =>
                    other.id !== ev.id &&
                    (other.categoryId === ev.categoryId ||
                      other.filterGroups?.some((g) => ev.filterGroups?.includes(g)))
                )
                .slice(0, 3)
                .map(
                  (other) =>
                    `<a class="related-event" data-event="${e(other.id)}" href="/events/?event=${encodeURIComponent(other.id)}">${e(other.title)} ↗</a>`
                )
                .join('') || '<a href="/events/">All official events ↗</a>'
            }
          </section>
        </div>
      </article>`;

    detail.querySelector('.detail-art a')?.removeAttribute('href');
    mountExtraToy(detail, ev);

    if (gsap) {
      gsap.fromTo(
        detail.querySelector('.event-detail'),
        { y: 24, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.45, ease: 'power3.out', clearProps: 'transform,opacity' }
      );
    }

    if (focus) detail.querySelector('h2')?.focus({ preventScroll: true });
  }

  const current = () => new URLSearchParams(location.search).get('event');

  function navigate(id, push = true) {
    if (push) {
      const url = new URL(location.href);
      if (id) url.searchParams.set('event', id);
      else url.searchParams.delete('event');
      history.pushState({}, '', url);
    }
    renderDetail(id, true);
  }

  resetBtn.addEventListener('click', () => {
    shell.classList.remove('is-revealed');
    if (gsap && sprayStage?.canvas) gsap.killTweensOf(sprayStage.canvas);
    sprayStage?.reset();
  }, { signal });

  revealBtn.addEventListener('click', () => {
    sprayStage?.revealAll();
  }, { signal });

  root.addEventListener('input', (ev) => {
    if (ev.target.matches('input[type=search]')) {
      query = ev.target.value.trim().toLowerCase();
      draw({ animate: true });
    }
  }, { signal });

  root.addEventListener('click', (ev) => {
    const filter = ev.target.closest('[data-category]');
    const d = ev.target.closest('[data-day]');
    const link = ev.target.closest('a[data-event]');
    const toy = ev.target.closest('[data-toy]');

    if (filter) {
      category = filter.dataset.category;
      toolbar.querySelectorAll('[data-category]').forEach((b) =>
        b.setAttribute('aria-pressed', String(b === filter))
      );
      draw({ animate: true });
    }

    if (d) {
      day = d.dataset.day;
      toolbar.querySelectorAll('[data-day]').forEach((b) =>
        b.setAttribute('aria-pressed', String(b === d))
      );
      draw({ animate: true });
    }

    if (ev.target.closest('[data-clear]')) {
      query = '';
      day = category = 'all';
      root.querySelector('input[type=search]').value = '';
      toolbar.querySelectorAll('button').forEach((b) =>
        b.setAttribute('aria-pressed', String((b.dataset.day || b.dataset.category) === 'all'))
      );
      draw({ animate: true });
    }

    if (link && link.hasAttribute('href') && !ev.ctrlKey && !ev.metaKey && !ev.shiftKey) {
      ev.preventDefault();
      navigate(link.dataset.event);
    }

    if (ev.target.closest('[data-back]')) {
      navigate(null);
    }

    if (toy) {
      const art = detail.querySelector('.detail-art');
      if (toy.dataset.toy === 'curtain') {
        const on = art.classList.toggle('stage-revealed');
        toy.setAttribute('aria-expanded', String(on));
      } else {
        const output = detail.querySelector('[data-toy-output]');
        if (toy.dataset.toy === 'dice') {
          output.textContent = `Graphic dice: ${1 + Math.floor(Math.random() * 6)}`;
        } else {
          art.classList.toggle('signal-remixed');
          output.textContent = art.classList.contains('signal-remixed')
            ? 'SIGNAL REMIXED. THE INTERNET HAS ENTERED THE CHAT.'
            : 'ORIGINAL SIGNAL RESTORED.';
        }
      }
    }
  }, { signal });

  root.addEventListener('focusin', (ev) => {
    if (ev.target.closest('.exhibition-poster') && !sprayStage?.cleared) {
      sprayStage?.revealAll();
    }
  }, { signal });

  window.addEventListener('popstate', () => navigate(current(), false), { signal });

  draw();
  initWall();
  renderDetail(current());

  signal?.addEventListener('abort', () => sprayStage?.destroy(), { once: true });
}

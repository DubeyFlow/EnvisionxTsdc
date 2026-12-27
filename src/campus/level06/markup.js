import {escapeHTML as e} from '../../festival/EventData.js';
import {starts} from './navigation.js';
import {statusText} from './activity.js';

export const campusMarkup = data => `<section class="level-campus" aria-labelledby="level-title">
  <header class="map-title">
    <div><p class="overline">ENVISION <span>●</span> LIVE TRANSMISSION / OLD BUILDING</p><h1 id="level-title">LIVE CAMPUS<span>.</span></h1></div>
    <div class="map-entry"><div class="floor-number" aria-label="Level 06"><small>LEVEL</small>06</div>
      <a href="/world/" class="campus-city" data-campus-city>3D World ↗</a></div>
  </header>
  <div class="activity-console">
    <div class="views mode-switch" role="group" aria-label="Schedule mode">
      <button type="button" data-mode="official" aria-pressed="true">Live mode</button>
      <button type="button" data-mode="prototype" aria-pressed="false">Preview mode</button>
    </div>
    <div class="activity-clock"><span data-clock-mode>INDIA STANDARD TIME</span><output data-campus-clock></output></div>
    <p data-mode-note></p>
  </div>
  <div class="preview-controls" data-preview hidden>
    <label>Festival day <select data-day>${data.days.map(d=>`<option value="${e(d.id)}">${e(d.label)}</option>`).join('')}</select></label>
    <label class="preview-slider">Preview time <input data-time type="range" min="540" max="840" step="1"></label>
    <button type="button" data-play aria-pressed="false">Play preview</button>
    <label>Speed <select data-speed><option value="1">1×</option><option value="3">3×</option><option value="6">6×</option></select></label>
  </div>
  <section class="review-grid" aria-label="Sixth-floor campus explorer">
    <div class="drawing">
      <div class="drawing-head">
        <span class="overline">LEVEL 06 / FLOOR MODEL</span>
        <div class="views" role="group" aria-label="Drawing view">
          <button type="button" data-view="model" aria-pressed="true">3D cutaway</button>
          <button type="button" data-view="plan" aria-pressed="false">Top-down plan</button>
        </div>
      </div>
      <div class="transmission-bar"><span><i></i> FLOOR FEED / 06</span><span data-selection-label>Overview</span></div>
      <div class="level-stage" data-model hidden></div>
      <div class="level-stage plan-stage" data-plan></div>
      <p class="status" data-message role="status" hidden></p>
      <div class="drawing-foot">
        <div class="camera-tools" aria-label="Camera controls">
          <button data-camera="out" aria-label="Zoom out">−</button>
          <button data-camera="in" aria-label="Zoom in">+</button>
          <button data-camera="rotate">Rotate view</button>
          <button data-camera="reset">Full floor</button>
        </div>
        <label class="quality-control">Graphics <select data-quality><option value="auto">Adaptive</option><option value="low">Low</option><option value="high">High</option></select></label>
      </div>
      <details class="map-key"><summary>Map legend</summary>
        <ul class="legend">${Object.entries(statusText).filter(([state])=>state!=='pending').map(([state,label])=>
          `<li><i data-state="${state}"></i>${e(label)}</li>`).join('')}</ul>
      </details>
    </div>
    <aside class="map-notes" aria-labelledby="map-notes-title">
      <p class="overline" id="level-finder">RECEIVER / LEVEL 06</p>
      <h2 id="map-notes-title">FIND YOUR<br> ROOM.</h2>
      <form class="campus-search" data-search>
        <label for="level-query">Search events, categories or rooms</label>
        <div><input id="level-query" type="search" autocomplete="off" placeholder="BGMI, 602, lift"><button>Find</button></div>
      </form>
      <p data-result-status role="status" class="result-status"></p>
      <div class="campus-results" data-results></div>
      <section class="room-sheet" data-room-info hidden aria-label="Selected room or event"></section>
      <div class="wayfinding" data-wayfinding hidden>
        <label for="level-origin">Route from a known starting point</label>
        <select id="level-origin" data-origin><option value="">Choose a starting point</option>
          ${Object.entries(starts).map(([id,start])=>`<option value="${id}">${e(start.label)}</option>`).join('')}
        </select>
        <p data-route-info role="status"></p><button type="button" data-clear-route hidden>Clear route</button>
      </div>
      <p class="notes-end">Room numbers 601–614 are provisional. Interiors are illustrative. Student activity is simulated from the schedule.</p>
    </aside>
  </section>
  <details class="campus-reference">
    <summary>About the plan and the Examination Hall</summary>
    <p>Level 06 was reconstructed from the photographed location plan. The hall’s printed size is 81 ft 6 in × 32 ft. Route distances and the remaining dimensions are approximate.</p>
  </details>
  <details class="official-venues">
    <summary>Official event and venue directory</summary><div class="event-map-directory" data-official-directory></div>
  </details>
</section>`;

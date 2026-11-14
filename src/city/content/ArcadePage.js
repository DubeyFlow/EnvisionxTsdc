import { esc } from './Html.js';

// Only complete, existing game modules are exposed as playable.
export const GAMES = Object.freeze([
  { id: 'reflex', title: 'Reflex Riot', description: 'A 30-second test of attention. Hit the lit tiles and build a chain.', controls: 'Pointer / touch / 1–9', export: 'mountReflex', load: () => import('../../punk/games/reflex.js') },
  { id: 'keyboard', title: 'Keyboard Chaos', description: 'Four lanes. Falling notes. Catch the rhythm without a backing track.', controls: 'D F J K / touch lanes', export: 'mountKeyboard', load: () => import('../../punk/games/keyboard.js') },
  { id: 'campusRun', title: 'Campus Run', description: 'A fictional corridor runner. Collect signals and avoid the barriers.', controls: '← → / A D / swipe', export: 'mountCampusRun', load: () => import('../../punk/games/campusRun.js') },
]);
export function mountArcade(root, { signal }) {
  let destroy, request = 0;
  root.innerHTML = `<div class="section-banner" data-reveal><p class="eyebrow">07 / THE PLAY SHED</p><p class="store-lede">A short break.<br>A new best.</p><p>Original browser mini-games. No account, no entry fee, no effect on your city progress.</p></div><div class="arcade-shelf">${GAMES.map((g, i) => `<article class="game-cartridge" data-reveal><span class="cartridge-number">0${i + 1}</span><h2>${esc(g.title)}</h2><p>${esc(g.description)}</p><p class="source-line">${esc(g.controls)}</p><button data-open-game="${g.id}" class="primary">Open ${esc(g.title)} ↗</button></article>`).join('')}</div><section data-game-player hidden><button data-close-game>← Back to the arcade</button><h2 data-game-title tabindex="-1"></h2><div id="arcade-mount" class="game-booth"></div></section><p class="source-line">Only the games listed here are playable. Personal bests stay in this browser; no online leaderboard is implied.</p>`;
  const shelf = root.querySelector('.arcade-shelf'), player = root.querySelector('[data-game-player]'), mount = root.querySelector('#arcade-mount');
  const stop = () => { request++; destroy?.(); destroy = null; mount.innerHTML = ''; };
  root.addEventListener('click', async event => {
    const open = event.target.closest('[data-open-game]');
    if (event.target.closest('[data-close-game]')) { stop(); shelf.hidden = false; player.hidden = true; shelf.querySelector('button')?.focus(); return; }
    if (!open) return;
    const game = GAMES.find(g => g.id === open.dataset.openGame); if (!game) return;
    stop(); const token = request; shelf.hidden = true; player.hidden = false;
    root.querySelector('[data-game-title]').textContent = game.title; root.querySelector('[data-game-title]').focus({ preventScroll: true }); mount.innerHTML = '<p role="status">Opening game…</p>';
    try {
      const module = await game.load(); if (signal.aborted || token !== request) return;
      const instance = module[game.export](mount); destroy = () => instance?.destroy();
    } catch { if (!signal.aborted && token === request) mount.innerHTML = '<p role="status">This game could not load. Return to the arcade and try again.</p>'; }
  }, { signal });
  signal.addEventListener('abort', stop, { once: true });
}

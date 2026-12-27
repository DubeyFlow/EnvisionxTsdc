import {SprayController} from './SprayController.js';
import {GraffitiTexture} from './GraffitiTexture.js';
import {SprayParticles} from './SprayParticles.js';
import {SpraySound} from './SpraySound.js';
import {PaintPalette} from './PaintPalette.js';
import {matchMedia} from './config.js';

/**
 * Main spray controller for the Events page redesign
 * Handles the spray-to-reveal wall interaction and exhibition experience
 */
export class SprayEvents {
  constructor(canvasElement, containerElement, eventData, options = {}) {
    this.canvasElement = canvasElement;
    this.containerElement = containerElement;
    this.eventData = eventData;
    this.options = Object.assign({
      onReveal: () => {},
      onSelect: () => {},
      onReset: () => {},
      onSize: (size) => {},
      onSound: (sound) => {}
    }, options);

    this.active = false;
    this.sprayActive = false;
    this.capture = null;
    this.wall = null;
    this.graffiti = null;
    this.controller = null;
    this.particles = null;
    this.sound = null;
    this.palette = null;
    this.revealed = false;
    this.revealCount = 0;
    this.totalToReveal = 1; // Default - will be updated after wall loads

    this.init();
  }

  async init() {
    // Load the wall texture
    this.wall = await this.loadWallTexture();

    // Create graffiti texture
    this.graffiti = new GraffitiTexture(this.wall, window.innerWidth < 768);

    // Create spray controller
    this.controller = new SprayController(
      this.canvasElement,
      this.wall,
      this.graffiti,
      {
        signal: this.getSignal(),
        onMark: this.onMark.bind(this),
        onSize: this.onSize.bind(this),
        onStop: this.onStop.bind(this)
      }
    );

    // Create particles
    this.particles = new SprayParticles(
      this.wall,
      window.innerWidth < 768
    );

    // Create sound
    this.sound = new SpraySound();

    // Setup event listeners
    this.setupEventListeners();

    // Load event data
    await this.loadEventData();

    // Initial setup
    this.updateRevealProgress();
  }

  getSignal() {
    return new AbortSignal();
  }

  async loadWallTexture() {
    // Load wall texture from existing assets
    return this.wall || this.createWallTexture();
  }

  createWallTexture() {
    // Create a simple wall texture if none exists
    const canvas = document.createElement('canvas');
    canvas.width = 2048;
    canvas.height = 1536;
    const ctx = canvas.getContext('2d');

    // Simple wall texture - blue concrete with scratches
    ctx.fillStyle = '#071D45';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Add some texture lines
    ctx.strokeStyle = 'rgba(255,255,255,.15)';
    for (let i = 0; i < 15; i++) {
      const x1 = Math.random() * canvas.width;
      const y1 = Math.random() * canvas.height;
      const x2 = x1 + (Math.random() - 0.5) * 100;
      const y2 = y1 + (Math.random() - 0.5) * 100;

      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }

    // Add spray paint marks
    ctx.fillStyle = 'rgba(8,102,245,.1)';
    for (let i = 0; i < 20; i++) {
      const x = Math.random() * canvas.width;
      const y = Math.random() * canvas.height;
      const size = 5 + Math.random() * 15;
      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fill();
    }

    return canvas;
  }

  async loadEventData() {
    // Load event data from JSON
    try {
      const response = await fetch('/data/festival-events.json');
      const data = await response.json();

      // Find all events that should be revealed on the wall
      this.totalToReveal = data.events.filter(event =>
        event.art &&
        ['ludo', 'signals', 'orbit', 'dossier', 'remix', 'debug', 'blueprint', 'ink', 'tactical', 'inkspiration', 'stage', 'pitch', 'versus', 'squad'].includes(event.art)
      ).length;

      this.updateRevealProgress();
    } catch (error) {
      console.warn('Could not load event data', error);
      this.totalToReveal = 1;
      this.updateRevealProgress();
    }
  }

  setupEventListeners() {
    // Pointer events for spray
    this.canvasElement.addEventListener('pointerdown', (event) => {
      if (event.button !== 0) return;
      if (this.active && this.controller) {
        event.preventDefault();
        this.capture = event.pointerId;
        this.canvasElement.setPointerCapture?.(event.pointerId);
        this.controller.aimAt(event);
        this.controller.stamp();
      }
    });

    this.canvasElement.addEventListener('pointermove', (event) => {
      if (this.active && this.controller && this.capture === event.pointerId) {
        if (event.pointerType === 'touch' && this.capture === null) return;
        this.controller.aimAt(event);
        if (this.capture !== null) this.controller.stamp();
      }
    });

    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(type => {
      this.canvasElement.addEventListener(type, (event) => {
        if (event.pointerId === this.capture) {
          this.controller.stop();
          this.capture = null;
        }
      }, {once: true});
    });

    this.canvasElement.addEventListener('pointerleave', () => {
      if (this.capture === null) this.wall.classList.remove('on-wall');
    });

    // Size control
    this.canvasElement.addEventListener('wheel', (event) => {
      if (!this.active || event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      const newSize = Math.max(0.075, Math.min(0.57, this.controller.settings.size + Math.sign(event.deltaY) * 0.035));
      this.controller.settings.size = newSize;
      this.onSize?.(newSize);
    }, {passive: false});

    // Window blur and visibility
    window.addEventListener('blur', () => this.stopSpray(), {once: true});
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.stopSpray();
    });
  }

  async onMark() {
    this.revealed = true;
    this.revealCount++;
    this.options.onReveal();
    this.updateRevealProgress();

    // Play sound
    this.sound.play();
  }

  onSize(size) {
    this.controller.settings.size = size;
  }

  onStop() {
    this.active = false;
    this.sprayActive = false;
    this.capture = null;
    this.wall.classList.remove('on-wall');
  }

  stopSpray() {
    if (this.controller) {
      this.controller.stop();
      this.capture = null;
    }
    this.wall.classList.remove('on-wall');
  }

  updateRevealProgress() {
    const percent = this.revealCount / Math.max(1, this.totalToReveal);
    this.controller.settings.size = 0.23 + (percent * 0.34); // Adjust size based on progress
    this.onSize(this.controller.settings.size);

    this.spray-progress.classList.toggle('visible', percent > 0);
    this.spray-fill.style.width = `${Math.min(100, Math.round(percent * 100))}%`;

    if (percent >= 1) {
      this.revealComplete();
    }
  }

  revealComplete() {
    this.revealed = true;
    this.wall.classList.add('revealed');
    this.options.onReveal();

    // Animate to exhibition
    this.revealToExhibition();
  }

  revealToExhibition() {
    // Transform the wall into exhibition space
    this.containerElement.classList.add('spray-exhibition');

    // Create poster grid
    const grid = document.createElement('div');
    grid.className = 'exhibition-grid';

    // Add posters based on events
    const posters = this.createPosters();
    grid.appendChild(posters);

    this.containerElement.appendChild(grid);

    // Animate reveal
    setTimeout(() => {
      this.containerElement.classList.add('visible');
    }, 300);

    // Update controls
    this.spray-controls.classList.add('visible');
  }

  createPosters() {
    const events = this.eventData.events;
    const grid = document.createElement('div');

    // Sort events by art type and create poster elements
    const sortedEvents = [...events].sort((a, b) => {
      const order = {
        'ludo': 0, 'signals': 1, 'orbit': 2, 'dossier': 3, 'remix': 4,
        'debug': 4, 'blueprint': 5, 'ink': 6, 'tactical': 7, 'inkspiration': 8,
        'stage': 9, 'pitch': 9, 'versus': 9, 'squad': 9, 'illusion': 10,
        'inkspiration': 11, 'blueprint': 5, 'art-signals': 12
      };
      return (order[a.art] || 99) - (order[b.art] || 99);
    });

    sortedEvents.forEach((event, index) => {
      const poster = document.createElement('a');
      poster.className = `spray-poster art-${event.art} event-poster` + (index % 2 === 0 ? ' poster-b' : '');
      poster.href = `/events/?event=${event.id}`;
      poster.dataset.event = event.id;

      poster.innerHTML = `
        <div class="spray-poster-face">
          <div class="poster-meta">
            <span class="poster-eyebrow">${this.getCategoryLabel(event)}</span>
            <span class="poster-number">${(index + 1).toString().padStart(2, '0')} / ENV</span>
          </div>
          <div class="poster-symbol" aria-hidden="true">${this.createPosterSymbol(event.art)}</span>
          <strong class="poster-title">${this.escapeHTML(event.title)}</strong>
          <span class="poster-day">${(event.days || []).map(d => this.getDayLabel(d)).join(' / ')}</span>
        </div>
        <div class="spray-poster-content">
          <div class="poster-eyebrow">${this.getCategoryLabel(event)}</div>
          <div class="poster-title">${this.escapeHTML(event.title)}</div>
          <div class="poster-day">${(event.days || []).map(d => this.getDayLabel(d)).join(' / ')}</div>
          <div class="poster-foot">
            <span>EXPLORE THE EVENT</span>
            <span aria-hidden="true">↗</span>
          </div>
        </div>
      `;

      // Add click handler
      poster.addEventListener('click', (e) => {
        e.preventDefault();
        this.options.onSelect(event);
      });

      grid.appendChild(poster);
    });

    return grid;
  }

  getCategoryLabel(event) {
    const labels = {
      'ludo': 'FUN AND PHYSICAL',
      'signals': 'TREASURE HUNT',
      'orbit': 'GAMING',
      'dossier': 'BUSINESS AND DEBATE',
      'remix': 'CREATIVE CODING',
      'debug': 'TECHNICAL',
      'blueprint': 'UI/UX DESIGN',
      'ink': 'ART AND DESIGN',
      'tactical': 'ESPORTS',
      'inkspiration': 'ART DESIGN',
      'stage': 'ENTERTAINMENT',
      'pitch': 'ENTERTAINMENT',
      'versus': 'ESPORTS',
      'squad': 'ESPORTS',
      'illusion': 'ADVENTURE PUZZLE'
    };
    return labels[event.art] || 'PROGRAMME';
  }

  getDayLabel(dayId) {
    const days = {
      'day-1': 'DAY 1',
      'day-2': 'DAY 2',
      'day-1-2': 'DAY 1-2',
      'day-2-1': 'DAY 2-1'
    };
    return days[dayId] || 'DAY TBA';
  }

  escapeHTML(value) {
    const div = document.createElement('div');
    div.textContent = value;
    return div.innerHTML;
  }

  createPosterSymbol(kind) {
    // Simple symbols based on art type
    const symbols = {
      'ludo': '🎲',
      'signals': '🔍',
      'orbit': '🚀',
      'dossier': '📄',
      'remix': '✨',
      'debug': '🐞',
      'blueprint': '📐',
      'ink': '🖋️',
      'tactical': '🎯',
      'inkspiration': '🎨',
      'stage': '🎭',
      'pitch': '⚽',
      'versus': '🥊',
      'squad': '👥',
      'illusion': '🎭'
    };
    return symbols[kind] || '🎭';
  }

  getSignal(event) {
    const signals = {
      'ludo': 'ludo',
      'signals': 'signals',
      'orbit': 'orbit',
      'dossier': 'dossier',
      'remix': 'remix',
      'debug': 'debug',
      'blueprint': 'blueprint',
      'ink': 'ink',
      'tactical': 'tactical',
      'inkspiration': 'inkspiration',
      'stage': 'stage',
      'pitch': 'pitch',
      'versus': 'versus',
      'squad': 'squad',
      'illusion': 'illusion'
    };
    return signals[event.art] || 'tactical';
  }

  // Public methods
  enable() {
    this.active = true;
    this.wall.classList.add('on-wall');
  }

  disable() {
    this.active = false;
    this.wall.classList.remove('on-wall');
  }

  reset() {
    this.revealed = false;
    this.revealCount = 0;
    this.wall.classList.remove('revealed');
    this.containerElement.classList.remove('spray-exhibition', 'visible');
    this.spray-controls.classList.remove('visible');

    // Reset the wall texture
    this.wall.classList.remove('revealed');
    this.graffiti.clear();

    this.updateRevealProgress();
    this.options.onReset();
  }
}

/**
 * Factory function to create a SprayEvents instance
 * @param {HTMLElement} canvasElement - The canvas element for spray interaction
 * @param {HTMLElement} containerElement - The container for the exhibition
 * @param {Object} eventData - The event data from festival-events.json
 * @returns {SprayEvents}
 */
export function createSprayEvents(canvasElement, containerElement, eventData) {
  return new SprayEvents(canvasElement, containerElement, eventData);
}
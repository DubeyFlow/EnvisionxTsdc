import { MapTransform } from './MapTransform.js';
import { reducedMotion } from '../../city/MotionPreference.js';

export class MapViewport {
  constructor(element, stage, { signal, onChange = () => {}, reduced = reducedMotion() } = {}) {
    this.element = element; this.stage = stage; this.onChange = onChange; this.reduced = reduced;
    this.abort = new AbortController(); this.pointers = new Map(); this.captures = new Map(); this.raf = 0; this.disposed = false;
    const rect = element.getBoundingClientRect(); this.model = new MapTransform(rect.width || 800, rect.height || 520); this.target = { ...this.model.pose };
    const ownSignal = this.abort.signal, options = { signal: ownSignal };
    this.parentSignal = signal; this.onAbort = () => this.dispose(); signal?.addEventListener('abort', this.onAbort, { once: true });
    this.motionMedia=matchMedia('(prefers-reduced-motion: reduce)');this.onMotion=()=>{this.reduced=reducedMotion();if(this.reduced){const target={...this.target};this.stopAnimation();this.model.pose=target;this.target={...target};this.render();}};this.motionMedia.addEventListener?.('change',this.onMotion);
    const point = event => { const r = element.getBoundingClientRect(); return { x: event.clientX - r.left, y: event.clientY - r.top }; };
    const begin = () => {
      this.stopAnimation(); const points = [...this.pointers.values()];
      this.gesture = { pose: { ...this.model.pose }, points, distance: points.length > 1 ? Math.max(1, Math.hypot(points[1].x - points[0].x, points[1].y - points[0].y)) : 0 };
    };
    element.addEventListener('pointerdown', event => {
      if (event.button !== undefined && event.button !== 0) return;
      if (!this.pointers.size) this.suppressClick = false;
      this.pointers.set(event.pointerId, point(event));
      // Keep a tapped hotspot as the click target; capture only the background
      // on the viewport. Both targets still bubble drag/pinch events here.
      const owner = event.target.closest('[data-campus-room]') || element;
      this.captures.set(event.pointerId, owner);
      try { owner.setPointerCapture?.(event.pointerId); } catch { /* interrupted native gesture */ }
      begin(); element.classList.add('is-panning');
    }, options);
    element.addEventListener('pointermove', event => {
      if (!this.pointers.has(event.pointerId)) return;
      this.pointers.set(event.pointerId, point(event)); const points = [...this.pointers.values()], initial = this.gesture;
      if (points.length >= 2 && initial.points.length >= 2) {
        const mid = p => ({ x: (p[0].x + p[1].x) / 2, y: (p[0].y + p[1].y) / 2 });
        const anchor = this.model.imagePoint(mid(initial.points), initial.pose), center = mid(points);
        const ratio = Math.hypot(points[1].x - points[0].x, points[1].y - points[0].y) / initial.distance;
        const scale = Math.max(this.model.fitScale * .7, Math.min(this.model.fitScale * 12, initial.pose.scale * ratio));
        this.commit({ scale, x: center.x - anchor.x * scale, y: center.y - anchor.y * scale }, false); this.suppressClick = true;
      } else if (points.length === 1 && initial.points.length === 1) {
        const dx = points[0].x - initial.points[0].x, dy = points[0].y - initial.points[0].y;
        if (Math.hypot(dx, dy) > 5) this.suppressClick = true;
        this.commit({ ...initial.pose, x: initial.pose.x + dx, y: initial.pose.y + dy }, false);
      }
    }, options);
    const release = event => {
      this.pointers.delete(event.pointerId);
      if (this.pointers.size) begin(); else { this.gesture = null; element.classList.remove('is-panning'); }
      const owner = this.captures.get(event.pointerId); this.captures.delete(event.pointerId);
      try { if (owner?.hasPointerCapture?.(event.pointerId)) owner.releasePointerCapture(event.pointerId); } catch { /* capture already released */ }
    };
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) element.addEventListener(type, release, options);
    element.addEventListener('click', event => { if (this.suppressClick) { event.preventDefault(); event.stopImmediatePropagation(); this.suppressClick = false; } }, { ...options, capture: true });
    element.addEventListener('wheel', event => {
      event.preventDefault(); const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? this.model.height : 1);
      this.commit(this.model.zoom(Math.exp(-Math.max(-300, Math.min(300, delta)) * .002), point(event), this.target));
    }, { ...options, passive: false });
    element.addEventListener('dblclick', event => { if (!event.target.closest('[data-campus-room]')) { event.preventDefault(); this.zoom(1.8, point(event)); } }, options);
    element.addEventListener('keydown', event => {
      if (event.target !== element) return;
      if (['+', '=', '-', '0', 'Home', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) event.preventDefault();
      if (['+', '='].includes(event.key)) this.zoom(1.35);
      if (event.key === '-') this.zoom(1 / 1.35);
      if (['0', 'Home'].includes(event.key)) this.fit();
      const pan = { ArrowLeft: [60, 0], ArrowRight: [-60, 0], ArrowUp: [0, 60], ArrowDown: [0, -60] }[event.key];
      if (pan) this.commit({ ...this.target, x: this.target.x + pan[0], y: this.target.y + pan[1] });
    }, options);
    this.observer = new ResizeObserver(() => {
      const r = element.getBoundingClientRect(); if (!r.width || !r.height || this.disposed) return;
      this.stopAnimation(); this.model.resize(r.width, r.height); this.target = { ...this.model.pose }; this.render();
    }); this.observer.observe(element); this.render();
    if (signal?.aborted) this.dispose();
  }
  render() {
    const p = this.model.pose; this.stage.style.transform = `translate(${p.x}px, ${p.y}px) scale(${p.scale})`;
    this.onChange({ ...p, zoom: p.scale / this.model.fitScale });
  }
  stopAnimation() { if (this.raf) cancelAnimationFrame(this.raf); this.raf = 0; this.target = { ...this.model.pose }; }
  commit(pose, smooth = true) {
    if (this.disposed) return; this.target = this.model.constrain(pose);
    if (!smooth || this.reduced) { const next = this.target; this.stopAnimation(); this.model.pose = { ...next }; this.target = { ...next }; this.render(); return; }
    if (!this.raf) { this.last = performance.now(); this.raf = requestAnimationFrame(time => this.step(time)); }
  }
  step(time) {
    this.raf = 0; if (this.disposed) return;
    const dt = Math.min(.08, Math.max(.001, (time - this.last) / 1000)); this.last = time;
    const t = 1 - Math.exp(-20 * dt), p = this.model.pose, q = this.target;
    this.model.pose = { x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t, scale: p.scale + (q.scale - p.scale) * t };
    const done = Math.abs(this.model.pose.x - q.x) + Math.abs(this.model.pose.y - q.y) < .03 && Math.abs(this.model.pose.scale - q.scale) < .00001;
    if (done) this.model.pose = { ...q }; this.render();
    if (!done) this.raf = requestAnimationFrame(next => this.step(next));
  }
  releasePointers() { this.pointers.clear(); this.gesture = null; this.element.classList.remove('is-panning'); const captured = [...this.captures]; this.captures.clear(); for (const [id, owner] of captured) { try { if (owner.hasPointerCapture?.(id)) owner.releasePointerCapture(id); } catch { /* native capture ended */ } } }
  setImage(width, height) { this.stopAnimation(); this.releasePointers(); this.model.imageWidth = width; this.model.imageHeight = height; this.model.fit(); this.target = { ...this.model.pose }; this.render(); }
  fit() { const pose = { scale: this.model.fitScale, x: (this.model.width - this.model.imageWidth * this.model.fitScale) / 2, y: (this.model.height - this.model.imageHeight * this.model.fitScale) / 2 }; this.commit(pose); }
  zoom(factor, point) { this.commit(this.model.zoom(factor, point, this.target)); }
  focus(bounds) { this.commit(this.model.focus(bounds)); }
  dispose() { if (this.disposed) return; this.disposed = true; this.stopAnimation(); this.abort.abort(); this.observer.disconnect(); this.releasePointers();this.motionMedia.removeEventListener?.('change',this.onMotion); this.parentSignal?.removeEventListener('abort', this.onAbort); }
}

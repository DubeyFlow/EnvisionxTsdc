// One scheduled callback at a time, even across repeated start/stop or store visits.
export class FrameLoop {
  constructor(frame, { request = fn => requestAnimationFrame(fn), cancel = id => cancelAnimationFrame(id) } = {}) {
    this.frame = frame; this.request = request; this.cancel = cancel; this.running = false; this.disposed = false; this.pending = 0;
  }
  start() { if (this.running || this.disposed) return; this.running = true; this.schedule(); }
  schedule() { this.pending = this.request(time => { this.pending = 0; if (!this.running || this.disposed) return; try { this.frame(time); } catch (error) { this.stop(); throw error; } if (this.running && !this.disposed) this.schedule(); }); }
  stop() { this.running = false; if (this.pending) this.cancel(this.pending); this.pending = 0; }
  dispose() { this.stop(); this.disposed = true; }
}

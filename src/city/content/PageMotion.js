import { loadGSAP } from '../AnimationEngine.js';
import { reducedMotion } from '../MotionPreference.js';
// One optional, shared import. Content never depends on animation loading.
export async function reveal(root, signal) {
  if (signal.aborted || reducedMotion()) return;
  const gsap = await loadGSAP(); if (!gsap || signal.aborted || !root.isConnected||reducedMotion()) return;
  const context = gsap.context(() => gsap.from([...root.querySelectorAll('[data-reveal]')].slice(0, 8), { y: 12, duration: .36, stagger: .035, ease: 'power2.out', clearProps: 'all' }), root);
  const media=matchMedia('(prefers-reduced-motion: reduce)'),stop=()=>{if(reducedMotion())context.revert();};media.addEventListener?.('change',stop);
  signal.addEventListener('abort', () => {context.revert();media.removeEventListener?.('change',stop);}, { once: true });
}

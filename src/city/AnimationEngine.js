let pending;
// Optional and shared by intro and store pages. No animation dependency blocks access.
export function loadGSAP() {
  if (globalThis.gsap) return Promise.resolve(globalThis.gsap);
  if (!pending) pending = import('https://cdn.jsdelivr.net/npm/gsap@3.12.5/+esm').then(m => m.gsap || m.default).catch(() => null);
  return pending;
}

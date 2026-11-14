export function reducedMotion(){
  return globalThis.document?.documentElement.dataset.motion==='reduce'||!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

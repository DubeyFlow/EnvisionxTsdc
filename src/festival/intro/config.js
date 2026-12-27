export const ESCAPE = Object.freeze({
  duration:10.8, loadingTimeout:12000, sessionKey:'envision.great-escape.v1',
  character:'/assets/models/intro/rosie-optimized.glb',
  characterSource:'/assets/intro%20models/rosie_rigged_cartoon_girl_character.glb',
  can:'/assets/intro%20models/spray-paint-can-6e5292.glb',
  logo:'/logo.png',
  cues:{paintEnd:3.1,alert:3.15,run:4.5,turn:6.5,wall:8,dive:9.7,handoff:10.8}
});
export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
export const smooth=(a,b,t)=>{const x=clamp((t-a)/(b-a));return x*x*(3-2*x);};
// Retiming only: CameraDirector's original spatial paths remain byte-for-byte intact.
export function cameraTime(t){if(t<4.5)return t;if(t<6.5)return 4.5+(t-4.5)*2.5/2;if(t<8)return 7+(t-6.5)*1.45/1.5;if(t<9.7)return 8.45+(t-8)*.65/1.7;return 9.1+(t-9.7)*1.7/1.1;}

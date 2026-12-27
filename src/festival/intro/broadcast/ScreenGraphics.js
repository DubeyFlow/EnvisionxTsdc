import * as THREE from 'three';
import {canvasTexture} from './Surfaces.js';
import {AUTHORITY, Feed} from './BroadcastProgram.js';
import {blue} from '../../../../signalverse/Palette.js';

export function createBroadcastAtlas(low = false) {
  const scale = low ? .75 : 1;
  return canvasTexture(2048 * scale, 1536 * scale, ctx => {
    ctx.scale(scale, scale);
    const plates = [
      [], [], ['NO', 'SIGNAL'], ['BUFFERING'], ['SEARCHING FOR', 'FREQUENCY'], [],
      ['SIGNAL', 'FOUND.'], AUTHORITY[0], ['UNAUTHORIZED', 'TRANSMISSION', 'DETECTED.'],
      ['SYSTEM', 'HIJACKED.'], [], ['ENVISION'], AUTHORITY[1], AUTHORITY[2],
      ['SIGNAL', 'LOST.'], ['ACCESS', 'RESTRICTED.'],
    ];
    for (const [i, lines] of plates.entries()) {
      ctx.save();
      ctx.translate(i % 4 * 512, Math.floor(i / 4) * 384);
      const alarm = i === Feed.UNAUTHORIZED;
      const hijack = i === Feed.HIJACKED;
      const authority = i === Feed.RESTRICTED || [12,13,15].includes(i);
      const bg = alarm ? '#123DAD' : hijack ? '#0a2060' : authority ? '#091b3d' : '#061229';
      const accent = alarm || hijack || i === Feed.ENVISION ? blue.cyan : blue.logoIce;
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 512, 384);
      if (!lines.length) {
        ctx.restore();
        continue;
      }
      ctx.strokeStyle = accent + '82';
      ctx.lineWidth = 2;
      ctx.strokeRect(31, 29, 450, 326);
      ctx.fillStyle=accent+'25';
      for(let y=45;y<351;y+=7)for(let x=316;x<480;x+=7) {
        const radius=.41+(x-316)/130+(y%9)*.033;
        ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);ctx.fill();
      }
      ctx.fillStyle = accent;
      for (const [x, y] of [[31, 29], [476, 29], [31, 350], [476, 350]]) ctx.fillRect(x, y, 6, 6);
      ctx.font = '700 16px monospace';
      ctx.fillText(authority ? 'CONTROL SERVICE   /   CH 06'
        : alarm ? 'INTRUSION ALERT  /  CH 06'
        : hijack ? 'PIRATE RELAY  /  LIVE'
        : 'RELAY B   /   CHANNEL 06', 51, 65);
      ctx.fillStyle = i === Feed.FOUND ? '#e1f4ff' : blue.ice;
      const height = lines.length === 3 ? 57 : i === Feed.ENVISION ? 96 : 88;
      ctx.font = `${height}px EnvisionDisplay, Impact, 'Arial Narrow', sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const lineHeight = height * 1.01;
      for (const [line, label] of lines.entries()) {
        const y=193+(line-(lines.length-1)/2)*lineHeight;
        if(alarm||hijack||i===Feed.FOUND){
          ctx.fillStyle=blue.mark;
          ctx.fillText(label,259,y+3,414);
        }
        ctx.fillStyle=blue.ice;
        ctx.fillText(label,256,y,414);
      }
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = accent;
      ctx.fillRect(49, 293, 414, 2);
      ctx.font = '700 14px monospace';
      const footer = authority ? 'RESTRICTED TRANSMISSION' : alarm ? 'CARRIER BREACH' : hijack
        ? 'CONTROL SERVICE OFFLINE' : i === Feed.ENVISION ? 'THE ILLEGAL BROADCAST' : '';
      ctx.fillText(footer, 50, 328);
      if (alarm || hijack) {
        for (let j = 0; j < 13; j++) ctx.fillRect(348 + j * 8, 317, 2 + j % 3, 14);
      }
      ctx.restore();
    }
  });
}

export function crtMaterial(atlas, seed) {
  return new THREE.ShaderMaterial({
    fog: true,
    uniforms: {
      ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
      atlas: {value: atlas}, clock: {value: 0}, age: {value: 0}, power: {value: 0},
      feed: {value: 0}, card: {value: 0}, seed: {value: seed},
      pressure: {value: 0}, crossing: {value: 0}, quiet: {value:0},
    },
    vertexShader: `
      varying vec2 screen;
      varying vec3 eye;
      varying vec3 facing;
      #include <fog_pars_vertex>
      void main() {
        screen = uv;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.);
        eye = -mvPosition.xyz;
        facing = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      uniform sampler2D atlas;
      uniform float clock, age, power, feed, card, seed, pressure, crossing, quiet;
      varying vec2 screen;
      varying vec3 eye;
      varying vec3 facing;
      #include <fog_pars_fragment>

      float noise(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      vec3 printCard(vec2 uv, float cell) {
        vec2 origin = vec2(mod(cell, 4.), 3. - floor(cell / 4.));
        return texture2D(atlas, (origin + clamp(uv, .007, .993)) / 4.).rgb;
      }
      vec3 bars(vec2 uv) {
        float stripe = mod(floor(clamp(uv.x, 0., .999) * 7.) + step(uv.y, .26) * 3., 7.);
        if (stripe < 1.) return vec3(.59, .77, .94);
        if (stripe < 2.) return vec3(.26, .60, .95);
        if (stripe < 3.) return vec3(.04, .32, .82);
        if (stripe < 4.) return vec3(.02, .15, .50);
        if (stripe < 5.) return vec3(.08, .25, .66);
        if (stripe < 6.) return vec3(.10, .61, .90);
        return vec3(.05, .10, .27);
      }
      void main() {
        float glass = pow(1. - abs(dot(normalize(facing), normalize(eye))), 2.5);
        float reflection = exp(-pow((screen.y - screen.x * .38 - .49) * 7.5, 2.));
        vec3 result = vec3(.010, .016, .028) * (glass * .66 + reflection * .22);
        if (power > .0001) {
          vec2 p = screen - .5;
          float local = clock + seed * 2.3;
          float roll = fract(local * .12);
          float sync = exp(-abs(screen.y - roll) * 41.);
          float hit = exp(-age * 5.) * step(8.5, feed) * step(feed, 9.5) * (1.-quiet);
          float error = (feed == 5. ? .022 : .005) + hit * .04;
          vec2 uv = .5 + p * (1. + .10 * dot(p, p));
          float wave = 0.;
          if (pressure > .0001) {
            float travel = length(vec2(p.x * 1.29, p.y + .065));
            wave = sin(travel * 63.0 - age * 11.0) * exp(-travel * 3.1);
            uv += vec2(p.x * 1.11, p.y + .065) * wave * pressure * .255;
          }
          uv.x += sin(uv.y * 110. + local * 2.2) * sync * error;
          float tick = local * 18.;
          vec2 grainCell = floor(uv * vec2(340., 204.));
          float grain = mix(noise(grainCell + floor(tick) * 8.13), noise(grainCell + (floor(tick) + 1.) * 8.13), smoothstep(0., 1., fract(tick)));
          float scanWidth = fwidth(uv.y * 192.);
          float scan = 1. - (.055 * (1. - smoothstep(.29, .72, scanWidth))) * (1. + sin(uv.y * 1206.37));
          vec3 image;
          if (feed < 1.5) {
            image = vec3(.092, .153, .246) * (.47 + grain * 1.3 + sync * .41);
          } else if (feed == 5.) {
            image = bars(uv) * (.73 + .23 * sin(screen.y * 5. + local * .71));
          } else if (feed == 10.) {
            vec2 radial = (uv - .5) * vec2(1.34, 1.);
            float radius = length(radial);
            float angle = atan(radial.y, radial.x);
            float mouth = .235 + .15 * crossing + .048 * smoothstep(0., 1.9, age);
            float rim = exp(-abs(radius - mouth + sin(angle * 5. - local * .8) * .011) * 32.);
            float folds = pow(.5 + .5 * sin(angle * 9. + radius * 64. - local * 4.), 5.);
            float inner = smoothstep(.035, mouth, radius) * (1. - smoothstep(mouth, mouth + .08, radius));
            float phosphor = rim * (.42 + .42 * folds) + .21 * folds * inner + .059 * grain;
            float fracture = exp(-abs(radius - .39 - .054 * sin(angle * 6. + local * 3.1)) * 24.) * crossing;
            float split = exp(-abs(radius-.05*sin(angle*4.-local*1.1)-mouth-.062)*64.);
            float screenInk = .69+.31*smoothstep(.26,.51,length(fract(radial*81.)-.5));
            image = mix(vec3(.016,.25,.91),vec3(.60,.86,1.),smoothstep(.36,.80,rim)) *
              ((phosphor+.27*fracture)*screenInk)+split*vec3(.014,.14,.31);
          } else {
            float offset = .0015 + hit * .007;
            image = printCard(uv, card);
            vec3 cyanPlate=printCard(uv-vec2(offset,0.),card);
            image.gb=max(image.gb,cyanPlate.gb*(.73+hit*.18));
            image.b+=.08*hit*step(.81,noise(floor(uv*vec2(14.,22.))));
            float typeSweep=exp(-abs(uv.y - mix(.16,.82,smoothstep(0.,.35,age)))*72.);
            image += vec3(.04,.15,.31)*typeSweep*exp(-age*4.);
            float line = step(.130, uv.y) * step(uv.y, .164) * step(.102, uv.x) * step(uv.x, .9);
            if (feed == 3. || feed == 4.) {
              float position = feed == 3. ? fract(local * .23) : .47 + .33 * sin(local * 1.33);
              float filled = feed == 3. ? step(uv.x, .11 + .76 * position) : exp(-abs(uv.x - position) * 18.);
              image += line * (.075 + filled * .69) * vec3(.19, .58, .91);
            }
            if (feed == 6. || feed == 11.) {
              image += vec3(.10, .37, .71) * exp(-abs(uv.y - .26 - fract(local * .43) * .56) * 56.) * .31;
            }
            image *= .94 + (sync * .075 + (grain - .5) * .095)*(1.-quiet*.76);
          }
          float vignette = 1. - smoothstep(.30, .72, length(p * vec2(1., 1.12)));
          image += vec3(.06, .29, .58) * max(0.0, wave) * pressure * .20;
          result += image * scan * vignette * power;
        }
        gl_FragColor = vec4(result, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
}

import * as THREE from 'three';

export function random(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export function canvasTexture(width, height, draw, color = true) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  if (color) texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function mineral(seed, style) {
  const rng = random(seed);
  const size = 512;
  const field = (ctx, frequency) => {
    const layer = document.createElement('canvas');
    layer.width = layer.height = frequency;
    const paint = layer.getContext('2d');
    for (let y = 0; y < frequency; y++) for (let x = 0; x < frequency; x++) {
      const value = Math.floor(rng() * 256);
      paint.fillStyle = `rgb(${value},${value},${value})`;
      paint.fillRect(x, y, 1, 1);
    }
    ctx.drawImage(layer, 0, 0, size, size);
  };
  const map = canvasTexture(size, size, (ctx, w, h) => {
    ctx.fillStyle = style.base;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'overlay';
    for (const [frequency, opacity] of [[5, .66], [18, .40], [57, .27], [143, .28], [512, .20]]) {
      ctx.globalAlpha = opacity * (style.steel && frequency < 60 ? .40 : 1);
      field(ctx, frequency);
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    for (let i = 0; i < 5200; i++) {
      ctx.fillStyle = rng() < .68 ? 'rgba(30,25,20,.18)' : 'rgba(188,177,150,.19)';
      const width = rng() * (style.steel ? 9 : 2.8);
      ctx.fillRect(rng() * w, rng() * h, width, rng() * 1.8);
    }
    // Damp bands, short runoff and small spalls under regularly spaced form ties.
    if (!style.steel) {
      const wash = ctx.createLinearGradient(0, h * .59, 0, h);
      wash.addColorStop(0, 'transparent');
      wash.addColorStop(1, '#25231e66');
      ctx.fillStyle = wash;
      ctx.fillRect(0, 0, w, h);
      for (const y of [22, 253, 483]) {
        ctx.fillStyle = '#221e193e';
        ctx.fillRect(0, y, w, 1);
        for (let x = 21; x < w; x += 116) {
          ctx.fillStyle = '#312e295f';
          ctx.fillRect(x, y + 8, 4, 3);
          const runoff = ctx.createLinearGradient(x, y + 8, x, y + 90);
          runoff.addColorStop(0, '#27251f48');
          runoff.addColorStop(1, 'transparent');
          ctx.fillStyle = runoff;
          ctx.fillRect(x - 2, y + 9, 3 + rng() * 8, 82);
        }
      }
    }
    for (let i = 0; i < 45; i++) {
      const x = rng() * w, y = rng() * h;
      ctx.strokeStyle = style.steel ? '#a48a6b49' : '#24201c70';
      ctx.lineWidth = .35 + rng();
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + rng() * 25, y + rng() * 5);
      if (!style.steel) ctx.lineTo(x + rng() * 27, y + 9);
      ctx.stroke();
    }
  });
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  return map;
}

export function createSurfaces() {
  const concrete = mineral(60, {base: '#897f71'});
  const floor = mineral(21, {base: '#807b6d'});
  const steel = mineral(89, {base: '#77726b', steel: true});
  const surface = (map, color, roughness, metalness, bumpScale) => new THREE.MeshStandardMaterial({
    color, map, roughness, metalness, bumpMap: map, bumpScale,
  });
  return {
    concrete: surface(concrete, '#a19a8d', .96, 0, .045),
    floor: surface(floor, '#9d9a91', .81, .07, .04),
    metal: surface(steel, '#777675', .64, .39, .008),
    pipe: surface(steel, '#9e9a91', .58, .36, .008),
    lip: surface(steel, '#a69c89', .61, .37, .008),
    oxblood: surface(steel, '#954435', .76, .29, .02),
    enamel: surface(steel, '#bba376', .71, .22, .02),
    rubber: new THREE.MeshStandardMaterial({color: '#262724', roughness: .87}),
    cableRed: new THREE.MeshStandardMaterial({color: '#522b24', roughness: .77}),
    recess: new THREE.MeshStandardMaterial({color: '#161815', roughness: .96}),
    emitWhite: new THREE.MeshStandardMaterial({color: '#fde5bc', emissive: '#ffe2ba', emissiveIntensity: 3.1}),
    emitRed: new THREE.MeshStandardMaterial({color: '#d8170e', emissive: '#ee1409', emissiveIntensity: 2.1}),
    occlusion: new THREE.MeshBasicMaterial({
      map: canvasTexture(64, 64, (ctx, w) => {
        const grad = ctx.createRadialGradient(w / 2, w / 2, 3, w / 2, w / 2, w / 2);
        grad.addColorStop(0, '#000000e0');
        grad.addColorStop(.44, '#0000008c');
        grad.addColorStop(1, '#00000000');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, w);
      }), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1,
    }),
  };
}

export function printPlate(kind) {
  const rng = random(411);
  const map = canvasTexture(768, 384, (ctx, w, h) => {
    const hazard = kind === 'hazard';
    ctx.fillStyle = hazard ? '#332d20' : '#252522';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = hazard ? '#d5b67c' : '#d2c8ae';
    ctx.fillRect(12, 12, w - 24, h - 24);
    ctx.fillStyle = hazard ? '#604220' : '#272823';
    ctx.fillRect(25, 25, w - 50, h - 50);
    if (hazard) {
      ctx.fillStyle = '#b3925a';
      for (let x = -45; x < w - 85; x += 125) {
        ctx.beginPath();
        ctx.moveTo(x, h - 95);
        ctx.lineTo(x + 70, h - 95);
        ctx.lineTo(x + 145, h - 29);
        ctx.lineTo(x + 75, h - 29);
        ctx.fill();
      }
    }
    ctx.fillStyle = '#dfd5ba';
    ctx.font = 'bold 34px monospace';
    ctx.fillText(hazard ? 'HIGH VOLTAGE' : 'PIRATE RELAY / STUDIO B', 58, 82);
    ctx.font = 'bold 148px sans-serif';
    ctx.fillText(hazard ? 'KEEP CLEAR' : 'SIGNAL 06', 53, 224, 660);
    if (!hazard) {
      ctx.fillStyle = '#dc4935';
      ctx.fillRect(58, 256, 56, 12);
      ctx.fillStyle = '#c9c2ac';
      ctx.font = 'bold 30px monospace';
      ctx.fillText('UNLICENSED TRANSMISSION', 137, 276);
      ctx.fillRect(58, 320, 646, 2);
    }
    for (let i = 0; i < 3300; i++) {
      ctx.fillStyle = rng() < .9 ? '#342c2263' : '#c7ad804a';
      ctx.fillRect(rng() * w, rng() * h, rng() * 3.5, rng() * 3.5);
    }
  });
  return new THREE.MeshStandardMaterial({map, roughness: .8, metalness: .12});
}

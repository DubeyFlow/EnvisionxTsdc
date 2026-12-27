import * as THREE from 'three';
import {buildAlley} from '../Alley.js';
import {WallLighting} from '../WallLighting.js';

function concreteTexture(mobile) {
  const canvas = document.createElement('canvas');
  const size = canvas.width = canvas.height = mobile ? 512 : 1024;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#b2aca0';
  ctx.fillRect(0, 0, size, size);
  let seed = 618;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < 190; i++) {
    const x = random() * size, y = random() * size, radius = (.009 + random() * .058) * size;
    const stain = ctx.createRadialGradient(x, y, 0, x, y, radius);
    stain.addColorStop(0, i % 3 ? '#28252b25' : '#e7d6ae3d');
    stain.addColorStop(1, '#28252b00');
    ctx.fillStyle = stain;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
  for (let i = 0; i < size * 26; i++) {
    ctx.fillStyle = i % 3 ? '#1918221b' : '#fff3d926';
    ctx.fillRect(random() * size, random() * size, .5 + random() * 2.2, .6 + random() * 2.5);
  }
  for (let i = 0; i < 25; i++) {
    ctx.fillStyle = '#221b1a12';
    const x = random() * size;
    ctx.fillRect(x, random() * size * .12, 1 + random() * 5, 25 + random() * size * .2);
  }
  ctx.strokeStyle = '#322e2835';
  ctx.lineWidth = size * .002;
  ctx.strokeRect(2, 2, size - 4, size - 4);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = mobile ? 2 : 4;
  return texture;
}

export function studioLane(scene, logo, mobile) {
  const alley = buildAlley(scene, logo, mobile);
  const wall = alley.plasterPanel;
  const concrete = concreteTexture(mobile);
  wall.material = new THREE.MeshStandardMaterial({
    color: '#cbc4b6', map: concrete, roughness: .95, bumpMap: concrete, bumpScale: .024,
  });
  alley.mural.visible = false;
  const lighting = new WallLighting(scene, alley.security, mobile);
  const key = new THREE.DirectionalLight('#ffe2af', 0);
  key.position.set(1.4, 3.8, 5);
  scene.add(key);
  return {alley, lighting, key};
}

import * as THREE from 'three';

/**
 * Clearly-marked stand-in for a room whose model or verified layout is missing.
 * Deliberately abstract (hatched floor, open wall stubs, label) so nobody mistakes
 * it for the real architecture. Its size is NOT a measurement.
 */
export function createPlaceholder(room, reason) {
  const W = 12, D = 9, H = 3.2, T = 0.18;
  const group = new THREE.Group();
  group.name = `placeholder:${room.id}`;
  group.userData.isPlaceholder = true;

  const floorMat = new THREE.MeshStandardMaterial({ map: hatchTexture(), roughness: 0.95 });
  const floor = new THREE.Mesh(new THREE.BoxGeometry(W, 0.12, D), floorMat);
  floor.position.y = 0.06;
  group.add(floor);

  const wallMat = new THREE.MeshStandardMaterial({ color: '#f4f1ec', roughness: 0.9 });
  const edgeMat = new THREE.LineBasicMaterial({ color: '#ff6a3d' });
  const addWall = (w, d, x, z, h = H) => {
    const g = new THREE.BoxGeometry(w, h, d);
    const m = new THREE.Mesh(g, wallMat);
    m.position.set(x, h / 2 + 0.12, z);
    group.add(m);
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(g), edgeMat);
    e.position.copy(m.position);
    group.add(e);
  };
  // Two full back walls + low front stubs: a cutaway you can see into.
  addWall(W, T, 0, -D / 2);
  addWall(T, D, -W / 2, 0);
  addWall(W * 0.35, T, W / 2 - W * 0.175, D / 2, 0.9);
  addWall(T, D * 0.4, W / 2, -D / 2 + D * 0.2, 0.9);

  const label = makeLabel([`PLACEHOLDER · ${room.name}`, reason, 'Not to scale — awaiting verified data']);
  label.position.set(0, H + 1.6, 0);
  group.add(label);

  return group;
}

function hatchTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#ddd6cb';
  g.fillRect(0, 0, 128, 128);
  g.strokeStyle = 'rgba(255,106,61,0.45)';
  g.lineWidth = 6;
  for (let i = -128; i < 256; i += 32) {
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 128, 128); g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(6, 4.5);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function makeLabel(lines) {
  const c = document.createElement('canvas');
  const scale = 2;
  c.width = 900 * scale; c.height = 190 * scale;
  const g = c.getContext('2d');
  g.scale(scale, scale);
  g.fillStyle = 'rgba(14,16,19,0.88)';
  roundRect(g, 0, 0, 900, 190, 26); g.fill();
  g.fillStyle = '#ff6a3d';
  g.fillRect(28, 32, 8, 126);
  g.fillStyle = '#f3f1ec';
  g.font = '600 46px Archivo, sans-serif';
  g.fillText(lines[0], 58, 78, 810);
  g.fillStyle = '#c9c5bd';
  g.font = '28px "JetBrains Mono", monospace';
  g.fillText(lines[1], 58, 124, 810);
  g.fillStyle = '#f2c14e';
  g.fillText(lines[2], 58, 162, 810);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
  s.scale.set(6.4, 1.35, 1);
  s.renderOrder = 10;
  return s;
}

function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

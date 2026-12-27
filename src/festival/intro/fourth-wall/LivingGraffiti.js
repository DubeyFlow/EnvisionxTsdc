import * as THREE from 'three';
import {clamp, smooth} from '../config.js';

const WALL = {x: .43, y: 2.57, z: .061, width: 4.8, height: 2.94};
const PIGMENTS = ['#fbbc3c', '#046af8', '#8cd4fc', '#fbfcfd', '#03275c'];
// Authored polygons in wall UV coordinates. The cuts recall the logo's
// slanted terminals without duplicating any of its lettering.
const CUTS = [
  {color: 0, points: [[.095,.61],[.53,.79],[.80,.93],[.71,.76],[.48,.61],[.38,.39],[.29,.40],[.34,.58],[.19,.55]]},
  {color: 1, points: [[.26,.38],[.52,.58],[.85,.76],[.74,.55],[.60,.50],[.53,.34],[.80,.46],[.71,.30],[.43,.19],[.38,.26]]},
  {color: 2, points: [[.21,.46],[.39,.6],[.58,.67],[.50,.59],[.35,.50],[.32,.41]]},
  {color: 3, points: [[.49,.35],[.69,.44],[.62,.34],[.43,.26]]},
  {color: 0, points: [[.73,.54],[.95,.66],[.91,.55],[.76,.47]]},
  {color: 2, points: [[.49,.22],[.67,.28],[.63,.20],[.41,.14]]},
  {color: 1, points: [[.83,.79],[1,.90],[.95,.79],[.79,.73]]},
];

export class LivingGraffiti {
  constructor(parent, mobile) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = mobile ? 768 : 1536;
    this.canvas.height = Math.round(this.canvas.width * WALL.height / WALL.width);
    this.context = this.canvas.getContext('2d');
    const texture = new THREE.CanvasTexture(this.canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.generateMipmaps = false;
    texture.minFilter = THREE.LinearFilter;
    this.texture = texture;
    this.plane = new THREE.Mesh(new THREE.PlaneGeometry(WALL.width, WALL.height),
      new THREE.MeshStandardMaterial({map: texture, transparent: true, depthWrite: false, roughness: .94}));
    this.plane.position.set(WALL.x, WALL.y, WALL.z);
    this.plane.renderOrder = 1;
    this.plane.receiveShadow = true;
    parent.add(this.plane);
    this.base = new THREE.Vector3();
    this.art = this.buildArt();
    this.forms = CUTS.map((cut, index) => this.makeForm(parent, cut, index));
  }
  toWall(u, v, out = this.base) {
    return out.set(WALL.x + (u - .5) * WALL.width, WALL.y + (v - .5) * WALL.height, WALL.z + .005);
  }
  strokeAt(progress, out) {
    const p = clamp(progress);
    return this.toWall(.105 + .53 * p, .56 + .24 * p + Math.sin(p * Math.PI) * .06, out);
  }
  buildArt() {
    const art = this.canvas.cloneNode();
    const g = art.getContext('2d'), {width: w, height: h} = art;
    g.lineJoin = 'round';
    CUTS.forEach((cut, i) => {
      g.beginPath();
      cut.points.forEach(([u, v], n) => g[n ? 'lineTo' : 'moveTo'](u * w, (1 - v) * h));
      g.closePath();
      g.fillStyle = PIGMENTS[cut.color];
      g.strokeStyle = i % 3 === 0 ? '#071b39' : '#03275c';
      g.lineWidth = w * (i === 0 ? .018 : .011);
      g.stroke();
      g.fill();
    });
    // Fixed, local ink grain around the authored shapes.
    let seed = 1829;
    const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
    for (let i = 0; i < 950; i++) {
      const t = random(), u = .09 + .88 * t;
      const v = .53 + .29 * t + (random() - .5) * .23;
      g.globalAlpha = .12 + random() * .40;
      g.fillStyle = PIGMENTS[i % 4];
      g.fillRect(w * u, h * (1 - v), .5 + random() * w * .0018, .8 + random() * h * .002);
    }
    g.globalAlpha = 1;
    return art;
  }
  makeForm(parent, cut, index) {
    const center = cut.points.reduce(([x, y], [u, v]) => [x + u / cut.points.length, y + v / cut.points.length], [0, 0]);
    const shape = new THREE.Shape();
    cut.points.forEach(([u, v], i) => shape[i ? 'lineTo' : 'moveTo']((u - center[0]) * WALL.width, (v - center[1]) * WALL.height));
    shape.closePath();
    const geometry = new THREE.ExtrudeGeometry(shape, {depth: .13 + index % 3 * .032, bevelEnabled: true, bevelSegments: 1, bevelThickness: .017, bevelSize: .019, steps: 1});
    const face = new THREE.MeshStandardMaterial({color: PIGMENTS[cut.color], roughness: .46, metalness: .08});
    const side = new THREE.MeshStandardMaterial({color: '#0b1d3c', roughness: .57});
    const mesh = new THREE.Mesh(geometry, [face, side]);
    const home = this.toWall(...center, new THREE.Vector3());
    mesh.position.copy(home);
    mesh.visible = false;
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    parent.add(mesh);
    return {mesh, home};
  }
  draw(stroke, growth) {
    const key = Math.round(stroke * 70) + ':' + Math.round(growth * 72);
    if (this.lastDraw === key) return;
    this.lastDraw = key;
    const g = this.context, {width: w, height: h} = this.canvas;
    g.clearRect(0, 0, w, h);
    if (stroke > 0) {
      g.lineCap = 'round';
      g.beginPath();
      for (let i = 0; i <= 32; i++) {
        const p = stroke * i / 32, x = (.105 + .53 * p) * w;
        const y = (1 - (.56 + .24 * p + Math.sin(p * Math.PI) * .06)) * h;
        g[i ? 'lineTo' : 'moveTo'](x, y);
      }
      g.strokeStyle = '#fbbc3c';
      g.lineWidth = w * .026;
      g.shadowColor = '#fbbc3ca8';
      g.shadowBlur = w * .01;
      g.stroke();
      g.shadowBlur = 0;
    }
    if (growth > 0) {
      const veins = [
        [[.34, .68], [.46, .81], [.67, .88]],
        [[.29, .67], [.44, .50], [.63, .40]],
        [[.50, .74], [.66, .67], [.87, .67]],
        [[.50, .46], [.57, .29], [.71, .23]],
      ];
      veins.forEach((points, i) => {
        const p = smooth(i * .09, .69 + i * .085, growth);
        if (!p) return;
        const [start, bend, end] = points;
        g.beginPath();
        g.moveTo(start[0] * w, (1 - start[1]) * h);
        for (let n = 1; n <= 20; n++) {
          const t = p * n / 20, a = 1 - t;
          const x = a * a * start[0] + 2 * a * t * bend[0] + t * t * end[0];
          const y = a * a * start[1] + 2 * a * t * bend[1] + t * t * end[1] + Math.sin(t * 9 + i) * .007 * t;
          g.lineTo(x * w, (1 - y) * h);
        }
        g.lineWidth = w * (.009 + p * .014);
        g.strokeStyle = i === 0 ? '#fbbc3c' : '#1689e1';
        g.stroke();
      });
      g.save();
      g.beginPath();
      g.moveTo(0, 0);
      for (let row = 0; row <= 24; row++) {
        const y = row / 24;
        const roughness = Math.sin(row * .61 + growth * 12) * .047 + Math.sin(row * 2.04) * .019;
        g.lineTo(w * clamp(.19 - y * .39 + growth * 1.34 + roughness * (1 - growth)), h * y);
      }
      g.lineTo(0, h);
      g.closePath();
      g.clip();
      g.drawImage(this.art, 0, 0);
      g.restore();
    }
    this.texture.needsUpdate = true;
  }
  lift(amount, t, tension = 0, breakage = 0) {
    this.forms.forEach(({mesh, home}, i) => {
      const lift = smooth(i * .056, i * .056 + .52, amount);
      mesh.visible = lift > .013;
      const bob = Math.sin(t * 1.25 + i) * .05 * lift;
      mesh.position.copy(home);
      mesh.position.x += (i - 2) * .19 * lift + (i - 3) * .20 * tension + (i - 3) * 1.56 * breakage;
      mesh.position.y += i % 2 * .21 * lift + bob + (i % 3 - 1) * breakage * 1.7;
      mesh.position.z += lift * (.28 + i % 3 * .32) + tension * .22 + breakage * 2.4;
      mesh.scale.set(1, 1, Math.max(.02, lift));
      mesh.rotation.set(lift * (i % 2 ? .17 : -.12) + breakage * .65, lift * (i % 2 ? .19 : -.21) - breakage * .75, lift * (i - 3) * .016 + breakage * .81);
    });
  }
}

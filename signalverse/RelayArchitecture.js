import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {canvasTexture} from '../src/festival/intro/broadcast/Surfaces.js';
import {inkSurface, palette as p} from './InkMaterials.js';

export function buildRelayArchitecture(scene, complete = false) {
  const steel = (color, dots = .28) => inkSurface(new THREE.MeshStandardMaterial({
    color, roughness: .83, metalness: .08,
  }), {dots, hatch: .20, density: 21});
  const m = {
    bulk: steel('#214a86'), skirt: steel('#182b4d', .15), face: steel('#6589b6'),
    enamel: steel('#a5bad8'), safety: steel(p.electric), lock: steel('#4274bc'),
    slot: steel('#071630', .06),
    blue: new THREE.MeshBasicMaterial({color: p.electric, toneMapped: false}),
    ice: new THREE.MeshBasicMaterial({color: p.ice, toneMapped: false}),
  };
  const batches = new Map(), edgeBatches = [];
  const root = new THREE.Group();
  root.name = complete ? 'Signalverse relay facility' : 'Signalverse tracking proof architecture';
  scene.add(root);
  const makeMount = (x, y, z, angle) => new THREE.Matrix4().makeRotationY(angle).setPosition(x, y, z);

  function part(geometry, material, mount, x, y, z, edges = false) {
    geometry.translate(x, y, z);
    geometry.applyMatrix4(mount);
    if (edges) {
      const outline = new THREE.EdgesGeometry(geometry, 32);
      edgeBatches.push(outline);
    }
    if (geometry.index) {
      const flat = geometry.toNonIndexed();
      geometry.dispose();
      geometry = flat;
    }
    if (!batches.has(material)) batches.set(material, []);
    batches.get(material).push(geometry);
  }
  const box = (mat, mount, x, y, z, w, h, d, stroke = false) =>
    part(new THREE.BoxGeometry(w, h, d), mat, mount, x, y, z, stroke);
  const plate = (mat, mount, polygon, depth, x = 0, y = 0, z = 0, stroke = true) => {
    const shape = new THREE.Shape(polygon.map(([u,v]) => new THREE.Vector2(u,v)));
    part(new THREE.ExtrudeGeometry(shape, {depth, bevelEnabled: false}), mat, mount, x, y, z, stroke);
  };
  function conduit(mat, points, radius) {
    const path = new THREE.CatmullRomCurve3(points.map(coords => new THREE.Vector3(...coords)));
    part(new THREE.TubeGeometry(path, 24, radius, 6, false), mat, new THREE.Matrix4(), 0, 0, 0);
  }
  const width = 1.14;
  const radiator = [[-.57,-1.42],[.43,-1.42],[.57,-1.25],[.57,1.13],[.31,1.47],[-.43,1.47],[-.57,1.30]];
  for (const [i, z] of [-3.2, -1.89, -.52, .86].entries()) {
    const cabinet = makeMount(5.70, 1.59 + (i % 2) * .15, z, -Math.PI / 2);
    plate(i % 2 ? m.safety : m.enamel, cabinet, radiator, .59);
    plate(m.skirt, cabinet, radiator.map(([x,y]) => [x * .85, y * .88]), .033, 0, 0, .59);
    box(m.enamel, cabinet, -.27, .86, .65, .38, .43, .048, true);
    box(m.slot, cabinet, -.27, .94, .677, .28, .125, .014);
    box(i === 1 ? m.blue : m.ice, cabinet, -.27, .94, .686, .215, .024, .012);
    box(i % 2 ? m.enamel : m.face, cabinet, .295, -.12, .634, .223, 1.69, .055, true);
    for (let j = 0; j < 14; j++) {
      box(m.slot, cabinet, -.13, .57 - j * .114, .628, .47, .052, .042);
      box(j % 4 === i ? m.blue : m.bulk, cabinet, .29, .57 - j * .114, .665, .105, .025, .017);
    }
    box(m.lock, cabinet, -.15, -1.10, .65, .48, .12, .036, true);
    if (i < 3) {
      box(m.skirt, cabinet, width * .5, 1.23, .16, .23, .21, .30);
      box(m.face, cabinet, width * .5, 1.23, .34, .21, .09, .04);
    }
  }

  // Oversized fan inlet and folded-metal header frame the existing CRT.
  const header = makeMount(0, 3.78, -5.18, 0);
  plate(m.skirt, header, [[-3.54,.2],[-2.95,.96],[2.76,.96],[3.56,.20],[3.32,-.14],[1.55,-.14],[1.22,.13],[-1.46,.13],[-1.67,-.14],[-3.36,-.14]], .35);
  plate(m.bulk, header, [[-2.98,.23],[-2.56,.73],[2.55,.73],[3.02,.22],[2.88,.10],[-2.87,.10]], .08, 0, 0, .35);
  for (const side of [-1, 1]) {
    plate(m.safety, header, [[0,0],[side*.82,0],[side*1.15,.38],[side*.32,.38]], .055, side * 1.60, .23, .445);
    box(m.ice, header, side * 2.41, .146, .446, .83, .043, .03);
  }
  box(m.slot, header, 0, .43, .448, 2.12, .47, .043, true);
  for (let i = 0; i < 7; i++) box(i === 0 || i === 6 ? m.face : m.bulk, header, 0, .25 + i * .059, .488, 2.03, .026, .046);

  const ceiling = makeMount(0, 4.91, -3.87, 0);
  for (const x of [-3.78, 2.91]) {
    box(m.skirt, ceiling, x, 0, 1.92, .60, .24, 6.50, true);
    box(m.face, ceiling, x - .17, -.155, 1.92, .07, .12, 6.45);
    box(m.blue, ceiling, x - .14, -.209, 1.82, .044, .025, 5.8);
    for (const z of [-.71, 1.05, 2.75, 4.31]) {
      box(m.bulk, ceiling, x, -.05, z, .76, .28, .15, true);
    }
  }

  const pedestal = makeMount(.18, .29, -3.30, 0);
  plate(m.skirt, pedestal, [[-1.55,-.12],[-1.41,-.215],[1.40,-.215],[1.55,-.11],[1.47,.156],[-1.47,.156]], .06);
  box(m.face, pedestal, 0, .117, .08, 2.74, .05, .060, true);
  box(m.blue, pedestal, -.9, .126, .112, .68, .027, .013);
  box(m.ice, pedestal, .90, .126, .112, .61, .022, .013);
  for (const side of [-1, 1]) {
    plate(m.safety, pedestal, [[side*1.11,-.135],[side*1.42,-.135],[side*1.49,.073],[side*1.18,.073]], .055, 0, 0, .072);
    for (let i = 0; i < 4; i++) box(m.slot, pedestal, side * (1.205 + i * .056), -.025, .139, .025, .103, .019);
  }

  const floor = makeMount(0, .008, 0, 0);
  // Painted side chevrons track the clear aisle without raising its floor.
  for (const side of [-1, 1]) for (const z of [-2.04, -.71, .59, 1.82, 3.31]) {
    const band = makeMount(side * 1.16, .008, z, side * .97);
    box(m.lock, band, 0, 0, 0, .49, .005, .065);
    box(m.lock, floor, side * 1.18, 0, z - .35, .027, .006, .56);
  }
  function label(labelText, subText, x, y, z, angle = 0, width = 1.48) {
    const map = canvasTexture(384, 148, (ctx, w, h) => {
      ctx.fillStyle = '#101d2c';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = p.ice;
      ctx.fillRect(0, 0, 8, h);
      ctx.fillStyle = '#e0eeeb';
      ctx.font = '54px EnvisionDisplay, sans-serif';
      ctx.fillText(labelText, 21, 71, w - 40);
      ctx.font = '16px monospace';
      ctx.fillStyle = '#8cd4fc';
      ctx.fillText(subText, 23, 108, w - 44);
      ctx.fillStyle = '#476481';
      for (let i = 0; i < 16; i++) ctx.fillRect(22 + i * 8, 126, i % 3 + 1, 8);
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, width * .386),
      new THREE.MeshBasicMaterial({map, color: '#cee5ff', toneMapped: false}));
    mesh.position.set(x, y, z);
    mesh.rotation.y = angle;
    root.add(mesh);
  }
  label('RELAY / 06', 'RF CONVERSION BAY', complete ? 1.51 : 2.01, 3.69, complete ? -4.43 : -4.69, 0, 1.31);
  label('DATA EXCHANGE', 'RECEIVER BANK B', 5.085, 3.51, -2.47, -Math.PI / 2, 1.60);
  label('UPLINK', 'ANALOG  >  OPTICAL', .18, .283, -3.215, 0, .63);

  if (complete) {
    // The entry cut looks away from the CRT. A shallow airlock frame and
    // dispatch wall occupy its reverse angle, behind the start of the path.
    const door = makeMount(.64, 1.53, 7.008, Math.PI);
    for (const side of [-1, 1]) {
      plate(m.skirt, door, [[side*.77,-1.51],[side*1.24,-1.51],[side*1.24,1.09],[side*1.01,1.50],[side*.77,1.23]], .24);
      plate(m.enamel, door, [[side*.90,-1.31],[side*1.08,-1.13],[side*1.08,.92],[side*.90,1.10]], .03, 0, 0, .252, false);
      box(m.ice, door, side * .99, -.22, .292, .035, 1.48, .027);
      box(m.safety, door, side * 1.13, -.95, .274, .16, .47, .028);
    }
    plate(m.skirt, door, [[-1.24,1.09],[-1.0,1.53],[1.0,1.53],[1.24,1.09],[.77,1.02],[-.77,1.02]], .24);
    box(m.blue, door, 0, 1.19, .256, 1.53, .032, .035);
    label('SERVICE ACCESS', 'RELAY FACILITY / 06', .64, 3.16, 6.74, Math.PI, 1.42);

    for (const [side, bays] of [[-1, [-4.6, -2.45, -.25, 2.07, 4.21]], [1, [2.36, 4.22, 5.83]]]) {
      for (const [i, z] of bays.entries()) {
        const bay = makeMount(side * 5.86, 2.42, z, -side * Math.PI / 2);
        plate(m.bulk, bay, [[-.88,-1.88],[.61,-1.88],[.88,-1.52],[.88,1.36],[.53,1.68],[-.88,1.68]], .23);
        plate(i % 3 === 1 ? m.enamel : m.skirt, bay, [[-.75,-1.68],[.48,-1.68],[.69,-1.35],[.69,1.27],[.41,1.48],[-.75,1.48]], .043, 0, 0, .235);
        box(m.slot, bay, -.10, .57, .289, 1.18, .53, .02, true);
        for (let row = 0; row < 6; row++) {
          box(row % 2 ? m.bulk : m.face, bay, -.10, .34 + row * .09, .312, 1.05, .039, .024);
        }
        box(m.face, bay, -.53, -.54, .291, .23, 1.0, .029, true);
        box(i % 2 ? m.blue : m.ice, bay, -.53, -.24, .318, .055, .36, .015);
        box(m.safety, bay, .19, -1.37, .29, .31, .14, .016);
        box(m.slot, bay, -.1, 1.25, .293, .94, .13, .027);
        box(m.ice, bay, -.15, 1.25, .315, .69, .03, .026);
      }
    }
    label('POWER RETURN', 'MAINS / WEST BUS', -5.50, 3.74, -1.25, Math.PI / 2, 1.56);
    label('PATCH ROOM', 'NETWORK SERVICES', 5.49, 3.24, 3.43, -Math.PI / 2, 1.30);

    // Receiver racks receive their own sleds below the original shelf
    // heights. Their face planes stay behind the CRT screens.
    for (const [x, z, angle, span, depth, levels] of [
      [-3.29, -3.78, .10, 2.48, 1.02, [.22, 1.25, 2.35, 3.29]],
      [3.44, -4.02, -.24, 2.61, 1.04, [.19, 1.14, 2.24, 3.17]],
      [-4.67, -.72, .55, 1.79, .91, [.24, 1.12, 2.1]],
    ]) {
      const rack = makeMount(x, 0, z, angle);
      for (const [i, y] of levels.entries()) {
        box(m.skirt, rack, 0, y - .125, depth * .49, span - .08, .092, .15);
        box(m.face, rack, 0, y - .123, depth * .57 + .046, span - .29, .041, .045);
        for (const side of [-1, 1]) {
          box(i % 2 ? m.blue : m.ice, rack, side * (span * .27), y - .123, depth * .57 + .072, .32, .019, .014);
        }
      }
      for (const side of [-1, 1]) {
        box(m.skirt, rack, side * (span * .5 + .025), .23, depth * .48, .19, .43, .21, true);
      }
    }
    for (const [x, z, y] of [[3.30, .70, .22], [-3.78, 3.47, .71]]) {
      const dolly = makeMount(x, y, z, 0);
      plate(m.skirt, dolly, [[-.63,-.14],[.49,-.14],[.63,-.068],[.54,-.012],[-.62,-.012]], .031, 0, 0, .497);
      box(m.blue, dolly, -.29, -.066, .529, .37, .021, .014);
    }

    // Overhead distribution trunks and lower cable trenches connect the
    // left and right installations. All paths stay on wall or ceiling.
    for (const side of [-1, 1]) {
      const wall = makeMount(side * 5.43, 0, 0, -side * Math.PI / 2);
      for (const z of [-4.85, -1.8, 1.41, 4.61]) {
        box(m.skirt, wall, z * -side, 4.52, 0, .27, .57, .23, true);
      }
      for (let i = 0; i < 2; i++) {
        conduit(i ? m.blue : m.ice, [[side*5.32,4.62+i*.10,6.48], [side*5.30,4.60+i*.10,2.0],
          [side*5.29,4.58+i*.10,-2.68], [side*5.27,4.45+i*.10,-4.87], [side*4.47,4.37+i*.10,-5.18]], .024);
      }
      conduit(m.skirt, [[side*5.28,.20,6.44],[side*5.25,.18,2.5],[side*5.24,.19,-2.28],
        [side*5.23,.23,-5.04],[side*4.77,.30,-5.47]], .091);
      conduit(m.ice, [[side*5.19,.23,6.40],[side*5.15,.22,2.4],[side*5.15,.22,-2.15],[side*5.12,.27,-5.25]], .022);
      for (const z of [2.88,4.3,5.74]) {
        const hatch = makeMount(side*2.46, .013, z, 0);
        box(m.skirt, hatch, 0, 0, 0, .56, .007, 1.01);
        for (let i=0; i<7; i++) box(m.face, hatch, 0, .006, -.38+i*.126, .43, .008, .028);
      }
    }
    for (const z of [-2.16, 2.20, 5.30]) {
      const spine = makeMount(0, 4.78, z, 0);
      plate(m.skirt, spine, [[-3.29,.23],[-2.35,-.23],[2.35,-.23],[3.29,.23]], .53);
      plate(m.bulk, spine, [[-2.34,.13],[-1.85,-.09],[1.85,-.09],[2.34,.13]], .14, 0, 0, .49);
      box(m.ice, spine, 0, -.085, .641, 2.56, .045, .026);
      for (const x of [-1.71,1.71]) box(m.safety, spine, x, .037, .638, .23, .117, .022);
    }
  }

  for (const [material, parts] of batches) {
    const mesh = new THREE.Mesh(mergeGeometries(parts), material);
    mesh.receiveShadow = true;
    root.add(mesh);
    parts.forEach(geometry => geometry.dispose());
  }
  const outlines = new THREE.LineSegments(mergeGeometries(edgeBatches),
    new THREE.LineBasicMaterial({color: p.ink, transparent: true, opacity: .77}));
  root.add(outlines);
  edgeBatches.forEach(geometry => geometry.dispose());
  const colors = [m.ice.color.clone(), m.blue.color.clone()];
  return power => {
    if (!complete) return;
    m.ice.color.copy(colors[0]).multiplyScalar(.10 + power * .90);
    m.blue.color.copy(colors[1]).multiplyScalar(.22 + power * .78);
  };
}

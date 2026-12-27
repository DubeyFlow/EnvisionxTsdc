import * as THREE from 'three';
import {blue} from './Palette.js';

export const palette = {
  ink: blue.ink, navy: blue.midnight, steel: '#4d6d9e', chalk: blue.ice,
  electric: blue.brand, ice: blue.logoIce,
};

export function inkSurface(material, {dots = .3, hatch = .16, density = 26, wash = 0, rim = 0, garment = 0, impact = {value:0}} = {}) {
  material.onBeforeCompile = shader => {
    shader.uniforms.inkControls = {value: new THREE.Vector4(dots, hatch, density, wash)};
    shader.uniforms.inkRim = {value: rim};
    shader.uniforms.inkGarment = {value: garment};
    shader.uniforms.inkImpact = impact;
    shader.vertexShader = 'varying vec3 inkSurfacePoint;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\ninkSurfacePoint = position;'
    );
    shader.fragmentShader = 'uniform vec4 inkControls;\nuniform float inkRim, inkGarment, inkImpact;\nvarying vec3 inkSurfacePoint;\n' + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
      #ifdef USE_MAP
        vec4 pigment = texture2D(map, vMapUv);
        float value = dot(pigment.rgb, vec3(.22, .70, .08));
        vec3 pigmentWash = mix(vec3(.72), vec3(1.06), value);
        diffuseColor *= vec4(mix(pigment.rgb, pigmentWash, inkControls.w), pigment.a);
      #endif
    `).replace('#include <color_fragment>', `
      #include <color_fragment>
      vec3 textile = inkSurfacePoint;
      if (inkGarment > .5 && inkGarment < 1.5) {
        float sleeve = step(.46, abs(textile.x));
        float yoke = step(1.31 + .18 * abs(textile.x), textile.y) * (1. - sleeve);
        diffuseColor.rgb *= 1. - .37 * max(sleeve, yoke);
        float tape = smoothstep(.54,.545,textile.x) * (1. - smoothstep(.572,.577,textile.x));
        float stitch = (1. - smoothstep(.002,.006, abs(textile.y - 1.09 + abs(textile.x)*.21))) * (1. - sleeve);
        float back = smoothstep(.09,.112, -textile.z);
        vec2 transfer = textile.xy - vec2(-.055,1.19);
        float frame = step(abs(transfer.x),.077) * step(abs(transfer.y),.036) * back;
        float bolt = step(abs(transfer.x + transfer.y*.81),.017) *
          (1. - step(.034, abs(transfer.y))) * frame;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.025,.045,.073), frame * .90);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.016,.32,.88), max(tape*.82, bolt*.90));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.32,.51,.78), stitch*.54);
      } else if (inkGarment > 1.5 && inkGarment < 2.5) {
        float pocket = smoothstep(.122,.14,abs(textile.x)) * smoothstep(.49,.50,textile.y) *
          (1. - smoothstep(.69,.71,textile.y)) * smoothstep(.012,.065,textile.z);
        diffuseColor.rgb *= 1. - pocket * .34;
        float tape = step(.155,textile.x) * step(abs(textile.y - .61 + textile.z*.26),.012);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.12,.31,.64), tape*.59);
      } else if (inkGarment > 2.5) {
        float seam = step(abs(textile.y - 1.61 + textile.z*.06),.010);
        diffuseColor.rgb *= 1. - seam*.38;
      }
    `).replace('#include <opaque_fragment>', `
      vec3 inkBase = max(vec3(0.), outgoingLight - totalEmissiveRadiance);
      vec3 weight = vec3(.2126, .7152, .0722);
      float incident = dot(inkBase, weight) / max(dot(diffuseColor.rgb, weight), .04);
      float band = .24 + .18 * smoothstep(.20, .225, incident)
        + .28 * smoothstep(.46, .485, incident)
        + .29 * smoothstep(.80, .825, incident);
      vec3 screenInk = mix(vec3(.38,.49,.76), vec3(.98,.99,1.), smoothstep(.14,.69,incident));
      vec3 bandColor = diffuseColor.rgb * screenInk * band;
      vec3 separated = mix(bandColor, inkBase, .33);

      // Project the plate pattern onto its dominant geometric axis. Using
      // the rest coordinates keeps the ink attached to moving clothing.
      vec3 p = inkSurfacePoint;
      vec3 axis = abs(cross(dFdx(p), dFdy(p)));
      vec2 printUV = axis.x > max(axis.y, axis.z) ? p.zy : axis.y > axis.z ? p.xz : p.xy;
      printUV = mat2(.94, -.342, .342, .94) * printUV;
      vec2 grid = printUV * inkControls.z;
      float antialias = max(length(fwidth(grid)), .025);
      float dotRadius = mix(.29, .105, smoothstep(.16, .65, incident));
      float dotMark = (1. - smoothstep(dotRadius - antialias * .4, dotRadius + antialias * .4,
        length(fract(grid) - .5))) * (1. - smoothstep(.35, .78, antialias));
      float shade = 1. - smoothstep(.36,.74,incident);
      float hatchA = smoothstep(.70,.98, fract((grid.x + grid.y * .63) * .57));
      float hatchB = smoothstep(.82,.99, fract((grid.x - grid.y * .9) * .52));
      float engraving = (hatchA * .65 + hatchB * .35) *
        (1. - smoothstep(.16,.36,incident)) * (1. - smoothstep(.30,.66,antialias));
      vec2 chip = floor(vec2(grid.x * 1.5, grid.y * 3.));
      float grain = fract(sin(dot(chip, vec2(27.19, 73.03))) * 1435.11);
      float fleck = step(.945,grain) * (1. - smoothstep(.29,.65,antialias));
      separated *= 1. - inkControls.x * dotMark * shade - inkControls.y * engraving - .036 * grain;
      separated += .018 * fleck * min(1.,incident);
      float innerRim = pow(1. - abs(dot(normal, normalize(vViewPosition))), 5.);
      vec3 rimColor = mix(vec3(.015, .21, .71), vec3(.18, .72, .92), smoothstep(-.12, .49, normal.x));
      outgoingLight = separated + rimColor * innerRim * inkRim + totalEmissiveRadiance;
      outgoingLight = mix(outgoingLight, vec3(.004,.008,.021) + rimColor * innerRim * .34, inkImpact);
      #include <opaque_fragment>
    `);
  };
  material.customProgramCacheKey = () => 'signalverse-blue-ink';
  material.needsUpdate = true;
  return material;
}

export function printHull(mesh, width, color, widthForCamera = .6) {
  const material = new THREE.MeshBasicMaterial({
    color, side: THREE.BackSide, fog: true, clippingPlanes: mesh.material.clippingPlanes,
  });
  material.onBeforeCompile = shader => {
    shader.uniforms.inkWidth = {value: width};
    shader.uniforms.inkPerspective = {value: widthForCamera};
    shader.vertexShader = 'uniform float inkWidth, inkPerspective;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', `#include <begin_vertex>
        float range = length((modelViewMatrix * vec4(position, 1.)).xyz);
        transformed += normal * inkWidth * mix(1., .57, smoothstep(2., 10., range) * inkPerspective);
      `
    );
  };
  material.customProgramCacheKey = () => 'signalverse-hull-proof';
  const hull = mesh.isSkinnedMesh ? new THREE.SkinnedMesh(mesh.geometry, material) : new THREE.Mesh(mesh.geometry, material);
  hull.name = 'Signalverse silhouette';
  hull.frustumCulled = false;
  mesh.add(hull);
  if (mesh.isSkinnedMesh) hull.bind(mesh.skeleton, mesh.bindMatrix);
}

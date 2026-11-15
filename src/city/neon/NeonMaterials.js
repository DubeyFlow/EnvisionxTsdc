import * as THREE from 'three';
export function createNeonMaterials(m) {
  if(m.neonShared)return m.neonShared;
  const own = p => m.assets.material(new THREE.MeshStandardMaterial(p));
  return m.neonShared={
    metal: own({ color: '#465d6d', roughness: .48, metalness: .62 }),
    dark: own({ color: '#263d50', roughness: .73, metalness: .18 }),
    concrete: own({ color: '#66747d', map: m.concrete.map, roughness: .82 }),
    cyan: own({ color: '#39D9EF', emissive: '#39D9EF', emissiveIntensity: 3.2, roughness: .35 }),
    magenta: own({ color: '#F16AAF', emissive: '#F16AAF', emissiveIntensity: 2.4, roughness: .38 }),
    amber: own({ color: '#FFC66D', emissive: '#FFC66D', emissiveIntensity: 1.8, roughness: .4 }),
    red: own({ color: '#ed5b57', emissive: '#e83f36', emissiveIntensity: .65, roughness: .5 }),
    glass: own({ color: '#163445', emissive: '#1a8ba4', emissiveIntensity: .16, metalness: .4, roughness: .16, envMapIntensity: .8 }),
  };
}

export function applyNightMaterials(m) {
  for (const [key, color] of Object.entries({ paper: '#a5b3bd', concrete: '#7b8a98', roof: '#34424f', lawn: '#192b37', sage: '#47615e', ink: '#172733', steel: '#7c919e', red: '#bf4c60', yellow: '#e4ba6b' })) m[key].color.set(color);
  // The asphalt map already carries its dark albedo; don't multiply it by a
  // second dark colour and erase the navigable road under night lighting.
  m.road.color.set('#ffffff'); m.road.roughness = .34; m.road.metalness = .08; m.road.envMapIntensity = .65;
  m.glass.color.set('#3e5d69'); m.glass.emissive.set('#326370'); m.glass.emissiveIntensity = .15;
  m.lamp.emissiveIntensity = 1.0;
  m.windowLight = m.assets.material(new THREE.MeshBasicMaterial({ color: '#af8d69', toneMapped: false }));
}

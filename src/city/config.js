// Fictional city coordinates. No geometry here represents a measured TSDC building.
export const CITY = Object.freeze({ width: 290, depth: 210, roadWidth: 7, cornerRadius: 12, step: 1 / 60, spawn: { x: 0, z: 68, yaw: 0 } });
const physical = data => {
  const side = ['E', 'W'].includes(data.front), direction = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] }[data.front];
  const faceDepth = (side ? data.width : data.depth) / 2 - 2;
  const entrance = { x: data.x + direction[0] * faceDepth, y: .14, z: data.z + direction[1] * faceDepth };
  const entranceCamera = { position: { x: entrance.x + direction[0] * 5, y: 3.2, z: entrance.z + direction[1] * 5 }, target: { x: entrance.x, y: 2.2, z: entrance.z } };
  // Wide pull-ins have a directional approach/exit. Geometry and routing use this same path.
  let driveway;
  if (side) { const s = data.front === 'W' ? 1 : -1, roadX = s * 75, bayX = data.bay.x, z = data.bay.z; driveway = [{ x: roadX, z: z - s * 10 }, { x: bayX, z: z - s * 10 }, { x: bayX, z }, { x: bayX, z: z + s * 10 }, { x: roadX, z: z + s * 10 }]; }
  else { const s = data.front === 'N' ? -1 : 1, roadZ = -s * 50, x = data.bay.x, z = data.bay.z; driveway = [{ x: x - s * 10, z: roadZ }, { x: x - s * 10, z }, { x, z }, { x: x + s * 10, z }, { x: x + s * 10, z: roadZ }]; }
  return { ...data, inWorld: true, pageId: data.view, model: null, artStatus: 'replaceable-graybox', parkingPose: data.bay, autoWaypoint: data.bay, entrance, entranceCamera, driveway, interactionZone: { x: data.bay.x, z: data.bay.z, halfWidth: side ? 3 : 5, halfDepth: side ? 5 : 3, maxSpeed: .22 } };
};
// One source for world geometry, navigation, interaction, URLs and section identity.
export const STORES = [
  physical({ id: 'hq', view: 'about', title: 'ENVISION HQ', sign: 'ENVISION HQ', section: 'ABOUT ENVISION', subtitle: 'THE PRINTWORKS', front: 'N', architecture: 'printworks', x: -38, z: 80, width: 30, depth: 22, height: 13, bay: { x: -38, z: 60, yaw: -Math.PI / 2 } }),
  physical({ id: 'events', view: 'events', title: 'Event Arena', sign: 'EVENT ARENA', section: 'EVENTS', subtitle: 'THE ASSEMBLY HALL', front: 'W', architecture: 'truss-hall', x: 112, z: 22, width: 32, depth: 34, height: 16, bay: { x: 86, z: 22, yaw: Math.PI } }),
  physical({ id: 'registration', view: 'registration', title: 'Registration Hub', sign: 'REGISTRATION', section: 'REGISTRATION', subtitle: 'THE TICKET HOUSE', front: 'N', architecture: 'ticket-pavilion', x: 38, z: 80, width: 26, depth: 20, height: 9, bay: { x: 38, z: 60, yaw: -Math.PI / 2 } }),
  physical({ id: 'campus', view: 'campus', title: 'Campus Navigation Center', sign: 'CAMPUS MAP', section: 'CAMPUS MAP', subtitle: 'THE SURVEY STUDIO', front: 'S', architecture: 'folded-roof', x: -38, z: -82, width: 30, depth: 22, height: 12, bay: { x: -38, z: -60, yaw: Math.PI / 2 } }),
  physical({ id: 'schedule', view: 'schedule', title: 'Schedule Station', sign: 'SCHEDULE', section: 'SCHEDULE', subtitle: 'THE TIMETABLE HALL', front: 'S', architecture: 'station-mast', x: 38, z: -82, width: 28, depth: 20, height: 17, bay: { x: 38, z: -60, yaw: Math.PI / 2 } }),
  physical({ id: 'media', view: 'gallery', title: 'Media Garage', sign: 'MEDIA GARAGE', section: 'GALLERY', subtitle: 'THE CONTACT WORKSHOP', front: 'E', architecture: 'garage-loft', x: -112, z: -28, width: 30, depth: 24, height: 11, bay: { x: -86, z: -28, yaw: 0 } }),
  physical({ id: 'arcade', view: 'games', title: 'Game Arcade', sign: 'GAME ARCADE', section: 'GAMES', subtitle: 'THE PLAY SHED', front: 'W', architecture: 'sawtooth', x: 112, z: -28, width: 28, depth: 24, height: 12, bay: { x: 86, z: -28, yaw: Math.PI } }),
  physical({ id: 'tsdc', view: 'college', title: 'TSDC Building', sign: 'TSDC', section: 'COLLEGE INFORMATION', subtitle: 'THE COLLEGE PAVILION', front: 'E', architecture: 'terraced-pavilion', x: -112, z: 22, width: 30, depth: 28, height: 14, bay: { x: -86, z: 22, yaw: 0 } }),
];
export const DESTINATIONS = STORES.filter(s => s.inWorld);
export const getStore = id => STORES.find(s => s.id === id) || null;
export function insideZone(car, store, includeSpeed = true) {
  const zone = store?.interactionZone;
  return !!zone && Math.abs(car.x - zone.x) <= zone.halfWidth && Math.abs(car.z - zone.z) <= zone.halfDepth && (!includeSpeed || Math.abs(car.speed) <= zone.maxSpeed);
}
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const angleDelta = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

import { mediaUrl, webUrl } from '../../city/content/Html.js';
import { verifiedEvents } from '../../city/content/ProgrammeData.js';

const unit = n => Number.isFinite(n) && n >= 0 && n <= 1;
export function hotspotBounds(shape) {
  if (shape?.type === 'rect' && [shape.x, shape.y, shape.width, shape.height].every(unit) && shape.width > 0 && shape.height > 0 && shape.x + shape.width <= 1.000002 && shape.y + shape.height <= 1.000002) return { x: shape.x, y: shape.y, width: shape.width, height: shape.height };
  if (shape?.type === 'polygon' && Array.isArray(shape.points) && shape.points.length >= 3 && shape.points.length <= 128 && shape.points.every(p => Array.isArray(p) && p.length === 2 && p.every(unit))) {
    const xs = shape.points.map(p => p[0]), ys = shape.points.map(p => p[1]);
    const area = Math.abs(shape.points.reduce((n, p, i, points) => { const q = points[(i + 1) % points.length]; return n + p[0] * q[1] - q[0] * p[1]; }, 0));
    if (area > .000001) return { x: Math.min(...xs), y: Math.min(...ys), width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys) };
  }
  throw Error('Hotspots must be valid image-relative rectangles or polygons in the range 0–1.');
}
export const verifiedFloor = floor => floor?.status === 'verified' && !!mediaUrl(floor.image?.src) && !!webUrl(floor.sourceUrl);
export function indexCampus(data) {
  if (data?.schemaVersion !== 2 || !Array.isArray(data.buildings) || !data.buildings.length) throw Error('Campus map schema 2 with at least one building is required.');
  const buildings = new Map(), floors = new Map(), rooms = new Map(), allIds = new Set();
  const claim = item => { if (!item || typeof item.id !== 'string' || !/^[a-zA-Z0-9_-]{1,100}$/.test(item.id) || allIds.has(item.id) || !item.name) throw Error('Campus entries need unique stable IDs and names.'); allIds.add(item.id); };
  for (const building of data.buildings) {
    claim(building); buildings.set(building.id, building);
    if (!Array.isArray(building.floors) || !building.floors.length) throw Error('Each campus building needs a floor.');
    for (const floor of building.floors) {
      claim(floor);
      if (![floor.image?.width, floor.image?.height].every(n => Number.isFinite(n) && n > 0 && n <= 20000) || floor.image.src && !mediaUrl(floor.image.src)) throw Error('Floor image dimensions or URL are invalid.');
      if (floor.status === 'verified' && !verifiedFloor(floor)) throw Error('Verified floors need an approved image and HTTPS source reference.');
      const entry = { floor, building }; floors.set(floor.id, entry);
      for (const room of floor.rooms || []) {
        claim(room); const bounds = hotspotBounds(room.hotspot);
        if (verifiedFloor(floor) && room.status !== 'verified') throw Error('Demonstration rooms cannot be overlaid on a verified floor image.');
        rooms.set(room.id, { ...entry, room, bounds });
      }
      for (const area of floor.areas || []) hotspotBounds(area.hotspot);
    }
  }
  return { data, buildings, floors, rooms };
}
export function resolveCampusRoute(index, route = {}) {
  const requestedRoom = index.rooms.get(route.roomId), requestedFloor = index.floors.get(route.floorId), requestedBuilding = index.buildings.get(route.buildingId);
  const fallback = index.floors.get(index.data.defaultFloorId) || index.floors.values().next().value;
  const entry = requestedRoom || requestedFloor || (requestedBuilding ? index.floors.get(requestedBuilding.floors[0].id) : fallback);
  return { buildingId: entry.building.id, floorId: entry.floor.id, roomId: requestedRoom?.room.id || null,
    warning: route.roomId && !requestedRoom ? 'That room link is unavailable. Showing a valid floor instead.' : route.floorId && !requestedFloor ? 'That floor link is unavailable. Showing a valid floor instead.' : '' };
}
export function campusMarkers(index, programme = {}) {
  const markers = (index.data.markers || []).filter(m => m.status === 'demonstration' && index.rooms.has(m.roomId) && !verifiedFloor(index.rooms.get(m.roomId).floor)).map(m => ({ ...m, kind: 'demonstration' }));
  const published = verifiedEvents(programme), seen = new Set();
  for (const event of published) {
    const venues = [...(event.sessions || []).map(s => s.venue), ...(index.data.markers || []).filter(m => m.status === 'verified' && m.eventId === event.id).map(m => ({ roomId: m.roomId }))];
    for (const venue of venues) {
      const entry = index.rooms.get(venue?.roomId), key = `${event.id}:${venue?.roomId}`;
      if (!entry || !verifiedFloor(entry.floor) || entry.room.status !== 'verified' || seen.has(key)) continue;
      seen.add(key); markers.push({ id: key, eventId: event.id, roomId: entry.room.id, title: event.title, kind: 'verified', sourceUrl: event.sourceUrl });
    }
  }
  return markers;
}
export function searchCampus(index, query, markers = []) {
  const words = String(query || '').trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  return [...index.rooms.values()].filter(({ room, floor, building }) => {
    const text = [room.id, room.name, room.department, ...(room.aliases || []), floor.name, building.name, ...markers.filter(m => m.roomId === room.id).map(m => m.title)].join(' ').toLocaleLowerCase();
    return words.every(word => text.includes(word));
  });
}

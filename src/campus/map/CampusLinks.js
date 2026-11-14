export function readCampusLink(hash = '') {
  if (hash.split('?')[0] !== '#store/campus') return {};
  const query = new URLSearchParams(hash.split('?')[1] || '');
  const id = name => { const value = query.get(name); return value && /^[a-zA-Z0-9_-]{1,100}$/.test(value) ? value : null; };
  return { buildingId: id('building'), floorId: id('floor'), roomId: id('room') };
}
export function campusHash({ buildingId, floorId, roomId } = {}) {
  const query = new URLSearchParams();
  if (buildingId) query.set('building', buildingId);
  if (floorId) query.set('floor', floorId);
  if (roomId) query.set('room', roomId);
  return '#store/campus' + (query.size ? '?' + query.toString() : '');
}

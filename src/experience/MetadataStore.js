/* =========================================================================
   ENVISION / CAMPUS METADATA STORE
   The stable contract between the interaction system and any geometry:
   building → floor → room → event anchor. Geometry can be swapped, these
   IDs cannot. Nothing here is a surveyed TSDC plan.
   ========================================================================= */

export const CONFIG_URL = 'data/campus.config.json';

export class MetadataStore {
  constructor(config) {
    if (!config || !Array.isArray(config.buildings)) {
      throw new Error('Campus config is missing a buildings array.');
    }
    this.raw = config;
    this.campusId = config.campusId || 'unknown-campus';
    this.status = config.status || 'prototype';
    this.verified = Boolean(config.verified);
    this.disclaimer = config.disclaimer || 'Temporary procedural architecture. Not a surveyed TSDC campus.';
    this.units = config.units || 'metres';
    this.site = config.site || {};
    this.views = config.views || {};
    this.defaultView = config.defaultView || null;
    this.tracks = config.tracks || {};

    this.buildings = config.buildings;
    this.buildingById = new Map();
    this.floorById = new Map();
    this.roomById = new Map();
    this.roomsByFloor = new Map();
    this.roomsByBuilding = new Map();
    this.eventLocations = Array.isArray(config.eventLocations) ? config.eventLocations : [];
    this.eventById = new Map(this.eventLocations.map((event) => [event.id, event]));
    this._flatten();
    this.stats = this.#stats();
  }

  static async load(url = CONFIG_URL) {
    const response = await fetch(url, { cache: 'no-store' });
    if (!response.ok) throw new Error(`Could not load ${url}: HTTP ${response.status}`);
    const config = await response.json();
    return new MetadataStore(config);
  }

  _flatten() {
    for (const building of this.buildings) {
      this.buildingById.set(building.id, building);
      building.floors = Array.isArray(building.floors) ? building.floors : [];
      building._totalHeight = building.floors.reduce(
        (max, floor) => Math.max(max, ((floor.level || 0) + 1) * (building.floorHeight || 4.2)),
        0
      );
      this.roomsByBuilding.set(building.id, []);

      for (const floor of building.floors) {
        floor.buildingId = building.id;
        floor._building = building;
        this.floorById.set(floor.id, floor);
        this.roomsByFloor.set(floor.id, []);
        floor.rooms = Array.isArray(floor.rooms) ? floor.rooms : [];

        for (const room of floor.rooms) {
          room.buildingId = building.id;
          room.floorId = floor.id;
          room._building = building;
          room._floor = floor;
          this.roomById.set(room.id, room);
          this.roomsByFloor.get(floor.id).push(room);
          this.roomsByBuilding.get(building.id).push(room);
        }
      }
    }
  }

  #stats() {
    const floors = [...this.floorById.values()];
    return {
      buildings: this.buildings.length,
      floors: floors.length,
      rooms: this.roomById.size,
      events: this.eventLocations.length,
    };
  }

  getBuilding(id) { return this.buildingById.get(id) || null; }
  getFloor(id) { return this.floorById.get(id) || null; }
  getRoom(id) { return this.roomById.get(id) || null; }
  getEvent(id) { return this.eventById.get(id) || null; }

  getBuildingForFloor(floorId) {
    const floor = this.getFloor(floorId);
    return floor ? this.getBuilding(floor.buildingId) : null;
  }

  getFloorForRoom(roomId) {
    const room = this.getRoom(roomId);
    return room ? this.getFloor(room.floorId) : null;
  }

  getBuildingForRoom(roomId) {
    const room = this.getRoom(roomId);
    return room ? this.getBuilding(room.buildingId) : null;
  }

  getFloors(buildingId) {
    return this.getBuilding(buildingId)?.floors || [];
  }

  getRooms(floorId) {
    return this.roomsByFloor.get(floorId) || [];
  }

  findRoom(query) {
    if (!query) return null;
    const exact = this.roomById.get(query);
    if (exact) return exact;
    const q = String(query).trim().toLowerCase();
    return [...this.roomById.values()].find(
      (room) => room.id.toLowerCase() === q || room.name.toLowerCase() === q
    ) || null;
  }

  findEvent(query) {
    if (!query) return null;
    const exact = this.eventById.get(query);
    if (exact) return exact;
    const q = String(query).trim().toLowerCase();
    return this.eventLocations.find((event) => event.id.toLowerCase() === q) || null;
  }

  getEventForRoom(roomId) {
    return this.eventLocations.find((event) => event.roomId === roomId) || null;
  }

  getEventsForBuilding(buildingId) {
    return this.eventLocations.filter((event) => event.buildingId === buildingId);
  }

  locateEvent(event) {
    if (!event) return null;
    if (event.position) {
      return { x: event.position[0], y: event.position[1] || 0, z: event.position[2] || 0 };
    }
    const building = this.getBuilding(event.buildingId);
    const floor = this.getFloor(event.floorId);
    const room = this.getRoom(event.roomId);
    if (!building || !floor) return null;
    const levelY = (floor.level || 0) * (building.floorHeight || 4.2);
    return {
      x: building.position[0] + (room?.x || 0),
      y: levelY + (room ? 2.6 : 1.6),
      z: building.position[2] + (room?.z || 0),
    };
  }

  roomWorldPosition(room) {
    const building = this.getBuilding(room.buildingId);
    const floor = this.getFloor(room.floorId);
    if (!building || !floor) return null;
    const baseY = (floor.level || 0) * (building.floorHeight || 4.2);
    return {
      x: building.position[0] + room.x,
      y: baseY,
      z: building.position[2] + room.z,
    };
  }

  floorWorldPosition(floor) {
    const building = this.getBuilding(floor.buildingId);
    if (!building) return null;
    return {
      x: building.position[0],
      y: (floor.level || 0) * (building.floorHeight || 4.2),
      z: building.position[2],
    };
  }
}

export default MetadataStore;

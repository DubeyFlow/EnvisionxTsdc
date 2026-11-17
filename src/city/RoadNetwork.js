import { distance, DESTINATIONS } from './config.js';
import { DenseGroundQuery } from './neon/DenseGroundQuery.js';
import { CROSS_STREETS,DIAGONAL_STREET } from './neon/DenseLayout.js';

export function segmentProjection(p, a, b) {
  const dx = b.x - a.x, dz = b.z - a.z;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1)));
  return { x: a.x + dx * t, z: a.z + dz * t };
}

// Connected source-street centrelines for A* and the mini-map. Exact extracted
// source-ground triangles define collision clearance, independently of graph width.
export class RoadNetwork {
  constructor() {
    this.nodes = []; this.edges = []; this.paths = []; this.lookup = new Map(); this.closedEdges = new Set(); this.revision = 0;
    const p = (x, z) => ({ x, z });
    // Native boulevard and six cross streets; exact source triangles define containment.
    const spine=[...new Set([-115,...CROSS_STREETS,115,...DESTINATIONS.flatMap(d=>[d.driveway[0].x,d.driveway.at(-1).x])])].sort((a,b)=>a-b);
    this.addPath(spine.map(x=>p(x,0)),4.1);
    for(let i=0;i<CROSS_STREETS.length;i++)this.addPath([p(CROSS_STREETS[i],-56),p(CROSS_STREETS[i],0),p(CROSS_STREETS[i],55)],i===0?4.3:2.5);
    this.addPath(DIAGONAL_STREET,4);
    for(const store of DESTINATIONS)this.addPath(store.driveway,1.1,'bay');
    // Split any T-junction landing in a previously existing edge (e.g. x=-48).
    this.connectJunctions();
  }
  node(p) {
    const key = `${p.x.toFixed(4)},${p.z.toFixed(4)}`;
    if (this.lookup.has(key)) return this.lookup.get(key);
    const id = this.nodes.length; this.nodes.push({ id, ...p, links: [] }); this.lookup.set(key, id); return id;
  }
  link(a, b) {
    if (a === b || this.nodes[a].links.includes(b)) return;
    this.nodes[a].links.push(b); this.nodes[b].links.push(a);
    this.edges.push({ a: this.nodes[a], b: this.nodes[b] });
  }
  addPath(points, halfWidth, kind = 'road') {
    this.surfaceQuery=null;
    const samples = [];
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i], b = points[i + 1], n = Math.max(1, Math.ceil(distance(a, b) / 2));
      for (let j = 0; j < n; j++) samples.push({ x: a.x + (b.x - a.x) * j / n, z: a.z + (b.z - a.z) * j / n });
    }
    samples.push(points.at(-1));
    const ids = samples.map(v => this.node(v));
    for (let i = 1; i < ids.length; i++) this.link(ids[i - 1], ids[i]);
    this.paths.push({ points: samples, halfWidth, kind });
  }
  connectJunctions() {
    // Rebuild graph edges split by all existing nodes lying on them.
    const edges = [...this.edges]; this.edges = [];
    this.nodes.forEach(n => { n.links = []; });
    for (const { a, b } of edges) {
      const nodes = this.nodes.filter(n => distance(segmentProjection(n, a, b), n) < .001).sort((p, q) => distance(p, a) - distance(q, a));
      for (let i = 1; i < nodes.length; i++) this.link(nodes[i - 1].id, nodes[i].id);
    }
  }
  nearest(p) { return this.nodes.reduce((best, n) => distance(p, n) < distance(p, best) ? n : best, this.nodes[0]); }
  contains(x, z, radius = 0) {
    return this.surface().contains(x,z,radius);
  }
  surface(){return this.surfaceQuery??=new DenseGroundQuery();}
  edgeKey(a, b) { return a < b ? `${a}:${b}` : `${b}:${a}`; }
  setEdgeClosed(a, b, closed = true) {
    const key = this.edgeKey(a, b);
    if (closed) this.closedEdges.add(key); else this.closedEdges.delete(key);
    this.revision++;
  }
  route(start, goal, { edgeAllowed = () => true } = {}) {
    const a = this.nearest(start), b = this.nearest(goal), open = new Set([a.id]), g = new Map([[a.id, 0]]), parent = new Map();
    while (open.size) {
      const id = [...open].reduce((best, n) => (g.get(n) + distance(this.nodes[n], b)) < (g.get(best) + distance(this.nodes[best], b)) ? n : best);
      if (id === b.id) { const route = []; let k = id; while (k !== undefined) { route.unshift(this.nodes[k]); k = parent.get(k); } return route.map(n => ({ x: n.x, z: n.z })); }
      open.delete(id);
      for (const next of this.nodes[id].links) {
        const from = this.nodes[id], to = this.nodes[next], dx = to.x - from.x, dz = to.z - from.z;
        if (this.closedEdges.has(this.edgeKey(id, next)) || !edgeAllowed(from, to)) continue;
        // Start by moving forwards, and approach the parking pose in its intended direction.
        // This prevents a freshly parked car trying to drive a route backwards in place.
        if (id === a.id && Number.isFinite(start.yaw) && dx * Math.sin(start.yaw) - dz * Math.cos(start.yaw) < .1) continue;
        if (next === b.id && Number.isFinite(goal.yaw) && dx * Math.sin(goal.yaw) - dz * Math.cos(goal.yaw) < .1) continue;
        const cost = g.get(id) + distance(this.nodes[id], this.nodes[next]);
        if (cost < (g.get(next) ?? Infinity)) { g.set(next, cost); parent.set(next, id); open.add(next); }
      }
    }
    return null;
  }
}

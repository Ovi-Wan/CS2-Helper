// Map floor plans and walking routes, built from the game's navigation mesh.
import { calloutNames } from "../data/callouts";

const loaders = import.meta.glob("../data/geometry/*.json");
const cache = new Map();

// Height that separates the two radar levels.
const CUTOFFS = { nuke: -495 };

export const RUN_SPEED = 250; // units per second with a knife out

export function loadGeometry(mapId) {
  if (!cache.has(mapId)) {
    const load = loaders[`../data/geometry/${mapId}.json`];
    if (!load) return Promise.reject(new Error(`No geometry for ${mapId}`));
    const job = load().then((mod) => prepare(mapId, mod.default));
    job.catch(() => cache.delete(mapId));
    cache.set(mapId, job);
  }
  return cache.get(mapId);
}

function prepare(mapId, raw) {
  const tiles = [];
  for (let i = 0; i < raw.tiles.length; i += 7) {
    const [x0, y0, x1, y1, z, bottom, place] = raw.tiles.slice(i, i + 7);
    tiles.push({ i: i / 7, x0, y0, x1, y1, z, bottom, place, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 });
  }
  const next = tiles.map(() => []);
  for (let i = 0; i < raw.edges.length; i += 2) next[raw.edges[i]].push(raw.edges[i + 1]);

  const places = raw.places.map(([area, x, y, z], index) => {
    const [name, ...aka] = calloutNames(mapId, area);
    return { index, area, name, aka, x, y, z };
  });
  // No prototype, so a link with ?at=constructor finds nothing.
  const byArea = Object.assign(Object.create(null), Object.fromEntries(places.map((p) => [p.area, p])));
  // A place is hidden when most of its floor has another floor above it, so it can't be clicked.
  const near = neighbours(tiles);
  for (const t of tiles) {
    t.covered = near[t.i].some((j) => {
      const u = tiles[j];
      return u.z > t.z + 90 && t.cx > u.x0 && t.cx < u.x1 && t.cy > u.y0 && t.cy < u.y1;
    });
  }
  for (const p of places) {
    const own = tiles.filter((t) => t.place === p.index);
    p.tileCount = own.length;
    p.hidden = own.filter((t) => t.covered).length > own.length * 0.5;
  }
  return { mapId, cutoff: CUTOFFS[mapId], base: raw.base, bounds: raw.bounds, tiles, near, next, places, byArea };
}

// For every tile, the ones that touch or overlap it. Uses a coarse grid so big maps stay quick.
function neighbours(tiles) {
  const CELL = 200;
  const grid = new Map();
  const cells = (t, fn) => {
    for (let x = Math.floor((t.x0 - 2) / CELL); x <= Math.floor((t.x1 + 2) / CELL); x++)
      for (let y = Math.floor((t.y0 - 2) / CELL); y <= Math.floor((t.y1 + 2) / CELL); y++) fn(x * 1000 + y);
  };
  for (const t of tiles) {
    cells(t, (key) => {
      if (grid.has(key)) grid.get(key).push(t.i);
      else grid.set(key, [t.i]);
    });
  }
  return tiles.map((t) => {
    const found = new Set();
    cells(t, (key) => {
      for (const j of grid.get(key)) {
        const u = tiles[j];
        if (j !== t.i && u.x0 <= t.x1 + 2 && u.x1 >= t.x0 - 2 && u.y0 <= t.y1 + 2 && u.y1 >= t.y0 - 2) found.add(j);
      }
    });
    return [...found];
  });
}

export function tileAt(geo, x, y, z) {
  let best = null;
  let bestScore = Infinity;
  for (const t of geo.tiles) {
    const dx = Math.max(t.x0 - x, 0, x - t.x1);
    const dy = Math.max(t.y0 - y, 0, y - t.y1);
    const score = Math.hypot(dx, dy) * 4 + (z == null ? -t.z * 0.01 : Math.abs(t.z - z));
    if (score < bestScore) {
      bestScore = score;
      best = t;
    }
  }
  return best;
}

export function areaTile(geo, area) {
  const p = geo.byArea[area];
  return p ? tileAt(geo, p.x, p.y, p.z) : null;
}

// Dijkstra over the nav tiles, then the path is pulled tight across the doorways between them.
export function findRoute(geo, fromTile, toTile) {
  const { tiles, next } = geo;
  const dist = new Float64Array(tiles.length).fill(Infinity);
  const prev = new Int32Array(tiles.length).fill(-1);
  const heap = [[0, fromTile.i]];
  dist[fromTile.i] = 0;

  while (heap.length) {
    const [d, u] = heapPop(heap);
    if (u === toTile.i) break;
    if (d > dist[u]) continue;
    const a = tiles[u];
    for (const v of next[u]) {
      const b = tiles[v];
      const nd = d + Math.hypot(a.cx - b.cx, a.cy - b.cy) + Math.max(0, b.z - a.z) * 0.5;
      if (nd < dist[v]) {
        dist[v] = nd;
        prev[v] = u;
        heapPush(heap, [nd, v]);
      }
    }
  }
  if (dist[toTile.i] === Infinity) return null;

  const chain = [];
  for (let i = toTile.i; i !== -1; i = prev[i]) chain.unshift(tiles[i]);

  const doors = [];
  for (let i = 0; i < chain.length - 1; i++) {
    const a = chain[i];
    const b = chain[i + 1];
    doors.push({
      x0: Math.min(Math.max(a.x0, b.x0), Math.min(a.x1, b.x1)),
      x1: Math.max(Math.max(a.x0, b.x0), Math.min(a.x1, b.x1)),
      y0: Math.min(Math.max(a.y0, b.y0), Math.min(a.y1, b.y1)),
      y1: Math.max(Math.max(a.y0, b.y0), Math.min(a.y1, b.y1)),
      z: Math.max(a.z, b.z),
    });
  }
  const pts = [
    [fromTile.cx, fromTile.cy, fromTile.z],
    ...doors.map((d) => [(d.x0 + d.x1) / 2, (d.y0 + d.y1) / 2, d.z]),
    [toTile.cx, toTile.cy, toTile.z],
  ];
  for (let pass = 0; pass < 60; pass++) {
    for (let i = 1; i < pts.length - 1; i++) {
      const p = pts[i - 1];
      const n = pts[i + 1];
      const d = doors[i - 1];
      const lenP = Math.hypot(pts[i][0] - p[0], pts[i][1] - p[1]);
      const lenN = Math.hypot(n[0] - pts[i][0], n[1] - pts[i][1]);
      const k = lenP + lenN ? lenP / (lenP + lenN) : 0.5;
      pts[i][0] = clamp(p[0] + (n[0] - p[0]) * k, d.x0, d.x1);
      pts[i][1] = clamp(p[1] + (n[1] - p[1]) * k, d.y0, d.y1);
    }
  }
  let length = 0;
  for (let i = 1; i < pts.length; i++) length += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);

  const through = [];
  for (const t of chain) {
    if (t.place >= 0 && through.at(-1) !== t.place) through.push(t.place);
  }
  return { points: pts, length, seconds: length / RUN_SPEED, through };
}

export function routeBetween(geo, fromArea, toArea) {
  const a = areaTile(geo, fromArea);
  const b = areaTile(geo, toArea);
  return a && b ? findRoute(geo, a, b) : null;
}

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

function heapPush(h, item) {
  h.push(item);
  let i = h.length - 1;
  while (i > 0) {
    const p = (i - 1) >> 1;
    if (h[p][0] <= h[i][0]) break;
    [h[p], h[i]] = [h[i], h[p]];
    i = p;
  }
}

function heapPop(h) {
  const top = h[0];
  const last = h.pop();
  if (h.length) {
    h[0] = last;
    let i = 0;
    for (;;) {
      const l = 2 * i + 1;
      const r = l + 1;
      let m = i;
      if (l < h.length && h[l][0] < h[m][0]) m = l;
      if (r < h.length && h[r][0] < h[m][0]) m = r;
      if (m === i) break;
      [h[m], h[i]] = [h[i], h[m]];
      i = m;
    }
  }
  return top;
}

// Where a lineup starts and lands, in game coordinates.
export function landingPoint(geo, area) {
  const place = geo.byArea[area];
  if (!place) return null;
  if (geo.mapId === "mirage" && area === "SnipersNest") {
    // Window smokes land on the sill facing Mid, not in the middle of the room behind it.
    const mid = geo.byArea.Middle;
    const sill = geo.tiles
      .filter((t) => t.place === place.index)
      .sort((a, b) => Math.hypot(a.cx - mid.x, a.cy - mid.y) - Math.hypot(b.cx - mid.x, b.cy - mid.y))[0];
    return [sill.cx, sill.cy, sill.z];
  }
  return [place.x, place.y, place.z];
}

export function startPoint(geo, lineup) {
  if (lineup.position) {
    const { x, y, z } = lineup.position;
    return [x, y, tileAt(geo, x, y, z)?.z ?? z];
  }
  const place = lineup.origin && geo.byArea[lineup.origin];
  return place ? [place.x, place.y, place.z] : null;
}

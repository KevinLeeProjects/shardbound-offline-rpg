'use strict';
// ---------- tiles & objects ----------
const TL = { DEEP: 0, SHALLOW: 1, SAND: 2, GRASS: 3, DARK: 4, ASH: 5, MAGMA: 6, LAVA: 7, FLOOR: 8, WALL: 9, DFLOOR: 10, DWALL: 11, REEF: 12, MUD: 13, SNOW: 14, DUNE: 15, CAVE: 16, SPORE: 17, VOID: 18, ICE: 19 };
const OB = { NONE: 0, TREE: 1, PINE: 2, ROCK: 3, DEAD: 4, BUSH: 5, FLOWER: 6, CRYSTAL: 7, BONES: 8, PALM: 9, PILLAR: 10, TORCH: 11, TUFT: 12, FOUNTAIN: 13, CORAL: 14, SNOWPINE: 15, CACTUS: 16, SHROOM: 17, STARSHARD: 18, REED: 19, SHELL: 20 };
const BLOCK_OBJ = new Set([OB.TREE, OB.PINE, OB.ROCK, OB.DEAD, OB.PALM, OB.PILLAR, OB.CRYSTAL, OB.FOUNTAIN, OB.CORAL, OB.SNOWPINE, OB.CACTUS, OB.SHROOM, OB.STARSHARD]);
const TILE_COL = ['#1f4f8c', '#3f88c6', '#e2cd92', '#5ea449', '#3a5b3d', '#78716b', '#3c2b29', '#ff5a1a', '#6c6880', '#2a2738', '#4a4a44', '#26261f', '#e9b7a4', '#4f5f36', '#e4edf4', '#dcae62', '#393d63', '#4d3756', '#1d1938', '#a9d6ef'];
const TILE_ORDER = [0, 1, 3, 5, 6, 4, 4, 2, 9, 9, 9, 9, 3, 5, 7, 4, 4, 5, 4, 2];   // higher spills over lower at tile edges
const isDungeonTile = t => t >= TL.FLOOR && t <= TL.DWALL;
// base ground for each region of The Wilds (by zone index)
const ZONE_TILE = [TL.SAND, TL.GRASS, TL.DARK, TL.ASH, TL.MAGMA, TL.REEF, TL.MUD, TL.SNOW, TL.DUNE, TL.CAVE, TL.SPORE, TL.VOID];
// rings from the outer shore (0) to the core (5): the distance from the centre where each one starts
const RING_EDGE = [0.85, 0.71, 0.56, 0.38, 0.2, -1];
const RING_TURN = [0, 1.3, 2.6, 1.1, 3.7, 0];   // turns each ring's split so the regions come out a similar size
const CH = 16;   // tiles per cached chunk

class GameMap {
  constructor(kind, w, h, seed) {
    this.kind = kind; this.w = w; this.h = h; this.seed = seed;
    this.tiles = new Uint8Array(w * h); this.objs = new Uint8Array(w * h); this.zone = new Uint8Array(w * h).fill(255);
    this.chunks = new Map(); this.spawns = []; this.theme = null; this.lights = [];
  }
  t(tx, ty) { if (tx < 0 || ty < 0 || tx >= this.w || ty >= this.h) return this.kind === 'realm' ? TL.DEEP : TL.DWALL; return this.tiles[ty * this.w + tx]; }
  o(tx, ty) { if (tx < 0 || ty < 0 || tx >= this.w || ty >= this.h) return 0; return this.objs[ty * this.w + tx]; }
  blocked(tx, ty) { const t = this.t(tx, ty); return t === TL.DEEP || t === TL.WALL || t === TL.DWALL || BLOCK_OBJ.has(this.o(tx, ty)); }
  shotBlocked(tx, ty) { const t = this.t(tx, ty); return t === TL.WALL || t === TL.DWALL || BLOCK_OBJ.has(this.o(tx, ty)); }
  zoneAt(x, y) { const tx = Math.floor(x / T), ty = Math.floor(y / T); if (tx < 0 || ty < 0 || tx >= this.w || ty >= this.h) return 255; return this.zone[ty * this.w + tx]; }
  tileAtPx(x, y) { return this.t(Math.floor(x / T), Math.floor(y / T)); }
  walkable(tx, ty) { const t = this.t(tx, ty); return !this.blocked(tx, ty) && t !== TL.LAVA && t !== TL.SHALLOW; }
  randomSpot(filter, tries = 400) {
    for (let i = 0; i < tries; i++) {
      const tx = Math.floor(Math.random() * this.w), ty = Math.floor(Math.random() * this.h);
      if (this.walkable(tx, ty) && filter(tx, ty)) return { x: tx * T + T / 2, y: ty * T + T / 2 };
    }
    return null;
  }
  clearObjs(cx, cy, r) { for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.objs[y * this.w + x] = 0; }
}

// circle-vs-tile movement with sliding
function moveCircle(m, e, dx, dy) {
  const r = e.r * 0.8;
  const hit = (x, y) => {
    const x0 = Math.floor((x - r) / T), x1 = Math.floor((x + r) / T), y0 = Math.floor((y - r) / T), y1 = Math.floor((y + r) / T);
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (m.blocked(tx, ty)) return true;
    return false;
  };
  let moved = false;
  if (dx && !hit(e.x + dx, e.y)) { e.x += dx; moved = true; }
  if (dy && !hit(e.x, e.y + dy)) { e.y += dy; moved = true; }
  return moved;
}

// ---------- realm generation ----------
function genRealm(seed) {
  const W = 480, H = 480, m = new GameMap('realm', W, H, seed);
  const rings = RING_EDGE.map((e, r) => zonesInRing(r));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const nx = (x + 0.5) / W * 2 - 1, ny = (y + 0.5) / H * 2 - 1;
    const d = Math.hypot(nx, ny) + (fbm(x * 0.018, y * 0.018, seed, 4) - 0.5) * 0.2;
    let t, z = 255;
    if (d > 0.98) t = TL.DEEP; else if (d > 0.94) t = TL.SHALLOW;
    else {
      let ring = 0; while (d <= RING_EDGE[ring]) ring++;
      const list = rings[ring];
      // regions in the same ring sit side by side, split by angle (with wobbly borders)
      const ang = Math.atan2(ny, nx) + (fbm(x * 0.012 + 200, y * 0.012 + 200, seed + 7, 3) - 0.5) * 0.7;
      const frac = (((ang - RING_TURN[ring]) / TAU) % 1 + 1) % 1;
      z = list[Math.min(list.length - 1, Math.floor(frac * list.length))];
      t = ZONE_TILE[z];
    }
    const f2 = fbm(x * 0.045 + 50, y * 0.045 + 50, seed + 5, 3);
    if ((z === 1 || z === 2) && f2 < 0.27) t = TL.SHALLOW;
    if (z === 6 && f2 < 0.37) t = TL.SHALLOW;
    if (z === 5 && f2 < 0.22) t = TL.SHALLOW;
    if (z === 7 && f2 < 0.3) t = TL.ICE;
    if (z === 4 && f2 < 0.33) t = TL.LAVA;
    if (z === 3 && f2 < 0.22) t = TL.LAVA;
    const i = y * W + x;
    m.tiles[i] = t; m.zone[i] = z;
    if (t === TL.SHALLOW || t === TL.DEEP || t === TL.LAVA) continue;
    const f3 = fbm(x * 0.08, y * 0.08, seed + 9, 3), r = hash2(x, y, seed + 3);
    let o = 0;
    if (z === 0) o = r < 0.012 ? OB.PALM : r < 0.022 ? OB.ROCK : r < 0.05 ? OB.TUFT : 0;
    else if (z === 1) o = (f3 > 0.6 && r < 0.42) || r < 0.018 ? OB.TREE : r < 0.06 ? OB.FLOWER : r < 0.09 ? OB.BUSH : r < 0.16 ? OB.TUFT : 0;
    else if (z === 2) o = (f3 > 0.52 && r < 0.48) || r < 0.035 ? OB.PINE : r < 0.07 ? OB.BUSH : r < 0.09 ? OB.BONES : r < 0.15 ? OB.TUFT : 0;
    else if (z === 3) o = r < 0.03 ? OB.DEAD : r < 0.06 ? OB.ROCK : r < 0.085 ? OB.BONES : 0;
    else if (z === 4) o = r < 0.035 ? OB.ROCK : r < 0.05 ? OB.CRYSTAL : r < 0.07 ? OB.BONES : 0;
    else if (z === 5) o = r < 0.022 ? OB.CORAL : r < 0.03 ? OB.ROCK : r < 0.055 ? OB.SHELL : r < 0.09 ? OB.TUFT : 0;
    else if (z === 6) o = (f3 > 0.64 && r < 0.25) || r < 0.022 ? OB.DEAD : r < 0.13 ? OB.REED : r < 0.15 ? OB.BUSH : 0;
    else if (z === 7) o = (f3 > 0.55 && r < 0.42) || r < 0.03 ? OB.SNOWPINE : t === TL.ICE ? 0 : r < 0.05 ? OB.ROCK : r < 0.065 ? OB.BONES : 0;
    else if (z === 8) o = r < 0.016 ? OB.CACTUS : r < 0.026 ? OB.ROCK : r < 0.045 ? OB.BONES : r < 0.065 ? OB.TUFT : 0;
    else if (z === 9) o = (f3 > 0.66 && r < 0.2) || r < 0.03 ? OB.CRYSTAL : r < 0.06 ? OB.ROCK : 0;
    else if (z === 10) o = (f3 > 0.6 && r < 0.32) || r < 0.025 ? OB.SHROOM : r < 0.07 ? OB.TUFT : r < 0.085 ? OB.BONES : 0;
    else if (z === 11) o = r < 0.022 ? OB.STARSHARD : r < 0.042 ? OB.ROCK : r < 0.06 ? OB.BONES : r < 0.08 ? OB.TUFT : 0;
    m.objs[i] = o;
  }
  // spawn on the southern beach
  const cx = W >> 1;
  let sy = H - 1;
  while (sy > 0 && m.zone[sy * W + cx] !== 0) sy--;
  sy -= 3;
  m.clearObjs(cx, sy, 3);
  for (let y = sy - 1; y <= sy + 1; y++) for (let x = cx - 1; x <= cx + 1; x++) m.tiles[y * W + x] = TL.SAND;
  m.spawn = { x: cx * T + T / 2, y: sy * T + T / 2 };
  m.name = 'The Wilds';
  return m;
}

// ---------- hub ----------
function genHub() {
  const W = 26, H = 18, m = new GameMap('hub', W, H, 7);
  m.theme = { floor: '#5f5a72', floor2: '#68637c', wall: '#1e1b2c', wallTop: '#4a4462', accent: '#ffd06a' };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const edge = x < 2 || y < 2 || x >= W - 2 || y >= H - 2;
    m.tiles[y * W + x] = edge ? TL.DWALL : TL.DFLOOR;
    m.zone[y * W + x] = 255;
  }
  m.objs[9 * W + 13] = OB.FOUNTAIN;
  for (const [x, y] of [[5, 5], [20, 5], [5, 12], [20, 12]]) m.objs[y * W + x] = OB.PILLAR;
  for (const x of [3, 8, 17, 22]) { m.objs[2 * W + x] = OB.TORCH; m.lights.push({ x: x * T + 16, y: 2 * T + 10, r: 110 }); }
  for (const [x, y] of [[4, 8], [9, 14], [16, 3], [21, 14], [11, 6], [15, 12]]) m.objs[y * W + x] = OB.TUFT;
  m.spawn = { x: 13 * T + 16, y: 12 * T };
  m.features = { enchant: { x: 13 * T + 16, y: 15.4 * T }, portal: { x: 13 * T + 16, y: 3.6 * T }, vault: { x: 4.5 * T, y: 9.5 * T }, pets: { x: 21.5 * T, y: 9.5 * T }, shop: { x: 8.5 * T, y: 13.6 * T }, board: { x: 18.5 * T, y: 13.6 * T } };
  m.name = 'Haven';
  m.lights.push({ x: 13 * T + 16, y: 9 * T + 16, r: 140 });
  return m;
}

// ---------- arenas: one big sealed ring fought in waves ----------
function genArena(key, seed) {
  const D = DUNGEONS[key], rng = mulberry32(seed);
  const W = 44, H = 44, C = 22, R = 16;
  const m = new GameMap('dungeon', W, H, seed);
  m.theme = D; m.dkey = key; m.name = D.name; m.arena = true;
  m.tiles.fill(TL.DWALL);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (Math.hypot(x - C + 0.5, y - C + 0.5) < R) m.tiles[y * W + x] = TL.DFLOOR;
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.5; m.objs[Math.round(C + Math.sin(a) * 9) * W + Math.round(C + Math.cos(a) * 9)] = OB.PILLAR; }
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * TAU, tx = Math.round(C + Math.cos(a) * (R - 1.5)), ty = Math.round(C + Math.sin(a) * (R - 1.5));
    if (m.tiles[ty * W + tx] === TL.DFLOOR) { m.objs[ty * W + tx] = OB.TORCH; m.lights.push({ x: tx * T + 16, y: ty * T + 10, r: 130 }); }
  }
  for (let i = 0; i < 24; i++) { const tx = C + Math.floor((rng() * 2 - 1) * 12), ty = C + Math.floor((rng() * 2 - 1) * 12); if (m.tiles[ty * W + tx] === TL.DFLOOR && !m.objs[ty * W + tx]) m.objs[ty * W + tx] = rng() < 0.5 ? OB.BONES : OB.TUFT; }
  m.lights.push({ x: C * T, y: C * T, r: 260 });
  m.center = { x: C * T, y: C * T };
  m.spawn = { x: C * T, y: (C + 11) * T };
  m.waves = D.waves; m.wave = 0; m.waveT = 3;
  return m;
}

// ---------- dungeons ----------
function genDungeon(key, seed) {
  if (DUNGEONS[key].arena) return genArena(key, seed);
  const D = DUNGEONS[key], rng = mulberry32(seed);
  const CELL = 15, GN = 7, W = CELL * GN, H = CELL * GN;
  const m = new GameMap('dungeon', W, H, seed);
  m.theme = D; m.dkey = key; m.name = D.name;
  m.tiles.fill(TL.DWALL);
  const rooms = [{ gx: 3, gy: 3, depth: 0, parent: null }];
  const used = new Set(['3,3']);
  let guard = 0;
  while (rooms.length < D.rooms && guard++ < 500) {
    const base = rng() < 0.6 ? rooms[rooms.length - 1] : rooms[Math.floor(rng() * rooms.length)];
    const [dx, dy] = [[1, 0], [-1, 0], [0, 1], [0, -1]][Math.floor(rng() * 4)];
    const gx = base.gx + dx, gy = base.gy + dy;
    if (gx < 0 || gy < 0 || gx >= GN || gy >= GN || used.has(gx + ',' + gy)) continue;
    used.add(gx + ',' + gy);
    rooms.push({ gx, gy, depth: base.depth + 1, parent: base });
  }
  let boss = rooms[0];
  for (const r of rooms) if (r.depth > boss.depth) boss = r;
  boss.boss = true;
  const carve = (x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (x > 0 && y > 0 && x < W - 1 && y < H - 1) m.tiles[y * W + x] = TL.DFLOOR; };
  for (const r of rooms) {
    const half = r.boss ? 7 : 3 + Math.floor(rng() * 3);
    r.cx = r.gx * CELL + 7; r.cy = r.gy * CELL + 7; r.half = half;
    carve(r.cx - half, r.cy - half, r.cx + half, r.cy + half);
    if (r.parent) {
      const p = r.parent;
      if (p.gy === r.gy) carve(Math.min(p.cx, r.cx), r.cy - 1, Math.max(p.cx, r.cx), r.cy + 1);
      else carve(r.cx - 1, Math.min(p.cy, r.cy), r.cx + 1, Math.max(p.cy, r.cy));
    }
  }
  for (const r of rooms) {
    if (r.half >= 5) for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) m.objs[(r.cy + dy * (r.half - 2)) * W + r.cx + dx * (r.half - 2)] = OB.PILLAR;
    // torches on the top wall
    for (const dx of [-r.half + 1, r.half - 1]) {
      const tx = r.cx + dx, ty = r.cy - r.half;
      if (m.tiles[ty * W + tx] === TL.DFLOOR) { m.objs[ty * W + tx] = OB.TORCH; m.lights.push({ x: tx * T + 16, y: ty * T + 10, r: 120 }); }
    }
    for (let i = 0; i < 4; i++) {
      const tx = r.cx + Math.floor((rng() * 2 - 1) * r.half), ty = r.cy + Math.floor((rng() * 2 - 1) * r.half);
      if (m.tiles[ty * W + tx] === TL.DFLOOR && !m.objs[ty * W + tx]) m.objs[ty * W + tx] = rng() < 0.5 ? OB.BONES : OB.TUFT;
    }
    if (r.depth === 0) continue;
    if (r.boss) { m.spawns.push({ boss: D.boss, x: r.cx * T + 16, y: r.cy * T + 16 }); m.bossRoom = r; continue; }
    const n = 3 + Math.floor(rng() * 3);
    for (let i = 0; i < n; i++) {
      const tx = r.cx + Math.floor((rng() * 2 - 1) * (r.half - 1)), ty = r.cy + Math.floor((rng() * 2 - 1) * (r.half - 1));
      if (!m.blocked(tx, ty)) m.spawns.push({ type: D.enemies[Math.floor(rng() * D.enemies.length)], x: tx * T + 16, y: ty * T + 16 });
    }
  }
  m.spawn = { x: rooms[0].cx * T + 16, y: rooms[0].cy * T + 16 };
  m.rooms = rooms;
  return m;
}

// ---------- drawing ----------
const World = {
  rs: PK,
  texture(c, cx, cy) {
    const g = c.getContext('2d'), W = c.width, H = c.height, im = g.getImageData(0, 0, W, H), d = im.data;
    const bx = cx * CH * T * PK, by = cy * CH * T * PK;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let h = ((bx + x) * 374761393 + (by + y) * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; h = ((h ^ (h >>> 16)) >>> 0) / 4294967296;
      const n = h < 0.12 ? -10 : h > 0.9 ? 8 : 0;
      if (!n) continue;
      const i = (y * W + x) * 4; d[i] += n; d[i + 1] += n; d[i + 2] += n;
    }
    g.putImageData(im, 0, 0);
  },
  tileCol(m, t) {
    if (m.theme) {
      if (t === TL.DFLOOR) return m.theme.floor;
      if (t === TL.DWALL) return m.theme.wall;
    }
    return TILE_COL[t];
  },
  chunk(m, cx, cy) {
    const k = cx + ',' + cy;
    let c = m.chunks.get(k);
    if (c) { c.used = performance.now(); return c; }
    const rs = this.rs;
    c = mkCanvas((CH * T + 2) * rs, (CH * T + 2) * rs);
    const g = c.getContext('2d');
    g.scale(rs, rs); g.translate(-cx * CH * T, -cy * CH * T);
    for (let ty = cy * CH; ty <= cy * CH + CH && ty < m.h; ty++) for (let tx = cx * CH; tx <= cx * CH + CH && tx < m.w; tx++) this.drawTile(g, m, tx, ty);
    for (let ty = cy * CH; ty <= cy * CH + CH && ty < m.h; ty++) for (let tx = cx * CH; tx <= cx * CH + CH && tx < m.w; tx++) {
      const o = m.o(tx, ty);
      if (o && !BLOCK_OBJ.has(o)) this.drawFlat(g, m, o, tx * T, ty * T, hash2(tx, ty, m.seed + 11));
    }
    this.texture(c, cx, cy);
    c.used = performance.now();
    m.chunks.set(k, c);
    if (m.chunks.size > 14) {
      let old = null, ok = null;
      for (const [kk, v] of m.chunks) if (!old || v.used < old.used) { old = v; ok = kk; }
      m.chunks.delete(ok);
    }
    return c;
  },
  drawTile(g, m, tx, ty) {
    const t = m.t(tx, ty), x = tx * T, y = ty * T, h = hash2(tx, ty, m.seed);
    const col = this.tileCol(m, t);
    if (t === TL.DWALL) { this.drawWall(g, m, tx, ty); return; }
    g.fillStyle = col; g.fillRect(x, y, T, T);
    if (m.theme && t === TL.DFLOOR) {
      g.fillStyle = h > 0.5 ? m.theme.floor2 : col; g.fillRect(x + 1, y + 1, T - 2, T - 2);
      g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = 1; g.strokeRect(x + 0.5, y + 0.5, T - 1, T - 1);
      if (h > 0.85) { g.strokeStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.moveTo(x + 6, y + 8); g.lineTo(x + 14, y + 15); g.lineTo(x + 12, y + 24); g.stroke(); }
      return;
    }
    g.fillStyle = h > 0.5 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.05)'; g.fillRect(x, y, T, T);
    const r = k => hash2(tx * 3 + k, ty * 7 - k, m.seed + 1);
    switch (t) {
      case TL.SAND:
        for (let k = 0; k < 4; k++) { g.fillStyle = k % 2 ? 'rgba(140,110,60,.25)' : 'rgba(255,255,255,.35)'; g.fillRect(x + r(k) * 30, y + r(k + 9) * 30, 1.6, 1.6); }
        break;
      case TL.GRASS: case TL.DARK:
        g.strokeStyle = t === TL.GRASS ? 'rgba(170,230,120,.45)' : 'rgba(120,170,120,.3)'; g.lineWidth = 1.2;
        for (let k = 0; k < 3; k++) { const px = x + 4 + r(k) * 24, py = y + 6 + r(k + 5) * 22; g.beginPath(); g.moveTo(px - 2, py); g.lineTo(px - 1, py - 4); g.moveTo(px, py); g.lineTo(px + 1, py - 5); g.moveTo(px + 2, py); g.lineTo(px + 3, py - 3); g.stroke(); }
        break;
      case TL.ASH:
        if (h > 0.55) { g.strokeStyle = 'rgba(40,30,30,.35)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + r(1) * 32, y); g.lineTo(x + 16, y + 16); g.lineTo(x + r(2) * 32, y + 32); g.stroke(); }
        for (let k = 0; k < 3; k++) { g.fillStyle = 'rgba(200,190,180,.2)'; g.fillRect(x + r(k) * 30, y + r(k + 4) * 30, 2, 2); }
        break;
      case TL.MAGMA:
        if (h > 0.6) { g.strokeStyle = 'rgba(255,120,40,.55)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x + r(1) * 32, y + r(2) * 10); g.lineTo(x + 14 + r(3) * 6, y + 16); g.lineTo(x + r(4) * 32, y + 26 + r(5) * 6); g.stroke(); }
        break;
      case TL.SHALLOW: case TL.DEEP:
        g.strokeStyle = t === TL.DEEP ? 'rgba(120,180,255,.18)' : 'rgba(200,235,255,.22)'; g.lineWidth = 1.2;
        g.beginPath(); g.arc(x + 8 + r(1) * 16, y + 10 + r(2) * 14, 5, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
        break;
      case TL.REEF: case TL.DUNE:
        for (let k = 0; k < 4; k++) { g.fillStyle = k % 2 ? (t === TL.REEF ? 'rgba(200,90,110,.3)' : 'rgba(150,100,40,.3)') : 'rgba(255,255,255,.35)'; g.fillRect(x + r(k) * 30, y + r(k + 9) * 30, 1.6, 1.6); }
        if (t === TL.DUNE && h > 0.45) { g.strokeStyle = 'rgba(150,100,40,.3)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x + 2, y + 12 + r(3) * 10); g.quadraticCurveTo(x + 16, y + 6 + r(4) * 10, x + 30, y + 12 + r(5) * 10); g.stroke(); }
        break;
      case TL.MUD:
        g.fillStyle = 'rgba(30,40,20,.3)'; for (let k = 0; k < 2; k++) { g.beginPath(); g.ellipse(x + 6 + r(k) * 20, y + 6 + r(k + 3) * 20, 4 + r(k + 6) * 3, 2 + r(k + 7) * 2, 0, 0, TAU); g.fill(); }
        g.strokeStyle = 'rgba(130,160,80,.35)'; g.lineWidth = 1.2; { const px = x + 6 + r(8) * 20, py = y + 10 + r(9) * 16; g.beginPath(); g.moveTo(px, py); g.lineTo(px - 1, py - 5); g.moveTo(px + 2, py); g.lineTo(px + 3, py - 4); g.stroke(); }
        break;
      case TL.SNOW: case TL.ICE:
        if (t === TL.ICE) { g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + r(1) * 32, y + r(2) * 12); g.lineTo(x + 10 + r(3) * 12, y + 14 + r(4) * 16); g.stroke(); }
        else for (let k = 0; k < 3; k++) { g.fillStyle = k % 2 ? 'rgba(150,180,210,.35)' : 'rgba(255,255,255,.8)'; g.fillRect(x + r(k) * 30, y + r(k + 4) * 30, 2, 2); }
        break;
      case TL.CAVE:
        if (h > 0.55) { g.strokeStyle = 'rgba(10,10,30,.4)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + r(1) * 32, y); g.lineTo(x + 16, y + 16); g.lineTo(x + r(2) * 32, y + 32); g.stroke(); }
        if (h > 0.8) { g.fillStyle = 'rgba(130,180,255,.55)'; g.fillRect(x + r(5) * 26, y + r(6) * 26, 2, 2); }
        break;
      case TL.SPORE:
        for (let k = 0; k < 3; k++) { g.fillStyle = k ? 'rgba(200,140,230,.3)' : 'rgba(170,230,120,.35)'; g.beginPath(); g.arc(x + 3 + r(k) * 26, y + 3 + r(k + 4) * 26, 1.3 + r(k + 8), 0, TAU); g.fill(); }
        break;
      case TL.VOID:
        if (h > 0.62) { g.fillStyle = h > 0.9 ? 'rgba(255,240,200,.85)' : 'rgba(190,170,255,.55)'; g.fillRect(x + r(1) * 28, y + r(2) * 28, h > 0.9 ? 2 : 1.4, h > 0.9 ? 2 : 1.4); }
        if (h < 0.18) { g.strokeStyle = 'rgba(120,90,220,.35)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x + r(3) * 32, y + r(4) * 8); g.lineTo(x + 12 + r(5) * 8, y + 16); g.lineTo(x + r(6) * 32, y + 26); g.stroke(); }
        break;
      case TL.LAVA:
        g.fillStyle = 'rgba(140,30,10,.45)';
        for (let k = 0; k < 2; k++) { g.beginPath(); g.ellipse(x + 6 + r(k) * 20, y + 6 + r(k + 3) * 20, 5 + r(k + 6) * 4, 3 + r(k + 7) * 3, 0, 0, TAU); g.fill(); }
        break;
    }
    // soft blend: neighbours with higher order spill over this tile's edges
    const me = TILE_ORDER[t];
    const N = [[0, -1], [1, 0], [0, 1], [-1, 0]];
    for (let s = 0; s < 4; s++) {
      const nt = m.t(tx + N[s][0], ty + N[s][1]);
      if (TILE_ORDER[nt] <= me || isDungeonTile(nt)) continue;
      g.fillStyle = this.tileCol(m, nt);
      for (let k = 0; k < 4; k++) {
        const along = 4 + k * 8, rad = 3.5 + hash2(tx * 5 + k + s, ty * 3 + s, m.seed) * 3.5;
        let cx, cy;
        if (s === 0) { cx = x + along; cy = y; } else if (s === 1) { cx = x + T; cy = y + along; } else if (s === 2) { cx = x + along; cy = y + T; } else { cx = x; cy = y + along; }
        g.beginPath(); g.arc(cx, cy, rad, 0, TAU); g.fill();
      }
      if ((t === TL.SHALLOW || t === TL.DEEP) && nt !== TL.SHALLOW) { // foam
        g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 1.5; g.beginPath();
        if (s === 0) { g.moveTo(x, y + 8); g.lineTo(x + T, y + 8); } else if (s === 1) { g.moveTo(x + T - 8, y); g.lineTo(x + T - 8, y + T); }
        else if (s === 2) { g.moveTo(x, y + T - 8); g.lineTo(x + T, y + T - 8); } else { g.moveTo(x + 8, y); g.lineTo(x + 8, y + T); }
        g.stroke();
      }
    }
  },
  drawWall(g, m, tx, ty) {
    const x = tx * T, y = ty * T, th = m.theme;
    const below = m.t(tx, ty + 1) !== TL.DWALL;
    g.fillStyle = th.wall; g.fillRect(x, y, T, T);
    if (below) {
      g.fillStyle = th.wallTop; g.fillRect(x, y, T, 12);
      g.fillStyle = shade(th.wallTop, -0.25); g.fillRect(x, y + 12, T, T - 12);
      g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(x, y + 22); g.lineTo(x + T, y + 22);
      const o = (tx % 2) * 16; g.moveTo(x + o + 4, y + 12); g.lineTo(x + o + 4, y + 22); g.moveTo(x + ((o + 20) % 32), y + 22); g.lineTo(x + ((o + 20) % 32), y + 32); g.stroke();
      g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x, y + T - 3, T, 3);
    } else {
      const lit = m.t(tx, ty - 1) !== TL.DWALL;
      g.fillStyle = shade(th.wallTop, -0.45); g.fillRect(x, y, T, T);
      if (lit) { g.fillStyle = th.wallTop; g.fillRect(x, y, T, 3); }
    }
  },
  drawFlat(g, m, o, x, y, h) {
    const cx = x + 8 + h * 16, cy = y + 10 + hash2(x, y, 5) * 14;
    switch (o) {
      case OB.FLOWER: {
        const c = ['#ff6fa1', '#ffd34d', '#ffffff', '#b98cff'][Math.floor(h * 4)];
        for (let k = 0; k < 2; k++) { const fx = cx + k * 7, fy = cy + k * 4; g.fillStyle = c; for (let p = 0; p < 5; p++) { const a = p / 5 * TAU; g.beginPath(); g.arc(fx + Math.cos(a) * 2.6, fy + Math.sin(a) * 2.6, 2, 0, TAU); g.fill(); } g.fillStyle = '#ffb02e'; g.beginPath(); g.arc(fx, fy, 1.5, 0, TAU); g.fill(); }
        break;
      }
      case OB.BUSH: g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.ellipse(cx + 2, cy + 6, 11, 4, 0, 0, TAU); g.fill();
        g.fillStyle = m.zone[Math.floor(y / T) * m.w + Math.floor(x / T)] === 2 ? '#2f5236' : '#3f8a3a';
        g.beginPath(); g.arc(cx - 4, cy, 6, 0, TAU); g.arc(cx + 4, cy - 1, 7, 0, TAU); g.arc(cx + 8, cy + 2, 5, 0, TAU); g.fill();
        g.fillStyle = 'rgba(255,255,255,.15)'; g.beginPath(); g.arc(cx + 2, cy - 4, 3, 0, TAU); g.fill(); break;
      case OB.REED: g.strokeStyle = '#6a7a3a'; g.lineWidth = 1.6; g.lineCap = 'round'; g.beginPath();
        for (let k = -2; k <= 2; k++) { g.moveTo(cx + k * 3, cy + 6); g.lineTo(cx + k * 4 + 1, cy - 8 - (k & 1) * 4); } g.stroke();
        g.fillStyle = '#6a4a2a'; g.fillRect(cx - 4, cy - 13, 2.4, 6); g.fillRect(cx + 5, cy - 11, 2.4, 6); break;
      case OB.SHELL: g.fillStyle = h > 0.5 ? '#ffd0dc' : '#fff0d8'; g.beginPath(); g.arc(cx, cy, 4.5, Math.PI, 0); g.lineTo(cx, cy + 3); g.fill();
        g.strokeStyle = 'rgba(160,90,90,.6)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(cx, cy + 3); g.lineTo(cx - 3, cy - 3); g.moveTo(cx, cy + 3); g.lineTo(cx, cy - 4); g.moveTo(cx, cy + 3); g.lineTo(cx + 3, cy - 3); g.stroke();
        g.fillStyle = '#ff9ab0'; g.beginPath(); g.arc(cx + 10, cy + 5, 2, 0, TAU); g.fill(); break;
      case OB.TUFT: { const zd = !m.theme && ZONES[m.zone[Math.floor(y / T) * m.w + Math.floor(x / T)]];
        g.strokeStyle = m.theme ? rgba(m.theme.accent, 0.5) : (zd && zd.tuft) || 'rgba(40,90,30,.6)'; g.lineWidth = 1.5; }
        g.beginPath(); for (let k = -2; k <= 2; k++) { g.moveTo(cx + k * 2, cy + 4); g.lineTo(cx + k * 3, cy - 3 - (k === 0 ? 3 : 0)); } g.stroke(); break;
      case OB.BONES: g.strokeStyle = '#e8dccb'; g.lineWidth = 2; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx - 5, cy); g.lineTo(cx + 5, cy - 2); g.moveTo(cx - 2, cy + 4); g.lineTo(cx + 4, cy + 6); g.stroke();
        g.fillStyle = '#e8dccb'; g.beginPath(); g.arc(cx + 9, cy + 2, 3, 0, TAU); g.fill(); g.fillStyle = '#333'; g.fillRect(cx + 8, cy + 1, 1, 1); g.fillRect(cx + 10, cy + 1, 1, 1); break;
      case OB.TORCH: g.fillStyle = '#4a3828'; g.fillRect(x + 14, y + 8, 4, 12); g.fillStyle = '#7a5a3a'; g.fillRect(x + 12, y + 7, 8, 3); break;
    }
  },
  // blocking objects are drawn every frame, sorted with characters by their base y
  drawObj(ctx, m, o, tx, ty, t, noShadow) {
    const x = tx * T + 16, y = ty * T + 26, h = hash2(tx, ty, m.seed + 4);
    const sh = (w) => { if (noShadow) return; ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(x, y, w, w * 0.35, 0, 0, TAU); ctx.fill(); };
    switch (o) {
      case OB.TREE: {
        const s = 0.9 + h * 0.35; sh(14 * s);
        ctx.fillStyle = '#6b4a2e'; ctx.fillRect(x - 3 * s, y - 14 * s, 6 * s, 14 * s);
        ctx.fillStyle = '#2f7a34'; ctx.beginPath(); ctx.arc(x - 9 * s, y - 20 * s, 10 * s, 0, TAU); ctx.arc(x + 9 * s, y - 20 * s, 10 * s, 0, TAU); ctx.arc(x, y - 30 * s, 13 * s, 0, TAU); ctx.fill();
        ctx.fillStyle = '#4ca545'; ctx.beginPath(); ctx.arc(x - 3 * s, y - 33 * s, 8 * s, 0, TAU); ctx.arc(x + 7 * s, y - 24 * s, 6 * s, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.arc(x - 5 * s, y - 36 * s, 4 * s, 0, TAU); ctx.fill(); break;
      }
      case OB.PINE: {
        const s = 0.9 + h * 0.4; sh(12 * s);
        ctx.fillStyle = '#4a3424'; ctx.fillRect(x - 2.5 * s, y - 10 * s, 5 * s, 10 * s);
        const cols = ['#1f3d2c', '#27503a', '#2f5e44'];
        for (let k = 0; k < 3; k++) { ctx.fillStyle = cols[k]; ctx.beginPath(); ctx.moveTo(x, y - (34 + k * 10) * s); ctx.lineTo(x - (15 - k * 4) * s, y - (8 + k * 11) * s); ctx.lineTo(x + (15 - k * 4) * s, y - (8 + k * 11) * s); ctx.fill(); }
        break;
      }
      case OB.ROCK: {
        const zd = ZONES[m.zoneAt(x, y)], s = 0.8 + h * 0.4, c = (zd && zd.rock) || '#8a8a90'; sh(13 * s);
        ctx.fillStyle = shade(c, -0.2); ctx.beginPath(); ctx.ellipse(x, y - 7 * s, 13 * s, 10 * s, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x - 1, y - 9 * s, 11 * s, 8 * s, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.beginPath(); ctx.ellipse(x - 4 * s, y - 13 * s, 4 * s, 2.5 * s, -0.4, 0, TAU); ctx.fill(); break;
      }
      case OB.DEAD: {
        sh(10); ctx.strokeStyle = '#3e3330'; ctx.lineCap = 'round';
        ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 26); ctx.stroke();
        ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x, y - 16); ctx.lineTo(x - 10, y - 26); ctx.moveTo(x, y - 22); ctx.lineTo(x + 9, y - 32); ctx.moveTo(x - 6, y - 21); ctx.lineTo(x - 8, y - 30); ctx.moveTo(x, y - 26); ctx.lineTo(x + 2, y - 36); ctx.stroke(); break;
      }
      case OB.PALM: {
        sh(10); ctx.strokeStyle = '#9a7040'; ctx.lineWidth = 4; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 8, y - 16, x + 4, y - 32); ctx.stroke();
        ctx.fillStyle = '#3e9a48';
        for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + (k - 2) * 0.7; ctx.beginPath(); ctx.ellipse(x + 4 + Math.cos(a) * 11, y - 32 + Math.sin(a) * 5 + 4, 12, 3.5, a, 0, TAU); ctx.fill(); }
        ctx.fillStyle = '#6b4a2e'; ctx.beginPath(); ctx.arc(x + 3, y - 30, 2.5, 0, TAU); ctx.arc(x + 6, y - 29, 2.5, 0, TAU); ctx.fill(); break;
      }
      case OB.CRYSTAL: {
        const zd = ZONES[m.zoneAt(x, y)], c = (zd && zd.shard) || '#ff8a3a', c2 = shade(c, 0.35); sh(10);
        const gl = ctx.createRadialGradient(x, y - 12, 2, x, y - 12, 26); gl.addColorStop(0, rgba(c, 0.35 + Math.sin(t * 2 + h * 6) * 0.1)); gl.addColorStop(1, rgba(c, 0));
        ctx.fillStyle = gl; ctx.fillRect(x - 26, y - 38, 52, 52);
        [[-6, 18, -0.3], [2, 26, 0], [8, 14, 0.35]].forEach(([dx, hh, a]) => {
          ctx.save(); ctx.translate(x + dx, y); ctx.rotate(a); ctx.fillStyle = c2; ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(-4, -hh + 5); ctx.lineTo(0, -hh); ctx.lineTo(4, -hh + 5); ctx.lineTo(4, 0); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(-2.5, -hh + 5, 1.5, hh - 6); ctx.restore();
        }); break;
      }
      case OB.CORAL: {
        sh(12); const c = ['#ff6f8f', '#ff9a5a', '#c070e0', '#ff7ab8'][Math.floor(h * 4)], dk = shade(c, -0.25), lt = shade(c, 0.35);
        // a branching fan: thick trunk, forked arms with rounded tips
        const br = [[0, 0, -2, -18, 7], [-2, -18, -12, -28, 5], [-2, -18, 6, -32, 5], [-12, -28, -16, -38, 4], [-12, -28, -5, -40, 4], [6, -32, 2, -44, 4], [6, -32, 15, -40, 4], [0, -8, 12, -20, 5], [12, -20, 17, -28, 4]];
        ctx.lineCap = 'round';
        for (const [x0, y0, x1, y1, w] of br) { ctx.strokeStyle = dk; ctx.lineWidth = w + 2; ctx.beginPath(); ctx.moveTo(x + x0, y + y0); ctx.lineTo(x + x1, y + y1); ctx.stroke(); }
        for (const [x0, y0, x1, y1, w] of br) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x + x0, y + y0); ctx.lineTo(x + x1, y + y1); ctx.stroke(); }
        ctx.fillStyle = lt; for (const [, , x1, y1] of br.slice(3)) { ctx.beginPath(); ctx.arc(x + x1, y + y1, 2.6, 0, TAU); ctx.fill(); }
        ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(x - 2, y - 16, 1.5, 12); break;
      }
      case OB.SNOWPINE: {
        const s = 0.9 + h * 0.4; sh(12 * s);
        ctx.fillStyle = '#4a3424'; ctx.fillRect(x - 2.5 * s, y - 10 * s, 5 * s, 10 * s);
        for (let k = 0; k < 3; k++) {
          const top = y - (34 + k * 10) * s, w = (15 - k * 4) * s, by = y - (8 + k * 11) * s;
          ctx.fillStyle = ['#2a4a44', '#31584f', '#3a665a'][k]; ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x - w, by); ctx.lineTo(x + w, by); ctx.fill();
          ctx.fillStyle = '#f2f8ff'; ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x - w * 0.55, top + (by - top) * 0.55); ctx.lineTo(x + w * 0.2, top + (by - top) * 0.4); ctx.lineTo(x + w * 0.55, top + (by - top) * 0.55); ctx.fill();
        } break;
      }
      case OB.CACTUS: {
        sh(9); ctx.fillStyle = '#4a8a4a'; ctx.strokeStyle = '#2f5f34'; ctx.lineWidth = 1.5;
        const arm = (ax, ay, w, hh) => { ctx.beginPath(); ctx.moveTo(ax - w, ay); ctx.lineTo(ax - w, ay - hh + w); ctx.arc(ax, ay - hh + w, w, Math.PI, 0); ctx.lineTo(ax + w, ay); ctx.closePath(); ctx.fill(); ctx.stroke(); };
        arm(x, y, 5, 34); arm(x - 10, y - 12, 3.5, 14); ctx.fillRect(x - 10, y - 15, 6, 4); arm(x + 10, y - 16, 3.5, 12); ctx.fillRect(x + 4, y - 19, 6, 4);
        ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(x - 3, y - 28, 1.5, 22);
        if (h > 0.6) { ctx.fillStyle = '#ff6fa1'; ctx.beginPath(); ctx.arc(x, y - 34, 3, 0, TAU); ctx.fill(); } break;
      }
      case OB.SHROOM: {
        const s = 0.85 + h * 0.45, c = ['#b060d0', '#d05a8a', '#7a5ad0'][Math.floor(h * 3)]; sh(14 * s);
        ctx.fillStyle = '#e8dcc8'; ctx.fillRect(x - 4 * s, y - 20 * s, 8 * s, 20 * s);
        ctx.fillStyle = shade(c, -0.25); ctx.beginPath(); ctx.ellipse(x, y - 21 * s, 18 * s, 7 * s, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y - 24 * s, 17 * s, 11 * s, 0, Math.PI, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(255,240,255,.75)'; [[-8, -27], [3, -31], [9, -25]].forEach(([dx, dy]) => { ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, 2.2 * s, 0, TAU); ctx.fill(); }); break;
      }
      case OB.STARSHARD: {
        sh(10); const glow = 0.3 + Math.sin(t * 2 * TAU + h * 6) * 0.12;
        const gl = ctx.createRadialGradient(x, y - 18, 2, x, y - 18, 30); gl.addColorStop(0, `rgba(255,230,160,${glow})`); gl.addColorStop(1, 'rgba(255,230,160,0)');
        ctx.fillStyle = gl; ctx.fillRect(x - 30, y - 48, 60, 60);
        ctx.fillStyle = '#2a2448'; ctx.beginPath(); ctx.ellipse(x, y - 3, 12, 5, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#fff0b0'; ctx.beginPath(); ctx.moveTo(x, y - 40); ctx.lineTo(x + 7, y - 18); ctx.lineTo(x + 3, y - 4); ctx.lineTo(x - 4, y - 4); ctx.lineTo(x - 7, y - 20); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#b090ff'; ctx.beginPath(); ctx.moveTo(x, y - 40); ctx.lineTo(x + 7, y - 18); ctx.lineTo(x + 3, y - 4); ctx.lineTo(x, y - 6); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(x - 3, y - 30, 1.5, 16); break;
      }
      case OB.PILLAR: {
        const th = m.theme || { wallTop: '#6a6480' };
        if (!noShadow) { ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(x, y, 13, 5, 0, 0, TAU); ctx.fill(); }
        ctx.fillStyle = shade(th.wallTop, -0.2); ctx.fillRect(x - 9, y - 40, 18, 40);
        ctx.fillStyle = th.wallTop; ctx.fillRect(x - 9, y - 40, 6, 40);
        ctx.fillStyle = shade(th.wallTop, 0.15); ctx.fillRect(x - 12, y - 46, 24, 7); ctx.fillRect(x - 12, y - 4, 24, 5); break;
      }
      case OB.FOUNTAIN: {
        if (!noShadow) { ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(x, y - 8, 30, 12, 0, 0, TAU); ctx.fill(); }
        ctx.fillStyle = '#8a84a4'; ctx.beginPath(); ctx.ellipse(x, y - 12, 28, 12, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#3f88c6'; ctx.beginPath(); ctx.ellipse(x, y - 14, 23, 9, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#a6a0c0'; ctx.fillRect(x - 4, y - 36, 8, 22);
        for (let k = 0; k < 6; k++) { const a = t * 2 + k; ctx.fillStyle = 'rgba(200,235,255,.8)'; ctx.beginPath(); ctx.arc(x + Math.cos(k) * 10 * ((a % 1)), y - 36 + (a % 1) * 20, 1.8, 0, TAU); ctx.fill(); }
        ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(x, y - 14, 10 + (t * 10 % 12), 4 + (t * 4 % 5), 0, 0, TAU); ctx.stroke(); break;
      }
    }
  },
  drawAnimated(ctx, m, x0, y0, x1, y1, t) {
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      const tl = m.t(tx, ty), o = m.o(tx, ty);
      if (tl === TL.LAVA) {
        const h = hash2(tx, ty, 3), a = 0.25 + 0.2 * Math.sin(t * 2 + h * 6);
        ctx.fillStyle = `rgba(255,220,100,${a})`; ctx.beginPath(); ctx.arc(tx * T + 8 + h * 16, ty * T + 8 + hash2(ty, tx, 4) * 16, 5 + Math.sin(t * 3 + h * 9) * 2, 0, TAU); ctx.fill();
      } else if ((tl === TL.SHALLOW || tl === TL.DEEP) && hash2(tx, ty, 9) > 0.7) {
        const p = (t * 0.5 + hash2(tx, ty, 2)) % 1;
        ctx.strokeStyle = `rgba(255,255,255,${0.3 * Math.sin(p * Math.PI)})`; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(tx * T + 6 + p * 8, ty * T + 16); ctx.lineTo(tx * T + 16 + p * 8, ty * T + 16); ctx.stroke();
      }
      if (o === OB.TORCH) {
        const fx = tx * T + 16, fy = ty * T + 4 + Math.sin(t * 15 + tx) * 0.8;
        const gl = ctx.createRadialGradient(fx, fy, 1, fx, fy, 22); gl.addColorStop(0, 'rgba(255,190,90,.5)'); gl.addColorStop(1, 'rgba(255,190,90,0)');
        ctx.fillStyle = gl; ctx.fillRect(fx - 22, fy - 22, 44, 44);
        ctx.fillStyle = '#ffcf5a'; ctx.beginPath(); ctx.ellipse(fx, fy, 3.5, 5.5 + Math.sin(t * 20 + ty) * 1, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#fff3c0'; ctx.beginPath(); ctx.ellipse(fx, fy + 1.5, 1.6, 2.6, 0, 0, TAU); ctx.fill();
      }
    }
  },
  minimap(m) {
    const c = mkCanvas(m.w, m.h), g = c.getContext('2d'), img = g.createImageData(m.w, m.h);
    for (let i = 0; i < m.w * m.h; i++) {
      const t = m.tiles[i];
      let col = hexRgb(t === TL.DFLOOR && m.theme ? m.theme.floor : t === TL.DWALL && m.theme ? m.theme.wall : TILE_COL[t]);
      if (BLOCK_OBJ.has(m.objs[i])) col = col.map(v => v * 0.6);
      if (t === TL.DFLOOR) col = col.map(v => Math.min(255, v * 1.6));
      img.data[i * 4] = col[0]; img.data[i * 4 + 1] = col[1]; img.data[i * 4 + 2] = col[2]; img.data[i * 4 + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    return c;
  },
};

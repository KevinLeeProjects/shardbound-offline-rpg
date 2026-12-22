'use strict';
// Things to do in The Wilds between bosses: elite monsters, random events and the Haven bounty board.

// ---------- elite monsters ----------
const ELITE_MODS = {
  swift: { name: 'Swift', c: '#6affe0', tip: 'Moves and attacks much faster' },
  shielded: { name: 'Shielded', c: '#6ab0ff', tip: 'A shield soaks up damage until it breaks' },
  splitting: { name: 'Splitting', c: '#b0ff5a', tip: 'Splits into smaller copies when it dies' },
  blazing: { name: 'Blazing', c: '#ff7a2a', tip: 'Leaves burning fire behind it' },
  blinking: { name: 'Blinking', c: '#c07aff', tip: 'Teleports around you' },
};
const ELITE_CHANCE = 0.08;   // chance that a monster pack in The Wilds has an elite leader

function makeElite(e, mod) {
  mod = mod || pick(Object.keys(ELITE_MODS));
  e.elite = mod; e.eliteC = ELITE_MODS[mod].c;
  e.maxHp = e.hp = Math.round(e.hp * 3); e.def = Math.round(e.def * 1.3 + 2);
  if (mod === 'swift') { e.spdMul = 1.75; e.cdMul = 0.65; }
  if (mod === 'shielded') e.shield = e.shieldMax = Math.round(e.maxHp * 0.6);
  e.eliteT = rnd(1, 3);
  return e;
}
function eliteUpdate(e, dt, d, aggro) {
  if (!aggro) return;
  const p = G.player;
  e.eliteT -= dt;
  if (e.elite === 'blazing' && e.eliteT <= 0) {
    e.eliteT = 0.3;
    const dmg = Math.round(((e.d.attacks && e.d.attacks[0].dmg) || 12) * 0.7);
    G.eshots.push({ x: e.x + rnd(-4, 4), y: e.y - 4, vx: 0, vy: 0, r: 7, dmg, c: '#ff7a2a', life: 2.2, shape: 'orb', src: 'Blazing ' + e.name, a: 0 });
  }
  if (e.elite === 'blinking' && e.eliteT <= 0 && d < 520) {
    e.eliteT = rnd(2.6, 3.8);
    for (let k = 0; k < 8; k++) {
      const a = Math.random() * TAU, r = rnd(100, 150), x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r;
      if (!G.map.walkable(Math.floor(x / T), Math.floor(y / T))) continue;
      G.burst(e.x, e.y - e.r, e.eliteC, 12, 160);
      e.x = x; e.y = y;
      G.burst(x, y - e.r, e.eliteC, 12, 160); Snd.play('cloak', 0.4);
      break;
    }
  }
}
function drawEliteMark(ctx, e) {
  const px = v => Math.round(v * PK) / PK, k = 0.6 + Math.sin(e.t * 6) * 0.25;
  ctx.globalAlpha = 0.35 * k; ctx.fillStyle = e.eliteC || '#c05aff';
  ctx.beginPath(); ctx.ellipse(px(e.x), px(e.y), e.r * 1.5, e.r * 0.65, 0, 0, TAU); ctx.fill();
  ctx.globalAlpha = 1;
}
function drawEliteOver(ctx, e) {
  const px = v => Math.round(v * PK) / PK;
  if (e.shield > 0) {
    ctx.globalAlpha = 0.25 + Math.sin(e.t * 5) * 0.08; ctx.strokeStyle = '#8ac8ff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(px(e.x), px(e.y - e.r), e.r * 1.35, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1;
  }
  if (e.elite) Pix.textWorld(ctx, ELITE_MODS[e.elite].name.toUpperCase(), e.x, e.y - e.r * 2 - 20, e.eliteC);
  else if (e.cursed && Math.floor(e.t * 4) % 2) { ctx.fillStyle = '#c05aff'; ctx.fillRect(px(e.x) - 1, px(e.y - e.r * 2 - 10), 2, 2); }
}

// ---------- Wilds events ----------
const EVENT_KINDS = {
  treasure: { name: 'Gilded Scuttler', c: '#ffd23a', time: 75, desc: 'A treasure creature is loose. Catch it before it burrows away!' },
  siege: { name: 'Camp Under Siege', c: '#ff6a4a', time: 150, desc: 'Monsters are attacking a camp. Stand in it and hold it for 60 seconds.' },
  meteor: { name: 'Fallen Star', c: '#8ab0ff', time: 180, desc: 'A meteor crashed. Defeat its elite guardians to open the star chest.' },
  shrine: { name: 'Cursed Shrine', c: '#c05aff', time: 120, desc: 'Touch the shrine to curse the land: stronger monsters, double loot for 60 seconds.' },
};
ENEMIES.scuttler = { name: 'Gilded Scuttler', look: 'crab', color: '#ffc830', hp: 260, def: 0, spd: 96, r: 12, xp: 40, ai: 'flee', coinHit: true };

const Events = {
  cur: null, t: 30, curse: 0, last: null,
  reset() { this.cur = null; this.t = 30; this.curse = 0; },

  pickSpot(zi, minD, maxD) {
    const m = G.map, p = G.player;
    return m.randomSpot((tx, ty) => {
      if (m.zone[ty * m.w + tx] !== zi) return false;
      const d = Math.hypot(tx * T - p.x, ty * T - p.y);
      if (d < minD || d > maxD) return false;
      for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if (!m.walkable(tx + x, ty + y)) return false;
      return true;
    }, 2500);
  },
  start(kind) {
    const m = G.map, p = G.player;
    const pz = zoneOr0(m.zoneAt(p.x, p.y)), pr = ZONES[pz].ring;
    // usually your own region, sometimes a neighbouring one in the same or next ring
    const near = ZONES.map((z, i) => i).filter(i => i !== pz && Math.abs(ZONES[i].ring - pr) <= 1);
    const zi = Math.random() < 0.55 || !near.length ? pz : pick(near);
    const spot = this.pickSpot(zi, 450, 1500) || this.pickSpot(pz, 350, 1800);
    if (!spot) { this.t = 10; return; }
    kind = kind || pick(Object.keys(EVENT_KINDS).filter(k => k !== this.last));
    const K = EVENT_KINDS[kind];
    const ev = this.cur = { kind, x: spot.x, y: spot.y, zi: spot ? m.zoneAt(spot.x, spot.y) : pz, time: K.time, mobs: [], state: 'wait', t: 0 };
    if (!ZONES[ev.zi]) ev.zi = pz;
    ev.lv = ZONES[ev.zi].ring;
    this.last = kind;
    if (kind === 'treasure') {
      const e = new Enemy('scuttler', ev.x, ev.y, 1 + ev.lv * 1.6);
      this.addMob(ev, e);
    } else if (kind === 'meteor') {
      ev.fall = 1.6;
    }
    UI.banner(K.name, `Event · ${ZONES[ev.zi].name}`);
    UI.toast(K.desc, K.c);
    Snd.play('portal');
  },
  addMob(ev, e) { e.evt = ev; ev.mobs.push(e); G.enemies.push(e); return e; },
  zoneMob(ev, x, y, elite) {
    const type = pick(ZONES[ev.zi].enemies);
    const e = new Enemy(type, x, y, 1);
    if (elite) makeElite(e);
    return this.addMob(ev, e);
  },
  ringSpot(x, y, r) {
    for (let k = 0; k < 10; k++) {
      const a = Math.random() * TAU, rr = r * rnd(0.8, 1.15), sx = x + Math.cos(a) * rr, sy = y + Math.sin(a) * rr;
      if (G.map.walkable(Math.floor(sx / T), Math.floor(sy / T))) return { x: sx, y: sy };
    }
    return { x, y };
  },
  end(ok, msg) {
    const ev = this.cur; if (!ev) return;
    this.cur = null; this.t = rnd(50, 90);
    if (ok) { Quests.progress('event'); }
    if (msg) UI.toast(msg, ok ? '#ffe36a' : '#ff9a8a');
  },
  reward(ev, x, y, n, epic) {
    const Z = ZONES[ev.zi], tier = Z.tier + 1;
    const items = rollLoot(tier, { count: n, epic, rare: 0.5 });
    if (Math.random() < 0.45 + ev.lv * 0.1) items.push(makeEssence(pick(STATS)));
    items.push(makeItem('potion', 0, 'common'));
    G.dropBag(x, y, items);
    G.gainGold(60 + ev.lv * 70, x, y, true);
    G.gainDust(3 + ev.lv * 2, x, y - 16);
  },

  // called from G.step while in The Wilds
  step(dt) {
    const p = G.player;
    if (this.curse > 0) { this.curse -= dt; if (this.curse <= 0) UI.toast('The curse fades', '#c05aff'); }
    const ev = this.cur;
    if (!ev) { this.t -= dt; if (this.t <= 0 && !p.dead) this.start(); return; }
    ev.t += dt;
    if (ev.state !== 'active' || ev.kind !== 'siege') ev.time -= dt;
    const d = Math.hypot(p.x - ev.x, p.y - ev.y);
    switch (ev.kind) {
      case 'treasure': {
        const s = ev.mobs[0];
        if (s.dead) { this.end(true, 'You caught the Gilded Scuttler!'); return; }
        if (ev.time <= 0) { s.dead = true; G.burst(s.x, s.y, '#c8a060', 20, 140); this.end(false, 'The Gilded Scuttler burrowed away...'); return; }
        ev.x = s.x; ev.y = s.y;
        break;
      }
      case 'siege': {
        if (ev.state === 'wait') {
          if (ev.time <= 0) { this.end(false, 'The camp was overrun...'); return; }
          if (d < 200 && !p.dead) { ev.state = 'active'; ev.hold = 60; ev.wave = 1; ev.away = 0; UI.banner('Hold the camp!', 'Stay inside the ring for 60 seconds'); Snd.play('roar'); }
        } else {
          ev.hold -= dt; ev.wave -= dt;
          if (d > 300) { ev.away += dt; if (Math.floor(ev.away * 2) !== Math.floor((ev.away - dt) * 2)) UI.toast(`Get back to the camp! ${Math.ceil(6 - ev.away)}`, '#ff9a8a'); }
          else ev.away = 0;
          if (ev.away > 6 || p.dead) { this.end(false, 'You abandoned the camp...'); return; }
          if (ev.wave <= 0) {
            ev.wave = 7;
            const n = irnd(3, 5) + ev.lv;
            for (let i = 0; i < n; i++) { const s = this.ringSpot(ev.x, ev.y, 330); const e = this.zoneMob(ev, s.x, s.y, i === 0 && Math.random() < 0.4); e.aggro = true; }
          }
          if (ev.hold <= 0) {
            this.reward(ev, ev.x, ev.y, 4, 0.3);
            this.end(true, 'The camp is safe! The defenders left you a reward.');
            Snd.play('level'); return;
          }
        }
        break;
      }
      case 'meteor': {
        if (ev.fall > 0) {
          ev.fall -= dt;
          if (ev.fall <= 0) {
            G.parts.push({ t: 'flash', x: ev.x, y: ev.y, life: 0.5, max: 0.5, r: 140, c: '#cfe0ff' });
            G.parts.push({ t: 'ring', x: ev.x, y: ev.y, life: 0.6, max: 0.6, r: 170, c: '#8ab0ff' });
            G.burst(ev.x, ev.y, '#8ab0ff', 40, 320); G.burst(ev.x, ev.y, '#ffffff', 20, 220);
            if (d < 700) { Snd.play('boom'); G.shake(10); }
            const n = 3 + Math.min(2, ev.lv);
            for (let i = 0; i < n; i++) { const s = this.ringSpot(ev.x, ev.y, 110); this.zoneMob(ev, s.x, s.y, i < 3); }
            for (let i = 0; i < 4; i++) { const s = this.ringSpot(ev.x, ev.y, 160); this.zoneMob(ev, s.x, s.y, false); }
          }
          break;
        }
        if (ev.state === 'wait' && ev.mobs.every(e => e.dead)) {
          ev.state = 'open';
          this.reward(ev, ev.x, ev.y + 20, 5, 0.4);
          this.end(true, 'The star chest bursts open!');
          Snd.play('level'); return;
        }
        if (ev.time <= 0) { this.end(false, 'The fallen star fades away...'); return; }
        break;
      }
      case 'shrine':
        if (ev.time <= 0) { this.end(false, 'The shrine crumbles to dust...'); return; }
        break;
    }
  },
  touchShrine() {
    const ev = this.cur; if (!ev || ev.kind !== 'shrine') return;
    this.curse = 60;
    G.parts.push({ t: 'ring', x: ev.x, y: ev.y, life: 0.8, max: 0.8, r: 260, c: '#c05aff' });
    G.burst(ev.x, ev.y - 20, '#c05aff', 40, 260); G.shake(6); Snd.play('roar');
    UI.banner('The land is cursed!', 'Stronger monsters, double loot for 60 seconds');
    this.end(true);
  },
  // leaving The Wilds: running events can't wait for you
  leave() {
    const ev = this.cur; if (!ev) return;
    if (ev.kind === 'treasure') { ev.mobs[0].dead = true; this.end(false, 'The Gilded Scuttler got away...'); }
    else if (ev.kind === 'siege' && ev.state === 'active') this.end(false, 'You abandoned the camp...');
  },
  // coming back: put the event's monsters back
  restore() { const ev = this.cur; if (ev) for (const e of ev.mobs) if (!e.dead) G.enemies.push(e); },

  // the event's object in the world
  drawables(list) {
    const ev = this.cur; if (!ev) return;
    const px = v => Math.round(v * PK) / PK;
    if (ev.kind === 'siege') list.push({ y: ev.y, e: { draw: ctx => {
      if (ev.state === 'active') {
        const n = 80, hot = Math.floor(G.time * 10);
        for (let i = 0; i < n; i++) { const a = i / n * TAU, x = px(ev.x + Math.cos(a) * 300), y = px(ev.y + Math.sin(a) * 300 * 0.8); ctx.fillStyle = '#140e1e'; ctx.fillRect(x - 4, y - 4, 8, 8); ctx.fillStyle = (i + hot) % 8 === 0 ? '#ffffff' : '#ff6a4a'; ctx.fillRect(x - 2, y - 2, 4, 4); }
        Pix.textWorld(ctx, `HOLD ${Math.ceil(ev.hold)}`, ev.x, ev.y - 70, '#ffe36a', 2);
      }
      Pix.shadow(ctx, ev.x, ev.y + 2, 26);
      Pix.draw(ctx, Pix.get('camp', 80, 70, 40, 52, g => drawCamp(g)), ev.x, ev.y);
    } } });
    if (ev.kind === 'shrine') list.push({ y: ev.y, e: { draw: ctx => {
      Pix.shadow(ctx, ev.x, ev.y + 2, 16);
      ctx.globalAlpha = 0.25 + Math.sin(G.time * 4) * 0.1; ctx.fillStyle = '#c05aff'; ctx.beginPath(); ctx.ellipse(px(ev.x), px(ev.y), 34, 14, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
      Pix.draw(ctx, Pix.get('shrine', 50, 70, 25, 60, g => drawShrine(g)), ev.x, ev.y);
      if (Math.random() < 0.3) G.parts.push({ t: 'dot', x: ev.x + rnd(-10, 10), y: ev.y - rnd(30, 50), vx: 0, vy: -30, life: 0.7, max: 0.7, s: 3, c: '#d08aff' });
    } } });
    if (ev.kind === 'meteor') {
      if (ev.fall > 0) {
        list.push({ y: ev.y + 999, e: { draw: ctx => {
          const k = ev.fall / 1.6, mx = ev.x - 500 * k, my = ev.y - 700 * k;
          for (let i = 0; i < 10; i++) { ctx.globalAlpha = 1 - i / 10; ctx.fillStyle = i < 2 ? '#ffffff' : '#8ab0ff'; const s = 10 - i * 0.7; ctx.fillRect(px(mx - i * 14) - s / 2, px(my - i * 20) - s / 2, s, s); }
          ctx.globalAlpha = 1;
          ctx.strokeStyle = '#8ab0ff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(px(ev.x), px(ev.y), 70 * (1 - k * 0.5), 30 * (1 - k * 0.5), 0, 0, TAU); ctx.stroke();
        } } });
      } else {
        list.push({ y: ev.y - 30, e: { draw: ctx => {
          ctx.fillStyle = 'rgba(20,14,30,.55)'; ctx.beginPath(); ctx.ellipse(px(ev.x), px(ev.y), 60, 26, 0, 0, TAU); ctx.fill();
          ctx.fillStyle = 'rgba(138,176,255,.35)'; ctx.beginPath(); ctx.ellipse(px(ev.x), px(ev.y), 40, 16, 0, 0, TAU); ctx.fill();
        } } });
        list.push({ y: ev.y, e: { draw: ctx => {
          const k = 0.6 + Math.sin(G.time * 5) * 0.3;
          ctx.globalAlpha = 0.2 * k; ctx.fillStyle = '#cfe0ff'; ctx.fillRect(px(ev.x) - 6, ev.y - 90, 12, 90); ctx.globalAlpha = 1;
          Pix.draw(ctx, Pix.get('starchest', 50, 50, 25, 36, g => drawChest(g, 0, 0, 0)), ev.x, ev.y);
          const left = ev.mobs.filter(e => !e.dead).length;
          Pix.textWorld(ctx, `GUARDIANS ${left}`, ev.x, ev.y - 50, '#cfe0ff');
        } } });
      }
    }
  },
  hudLine() {
    const ev = this.cur, out = [];
    if (this.curse > 0) out.push([`CURSE ${Math.ceil(this.curse)}s  x2 LOOT`, '#d08aff']);
    if (ev) {
      const K = EVENT_KINDS[ev.kind], s = Math.max(0, Math.ceil(ev.kind === 'siege' && ev.state === 'active' ? ev.hold : ev.time));
      out.push([`${K.name.toUpperCase()} ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, K.c]);
    }
    return out;
  },
  // arrow at the screen edge pointing at the event
  drawPointer(ctx) {
    const ev = this.cur; if (!ev || G.map.kind !== 'realm') return;
    const W = G.buf.width, H = G.buf.height;
    const sx = (ev.x - G.cam.x) * PK, sy = (ev.y - G.cam.y) * PK;
    if (sx > 0 && sx < W && sy > 0 && sy < H) return;
    const cx = W / 2, cy = H / 2, a = Math.atan2(sy - cy, sx - cx);
    const m = 14, k = Math.min((W / 2 - m) / Math.abs(Math.cos(a) || 1e-6), (H / 2 - m) / Math.abs(Math.sin(a) || 1e-6));
    const x = cx + Math.cos(a) * k, y = cy + Math.sin(a) * k;
    if (Math.floor(G.time * 3) % 3 === 0) return;
    ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.rotate(a);
    ctx.fillStyle = '#140e1e'; ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(-6, -7); ctx.lineTo(-6, 7); ctx.closePath(); ctx.fill();
    ctx.fillStyle = EVENT_KINDS[ev.kind].c; ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(-4, -5); ctx.lineTo(-4, 5); ctx.closePath(); ctx.fill();
    ctx.restore();
  },
};

function drawCamp(g) {
  g.fillStyle = '#5a3a22'; g.fillRect(-2, -48, 3, 46);
  g.fillStyle = '#ff6a4a'; g.beginPath(); g.moveTo(1, -48); g.lineTo(16, -43); g.lineTo(1, -38); g.fill();
  const tent = (x, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x - 16, 0); g.lineTo(x, -24); g.lineTo(x + 16, 0); g.fill(); g.fillStyle = '#2a1a12'; g.beginPath(); g.moveTo(x - 4, 0); g.lineTo(x, -10); g.lineTo(x + 4, 0); g.fill(); };
  tent(-20, '#c8a070'); tent(20, '#b08858');
  g.fillStyle = '#6a4a2a'; g.fillRect(-6, -4, 12, 4); g.fillStyle = '#ffb030'; g.fillRect(-3, -9, 6, 5); g.fillStyle = '#ffe36a'; g.fillRect(-1, -11, 2, 4);
}
function drawShrine(g) {
  g.fillStyle = '#3a3048'; g.fillRect(-14, -8, 28, 8); g.fillStyle = '#4a405a'; g.fillRect(-10, -48, 20, 42);
  g.fillStyle = '#5a5070'; g.fillRect(-10, -48, 20, 3); g.fillRect(-12, -52, 24, 5);
  g.fillStyle = '#c05aff'; g.beginPath(); g.moveTo(0, -42); g.lineTo(6, -30); g.lineTo(0, -18); g.lineTo(-6, -30); g.closePath(); g.fill();
  g.fillStyle = '#f0d0ff'; g.fillRect(-1, -34, 2, 8);
}
function drawBoard(g) {
  g.fillStyle = '#4a3020'; g.fillRect(-18, -40, 3, 40); g.fillRect(15, -40, 3, 40);
  g.fillStyle = '#8a6438'; g.fillRect(-21, -40, 42, 26); g.fillStyle = '#6a4a2a'; g.fillRect(-21, -16, 42, 2);
  const paper = (x, y, c) => { g.fillStyle = c; g.fillRect(x, y, 9, 11); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x + 2, y + 3, 5, 1); g.fillRect(x + 2, y + 6, 4, 1); g.fillStyle = '#c03a3a'; g.fillRect(x + 4, y, 2, 2); };
  paper(-17, -37, '#f0e6c8'); paper(-5, -36, '#e8dcb8'); paper(7, -37, '#f0e6c8');
}

// ---------- bounty board ----------
const Quests = {
  list() { return Save.data.quests; },
  zoneFor(lvl) { return lvl >= 20 ? pick([4, 5]) : clamp(Math.floor((lvl - 1) / 4), 0, 4); },
  bossesOf(z) { return ZONES[z].bosses || [ZONES[z].boss]; },
  make(lvl) {
    const zi = this.zoneFor(lvl), have = this.list().map(q => q.type);
    const types = ['kill', 'boss', 'dungeon', 'elite', 'event'].filter(t => !have.includes(t) && (t !== 'dungeon' || zi >= 1));
    const type = pick(types.length ? types : ['kill', 'elite']);
    const q = { id: uid(), type, have: 0, zi, done: false };
    const mul = 1 + Math.min(4, zi) * 0.8;
    if (type === 'kill') { q.zone = pick(zonesInRing(clamp(zi + pick([0, 0, -1]), 0, RING_COUNT - 1))); q.need = 30 + zi * 5; q.gold = 150; }
    if (type === 'boss') { const opts = [...new Set(ZONES.map((z, i) => i).filter(i => ZONES[i].ring === zi || ZONES[i].ring === zi + 1).flatMap(i => this.bossesOf(i)))]; q.boss = pick(opts); q.need = 1; q.gold = 260; }
    if (type === 'dungeon') { const ok = Object.keys(KEY_PRICE).filter(k => DUNGEONS[k].tier <= ZONES[zonesInRing(zi)[0]].tier + 3); q.dungeon = pick(ok.length ? ok : ['crypt']); q.need = 1; q.gold = 380; }
    if (type === 'elite') { q.need = 3 + Math.min(4, zi); q.gold = 220; }
    if (type === 'event') { q.need = zi >= 2 ? 2 : 1; q.gold = 260; }
    q.gold = Math.round(q.gold * mul / 10) * 10;
    q.dust = Math.round(4 + Math.min(5, zi) * 3);
    if (Math.random() < 0.35) { const ks = Object.keys(KEY_PRICE).filter(k => k !== q.dungeon && KEY_PRICE[k] <= 600 + Math.min(4, zi) * 600); q.key = pick(ks.length ? ks : ['crypt']); }
    if (Math.random() < 0.3 + Math.min(4, zi) * 0.08) q.essence = true;
    return q;
  },
  fill() {
    const p = G.player; if (!p) return;
    const L = Save.data.quests;
    while (L.length < 3) L.push(this.make(p.char.level));
  },
  label(q) {
    switch (q.type) {
      case 'kill': return [`Clear ${ZONES[q.zone].name}`, `Slay ${q.need} monsters in ${ZONES[q.zone].name}.`];
      case 'boss': return [`Hunt: ${BOSSES[q.boss].name}`, `Defeat ${BOSSES[q.boss].name}. It roams ${ZONES.find(z => (z.bosses || [z.boss]).includes(q.boss)).name}.`];
      case 'dungeon': return [`Delve: ${DUNGEONS[q.dungeon].name}`, `Defeat the boss of ${DUNGEONS[q.dungeon].name}.`];
      case 'elite': return ['Elite Hunter', `Defeat ${q.need} glowing elite monsters in The Wilds.`];
      case 'event': return ['Wilds Watch', `Complete ${q.need} Wilds event${q.need > 1 ? 's' : ''}.`];
    }
  },
  rewardText(q) { return [`${q.gold} gold`, q.dust && `${q.dust} Runic Dust`, q.key && `${DUNGEONS[q.key].name} Key`, q.essence && 'an Essence'].filter(Boolean).join(' + '); },
  progress(type, arg) {
    const L = Save.data && Save.data.quests; if (!L) return;
    for (const q of L) {
      if (q.done || q.type !== type) continue;
      if (type === 'kill' && arg !== q.zone) continue;
      if (type === 'boss' && arg !== q.boss) continue;
      if (type === 'dungeon' && arg !== q.dungeon) continue;
      q.have++;
      if (q.have >= q.need) { q.done = true; UI.toast(`Bounty complete: ${this.label(q)[0]}! Claim it at the board in Haven.`, '#8aff9a'); Snd.play('level'); }
      else if (q.need >= 5 && q.have % Math.ceil(q.need / 4) === 0) UI.toast(`${this.label(q)[0]}: ${q.have}/${q.need}`, '#c8f0c8');
    }
  },
  anyDone() { return Save.data.quests.some(q => q.done); },
  claim(id) {
    const L = Save.data.quests, i = L.findIndex(q => q.id === id); if (i < 0) return;
    const q = L[i];
    const items = [];
    if (q.key) items.push(makeKey(q.key));
    if (q.essence) items.push(makeEssence(pick(STATS)));
    const inv = G.player.char.inv;
    const free = inv.filter(x => !x).length + Save.data.vault.filter(x => !x).length;
    if (items.length > free) { UI.toast('Make room in your backpack or Vault first', '#ff9a8a'); Snd.play('error'); return; }
    for (const it of items) { let j = inv.indexOf(null); if (j >= 0) inv[j] = it; else Save.data.vault[Save.data.vault.indexOf(null)] = it; }
    Save.addGold(q.gold); Save.addDust(q.dust || 0); Save.data.bounties = (Save.data.bounties || 0) + 1;
    L.splice(i, 1, this.make(G.player.char.level));
    UI.toast(`Claimed ${this.rewardText(q)}!`, '#ffd23a'); Snd.play('level');
    G.save();
  },
  swap(id) {
    const L = Save.data.quests, i = L.findIndex(q => q.id === id); if (i < 0) return;
    if (Save.data.gold < 50) { UI.toast('You need 50 gold', '#ffd23a'); Snd.play('error'); return; }
    Save.addGold(-50); L.splice(i, 1, this.make(G.player.char.level)); Snd.play('select'); G.save();
  },
};

Object.assign(UI, {
  openBoard() { if (G.state !== 'play') return; Quests.fill(); G.state = 'paused'; Snd.duck(true); this.show('board'); },
  closeBoard() { if (G.state === 'paused') G.state = 'play'; Snd.duck(false); this.show(null); },
  on_board() {
    const list = $('#boardList'); list.innerHTML = '';
    $$('.goldCount').forEach(e => e.textContent = Save.data.gold);
    for (const q of Save.data.quests) {
      const [title, desc] = Quests.label(q);
      const card = document.createElement('div');
      card.className = 'ccard key bounty' + (q.done ? ' done' : '');
      card.innerHTML = `<div class="nm">${title}</div><div class="ds">${desc}</div>
        <div class="qbar"><i style="width:${Math.round(100 * Math.min(1, q.have / q.need))}%"></i><span>${Math.min(q.have, q.need)}/${q.need}</span></div>
        <div class="ds">Reward: <b class="nx">${Quests.rewardText(q)}</b></div>
        ${q.done ? `<button class="gold" data-claim="${q.id}">Claim</button>` : `<button data-swap="${q.id}">Swap · 50g</button>`}`;
      list.appendChild(card);
    }
    list.querySelectorAll('[data-claim]').forEach(b => b.onclick = () => { Quests.claim(b.dataset.claim); this.on_board(); });
    list.querySelectorAll('[data-swap]').forEach(b => b.onclick = () => { Quests.swap(b.dataset.swap); this.on_board(); });
  },
});

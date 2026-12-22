'use strict';
const Input = {
  keys: {}, mouse: { down: false, x: 0, y: 0 }, stickL: { x: 0, y: 0 }, stickR: { active: false, ang: 0 },
  mx: 0, my: 0, aiming: false, aimAng: 0, abilityPressed: false,
  compute() {
    const k = this.keys;
    let x = (k.d || k.arrowright ? 1 : 0) - (k.a || k.arrowleft ? 1 : 0) + this.stickL.x;
    let y = (k.s || k.arrowdown ? 1 : 0) - (k.w || k.arrowup ? 1 : 0) + this.stickL.y;
    this.mx = x; this.my = y;
    if (this.stickR.active) { this.aiming = true; this.aimAng = this.stickR.ang; }
    else if (this.mouse.down && G.player) {
      this.aiming = true;
      this.aimAng = Math.atan2(this.mouse.y - (G.player.y - 11 - G.cam.y), this.mouse.x - (G.player.x - G.cam.x));
    } else this.aiming = false;
  },
  reset() { this.keys = {}; this.mouse.down = false; this.stickL.x = this.stickL.y = 0; this.stickR.active = false; this.abilityPressed = false; },
};

const G = {
  state: 'menu', time: 0, vw: 700, scale: 1,
  map: null, realm: null, hub: null, player: null,
  enemies: [], pshots: [], eshots: [], bags: [], portals: [], parts: [], traps: [], clouds: [], warns: [],
  cam: { x: 0, y: 0 }, shakeAmt: 0, spawnT: 0, saveT: 0, miniT: 0, zone: -1,
  worldBosses: [], returnPos: null, bossActive: null, musicKey: null,

  init() {
    this.canvas = document.getElementById('game');
    this.ctx = this.canvas.getContext('2d');
    this.mini = document.getElementById('mini');
    this.mctx = this.mini.getContext('2d');
    this.dark = mkCanvas(4, 4); this.dctx = this.dark.getContext('2d');
    this.buf = mkCanvas(4, 4); this.bctx = this.buf.getContext('2d');
    this.resize(); addEventListener('resize', () => this.resize());
    let last = performance.now();
    const frame = now => {
      requestAnimationFrame(frame);
      let dt = Math.min(0.05, (now - last) / 1000); last = now;
      this.step(dt);
      this.render();
    };
    requestAnimationFrame(frame);
  },
  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = Math.round(innerWidth * dpr), H = Math.round(innerHeight * dpr);
    this.canvas.width = W; this.canvas.height = H;
    this.P = Math.max(2, Math.round(H / 168));            // device pixels per art pixel
    this.buf.width = Math.ceil(W / this.P); this.buf.height = Math.ceil(H / this.P);
    this.scale = this.P * PK;                              // device pixels per world unit
    this.vw = this.buf.width / PK; this.vh = this.buf.height / PK;
    this.cssScale = this.scale / dpr;
    this.dark.width = this.buf.width; this.dark.height = this.buf.height;
    const probe = document.getElementById('safe');
    this.safeL = probe ? Math.ceil(parseFloat(getComputedStyle(probe).paddingLeft) * dpr / this.P) : 0;
  },

  // ---------- session ----------
  startCharacter(char) {
    this.player = new Player(char, 0, 0);
    if (!this.realm) this.realm = genRealm(1337);
    if (!this.hub) this.hub = genHub();
    this.worldBosses = [];
    ZONES.forEach((z, i) => { this.worldBosses.push({ zone: i, boss: null, t: 20 + z.ring * 10 + (i >= 5 ? 12 : 0), rmin: 100, rmax: 160 }, { zone: i, boss: null, t: 200 + z.ring * 30 + (i >= 5 ? 40 : 0), rmin: 240, rmax: 360 }); });
    Events.reset();
    this.seasonT = 0;
    const sea = curSeason(); setTimeout(() => UI.toast(`${sea.name}: ${seasonText(sea)}`, STAT_COL[sea.buff]), 1800);
    this.enterMap('hub');
    Quests.fill();
  },
  refreshPet() {
    const d = activePetData(), p = this.player;
    if (!d || !p) { this.pet = null; }
    else if (!this.pet || this.pet.data !== d) this.pet = new PetActor(d, p.x - 24, p.y + 6);
    if (p) p.recompute();
  },
  enterMap(kind, key) {
    if (this.map === this.realm && kind !== 'realm') Events.leave();
    this.enemies = []; this.pshots = []; this.eshots = []; this.bags = []; this.portals = []; this.parts = []; this.traps = []; this.clouds = []; this.warns = [];
    this.bossActive = null; this.arena = null;
    const p = this.player;
    if (kind === 'hub') {
      this.map = this.hub;
      p.x = this.hub.spawn.x; p.y = this.hub.spawn.y;
      const f = this.hub.features.portal;
      this.portals.push(new Portal(f.x, f.y, 'realm', null, Infinity));
      this.chest = this.hub.features.vault;
    } else if (kind === 'realm') {
      this.map = this.realm; this.chest = null;
      const pos = key === 'return' && this.returnPos ? this.returnPos : this.realm.spawn;
      p.x = pos.x; p.y = pos.y;
      for (const wb of this.worldBosses) if (wb.boss && !wb.boss.dead) this.enemies.push(wb.boss);
      Events.restore();
    } else {
      this.returnPos = this.map === this.realm ? { x: p.x, y: p.y } : this.returnPos;
      const D = DUNGEONS[key];
      this.map = genDungeon(key, (Math.random() * 1e9) | 0); this.chest = null;
      p.x = this.map.spawn.x; p.y = this.map.spawn.y;
      for (const s of this.map.spawns) { const e = s.boss ? new Boss(s.boss, s.x, s.y, D.mul) : new Enemy(s.type, s.x, s.y, D.mul); if (s.boss && D.sealBoss) e.dormant = true; const pw = !s.boss && DUNGEON_MONSTER_POWER(D.tier); if (pw) { e.ap = pw.ap; e.dmgMul = pw.dmgMul; } this.enemies.push(e); }
    }
    this.pet = null; this.refreshPet();
    this.minimapImg = World.minimap(this.map);
    this.cam.x = p.x - this.vw / 2; this.cam.y = p.y - this.vh / 2;
    this.zone = -1; this.musicKey = null;
    this.state = 'play';
    document.getElementById('hud').classList.remove('hidden');
    Snd.play('portal');
    UI.banner(this.map.kind === 'realm' ? ZONES[zoneOr0(this.map.zoneAt(p.x, p.y))].name : this.map.name,
      this.map.kind === 'hub' ? 'Safe haven' : this.map.kind === 'dungeon' ? 'Dungeon' : '');
    this.updateMusic(true);
    this.save();
  },
  updateMusic(force) {
    let key;
    if (this.bossActive) key = 'boss';
    else if (this.map.kind === 'hub') key = 'hub';
    else if (this.map.kind === 'dungeon') key = this.map.theme.music;
    else key = 'zone' + Math.max(0, zoneRing(this.map.zoneAt(this.player.x, this.player.y)));
    if (key !== this.musicKey || force) { this.musicKey = key; Snd.startMusic(key); }
  },
  bossMusic(on) { this.bossActive = on; this.updateMusic(); },
  recall() {
    if (!this.player || this.player.dead || this.map.kind === 'hub') return;
    this.enterMap('hub');
  },
  save() {
    if (!this.player || this.player.dead) return;
    const ch = Save.data.chars;
    if (!ch.includes(this.player.char)) ch.push(this.player.char);
    Save.data.cur = ch.indexOf(this.player.char);
    Save.write();
  },
  gainGold(n, x, y, big) {
    n = Math.max(1, Math.round(n * petGoldMul()));
    Save.addGold(n);
    for (let i = 0; i < Math.min(12, 2 + n / 8); i++) {
      const a = Math.random() * TAU, v = rnd(50, 130);
      this.parts.push({ t: 'dot', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, life: rnd(0.4, 0.7), max: 0.7, s: 3, c: i % 2 ? '#ffd23a' : '#fff09a', drag: 0.9 });
    }
    if (big) this.text(x, y - 60, `+${n} GOLD`, '#ffd23a', 1.4);
    this.goldFlash = 0.5;
  },

  // ---------- helpers ----------
  nearestEnemy(x, y, range) {
    let best = null, bd = range;
    for (const e of this.enemies) { if (e.dead) continue; const d = Math.hypot(e.x - x, e.y - e.r - y); if (d < bd) { bd = d; best = e; } }
    return best;
  },
  shake(a) { if (Save.data.set.shake) this.shakeAmt = Math.max(this.shakeAmt, a); },
  text(x, y, s, c, life = 0.8) { this.parts.push({ t: 'text', x, y, s, c, life, max: life, vy: -38, big: life > 1 }); },
  burst(x, y, c, n, spd) {
    for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = spd * rnd(0.3, 1); this.parts.push({ t: 'dot', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(0.3, 0.6), max: 0.6, s: rnd(1.5, 3.2), c, drag: 0.9 }); }
  },
  dust(x, y) { this.parts.push({ t: 'puff', x: x + rnd(-6, 6), y, vx: rnd(-20, 20), vy: rnd(-20, -5), life: 0.4, max: 0.4, s: rnd(3, 5) }); },
  // Mythic on-hit effects
  shotFx(s, e, dealt) {
    const fx = s.fx, p = this.player;
    if (fx.leech && dealt) p.hp = Math.min(p.maxHp, p.hp + dealt * fx.leech);
    if (fx.healHit) p.hp = Math.min(p.maxHp, p.hp + fx.healHit);
    if (fx.poison && !e.dead) { e.poisonT = 2.5; e.poisonDps = Math.max(e.poisonDps || 0, s.dmg * fx.poison); if (!(e.poisonTick > 0)) e.poisonTick = 0.5; }
    if (fx.stun && !e.isBoss && !e.dead && Math.random() < fx.stun[0]) e.stun = Math.max(e.stun, fx.stun[1]);
    if (fx.explode) this.splash(s.x, s.y, fx.explode[0], s.dmg * fx.explode[1], s.c, e);
    if (fx.chain) {
      const hit = new Set(s.hit || []); hit.add(e);
      let best = null, bd = 180;
      for (const o of this.enemies) { if (o.dead || hit.has(o)) continue; const d = Math.hypot(o.x - s.x, o.y - o.r - s.y); if (d < bd) { bd = d; best = o; } }
      if (best) {
        const a = Math.atan2(best.y - best.r - s.y, best.x - s.x);
        this.pshots.push({ x: s.x, y: s.y, bx: s.x, by: s.y, vx: Math.cos(a) * 520, vy: Math.sin(a) * 520, a, life: 0.45, max: 0.45, dmg: Math.round(s.dmg * 0.8), pierce: true, hit, look: 'spark', c: s.c, r: 5, t: 0, fx: Object.assign({}, fx, { chain: fx.chain - 1, split: 0 }) });
        this.parts.push({ t: 'ring', x: s.x, y: s.y, life: 0.2, max: 0.2, r: 14, c: s.c });
      }
    }
    if (fx.split) {
      for (let k = 0; k < fx.split; k++) {
        const a = s.a + (k - (fx.split - 1) / 2) * 0.55;
        this.pshots.push({ x: s.x, y: s.y, bx: s.x, by: s.y, vx: Math.cos(a) * 380, vy: Math.sin(a) * 380, a, life: 0.35, max: 0.35, dmg: Math.round(s.dmg * 0.45), pierce: false, hit: null, look: 'dagger', c: s.c, r: 4, t: 0, hitSkip: e });
      }
    }
  },
  splash(x, y, r, dmg, c, skip) {
    for (const e of this.enemies) if (!e.dead && e !== skip && Math.hypot(e.x - x, e.y - e.r - y) < r + e.r) e.damage(dmg);
    this.parts.push({ t: 'ring', x, y, life: 0.25, max: 0.25, r, c });
    this.burst(x, y, c, 8, 140); Snd.play('boom', 0.25);
  },
  explode(x, y, r, dmg, c, stun) {
    let hits = 0;
    for (const e of this.enemies) if (!e.dead && Math.hypot(e.x - x, e.y - e.r - y) < r + e.r) { e.damage(dmg); hits++; if (stun && !e.isBoss) e.stun = Math.max(e.stun, stun); }
    this.parts.push({ t: 'ring', x, y, life: 0.4, max: 0.4, r: r * 1.15, c });
    this.parts.push({ t: 'flash', x, y, life: 0.25, max: 0.25, r, c });
    this.burst(x, y, c, 24, 260); Snd.play('boom'); this.shake(5);
    return hits;
  },
  dropBag(x, y, items) {
    for (let i = 0; i < items.length; i += 8) {
      const b = new Bag(x + rnd(-14, 14), y + rnd(-6, 10), items.slice(i, i + 8));
      this.bags.push(b);
      if (b.rarity !== 'common') { this.parts.push({ t: 'ring', x: b.x, y: b.y - 4, life: 0.5, max: 0.5, r: { mythic: 70, legendary: 56, epic: 44 }[b.rarity] || 26, c: b.color }); this.burst(b.x, b.y - 10, b.color, { mythic: 30, legendary: 22, epic: 16 }[b.rarity] || 8, 180); }
      Snd.play(b.rarity === 'mythic' ? 'lootmythic' : b.rarity === 'legendary' || b.rarity === 'epic' ? 'lootepic' : b.rarity === 'rare' ? 'lootrare' : 'loot');
      if (b.rarity === 'legendary') UI.toast('A Legendary (4 slot) item dropped!', RARITY.legendary.col);
      if (b.rarity === 'mythic') { UI.toast('A Mythic item dropped!', '#ffb020'); this.shake(6); }
    }
  },

  onKill(e) {
    const p = this.player, c = p.char;
    p.gainXp(Math.round(e.d.xp * e.mul * (e.noLoot ? 0.5 : 1)));
    if (p.fx.killHeal && !p.dead) p.hp = Math.min(p.maxHp, p.hp + p.fx.killHeal);
    c.kills++;
    this.hitStop = Math.max(this.hitStop || 0, e.isBoss ? 0.18 : e.elite ? 0.08 : 0.03);
    this.burst(e.x, e.y - e.r, e.d.color, e.isBoss ? 60 : 14, e.isBoss ? 300 : 160);
    this.parts.push({ t: 'ring', x: e.x, y: e.y - e.r, life: 0.3, max: 0.3, r: e.r * 2.2, c: '#ffffff' });
    Snd.play(e.isBoss ? 'bossdie' : 'kill', 0.7);
    const inDungeon = this.map.kind === 'dungeon';
    if (e.isBoss) {
      c.bossKills++; this.shake(12);
      Quests.progress('boss', e.key);
      const D = e.d;
      const items = rollLoot(D.tier, { count: irnd(3, 5), mythic: D.mythic || (D.tier >= 7 ? 0.08 : 0.03), epic: 0.25, rare: 0.4 });
      const ne = (D.essences || (D.tier >= 6 ? 1 : 0)) + (Math.random() < 0.5 ? 1 : 0);
      for (let i = 0; i < ne; i++) items.push(makeEssence(pick(STATS)));
      if (Math.random() < bossUtChance(e.key)) { const u = rollUT(UT_SOURCES.bosses[e.key]); if (u) items.push(u); }
      items.push(makeItem('potion', 0, 'common'), makeItem('potion', 0, 'common'));
      this.gainGold(e.d.xp * 0.5 * e.mul * rnd(0.9, 1.2), e.x, e.y, true);
      this.gainDust((2 + D.tier * 1.5) * (inDungeon ? 1.5 : 1) * rnd(0.8, 1.2), e.x, e.y - 14);
      this.dropBag(e.x, e.y, items);
      this.bossActive = null; this.updateMusic();
      UI.toast(`${D.name} defeated!`, '#ffe36a');
      for (const [dk, ch] of (D.portals || [])) {
        if (Math.random() < ch) {
          this.portals.push(new Portal(e.x + 50, e.y, 'dungeon', dk, 90));
          UI.toast(`A portal to ${DUNGEONS[dk].name} opened!`, DUNGEONS[dk].accent);
          break;
        }
      }
      const m = this.map;
      const fightOver = !this.enemies.some(o => o.isBoss && !o.dead && o !== e) && !(m.arena && m.wave <= m.waves.length);
      if (inDungeon && fightOver) {
        Quests.progress('dungeon', m.dkey);
        this.portals.push(new Portal(e.x, e.y + 60, 'realm', 'return', Infinity));
        if (m.sealed) { this.sealRoom(false); m.cleared = true; UI.toast('The doors open', '#ffe36a'); }
      }
      if (this.arena && this.arena.boss === e) { this.arena = null; }
      const wb = this.worldBosses.find(w => w.boss === e);
      if (wb) { wb.boss = null; wb.t = rnd(wb.rmin || 100, wb.rmax || 160); }
      this.save();
      return;
    }
    if (e.elite === 'splitting') {
      for (let i = 0; i < 2; i++) {
        const k = new Enemy(e.key, e.x + rnd(-16, 16), e.y + rnd(-10, 10), e.mul * 0.5); k.aggro = true;
        if (e.evt) { k.evt = e.evt; e.evt.mobs.push(k); }
        this.enemies.push(k);
      }
      this.burst(e.x, e.y - e.r, e.eliteC, 16, 200);
    }
    if (e.noLoot) return;
    if (e.key === 'scuttler') {
      const zi = e.evt ? zoneOr0(e.evt.zi) : 0, lv = ZONES[zi].ring;
      const items = rollLoot(ZONES[zi].tier + 1, { count: 3, epic: 0.3, rare: 0.6 });
      if (Math.random() < 0.6) items.push(makeEssence(pick(STATS)));
      this.gainGold(150 + lv * 150, e.x, e.y, true);
      this.dropBag(e.x, e.y, items); this.shake(6);
      return;
    }
    if (!inDungeon && ZONES[this.map.zoneAt(e.x, e.y)]) Quests.progress('kill', this.map.zoneAt(e.x, e.y));
    if (e.elite) Quests.progress('elite');
    this.gainGold(e.d.xp * 0.4 * e.mul * rnd(0.8, 1.2) * (e.cursed ? 2 : 1) * (e.elite ? 4 : 1), e.x, e.y - e.r, !!e.elite);
    const z = inDungeon ? -1 : zoneOr0(this.map.zoneAt(e.x, e.y));
    const tier = inDungeon ? this.map.theme.tier - 1 : ZONES[z].tier;
    const items = [];
    for (let r = 0; r < (e.cursed ? 2 : 1); r++) {
      if (Math.random() < (inDungeon ? 0.22 : 0.13)) items.push(...rollLoot(tier));
      if (Math.random() < 0.07) items.push(makeItem('potion', 0, 'common'));
      if (Math.random() < (inDungeon || zoneRing(z) >= 3 ? 0.012 : 0.003)) items.push(makeEssence(pick(STATS)));
    }
    if (e.elite) {
      this.gainDust(irnd(1, 2) + tier * 0.3, e.x, e.y - e.r - 14);
      items.push(...rollLoot(tier + 1, { count: irnd(1, 2), epic: 0.2, rare: 0.55 }));
      if (Math.random() < 0.2) items.push(makeEssence(pick(STATS)));
    }
    const utList = inDungeon ? UT_SOURCES.dungeons[this.map.dkey] : UT_SOURCES.zones[z];
    if (utList && utList.length && Math.random() < (inDungeon ? DUNGEON_MONSTER_UT_CHANCE : MONSTER_UT_CHANCE)) items.push(rollUT(utList));
    if (items.length) this.dropBag(e.x, e.y, items);
  },
  onDeath(src) {
    const c = this.player.char;
    this.state = 'dead';
    Snd.play('die'); Snd.stopMusic();
    this.burst(this.player.x, this.player.y - 12, '#ff5a6a', 40, 200);
    const gold = Math.round(c.level * 20 + c.bossKills * 50 + c.kills);
    Save.addGold(gold); Save.data.deaths++;
    const best = Save.data.best[c.cls] || 0;
    if (c.level > best) Save.data.best[c.cls] = c.level;
    Save.data.graveyard.unshift({ cls: c.cls, level: c.level, kills: c.kills, by: src || 'Unknown', at: Date.now() });
    Save.data.graveyard = Save.data.graveyard.slice(0, 10);
    Save.data.chars = Save.data.chars.filter(x => x !== c); Save.data.cur = -1; Save.write();
    setTimeout(() => UI.showDeath({ cls: c.cls, level: c.level, kills: c.kills, bosses: c.bossKills, by: src, gold }), 1600);
  },

  interactTarget() {
    const p = this.player; if (!p) return null;
    for (const pt of this.portals) if (Math.hypot(pt.x - p.x, pt.y - 10 - p.y) < 56) return { type: 'portal', obj: pt, label: 'Enter ' + pt.name };
    if (this.chest && Math.hypot(this.chest.x - p.x, this.chest.y - p.y) < 60) return { type: 'vault', label: 'Open Vault' };
    const pf = this.map.features && this.map.features.pets;
    if (pf && Math.hypot(pf.x - p.x, pf.y - p.y) < 60) return { type: 'pets', label: 'Pets' };
    const ev = this.map.kind === 'realm' && Events.cur;
    if (ev && ev.kind === 'shrine' && Math.hypot(ev.x - p.x, ev.y - p.y) < 70) return { type: 'shrine', label: 'Touch Shrine' };
    const bf = this.map.features && this.map.features.board;
    if (bf && Math.hypot(bf.x - p.x, bf.y - p.y) < 60) return { type: 'board', label: 'Bounty Board' };
    const sf = this.map.features && this.map.features.shop;
    if (sf && Math.hypot(sf.x - p.x, sf.y - p.y) < 60) return { type: 'shop', label: 'Key Shop' };
    const ef = this.map.features && this.map.features.enchant;
    if (ef && Math.hypot(ef.x - p.x, ef.y - p.y) < 60) return { type: 'enchant', label: 'Enchanter' };
    return null;
  },
  interact() {
    const it = this.interactTarget(); if (!it) return;
    if (it.type === 'portal') {
      const pt = it.obj;
      if (pt.kind === 'realm') this.enterMap('realm', pt.key);
      else if (pt.kind === 'dungeon') this.enterMap('dungeon', pt.key);
      else this.enterMap('hub');
    } else if (it.type === 'vault') UI.openInventory(true);
    else if (it.type === 'pets') UI.openPets(true);
    else if (it.type === 'shop') UI.openShop(true);
    else if (it.type === 'board') UI.openBoard();
    else if (it.type === 'enchant') UI.openEnchanter();
    else if (it.type === 'shrine') Events.touchShrine();
  },
  nearestBag() {
    const p = this.player; if (!p) return null;
    let best = null, bd = 34;
    for (const b of this.bags) { const d = Math.hypot(b.x - p.x, b.y - p.y); if (d < bd) { bd = d; best = b; } }
    return best;
  },

  // ---------- update ----------
  step(dt) {
    this.time += dt;
    this.shakeAmt = Math.max(0, this.shakeAmt - dt * 25);
    if (this.goldFlash > 0) this.goldFlash -= dt;
    if (this.state !== 'play' && this.state !== 'dead') return;
    if (this.hitStop > 0 && this.state === 'play') { this.hitStop -= dt; return; }
    const p = this.player, m = this.map;
    Input.compute();
    if (this.arena) { this.arena.px = p.x; this.arena.py = p.y; this.arena.bx = this.arena.boss.x; this.arena.by = this.arena.boss.y; }
    if (this.state === 'play') { p.update(dt, Input); if (this.pet) this.pet.update(dt); }
    Input.abilityPressed = false;

    // realm spawning
    if (m.kind === 'realm' && this.state === 'play') {
      this.spawnT -= dt;
      if (this.spawnT <= 0) { this.spawnT = Events.curse > 0 ? 0.35 : 0.6; this.spawnAround(); }
      Events.step(dt);
      this.seasonT = (this.seasonT || 0) - dt;
      if (this.seasonT <= 0) { this.seasonT = 10; if (seasonIndex() !== p.season) { p.recompute(); const sea = curSeason(); UI.banner(sea.name, seasonText(sea)); } }
      for (const wb of this.worldBosses) {
        if (wb.boss) continue;
        wb.t -= dt;
        if (wb.t <= 0) {
          const i = wb.zone, Z = ZONES[i];
          const spot = m.randomSpot((tx, ty) => m.zone[ty * m.w + tx] === i && Math.hypot(tx * T - p.x, ty * T - p.y) > 700 &&
            !this.worldBosses.some(o => o.boss && Math.hypot(o.boss.x - tx * T, o.boss.y - ty * T) < 900));
          if (spot) {
            const taken = this.worldBosses.filter(o => o.zone === i && o.boss).map(o => o.boss.key);
            const opts = (Z.bosses || [Z.boss]).filter(k => !taken.includes(k));
            const key = pick(opts.length ? opts : (Z.bosses || [Z.boss]));
            wb.boss = new Boss(key, spot.x, spot.y);
            this.enemies.push(wb.boss);
            if (Math.abs(Z.ring - Math.max(0, zoneRing(this.zone))) <= 1) UI.toast(`${BOSSES[key].name} stirs in ${Z.name}`, '#ff9a6a');
          } else wb.t = 5;
        }
      }
      if (!this.arena) {
        const b = this.enemies.find(e => e.isBoss && !e.dead && e.aggro && e.d.barrier && Math.hypot(e.x - p.x, e.y - p.y) < 520);
        if (b && !p.dead) this.startArena(b);
      }
      const z = m.zoneAt(p.x, p.y);
      if (z !== this.zone && z !== 255) { if (this.zone !== -1) UI.banner(ZONES[z].name, `Level ${ZONES[z].lvl}`); this.zone = z; this.updateMusic(); }
    }

    for (const e of this.enemies) if (Math.abs(e.x - p.x) < 900 && Math.abs(e.y - p.y) < 700) e.update(dt);
    if (m.kind === 'dungeon' && this.state === 'play') this.dungeonStep(dt);
    if (this.arena) {
      const a = this.arena;
      if (a.boss.dead || p.dead) this.arena = null;
      else { this.keepInside(p, a, a.px, a.py, 14); this.keepInside(a.boss, a, a.bx, a.by, 30); }
    }
    // boss music when a boss is engaged nearby
    const engaged = this.enemies.find(e => e.isBoss && !e.dead && e.aggro);
    if (!!engaged !== !!this.bossActive) { this.bossActive = engaged || null; this.updateMusic(); }
    else if (engaged) this.bossActive = engaged;

    // player shots
    for (const s of this.pshots) {
      s.t += dt; s.life -= dt;
      const fx = s.fx;
      if (fx) {
        // seeking shots curve toward the nearest enemy
        if (fx.home && !s.back) {
          const tg = this.nearestEnemy(s.x, s.y, 240);
          if (tg) { const ta = Math.atan2(tg.y - tg.r - s.y, tg.x - s.x), da = ((ta - s.a + Math.PI * 3) % TAU) - Math.PI; s.a += clamp(da, -fx.home * dt, fx.home * dt); const sp = Math.hypot(s.vx, s.vy); s.vx = Math.cos(s.a) * sp; s.vy = Math.sin(s.a) * sp; }
        }
        // boomerang shots turn around halfway and fly back to you
        if (fx.boomer) {
          if (!s.back && s.life < s.max * 0.5) { s.back = true; s.life = s.max * 1.3; if (s.hit) s.hit.clear(); }
          if (s.back) {
            const ta = Math.atan2(p.y - 11 - s.by, p.x - s.bx), sp = Math.hypot(s.vx, s.vy);
            s.a = ta; s.vx = Math.cos(ta) * sp; s.vy = Math.sin(ta) * sp;
            if (Math.hypot(p.x - s.bx, p.y - 11 - s.by) < 14) { s.dead = true; continue; }
          }
        }
      }
      s.bx += s.vx * dt; s.by += s.vy * dt;
      if (s.wave) { const off = Math.sin(s.t * 16) * 9 * s.wave; s.x = s.bx - Math.sin(s.a) * off; s.y = s.by + Math.cos(s.a) * off; }
      else { s.x = s.bx; s.y = s.by; }
      if (s.life <= 0) { s.dead = true; continue; }
      if (m.shotBlocked(Math.floor(s.x / T), Math.floor((s.y + 10) / T))) {
        if (s.bnc > 0 && !s.back) {
          // ricochet: step back and flip the direction that hit the wall
          s.bnc--;
          const px = s.bx - s.vx * dt, py = s.by - s.vy * dt;
          if (m.shotBlocked(Math.floor((px + s.vx * dt) / T), Math.floor((py + 10) / T))) s.vx = -s.vx; else s.vy = -s.vy;
          s.bx = s.x = px; s.by = s.y = py; s.a = Math.atan2(s.vy, s.vx); if (s.hit) s.hit.clear();
          this.burst(s.x, s.y, s.c, 3, 60); continue;
        }
        s.dead = true; this.burst(s.x, s.y, s.c, 3, 60); continue;
      }
      for (const e of this.enemies) {
        if (e.dead || (s.hit && s.hit.has(e)) || s.hitSkip === e) continue;
        if (Math.hypot(s.x - e.x, s.y - (e.y - e.r)) < e.r + s.r) {
          const dealt = e.damage(s.dmg, false, s.crit) || 0;
          if (s.crit) this.shake(1.5);
          if (!e.isBoss && !e.dead && e.d.spd && dealt) { const sp = Math.hypot(s.vx, s.vy) || 1; moveCircle(m, e, s.vx / sp * 3, s.vy / sp * 3); }
          if (s.stun && !e.isBoss) e.stun = Math.max(e.stun, s.stun);
          if (dealt && p.buffs.rage > 0 && p.afx && p.afx.rageLeech) p.hp = Math.min(p.maxHp, p.hp + dealt * p.afx.rageLeech);
          if (fx) this.shotFx(s, e, dealt);
          this.burst(s.x, s.y, s.c, 3, 80);
          if (s.pierce) s.hit.add(e); else { s.dead = true; break; }
        }
      }
    }
    // enemy shots
    const pcx = p.x, pcy = p.y - 11;
    const spawned = [];
    for (const s of this.eshots) {
      s.life -= dt;
      if (!s.adv) { s.x += s.vx * dt; s.y += s.vy * dt; }
      else {
        s.age += dt;
        if (s.acc) s.spd += s.acc * dt;
        if (s.curve) s.a += s.curve * dt;
        if (s.home && s.age < s.homeT) { const ta = Math.atan2(pcy - s.y, pcx - s.x); const da = ((ta - s.a + Math.PI * 3) % TAU) - Math.PI; s.a += clamp(da, -s.home * dt, s.home * dt); }
        const mx = Math.cos(s.a) * s.spd * dt, my = Math.sin(s.a) * s.spd * dt;
        if (s.wave) { s.bx += mx; s.by += my; const off = Math.sin(s.age * s.wf) * s.wave; s.x = s.bx - Math.sin(s.a) * off; s.y = s.by + Math.cos(s.a) * off; }
        else { s.x += mx; s.y += my; }
        if (s.split && s.age >= s.split.at) {
          s.dead = true; const sp = s.split, off = Math.random() * TAU;
          for (let i = 0; i < sp.into; i++) { const an = off + i / sp.into * TAU; spawned.push({ x: s.x, y: s.y, vx: Math.cos(an) * sp.spd, vy: Math.sin(an) * sp.spd, r: 5, dmg: s.dmg, ap: s.ap, c: s.c, life: 380 / sp.spd, shape: 'orb', src: s.src, a: an }); }
          this.burst(s.x, s.y, s.c, 6, 90); continue;
        }
      }
      if (s.life <= 0 || m.shotBlocked(Math.floor(s.x / T), Math.floor((s.y + 8) / T))) { s.dead = true; continue; }
      if (this.state === 'play' && !p.dead && Math.abs(s.x - pcx) < 20 && Math.abs(s.y - pcy) < 20 && Math.hypot(s.x - pcx, s.y - pcy) < s.r + 7) { p.hurt(s.dmg, s.src, false, s.ap); s.dead = true; if (s.grp) for (const o of this.eshots) if (o.grp === s.grp) o.dead = true; this.burst(s.x, s.y, s.c, 5, 90); }
    }
    for (const s of spawned) this.eshots.push(s);
    // telegraphed attacks
    for (const w of this.warns) {
      w.t -= dt;
      if (w.src && w.src.dead) { w.dead = true; continue; }
      if (w.t > 0) continue;
      w.dead = true;
      if (w.kind === 'circle') {
        if (this.state === 'play' && !p.dead && Math.hypot(p.x - w.x, (p.y - w.y) * 1.25) < w.r) p.hurt(w.dmg, w.src.name, false, w.ap);
        this.parts.push({ t: 'flash', x: w.x, y: w.y, life: 0.25, max: 0.25, r: w.r, c: w.c });
        this.burst(w.x, w.y, w.c, 16, 200); Snd.play('boom', 0.5); this.shake(3);
      } else {
        const grp = Math.random();
        for (let d = 20; d < w.len; d += 14) this.eshots.push({ x: w.x + Math.cos(w.a) * d, y: w.y + Math.sin(w.a) * d, vx: Math.cos(w.a) * 40, vy: Math.sin(w.a) * 40, r: 7, dmg: w.dmg, ap: w.ap, c: w.c, life: 0.3, shape: 'beam', src: w.src.name, a: w.a, grp });
        Snd.play('boom', 0.4); this.shake(2);
      }
    }
    this.warns = this.warns.filter(w => !w.dead);
    for (const b of this.bags) b.update(dt);
    for (const tr of this.traps) { tr.t -= dt; if (tr.t <= 0) { tr.dead = true; this.explode(tr.x, tr.y, tr.r, tr.dmg, tr.c || '#ffb04a', tr.stun); } }
    this.traps = this.traps.filter(tr => !tr.dead);
    for (const cl of this.clouds) {
      cl.life -= dt; cl.tick -= dt;
      if (cl.tick <= 0) { cl.tick = 0.5; for (const e of this.enemies) if (!e.dead && Math.hypot(e.x - cl.x, e.y - e.r - cl.y) < cl.r + e.r) { e.damage(cl.dps / 2, true); if (cl.stunTick && !e.isBoss) e.stun = Math.max(e.stun, cl.stunTick + 0.3); } }
      if (Math.random() < 0.5) this.parts.push({ t: 'dot', x: cl.x + rnd(-cl.r, cl.r) * 0.8, y: cl.y + rnd(-cl.r, cl.r) * 0.5, vx: 0, vy: -rnd(10, 30), life: 0.6, max: 0.6, s: 3, c: Math.random() < 0.5 ? '#7aff5a' : '#3ac04a' });
    }
    this.clouds = this.clouds.filter(cl => cl.life > 0);
    for (const pt of this.portals) pt.update(dt);
    // particles
    for (const q of this.parts) {
      q.life -= dt;
      if (q.vx != null) { q.x += q.vx * dt; q.y += q.vy * dt; if (q.drag) { q.vx *= q.drag; q.vy *= q.drag; } }
      if (q.t === 'puff') q.s += dt * 8;
    }
    this.enemies = this.enemies.filter(e => !e.dead);
    this.pshots = this.pshots.filter(s => !s.dead);
    this.eshots = this.eshots.filter(s => !s.dead);
    this.bags = this.bags.filter(b => !b.dead);
    this.portals = this.portals.filter(pt => !pt.dead);
    this.parts = this.parts.filter(q => q.life > 0);
    if (this.parts.length > 600) this.parts.splice(0, this.parts.length - 600);
    if (this.eshots.length > 700) this.eshots.splice(0, this.eshots.length - 700);

    // camera
    const tx = p.x - this.vw / 2, ty = p.y - 12 - this.vh / 2;
    this.cam.x = lerp(this.cam.x, tx, 1 - Math.exp(-10 * dt));
    this.cam.y = lerp(this.cam.y, ty, 1 - Math.exp(-10 * dt));
    const mw = m.w * T, mh = m.h * T;
    this.cam.x = mw < this.vw ? (mw - this.vw) / 2 : clamp(this.cam.x, 0, mw - this.vw);
    this.cam.y = mh < this.vh ? (mh - this.vh) / 2 : clamp(this.cam.y, 0, mh - this.vh);

    if (this.state === 'play') {
      this.saveT -= dt; if (this.saveT <= 0) { this.saveT = 10; p.char.time += 10; this.save(); }
      this.miniT -= dt; if (this.miniT <= 0) { this.miniT = 0.2; this.drawMinimap(); UI.updateContext(); }
    }
  },

  // a glowing barrier around a world boss fight: no running away
  startArena(b) {
    const p = this.player, d = Math.hypot(p.x - b.x, p.y - b.y);
    this.arena = { x: b.x, y: b.y, r: Math.min(440, Math.max(320, d + 60)), boss: b, c: b.d.barrier, px: p.x, py: p.y, bx: b.x, by: b.y };
    UI.toast('A barrier traps you with the boss!', '#ff9a6a'); Snd.play('portal'); this.shake(5);
  },
  keepInside(o, a, ox, oy, margin) {
    if (!isFinite(ox) || !isFinite(oy)) return;
    const d1 = Math.hypot(o.x - a.x, o.y - a.y);
    if (d1 <= a.r - margin) return;
    const d0 = Math.hypot(ox - a.x, oy - a.y);
    if (d1 <= d0) return;
    const R = Math.max(Math.min(d0, d1), a.r - margin), nx = a.x + (o.x - a.x) / d1 * R, ny = a.y + (o.y - a.y) / d1 * R;
    if (!isFinite(nx) || !isFinite(ny)) { o.x = ox; o.y = oy; return; }
    if (!this.map.blocked(Math.floor(nx / T), Math.floor(ny / T))) { o.x = nx; o.y = ny; } else { o.x = ox; o.y = oy; }
  },
  dungeonStep(dt) {
    const m = this.map, p = this.player;
    if (m.arena) {
      if (m.done) return;
      if (m.waveT > 0) { m.waveT -= dt; if (m.waveT <= 0) this.spawnWave(); }
      else if (!this.enemies.some(e => !e.dead)) { if (m.wave > m.waves.length) m.done = true; else m.waveT = 2.5; }
      return;
    }
    const br = m.bossRoom;
    if (br && m.theme.sealBoss && !m.sealed && !m.cleared) {
      const tx = p.x / T, ty = p.y / T;
      if (Math.abs(tx - (br.cx + 0.5)) < br.half - 0.3 && Math.abs(ty - (br.cy + 0.5)) < br.half - 0.3) {
        this.sealRoom(true);
        for (const e of this.enemies) if (e.dormant) { e.dormant = false; e.aggro = true; }
        UI.toast('The doors slam shut!', '#ff6a5a'); Snd.play('roar'); this.shake(8);
      }
    }
  },
  sealRoom(on) {
    const m = this.map, br = m.bossRoom, k = br.half + 1;
    if (on) {
      m.gates = [];
      for (let y = br.cy - k; y <= br.cy + k; y++) for (let x = br.cx - k; x <= br.cx + k; x++) {
        if (Math.max(Math.abs(x - br.cx), Math.abs(y - br.cy)) !== k) continue;
        const i = y * m.w + x;
        if (m.tiles[i] === TL.DFLOOR) { m.tiles[i] = TL.DWALL; m.gates.push(i); }
      }
    } else for (const i of m.gates || []) m.tiles[i] = TL.DFLOOR;
    m.sealed = on; m.chunks.clear(); this.minimapImg = World.minimap(m);
  },
  spawnWave() {
    const m = this.map, D = m.theme, total = m.waves.length + 1;
    const list = m.wave < m.waves.length ? m.waves[m.wave] : ['@' + D.boss];
    UI.banner(m.wave < m.waves.length ? `Wave ${m.wave + 1} of ${total}` : 'Final wave', list.some(k => k[0] === '@') ? 'Boss incoming!' : '');
    list.forEach((k, i) => {
      const a = i / list.length * TAU + Math.random(), x = m.center.x + Math.cos(a) * 9 * T, y = m.center.y + Math.sin(a) * 7 * T;
      const e = k[0] === '@' ? new Boss(k.slice(1), x, y, D.mul) : new Enemy(k, x, y, D.mul);
      if (k[0] !== '@') { const pw = DUNGEON_MONSTER_POWER(D.tier); if (pw) { e.ap = pw.ap; e.dmgMul = pw.dmgMul; } }
      e.aggro = true; this.enemies.push(e);
      this.burst(x, y - 14, D.accent, 18, 160);
    });
    Snd.play('portal'); this.shake(4);
    m.wave++;
  },

  spawnAround() {
    const p = this.player, m = this.map;
    let near = 0;
    for (const e of this.enemies) {
      const d = Math.hypot(e.x - p.x, e.y - p.y);
      if (!e.isBoss && !e.evt && d > 1300 && !e.aggro) e.dead = true;
      else if (!e.isBoss && d < 800) near++;
    }
    const z = Math.max(0, zoneRing(m.zoneAt(p.x, p.y)));
    if (near >= 8 + z + (Events.curse > 0 ? 5 : 0)) return;
    const ang = Math.random() * TAU, r = rnd(470, 720);
    const sx = p.x + Math.cos(ang) * r, sy = p.y + Math.sin(ang) * r;
    const tx = Math.floor(sx / T), ty = Math.floor(sy / T);
    if (!m.walkable(tx, ty)) return;
    const sz = m.zone[ty * m.w + tx]; if (sz === 255 || sz === undefined) return;
    const type = pick(ZONES[sz].enemies), big = ENEMIES[type].hp > 500;
    const n = big ? irnd(1, 2) : irnd(2, 4), cursed = Events.curse > 0;
    const eliteAt = Math.random() < ELITE_CHANCE * (cursed ? 2.5 : 1) ? 0 : -1;
    for (let i = 0; i < n; i++) {
      const ex = sx + rnd(-50, 50), ey = sy + rnd(-50, 50);
      if (!m.walkable(Math.floor(ex / T), Math.floor(ey / T))) continue;
      const e = new Enemy(type, ex, ey, cursed ? 1.5 : 1);
      if (cursed) e.cursed = true;
      if (i === eliteAt) makeElite(e);
      this.enemies.push(e);
    }
  },

  // ---------- render ----------
  render() {
    const B = this.bctx, vw = this.vw, vh = this.vh;
    B.setTransform(PK, 0, 0, PK, 0, 0);
    B.imageSmoothingEnabled = false;
    if (!this.map || this.state === 'menu') this.renderMenuBg(B);
    else this.renderWorld(B);
    const ctx = this.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.buf, 0, 0, this.buf.width * this.P, this.buf.height * this.P);
  },
  renderWorld(ctx) {
    const m = this.map, cam = this.cam, t = this.time, vw = this.vw, vh = this.vh;
    ctx.fillStyle = m.kind === 'realm' ? TILE_COL[TL.DEEP] : m.theme.wall;
    ctx.fillRect(0, 0, vw, vh);
    const sx = (Math.random() - 0.5) * this.shakeAmt, sy = (Math.random() - 0.5) * this.shakeAmt;
    const ox = Math.round((-cam.x + sx) * PK) / PK, oy = Math.round((-cam.y + sy) * PK) / PK;
    ctx.save(); ctx.translate(ox, oy);
    const CW = CH * T;
    const cx0 = Math.max(0, Math.floor(cam.x / CW)), cx1 = Math.min(Math.ceil(m.w / CH) - 1, Math.floor((cam.x + vw) / CW));
    const cy0 = Math.max(0, Math.floor(cam.y / CW)), cy1 = Math.min(Math.ceil(m.h / CH) - 1, Math.floor((cam.y + vh) / CW));
    for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) ctx.drawImage(World.chunk(m, cx, cy), cx * CW, cy * CW, CW + 2, CW + 2);
    const tx0 = Math.max(0, Math.floor(cam.x / T) - 1), tx1 = Math.min(m.w - 1, Math.floor((cam.x + vw) / T) + 1);
    const ty0 = Math.max(0, Math.floor(cam.y / T) - 1), ty1 = Math.min(m.h - 1, Math.floor((cam.y + vh) / T) + 2);
    World.drawAnimated(ctx, m, tx0, ty0, tx1, ty1, t);

    const list = [];
    for (let ty = ty0; ty <= Math.min(m.h - 1, ty1 + 1); ty++) for (let tx = tx0; tx <= tx1; tx++) {
      const o = m.objs[ty * m.w + tx];
      if (o && BLOCK_OBJ.has(o)) list.push({ y: ty * T + 26, o, tx, ty });
    }
    const vis = (x, y) => x > cam.x - 80 && x < cam.x + vw + 80 && y > cam.y - 60 && y < cam.y + vh + 120;
    for (const b of this.bags) if (vis(b.x, b.y)) list.push({ y: b.y - 6, e: b });
    for (const pt of this.portals) if (vis(pt.x, pt.y)) list.push({ y: pt.y - 4, e: pt });
    for (const e of this.enemies) if (vis(e.x, e.y)) list.push({ y: e.y, e });
    if (!this.player.dead) list.push({ y: this.player.y, e: this.player });
    if (this.pet && !this.player.dead) list.push({ y: this.pet.y, e: this.pet });
    if (this.map.features && this.map.features.shop) { const f = this.map.features.shop; list.push({ y: f.y, e: { draw: c => { Pix.shadow(c, f.x, f.y + 2, 20); Pix.draw(c, Pix.get('stall', 60, 60, 30, 44, g => drawStall(g)), f.x, f.y); Pix.textWorld(c, 'KEYS', f.x, f.y - 46, '#ffe36a'); } } }); }
    if (this.map.features && this.map.features.board) { const f = this.map.features.board; list.push({ y: f.y, e: { draw: c => { Pix.shadow(c, f.x, f.y + 2, 20); Pix.draw(c, Pix.get('board', 60, 60, 30, 44, g => drawBoard(g)), f.x, f.y); Pix.textWorld(c, 'BOUNTIES', f.x, f.y - 50, '#8aff9a'); if (Quests.anyDone()) Pix.textWorld(c, '!', f.x, f.y - 76 + Math.round(Math.sin(this.time * 6) * 3), '#ffe36a', 2); } } }); }
    if (this.map.features && this.map.features.enchant) { const f = this.map.features.enchant; list.push({ y: f.y, e: { draw: c => { Pix.shadow(c, f.x, f.y + 2, 20); Pix.draw(c, Pix.get('altar', 60, 64, 30, 50, g => drawAltar(g)), f.x, f.y - Math.round(Math.sin(this.time * 2) * 1.5)); Pix.textWorld(c, 'ENCHANT', f.x, f.y - 58, DUST_COL); } } }); }
    if (m.kind === 'realm') Events.drawables(list);
    if (this.map.features && this.map.features.pets) { const f = this.map.features.pets; list.push({ y: f.y, e: { draw: c => { Pix.shadow(c, f.x, f.y + 2, 18); Pix.draw(c, Pix.get('kennel', 60, 60, 30, 44, g => drawKennel(g)), f.x, f.y); } } }); }
    if (this.chest) list.push({ y: this.chest.y, chest: true });
    list.sort((a, b) => a.y - b.y);
    for (const d of list) {
      if (d.e) d.e.draw(ctx);
      else if (d.chest) { Pix.shadow(ctx, this.chest.x, this.chest.y + 2, 16); Pix.draw(ctx, Pix.get('chest', 50, 50, 25, 36, g => drawChest(g, 0, 0, 0)), this.chest.x, this.chest.y); }
      else {
        if (d.o !== OB.FOUNTAIN) Pix.shadow(ctx, d.tx * T + 16, d.ty * T + 26, d.o === OB.TREE ? 14 : 11);
        Pix.draw(ctx, objSprite(m, d.o, d.tx, d.ty, t), d.tx * T + 16, d.ty * T + 26);
      }
    }
    for (const b of this.bags) if (vis(b.x, b.y)) b.drawBeam(ctx);
    if (this.arena) {
      const a = this.arena, n = Math.round(a.r * TAU / 12), hot = Math.floor(this.time * 12);
      for (let i = 0; i < n; i++) {
        const an = i / n * TAU, x = a.x + Math.cos(an) * a.r, y = a.y + Math.sin(an) * a.r;
        if (x < this.cam.x - 20 || x > this.cam.x + this.vw + 20 || y < this.cam.y - 30 || y > this.cam.y + this.vh + 20) continue;
        const px = Math.round(x * PK) / PK, py = Math.round(y * PK) / PK, h = 14 + ((i + hot) % 6 === 0 ? 6 : 0);
        ctx.fillStyle = '#140e1e'; ctx.fillRect(px - 4, py - h - 2, 8, h + 4);
        ctx.fillStyle = (i + hot) % 6 === 0 ? '#ffffff' : a.c; ctx.fillRect(px - 2, py - h, 4, h);
      }
    }
    for (const cl of this.clouds) {
      ctx.globalAlpha = 0.28 * Math.min(1, cl.life * 2); ctx.fillStyle = '#5ae04a';
      ctx.beginPath(); ctx.ellipse(Math.round(cl.x * PK) / PK, Math.round(cl.y * PK) / PK, cl.r, cl.r * 0.6, 0, 0, TAU); ctx.fill();
      ctx.globalAlpha = 1;
    }
    for (const tr of this.traps) {
      if (tr.hidden) continue;
      Pix.draw(ctx, Pix.get('trap', 30, 20, 15, 10, g => { g.fillStyle = '#8a8a96'; g.beginPath(); g.ellipse(0, 0, 11, 6, 0, 0, TAU); g.fill(); g.fillStyle = '#ffb04a'; g.beginPath(); g.arc(0, 0, 3, 0, TAU); g.fill(); g.strokeStyle = '#c8c8d0'; g.lineWidth = 2; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(i * 4, -5); g.lineTo(i * 4 + 2, -9); g.stroke(); } }), tr.x, tr.y);
      if (Math.floor(tr.t * 10) % 2) { ctx.strokeStyle = '#ffb04a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(Math.round(tr.x * PK) / PK, Math.round(tr.y * PK) / PK, tr.r, tr.r * 0.6, 0, 0, TAU); ctx.stroke(); }
    }
    for (const s of this.pshots) this.drawPShot(ctx, s);
    for (const w of this.warns) {
      const k = 1 - w.t / w.max, blink = Math.floor(w.t * 12) % 2;
      ctx.fillStyle = blink ? '#ffffff' : w.c;
      if (w.kind === 'circle') {
        const n = Math.max(12, Math.round(w.r * TAU / 10));
        for (let i = 0; i < n; i++) { const an = i / n * TAU; ctx.fillRect(Math.round((w.x + Math.cos(an) * w.r) * PK) / PK - 2, Math.round((w.y + Math.sin(an) * w.r * 0.8) * PK) / PK - 2, 4, 4); }
        ctx.globalAlpha = 0.25; ctx.fillStyle = w.c; ctx.beginPath(); ctx.ellipse(w.x, w.y, w.r * k, w.r * 0.8 * k, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
      } else {
        for (let d = 20; d < w.len; d += 12) ctx.fillRect(Math.round((w.x + Math.cos(w.a) * d) * PK) / PK - 1, Math.round((w.y + Math.sin(w.a) * d) * PK) / PK - 1, 2 + (k > 0.6 ? 2 : 0), 2 + (k > 0.6 ? 2 : 0));
      }
    }
    for (const s of this.eshots) this.drawEShot(ctx, s);
    this.drawParts(ctx, false);
    ctx.restore();
    if (m.kind !== 'realm') this.renderDark(ctx, ox, oy, m.kind === 'hub' ? 0.25 : 0.45);
    else { const Z = ZONES[m.zoneAt(this.player.x, this.player.y)]; if (Z && Z.tint) { ctx.fillStyle = Z.tint; ctx.fillRect(0, 0, vw, vh); } }
    if (this.player.hp < this.player.maxHp * 0.3 && !this.player.dead && Math.floor(t * 3) % 2) { ctx.fillStyle = 'rgba(255,0,30,.14)'; ctx.fillRect(0, 0, vw, vh); }
    // floating text on top of the lighting
    ctx.save(); ctx.translate(ox, oy); this.drawParts(ctx, true); ctx.restore();
    this.drawHUD(ctx);
  },

  renderDark(ctx, ox, oy, amt) {
    const d = this.dctx, W = this.dark.width, H = this.dark.height, k = PK;
    d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, W, H);
    d.fillStyle = `rgba(8,6,20,${amt})`; d.fillRect(0, 0, W, H);
    d.globalCompositeOperation = 'destination-out';
    const light = (x, y, r, a = 1) => {
      const X = Math.round((x + ox) * k), Y = Math.round((y + oy) * k), R = r * k;
      if (X < -R || X > W + R || Y < -R || Y > H + R) return;
      const g = d.createRadialGradient(X, Y, 0, X, Y, R);
      g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(0.6, `rgba(0,0,0,${a * 0.6})`); g.addColorStop(1, 'rgba(0,0,0,0)');
      d.fillStyle = g; d.fillRect(X - R, Y - R, R * 2, R * 2);
    };
    light(this.player.x, this.player.y - 10, 230);
    const flick = Math.floor(this.time * 8);
    for (const l of this.map.lights) light(l.x, l.y, l.r + ((flick + l.x) % 3) * 4, 0.9);
    for (const pt of this.portals) light(pt.x, pt.y - 20, 110);
    for (const s of this.eshots) light(s.x, s.y, 26, 0.5);
    for (const b of this.bags) light(b.x, b.y, 40, 0.6);
    ctx.drawImage(this.dark, 0, 0, this.vw, this.vh);
  },

  drawShotShape(g, s, a) {
    g.rotate(a);
    switch (s.look) {
      case 'arrow': g.strokeStyle = '#8a5a2a'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(-9, 0); g.lineTo(4, 0); g.stroke(); g.fillStyle = s.c; g.beginPath(); g.moveTo(9, 0); g.lineTo(2, -3.5); g.lineTo(2, 3.5); g.fill(); g.fillStyle = '#eee'; g.fillRect(-11, -3, 4, 6); break;
      case 'bigarrow': g.fillStyle = s.c; g.beginPath(); g.moveTo(15, 0); g.lineTo(2, -7); g.lineTo(4, 0); g.lineTo(2, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.moveTo(-15, 0); g.lineTo(4, 0); g.stroke(); break;
      case 'bolt': g.fillStyle = s.c; g.beginPath(); g.ellipse(-2, 0, 9, 5.5, 0, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(0, 0, 4, 3, 0, 0, TAU); g.fill(); break;
      case 'slash': g.strokeStyle = s.c; g.lineWidth = 4.5; g.beginPath(); g.arc(-6, 0, 12, -1.1, 1.1); g.stroke(); break;
      case 'spark': g.fillStyle = s.c; g.beginPath(); for (let i = 0; i < 4; i++) { const an = i * Math.PI / 2; g.lineTo(Math.cos(an) * 7, Math.sin(an) * 7); g.lineTo(Math.cos(an + 0.78) * 2.5, Math.sin(an + 0.78) * 2.5); } g.fill(); g.fillStyle = '#fff'; g.fillRect(-1.5, -1.5, 3, 3); break;
      case 'dagger': g.fillStyle = s.c; g.beginPath(); g.moveTo(8, 0); g.lineTo(-2, -2.5); g.lineTo(-2, 2.5); g.fill(); g.fillStyle = '#7a4ac0'; g.fillRect(-6, -2, 4, 4); break;
      case 'wave': g.strokeStyle = s.c; g.lineWidth = 4; g.beginPath(); g.arc(-4, 0, 9, -1, 1); g.stroke(); break;
      case 'katana': g.strokeStyle = s.c; g.lineWidth = 3.5; g.beginPath(); g.arc(-10, 0, 14, -0.9, 0.9); g.stroke(); g.strokeStyle = '#ffffff'; g.lineWidth = 1.5; g.beginPath(); g.arc(-12, 0, 14, -0.7, 0.7); g.stroke(); break;
      case 'star': g.fillStyle = s.c; g.beginPath(); for (let i = 0; i < 4; i++) { const an = i * Math.PI / 2; g.lineTo(Math.cos(an) * 8, Math.sin(an) * 8); g.lineTo(Math.cos(an + 0.78) * 2.5, Math.sin(an + 0.78) * 2.5); } g.fill(); g.fillStyle = '#555'; g.fillRect(-1.5, -1.5, 3, 3); break;
    }
  },
  drawPShot(ctx, s) {
    let a = s.wave ? Math.atan2(s.vy, s.vx) : s.a;
    if (s.look === 'dagger' || s.look === 'star') a += s.t * 30; else if (s.look === 'spark') a += s.t * 10;
    const ai = ((Math.round(a / (TAU / 16)) % 16) + 16) % 16;
    if (s.look === 'wave' || s.look === 'slash') ctx.globalAlpha = Math.max(0.3, s.life / s.max);
    Pix.draw(ctx, Pix.get(`ps|${s.look}|${s.c}|${ai}`, 40, 40, 20, 20, g => this.drawShotShape(g, s, ai * TAU / 16)), s.x, s.y);
    ctx.globalAlpha = 1;
  },
  drawEShot(ctx, s) {
    const r = Math.round(s.r);
    let sp;
    if (s.shape === 'beam') {
      ctx.fillStyle = s.c; ctx.fillRect(Math.round(s.x * PK) / PK - 6, Math.round(s.y * PK) / PK - 6, 12, 12);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(s.x * PK) / PK - 2, Math.round(s.y * PK) / PK - 2, 4, 4);
      return;
    }
    if (s.shape === 'mine') {
      const f = Math.floor(s.age * 8) % 2;
      sp = Pix.get(`em|${s.c}|${f}`, 40, 40, 20, 20, g => {
        g.fillStyle = f ? '#ffffff' : s.c;
        for (let i = 0; i < 8; i++) { const an = i / 8 * TAU; g.fillRect(Math.cos(an) * 9 - 1.5, Math.sin(an) * 9 - 1.5, 3, 3); }
        g.fillStyle = s.c; g.beginPath(); g.arc(0, 0, 6, 0, TAU); g.fill();
        g.fillStyle = '#140e1e'; g.beginPath(); g.arc(0, 0, 2.5, 0, TAU); g.fill();
      });
      Pix.draw(ctx, sp, s.x, s.y); return;
    }
    if (s.shape === 'shard') {
      const ai = ((Math.round(s.a / (TAU / 16)) % 16) + 16) % 16;
      sp = Pix.get(`es|${s.c}|${r}|${ai}`, r * 5 + 8, r * 5 + 8, r * 2.5 + 4, r * 2.5 + 4, g => {
        g.rotate(ai * TAU / 16);
        g.fillStyle = s.c; g.beginPath(); g.moveTo(r * 2, 0); g.lineTo(0, -r * 0.9); g.lineTo(-r * 1.6, 0); g.lineTo(0, r * 0.9); g.fill();
        g.fillStyle = '#fff'; g.beginPath(); g.moveTo(r * 1.2, 0); g.lineTo(0, -r * 0.35); g.lineTo(-r * 0.6, 0); g.lineTo(0, r * 0.35); g.fill();
      });
    } else {
      sp = Pix.get(`eo|${s.c}|${r}`, r * 3 + 8, r * 3 + 8, r * 1.5 + 4, r * 1.5 + 4, g => {
        g.fillStyle = s.c; g.beginPath(); g.arc(0, 0, r + 1.5, 0, TAU); g.fill();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(-0.5, -0.5, Math.max(1.5, r * 0.5), 0, TAU); g.fill();
      });
    }
    Pix.draw(ctx, sp, s.x, s.y);
  },
  drawParts(ctx, textPass) {
    const px = v => Math.round(v * PK) / PK;
    for (const q of this.parts) {
      const a = Math.max(0, q.life / q.max);
      if ((q.t === 'text') !== textPass) continue;
      switch (q.t) {
        case 'dot': { ctx.fillStyle = q.c; const s = q.s > 2.4 && a > 0.5 ? 4 : 2; ctx.fillRect(px(q.x), px(q.y), s, s); break; }
        case 'puff': ctx.globalAlpha = a * 0.5; ctx.fillStyle = '#e8e0d6'; ctx.fillRect(px(q.x - q.s), px(q.y - q.s), px(q.s * 2), px(q.s * 2)); break;
        case 'ring': { ctx.globalAlpha = a; ctx.strokeStyle = q.c; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(px(q.x), px(q.y), px(q.r * (1.1 - a * 0.9)), 0, TAU); ctx.stroke(); break; }
        case 'flash': ctx.globalAlpha = a * 0.6; ctx.fillStyle = q.c; ctx.beginPath(); ctx.arc(px(q.x), px(q.y), px(q.r * 0.8), 0, TAU); ctx.fill(); break;
        case 'text': if (a > 0.15 || Math.floor(q.life * 20) % 2) Pix.textWorld(ctx, q.s, q.x, q.y, q.c, q.big ? 2 : 1); break;
      }
      ctx.globalAlpha = 1;
    }
  },

  drawHUD(ctx) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const p = this.player, c = p.char, L = 3 + this.safeL, bw = 92;
    ctx.fillStyle = 'rgba(14,10,30,.72)'; ctx.fillRect(L - 2, 2, bw + 4, 30);
    ctx.fillStyle = '#140e1e'; ctx.fillRect(L - 2, 32, bw + 4, 1);
    Pix.textPx(ctx, 'LV' + c.level, L, 2, c.level >= MAX_LEVEL ? '#d08aff' : '#ffe36a');
    Pix.textPx(ctx, CLASSES[c.cls].name, L + 22, 2, '#ffffff');
    const bar = (y, v, max, col, label) => {
      ctx.fillStyle = '#140e1e'; ctx.fillRect(L - 1, y - 1, bw + 2, 9);
      ctx.fillStyle = shade(col, -0.55); ctx.fillRect(L, y, bw, 7);
      const w = Math.max(1, Math.round(bw * clamp(v / max, 0, 1)));
      ctx.fillStyle = col; ctx.fillRect(L, y, w, 7);
      ctx.fillStyle = shade(col, 0.35); ctx.fillRect(L, y, w, 1);
      Pix.textPx(ctx, `${label} ${Math.ceil(v)}/${Math.round(max)}`, L + bw / 2, y, '#ffffff', 'center');
    };
    bar(10, p.hp, p.maxHp, '#e8384f', 'HP');
    bar(19, p.mp, p.maxMp, '#3a7ae8', 'MP');
    ctx.fillStyle = '#140e1e'; ctx.fillRect(L - 1, 27, bw + 2, 4);
    const mx = c.level >= MAX_LEVEL;
    ctx.fillStyle = mx ? '#c07aff' : '#5ad86a'; ctx.fillRect(L, 28, Math.round(bw * clamp(c.xp / (mx ? BONUS_XP : xpFor(c.level)), 0, 1)), 2);
    const zn = this.map.kind === 'realm' ? ZONES[zoneOr0(this.map.zoneAt(p.x, p.y))].name : this.map.name;
    Pix.textPx(ctx, zn, L, 35, '#d8d0ff');
    // gold
    ctx.fillStyle = '#140e1e'; ctx.fillRect(L, 43, 7, 7);
    ctx.fillStyle = '#ffd23a'; ctx.fillRect(L + 1, 44, 5, 5); ctx.fillStyle = '#fff09a'; ctx.fillRect(L + 2, 45, 2, 2);
    Pix.textPx(ctx, String(Save.data.gold), L + 9, 43, this.goldFlash > 0 ? '#ffffff' : '#ffd23a');
    let by = 52;
    if (p.buffs.ward > 0) { Pix.textPx(ctx, `WARDED ${p.buffs.ward.toFixed(1)}`, L, by, '#fff2a0'); by += 8; }
    if (p.buffs.veil > 0) { Pix.textPx(ctx, `VEILED ${p.buffs.veil.toFixed(1)}`, L, by, '#c0a0ff'); by += 8; }
    if (p.buffs.might > 0) { Pix.textPx(ctx, `MIGHT ${p.buffs.might.toFixed(1)}`, L, by, '#ffe36a'); by += 8; }
    if (p.buffs.rage > 0) { Pix.textPx(ctx, `RAGE ${p.buffs.rage.toFixed(1)}`, L, by, '#ff7a5a'); by += 8; }
    for (const [s, col] of Events.hudLine()) { Pix.textPx(ctx, s, L, by, col); by += 8; }
    Events.drawPointer(ctx);
    const b = this.bossActive;
    if (b && !b.dead) {
      const W = this.buf.width, w = Math.min(120, Math.round(W * 0.3)), cxB = Math.round(W * 0.44), x = cxB - (w >> 1), y = 12;
      ctx.fillStyle = '#140e1e'; ctx.fillRect(x - 1, y - 1, w + 2, 7);
      ctx.fillStyle = '#5a1020'; ctx.fillRect(x, y, w, 5);
      ctx.fillStyle = '#ff3a5a'; ctx.fillRect(x, y, Math.max(1, Math.round(w * b.hp / b.maxHp)), 5);
      ctx.fillStyle = '#ff9a8a'; ctx.fillRect(x, y, Math.max(1, Math.round(w * b.hp / b.maxHp)), 1);
      Pix.textPx(ctx, b.name, cxB, 3, '#ffe0d8', 'center');
    }
  },

  drawMinimap() {
    const g = this.mctx, S = this.mini.width, m = this.map, p = this.player;
    g.fillStyle = m.kind === 'realm' ? TILE_COL[0] : '#0a0818'; g.fillRect(0, 0, S, S);
    const span = m.kind === 'realm' ? 70 : Math.max(m.w, m.h);
    const k = S / span;
    let ox = p.x / T - span / 2, oy = p.y / T - span / 2;
    if (m.kind !== 'realm') { ox = (m.w - span) / 2; oy = (m.h - span) / 2; }
    g.imageSmoothingEnabled = false;
    g.drawImage(this.minimapImg, ox, oy, span, span, 0, 0, S, S);
    const dot = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc((x / T - ox) * k, (y / T - oy) * k, r, 0, TAU); g.fill(); };
    for (const e of this.enemies) if (!e.isBoss) dot(e.x, e.y, 1.6, '#ff4a4a');
    for (const b of this.bags) dot(b.x, b.y, 2, b.color);
    for (const pt of this.portals) dot(pt.x, pt.y, 3.5, pt.color);
    if (this.chest) dot(this.chest.x, this.chest.y, 3, '#e0b040');
    for (const e of this.enemies) if (e.isBoss) {
      let x = (e.x / T - ox) * k, y = (e.y / T - oy) * k;
      x = clamp(x, 5, S - 5); y = clamp(y, 5, S - 5);
      g.fillStyle = '#ff2a2a'; g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, 4.5, 0, TAU); g.fill(); g.stroke();
    }
    const ev = m.kind === 'realm' && Events.cur;
    if (ev) {
      const x = clamp((ev.x / T - ox) * k, 5, S - 5), y = clamp((ev.y / T - oy) * k, 5, S - 5);
      g.fillStyle = Math.floor(this.time * 4) % 2 ? EVENT_KINDS[ev.kind].c : '#ffffff'; g.strokeStyle = '#140e1e'; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(x, y - 6); g.lineTo(x + 5, y); g.lineTo(x, y + 6); g.lineTo(x - 5, y); g.closePath(); g.fill(); g.stroke();
    }
    dot(p.x, p.y, 3, '#ffffff');
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; g.strokeRect(1, 1, S - 2, S - 2);
  },

  renderMenuBg(ctx) {
    if (!this.menuMap) { this.menuMap = genRealm(4242); }
    const m = this.menuMap, t = this.time, vw = this.vw, vh = this.vh;
    const cx = m.w * T * 0.5 + Math.cos(t * 0.05) * 1500, cy = m.h * T * 0.5 + Math.sin(t * 0.05) * 1500;
    const camx = Math.round((cx - vw / 2) * PK) / PK, camy = Math.round((cy - vh / 2) * PK) / PK;
    ctx.fillStyle = TILE_COL[0]; ctx.fillRect(0, 0, vw, vh);
    ctx.save(); ctx.translate(-camx, -camy);
    const CW = CH * T;
    for (let y = Math.floor(camy / CW); y <= Math.floor((camy + vh) / CW); y++) for (let x = Math.floor(camx / CW); x <= Math.floor((camx + vw) / CW); x++) {
      if (x < 0 || y < 0 || x >= m.w / CH || y >= m.h / CH) continue;
      ctx.drawImage(World.chunk(m, x, y), x * CW, y * CW, CW + 2, CW + 2);
    }
    const tx0 = Math.floor(camx / T) - 1, ty0 = Math.floor(camy / T) - 1;
    World.drawAnimated(ctx, m, tx0, ty0, tx0 + Math.ceil(vw / T) + 2, ty0 + Math.ceil(vh / T) + 2, t);
    for (let ty = ty0; ty < ty0 + vh / T + 4; ty++) for (let tx = tx0; tx < tx0 + vw / T + 3; tx++) { const o = m.o(tx, ty); if (BLOCK_OBJ.has(o)) { Pix.shadow(ctx, tx * T + 16, ty * T + 26, 12); Pix.draw(ctx, objSprite(m, o, tx, ty, t), tx * T + 16, ty * T + 26); } }
    ctx.restore();
    ctx.fillStyle = 'rgba(10,8,30,.45)'; ctx.fillRect(0, 0, vw, vh);
  },
};

// keyboard & mouse (desktop)
addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (e.repeat) return;
  Snd.init();
  if (UI.cur === 'map') { if (k === 'escape' || k === 'm') UI.closeMap(); return; }
  if (UI.cur && !['inv'].includes(UI.cur)) { if (k === 'escape') UI.back(); return; }
  Input.keys[k] = true;
  if (G.state !== 'play') return;
  if (k === ' ') { Input.abilityPressed = true; e.preventDefault(); }
  if (k === '1') G.player.usePotion('hp');
  if (k === '2') G.player.usePotion('mp');
  if (k === 'e' || k === 'enter') G.interact();
  if (k === 'f') UI.takeAllFromBag();
  if (k === 'r') G.recall();
  if (k === 't') UI.toggleAuto();
  if (k === 'm') UI.openMap();
  if (k === 'i' || k === 'tab') { UI.cur === 'inv' ? UI.closeInventory() : UI.openInventory(false); e.preventDefault(); }
  if (k === 'escape' || k === 'p') UI.pause();
});
addEventListener('keyup', e => { Input.keys[e.key.toLowerCase()] = false; });
addEventListener('blur', () => Input.reset());

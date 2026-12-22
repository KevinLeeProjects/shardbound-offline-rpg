'use strict';
// ================= Player =================
class Player {
  constructor(char, x, y) {
    this.char = char; this.x = x; this.y = y; this.r = 10;
    this.aim = -Math.PI / 2; this.fireCd = 0; this.abilCd = 0; this.t = 0; this.moving = false; this.flash = 0;
    this.buffs = { ward: 0, veil: 0, might: 0, rage: 0 }; this.mightAmt = 0; this.wardAmt = 0; this.dead = false; this.lavaT = 0; this.fountainT = 0;
    this.hp = null; this.mp = null;
    this.recompute(true);
  }
  get cls() { return this.char.cls; }
  get weapon() { const w = this.char.equip.weapon; return w && canEquip(this.cls, w) ? w : null; }
  recompute(fill) {
    const s = Object.assign({}, this.char.stats);
    for (const k of ['weapon', 'ability', 'armor', 'ring']) { const it = this.char.equip[k]; if (it && canEquip(this.cls, it)) { addBonus(s, it.bonus || {}); addBonus(s, enchantBonus(it)); } }
    addBonus(s, petPassive());
    const sea = curSeason(); this.season = sea.i;
    s[sea.buff] *= 1 + SEASON_BUFF; s[sea.cost] *= 1 - SEASON_COST;
    if (s.hp < 1) s.hp = 1;
    this.st = s; this.maxHp = s.hp; this.maxMp = s.mp;
    // Mythic special effects from everything equipped
    this.fx = {};
    for (const k of ['weapon', 'ability', 'armor', 'ring']) {
      const it = this.char.equip[k]; if (!it || !canEquip(this.cls, it)) continue;
      const f = utFx(it);
      for (const key in f) this.fx[key] = typeof f[key] === 'number' && key !== 'costMul' ? (this.fx[key] || 0) + f[key] : f[key];
    }
    this.wfx = this.weapon ? utFx(this.weapon) : {};
    const ab = this.char.equip.ability;
    this.afx = ab && ab.uniq && UNIQUES[ab.uniq] && canEquip(this.cls, ab) ? UNIQUES[ab.uniq].a || {} : {};
    if (fill || this.hp == null) { this.hp = this.maxHp; this.mp = this.maxMp; }
    this.hp = Math.min(this.hp, this.maxHp); this.mp = Math.min(this.mp, this.maxMp);
  }
  get speed() { return (95 + this.st.spd * 1.6) * (this.buffs.rage > 0 ? 1.25 : 1) * (this.buffs.veil > 0 && this.afx && this.afx.veilSpd ? this.afx.veilSpd : 1); }
  // how much an item grows from its scaling stat (see itemScale)
  scaleMul(stat) { return 0.5 + Math.max(0, this.st[stat] + (stat === 'atk' && this.buffs.might > 0 ? this.mightAmt : 0) - (SCALE_OFF[stat] || 0)) / SCALE_REF[stat]; }
  get weaponMul() { return this.scaleMul(itemScale(this.weapon)); }
  get atkMul() { return 0.5 + (this.st.atk + (this.buffs.might > 0 ? this.mightAmt : 0)) / 50; }
  get rate() { return (1.5 + 6.5 * this.st.dex / 75) * (this.weapon ? this.weapon.w.rate : 1) * (this.buffs.rage > 0 ? 1.35 : 1); }
  get defense() { const ls = this.fx && this.fx.lastStand; return this.st.def + (this.buffs.ward > 0 ? this.wardAmt : 0) + (ls && this.hp < this.maxHp * ls[0] ? ls[1] : 0); }

  update(dt, inp) {
    if (this.dead) return;
    const m = G.map;
    this.t += dt; this.flash -= dt; this.abilCd -= dt; this.blockT = (this.blockT || 0) - dt; this.novaT = (this.novaT || 0) - dt;
    for (const k in this.buffs) this.buffs[k] = Math.max(0, this.buffs[k] - dt);
    // movement
    let mx = inp.mx, my = inp.my;
    const len = Math.hypot(mx, my);
    if (len > 1) { mx /= len; my /= len; }
    this.moving = len > 0.15;
    const tile = m.tileAtPx(this.x, this.y);
    let sp = this.speed * (tile === TL.SHALLOW ? 0.6 : 1);
    if (this.moving) moveCircle(m, this, mx * sp * dt, my * sp * dt);
    // hazards
    if (tile === TL.LAVA) {
      this.lavaT -= dt;
      if (this.lavaT <= 0) { this.lavaT = 0.3; this.hurt(10 + (zoneRing(m.zoneAt(this.x, this.y)) >= 4 ? 14 : 6), 'Lava', true); }
    }
    // regen
    this.hp = Math.min(this.maxHp, this.hp + (1 + this.st.vit * 0.12) * dt);
    this.mp = Math.min(this.maxMp, this.mp + (0.6 + this.st.wis * 0.09) * dt);
    if (this.fx.regen) this.hp = Math.min(this.maxHp, this.hp + this.fx.regen * dt);
    if (this.fx.mpRegen) this.mp = Math.min(this.maxMp, this.mp + this.fx.mpRegen * dt);
    if (m.kind === 'hub') { this.hp = Math.min(this.maxHp, this.hp + this.maxHp * 0.25 * dt); this.mp = Math.min(this.maxMp, this.mp + this.maxMp * 0.25 * dt); }
    // aiming and firing
    const w = this.weapon;
    let fire = false;
    if (inp.aiming) { this.aim = inp.aimAng; fire = true; }
    else if (Save.data.set.autoaim && w) {
      const tg = G.nearestEnemy(this.x, this.y - 10, w.w.range + 30);
      if (tg) { this.aim = Math.atan2(tg.y - tg.r - this.y + 10, tg.x - this.x); fire = true; }
      else if (this.moving) this.aim = Math.atan2(my, mx);
    } else if (this.moving) this.aim = Math.atan2(my, mx);
    this.fireCd -= dt;
    if (fire && w && this.fireCd <= 0) { this.shoot(w.w); this.fireCd = Math.max(this.fireCd, -0.05) + 1 / this.rate; }
    if (this.fireCd < 0 && !fire) this.fireCd = 0;
    if (inp.abilityPressed) this.useAbility(inp);
  }

  shoot(w) {
    const n = w.shots;
    for (let i = 0; i < n; i++) {
      const a = this.aim + (n > 1 ? (i - (n - 1) / 2) * (w.spread || 0) : 0);
      let dmg = Math.round(rnd(w.dmg[0], w.dmg[1]) * this.weaponMul);
      const wf = this.wfx, critCh = (wf.crit ? wf.crit[0] : 0) + (this.fx.critAdd || 0);
      let crit = false;
      if (critCh && Math.random() < critCh) { crit = true; dmg = Math.round(dmg * (wf.crit ? wf.crit[1] : 3)); }
      const sx = this.x + Math.cos(a) * 10, sy = this.y - 11 + Math.sin(a) * 8;
      const fxOn = Object.keys(wf).length > 0, pierce = w.pierce || !!wf.boomer;
      G.pshots.push({ x: sx, y: sy, bx: sx, by: sy, vx: Math.cos(a) * w.speed, vy: Math.sin(a) * w.speed, a, life: w.range / w.speed, max: w.range / w.speed, dmg, pierce, hit: pierce ? new Set() : null, look: w.look, c: crit ? '#ffffff' : w.color, r: w.r || 4, wave: w.wave && !wf.home && !wf.boomer ? (i % 2 ? -1 : 1) : 0, t: 0, fx: fxOn ? wf : null, bnc: wf.bounce || 0, crit });
    }
    Snd.play(w.snd, 0.6);
  }

  useAbility(inp) {
    const it = this.char.equip.ability;
    if (!it || !canEquip(this.cls, it)) return;
    const a = Object.assign({}, it.a, this.afx), tier = a.tier, cost = Math.round(a.mp * (this.fx.costMul || 1));
    if (this.abilCd > 0) return;
    if (this.mp < cost) { G.text(this.x, this.y - 40, 'Not enough mana', '#7aa8ff'); Snd.play('error'); return; }
    this.mp -= cost; this.abilCd = 0.45;
    const am = this.scaleMul(itemScale(it)), soft = 0.5 + am * 0.5;   // damage uses am, heals and durations use soft
    // aim the ability at the nearest enemy if the player isn't aiming
    let ang = this.aim;
    const sfx = (base) => { const f = Object.assign({}, base || {}, a.sfx || {}); return Object.keys(f).length ? f : null; };   // extra effects on ability shots
    let fx0 = null, fy0 = null;   // where the ability landed (for poison patches)
    const tg = G.nearestEnemy(this.x, this.y, 340);
    if (!inp.aiming && tg) ang = this.aim = Math.atan2(tg.y - tg.r - this.y + 10, tg.x - this.x);
    switch (it.type) {
      case 'quiver': {
        const n = a.count || 1;
        for (let k = 0; k < n; k++) {
          const aa = ang + (k - (n - 1) / 2) * 0.16, sp = 540;
          G.pshots.push({ x: this.x, y: this.y - 11, bx: this.x, by: this.y - 11, vx: Math.cos(aa) * sp, vy: Math.sin(aa) * sp, a: aa, life: 0.7, max: 0.7, dmg: Math.round((95 + tier * 34) * am), pierce: true, hit: new Set(), look: 'bigarrow', c: '#ffe08a', r: 8, t: 0, fx: sfx(a.home ? { home: a.home } : null) });
        }
        Snd.play('ability'); break;
      }
      case 'orb': {
        const d = tg ? Math.min(170, Math.hypot(tg.x - this.x, tg.y - this.y)) : 140;
        const tx = this.x + Math.cos(ang) * d, ty = this.y - 10 + Math.sin(ang) * d;
        G.explode(tx, ty, (50 + tier * 4) * (a.radiusMul || 1), Math.round((85 + tier * 32) * am), '#c49cff'); fx0 = tx; fy0 = ty;
        if (a.echo) G.traps.push({ x: tx, y: ty, t: 0.55, r: (50 + tier * 4) * (a.radiusMul || 1), dmg: Math.round((85 + tier * 32) * am * 0.7), stun: 0, hidden: true, c: '#c49cff' });
        break;
      }
      case 'shield': {
        const n = 10 + tier + (a.countAdd || 0);
        for (let k = 0; k < n; k++) {
          const aa = k / n * TAU;
          G.pshots.push({ x: this.x, y: this.y - 10, bx: this.x, by: this.y - 10, vx: Math.cos(aa) * 280, vy: Math.sin(aa) * 280, a: aa, life: 0.5, max: 0.5, dmg: Math.round((60 + tier * 26) * am), pierce: true, hit: new Set(), look: 'wave', c: '#bfe0ff', r: 9, stun: 1.4 * (a.stunMul || 1), t: 0, fx: sfx(a.healHit ? { healHit: a.healHit } : null) });
        }
        G.parts.push({ t: 'ring', x: this.x, y: this.y - 10, life: 0.4, max: 0.4, r: 120, c: '#bfe0ff' });
        Snd.play('ability'); G.shake(4); break;
      }
      case 'relic': {
        const heal = Math.round((65 + tier * 24) * (a.healMul || 1) * soft);
        this.heal(heal);
        this.buffs.ward = 4; this.wardAmt = Math.round((10 + tier * 2) * (a.wardMul || 1));
        G.parts.push({ t: 'ring', x: this.x, y: this.y - 10, life: 0.6, max: 0.6, r: 60, c: '#fff2a0' });
        for (let i = 0; i < 16; i++) G.parts.push({ t: 'dot', x: this.x + rnd(-14, 14), y: this.y - rnd(0, 26), vx: 0, vy: -rnd(30, 70), life: 0.8, max: 0.8, s: 2.5, c: '#fff2a0' });
        Snd.play('heal'); break;
      }
      case 'seal': {
        this.heal(Math.round((40 + tier * 16) * (a.healMul || 1) * soft));
        this.buffs.might = 5; this.mightAmt = Math.round((6 + tier * 1.5) * (a.mightMul || 1) * soft);
        G.parts.push({ t: 'ring', x: this.x, y: this.y - 10, life: 0.6, max: 0.6, r: 70, c: '#ffe36a' });
        for (let i = 0; i < 18; i++) G.parts.push({ t: 'dot', x: this.x + rnd(-14, 14), y: this.y - rnd(0, 26), vx: 0, vy: -rnd(30, 80), life: 0.8, max: 0.8, s: 3, c: i % 2 ? '#ffe36a' : '#ffffff' });
        Snd.play('heal'); break;
      }
      case 'skull': {
        const d = tg ? Math.min(170, Math.hypot(tg.x - this.x, tg.y - this.y)) : 140;
        const tx = this.x + Math.cos(ang) * d, ty = this.y - 10 + Math.sin(ang) * d;
        fx0 = tx; fy0 = ty;
        const hits = G.explode(tx, ty, (40 + tier * 3) * (a.radiusMul || 1), Math.round((70 + tier * 28) * am), '#9aff6a');
        if (hits) this.heal(Math.round(hits * (15 + tier * 8) * (a.drainMul || 1) * soft));
        for (let k = 0; k < (a.bolts || 0); k++) { const aa = k / a.bolts * TAU; G.pshots.push({ x: tx, y: ty, bx: tx, by: ty, vx: Math.cos(aa) * 300, vy: Math.sin(aa) * 300, a: aa, life: 1.1, max: 1.1, dmg: Math.round((40 + tier * 14) * am), pierce: false, hit: null, look: 'spark', c: '#9aff6a', r: 6, t: 0, fx: { home: 5 } }); }
        break;
      }
      case 'trap': {
        const d = tg ? Math.min(180, Math.hypot(tg.x - this.x, tg.y - this.y)) : 130;
        const n = a.traps || 1, cx = this.x + Math.cos(ang) * d, cy = this.y - 10 + Math.sin(ang) * d; fx0 = cx; fy0 = cy;
        for (let k = 0; k < n; k++) { const o = n > 1 ? 55 : 0, an = k / n * TAU - Math.PI / 2; G.traps.push({ x: cx + Math.cos(an) * o, y: cy + Math.sin(an) * o * 0.8, t: 0.6 + k * 0.15, r: (55 + tier * 4) * (a.radiusMul || 1), dmg: Math.round((80 + tier * 30) * am), stun: 1.2 * (a.stunMul || 1) }); }
        Snd.play('ability'); break;
      }
      case 'flask': {
        const d = tg ? Math.min(180, Math.hypot(tg.x - this.x, tg.y - this.y)) : 130;
        const nc = a.clouds || 1;
        for (let k = 0; k < nc; k++) {
          const o = (k - (nc - 1) / 2) * 80, px = -Math.sin(ang) * o, py = Math.cos(ang) * o;
          G.clouds.push({ x: this.x + Math.cos(ang) * d + px, y: this.y - 10 + Math.sin(ang) * d + py, r: 50 + tier * 3, life: 3 * (a.durMul || 1), max: 3 * (a.durMul || 1), tick: 0, dps: Math.round((40 + tier * 18) * (a.dotMul || 1) * am), stunTick: a.stunTick || 0 });
        }
        Snd.play('potion'); break;
      }
      case 'star': {
        const n = 5 + Math.floor(tier / 3) + (a.countAdd || 0);
        for (let k = 0; k < n; k++) {
          const aa = ang + (k - (n - 1) / 2) * (0.9 / Math.max(1, n - 1)) * 1.4;
          G.pshots.push({ x: this.x, y: this.y - 11, bx: this.x, by: this.y - 11, vx: Math.cos(aa) * 420, vy: Math.sin(aa) * 420, a: aa, life: 0.75, max: 0.75, dmg: Math.round((50 + tier * 20) * am), pierce: true, hit: new Set(), look: 'star', c: '#d8e2f0', r: 7, t: 0, fx: sfx(a.home ? { home: a.home } : null) });
        }
        Snd.play('dagger'); break;
      }
      case 'helm':
        this.buffs.rage = (4 + tier * 0.2) * (a.durMul || 1) * soft;
        G.parts.push({ t: 'ring', x: this.x, y: this.y - 10, life: 0.5, max: 0.5, r: 60, c: '#ff5a3a' });
        G.burst(this.x, this.y - 12, '#ff5a3a', 20, 160); Snd.play('roar'); G.shake(4); break;
      case 'cloak':
        this.buffs.veil = (2.6 + tier * 0.25) * (a.durMul || 1) * soft;
        for (const e of G.enemies) e.aggro = false;
        G.burst(this.x, this.y - 12, '#9a5ae0', 16, 120); Snd.play('cloak'); break;
    }
    this.abilityExtras(a, tier, am, soft, fx0, fy0);
  }
  // effects Mythic abilities can add on top of their type's normal effect
  abilityExtras(a, tier, am, soft, fx0, fy0) {
    if (a.mpGain) { this.mp = Math.min(this.maxMp, this.mp + a.mpGain); G.text(this.x - 10, this.y - 46, '+' + a.mpGain + ' MP', '#7aa8ff'); }
    if (a.clear) { for (const s of G.eshots) if (Math.hypot(s.x - this.x, s.y - this.y + 10) < a.clear) { s.dead = true; G.burst(s.x, s.y, '#ffe36a', 2, 50); } G.parts.push({ t: 'ring', x: this.x, y: this.y - 10, life: 0.4, max: 0.4, r: a.clear, c: '#ffffff' }); }
    if (a.ward) { const w = Math.round(a.ward * soft); if (!(this.buffs.ward > 0) || this.wardAmt < w) this.wardAmt = w; this.buffs.ward = Math.max(this.buffs.ward || 0, 4); G.parts.push({ t: 'ring', x: this.x, y: this.y - 10, life: 0.5, max: 0.5, r: 50, c: '#bfc8e0' }); }
    if (a.rage) this.buffs.rage = Math.max(this.buffs.rage || 0, a.rage * soft);
    if (a.selfHeal) this.heal(Math.round((a.selfHeal + tier * 6) * soft));
    if (a.nova) {
      for (let k = 0; k < a.nova; k++) { const aa = k / a.nova * TAU; G.pshots.push({ x: this.x, y: this.y - 10, bx: this.x, by: this.y - 10, vx: Math.cos(aa) * 360, vy: Math.sin(aa) * 360, a: aa, life: 0.6, max: 0.6, dmg: Math.round((30 + tier * 12) * am), pierce: true, hit: new Set(), look: 'spark', c: '#fff2a0', r: 6, t: 0 }); }
      Snd.play('ability');
    }
    if (a.cloud && fx0 != null) G.clouds.push({ x: fx0, y: fy0, r: 46 + tier * 3, life: 3, max: 3, tick: 0, dps: Math.round((25 + tier * 10) * a.cloud * am), stunTick: 0 });
  }

  heal(n) {
    const before = this.hp;
    this.hp = Math.min(this.maxHp, this.hp + n);
    G.text(this.x, this.y - 36, '+' + Math.round(this.hp - before), '#6aff8a');
  }
  usePotion(kind) {
    const c = this.char;
    if (this.dead || !c.pots[kind]) return false;
    if (kind === 'hp') { if (this.hp >= this.maxHp) return false; this.heal(60 + this.maxHp * 0.3); }
    else { if (this.mp >= this.maxMp) return false; this.mp = Math.min(this.maxMp, this.mp + 40 + this.maxMp * 0.4); G.text(this.x, this.y - 36, '+MP', '#7aa8ff'); }
    c.pots[kind]--; Snd.play('potion'); G.save();
    return true;
  }

  hurt(dmg, src, pierce, ap) {
    if (this.dead || G.state !== 'play') return;
    if (!pierce && this.fx.dodge && Math.random() < this.fx.dodge) { G.text(this.x, this.y - 36, 'DODGE', '#c0f0ff'); return; }
    if (!pierce && this.fx.block && !(this.blockT > 0)) { this.blockT = this.fx.block; G.text(this.x, this.y - 36, 'BLOCKED', '#ffe36a'); G.parts.push({ t: 'ring', x: this.x, y: this.y - 12, life: 0.3, max: 0.3, r: 26, c: '#ffe36a' }); Snd.play('select'); return; }
    if (this.fx.nova && !(this.novaT > 0)) {
      this.novaT = this.fx.nova;
      for (let k = 0; k < 14; k++) { const aa = k / 14 * TAU; G.pshots.push({ x: this.x, y: this.y - 11, bx: this.x, by: this.y - 11, vx: Math.cos(aa) * 380, vy: Math.sin(aa) * 380, a: aa, life: 0.6, max: 0.6, dmg: Math.round(70 * this.atkMul + 40), pierce: true, hit: new Set(), look: 'star', c: '#ffe0ff', r: 7, t: 0 }); }
      G.parts.push({ t: 'ring', x: this.x, y: this.y - 12, life: 0.4, max: 0.4, r: 90, c: '#ffb0ff' });
    }
    const d = pierce ? Math.round(dmg) : Math.max(Math.round(dmg * 0.15), Math.round(dmg - this.defense * (1 - (ap || 0))));
    this.hp -= d; this.flash = 0.1;
    G.text(this.x + rnd(-6, 6), this.y - 34, '-' + d, '#ff5a6a');
    Snd.play('hurt', 0.8); G.shake(Math.min(7, 1.5 + d / 15));
    if (this.hp <= 0) { this.hp = 0; this.dead = true; G.onDeath(src); }
  }

  bonusReward() {
    const c = this.char, cap = CLASSES[c.cls].cap;
    c.bonus = (c.bonus || 0) + 1;
    const open = STATS.filter(s => c.stats[s] < cap[s]);
    const ess = makeEssence(pick(open.length ? open : STATS));
    let i = c.inv.indexOf(null), where = 'backpack';
    if (i >= 0) c.inv[i] = ess;
    else if ((i = Save.data.vault.indexOf(null)) >= 0) { Save.data.vault[i] = ess; where = 'Vault'; }
    else { G.dropBag(this.x, this.y, [ess]); where = 'a bag at your feet'; }
    G.gainGold(BONUS_GOLD, this.x, this.y - 20, true);
    G.text(this.x, this.y - 64, 'BONUS ' + c.bonus + '!', '#d08aff', 1.6);
    G.parts.push({ t: 'ring', x: this.x, y: this.y - 10, life: 0.8, max: 0.8, r: 70, c: '#d08aff' });
    for (let k = 0; k < 24; k++) G.parts.push({ t: 'dot', x: this.x + rnd(-16, 16), y: this.y - rnd(0, 30), vx: 0, vy: -rnd(40, 90), life: 1, max: 1, s: 2.5, c: '#d08aff' });
    UI.toast(`Bonus bar full! +${BONUS_GOLD} gold and ${ess.name} (in your ${where})`, '#d08aff');
    Snd.play('level'); G.save();
  }
  gainXp(n) {
    const c = this.char;
    if (c.level >= MAX_LEVEL) {
      c.xp += n;
      while (c.xp >= BONUS_XP) { c.xp -= BONUS_XP; this.bonusReward(); }
      return;
    }
    c.xp += n;
    let up = false;
    while (c.level < MAX_LEVEL && c.xp >= xpFor(c.level)) {
      c.xp -= xpFor(c.level); c.level++; up = true;
      const cd = CLASSES[c.cls];
      for (const s of STATS) {
        const g = cd.grow[s] * rnd(0.7, 1.3);
        c.stats[s] = Math.min(cd.cap[s], s === 'hp' || s === 'mp' ? Math.round(c.stats[s] + g) : Math.round((c.stats[s] + g) * 10) / 10);
      }
    }
    if (c.level >= MAX_LEVEL) c.xp = 0;   // the bonus bar starts empty
    if (up) {
      this.recompute(true);
      G.text(this.x, this.y - 50, 'LEVEL ' + c.level + '!', '#ffe36a', 1.6);
      G.parts.push({ t: 'ring', x: this.x, y: this.y - 10, life: 0.8, max: 0.8, r: 70, c: '#ffe36a' });
      for (let i = 0; i < 24; i++) G.parts.push({ t: 'dot', x: this.x + rnd(-16, 16), y: this.y - rnd(0, 30), vx: 0, vy: -rnd(40, 90), life: 1, max: 1, s: 2.5, c: '#ffe36a' });
      Snd.play('level'); G.save();
    }
  }

  draw(ctx) {
    const veil = this.buffs.veil > 0;
    if (this.buffs.ward > 0 && Math.floor(this.t * 6) % 2) {
      ctx.strokeStyle = '#fff2a0'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(Math.round(this.x), Math.round(this.y - 12), 16, 20, 0, 0, TAU); ctx.stroke();
    }
    Pix.shadow(ctx, this.x, this.y, 9);
    const w = this.weapon;
    const sp = heroSprite(this.cls, this.aim, this.moving ? 1 + Math.floor(this.t * 8) % 4 : 0, this.flash > 0, w ? w.w.color : '#cccccc');
    if (veil) ctx.globalAlpha = 0.4;
    Pix.draw(ctx, sp, this.x, this.y);
    ctx.globalAlpha = 1;
  }
}

// ================= Enemies =================
class Enemy {
  constructor(key, x, y, mul = 1, def) {
    def = def || ENEMIES[key];
    this.key = key; this.d = def; this.x = x; this.y = y; this.hx = x; this.hy = y;
    this.r = def.r || 12; this.mul = mul; if (def.ap) this.ap = def.ap; if (def.dmgMul) this.dmgMul = def.dmgMul;
    this.maxHp = this.hp = Math.round(def.hp * mul); this.def = Math.round(def.def * Math.sqrt(mul));
    this.flash = 0; this.t = Math.random() * 10; this.stun = 0; this.dead = false; this.aggro = false;
    this.atkT = def.attacks ? def.attacks.map(a => 0.6 + Math.random() * a.cd) : [];
    this.wdir = Math.random() * TAU; this.wt = 0; this.spin = Math.random() * TAU; this.ring = 0; this.queue = [];
    this.chargeT = rnd(2, 4); this.charging = 0; this.chargeDir = 0; this.contactT = 0; this.strafe = 1; this.face = 1;
    this.minions = [];
  }
  get name() { return this.d.name; }
  get attacks() { return this.d.attacks; }
  get aggroRange() { return 360; }

  update(dt) {
    this.t += dt; this.flash -= dt; this.contactT -= dt;
    if (this.poisonT > 0) {
      this.poisonT -= dt; this.poisonTick -= dt;
      if (this.poisonTick <= 0) { this.poisonTick = 0.5; G.parts.push({ t: 'dot', x: this.x + rnd(-6, 6), y: this.y - this.r, vx: 0, vy: -30, life: 0.5, max: 0.5, s: 3, c: '#7aff5a' }); this.damage(this.poisonDps * 0.5, true); if (this.dead) return; }
      if (this.poisonT <= 0) this.poisonDps = 0;
    }
    const p = G.player;
    if (this.stun > 0) { this.stun -= dt; return; }
    const m = G.map;
    const visible = p && !p.dead && !(p.buffs.veil > 0);
    const dx = p.x - this.x, dy = p.y - this.y, d = Math.hypot(dx, dy);
    if (visible && d < this.aggroRange) this.aggro = true;
    if (!visible || d > 700) this.aggro = false;
    const tg = this.aggro;
    const sp = this.d.spd * (this.spdMul || 1);
    let vx = 0, vy = 0;
    const toward = (k = 1) => { vx = dx / d * sp * k; vy = dy / d * sp * k; };
    const ai = tg ? (this.aiMode || this.d.ai) : (this.d.ai === 'still' ? 'still' : 'wander');
    switch (ai) {
      case 'chase': if (d > this.r + p.r + 2) toward(); break;
      case 'kite': {
        const keep = this.d.keep || 160;
        this.wt -= dt; if (this.wt <= 0) { this.wt = rnd(1.5, 3); this.strafe *= -1; }
        if (d < keep - 30) toward(-1); else if (d > keep + 40) toward(1);
        else { vx = -dy / d * sp * 0.7 * this.strafe; vy = dx / d * sp * 0.7 * this.strafe; }
        break;
      }
      case 'orbit': {
        const R = this.d.orbit || 130, ang = Math.atan2(this.y - p.y, this.x - p.x) + 0.8;
        const tx = p.x + Math.cos(ang) * R, ty = p.y + Math.sin(ang) * R, dd = Math.hypot(tx - this.x, ty - this.y) || 1;
        vx = (tx - this.x) / dd * sp; vy = (ty - this.y) / dd * sp; break;
      }
      case 'charge':
        this.chargeT -= dt;
        if (this.charging > 0) { this.charging -= dt; vx = Math.cos(this.chargeDir) * sp * 3.2; vy = Math.sin(this.chargeDir) * sp * 3.2; if (Math.random() < 0.5) G.dust(this.x, this.y); }
        else { if (d > 40) toward(0.55); if (this.chargeT <= 0) { this.charging = 0.55; this.chargeDir = Math.atan2(dy, dx); this.chargeT = rnd(2.5, 4); } }
        break;
      case 'flee': {
        this.fleeOff = this.fleeOff || 0;
        const a = Math.atan2(-dy, -dx) + Math.sin(this.t * 1.4) * 0.7 + this.fleeOff;
        vx = Math.cos(a) * sp; vy = Math.sin(a) * sp;
        if (Math.random() < 0.25) G.parts.push({ t: 'dot', x: this.x + rnd(-6, 6), y: this.y - 4, vx: 0, vy: -20, life: 0.4, max: 0.4, s: 2, c: '#ffd23a' });
        break;
      }
      case 'wander': {
        this.wt -= dt;
        const hd = Math.hypot(this.hx - this.x, this.hy - this.y);
        if (this.wt <= 0) { this.wt = rnd(1.5, 3); this.wdir = hd > 160 ? Math.atan2(this.hy - this.y, this.hx - this.x) : Math.random() * TAU; this.idle = Math.random() < 0.3; }
        if (!this.idle) { vx = Math.cos(this.wdir) * sp * 0.45; vy = Math.sin(this.wdir) * sp * 0.45; }
        break;
      }
    }
    if (vx || vy) {
      if (!moveCircle(m, this, vx * dt, vy * dt)) { this.wdir += Math.PI * 0.7; this.wt = 0.5; this.charging = 0; this.fleeOff = (this.fleeOff || 0) + 1.3; }
      if (Math.abs(vx) > 1) this.face = vx > 0 ? 1 : -1;
    }
    // attacks
    if (tg && this.attacks) {
      for (let i = 0; i < this.attacks.length; i++) {
        const a = this.attacks[i];
        this.atkT[i] -= dt;
        if (this.atkT[i] <= 0 && d < (a.range || 340)) { firePattern(this, a, p); this.atkT[i] = a.cd * rnd(0.9, 1.1) * (this.cdMul || 1); }
      }
    }
    for (const q of this.queue) { q.t -= dt; if (q.t <= 0) { q.done = true; if (G.player) firePattern(this, Object.assign({}, q.a, { t: 'aim', n: 1 }), G.player); } }
    this.queue = this.queue.filter(q => !q.done);
    if (this.d.contact && tg && d < this.r + p.r && this.contactT <= 0) { this.contactT = 0.7; p.hurt(this.d.contact * this.mul * (this.dmgMul || 1), this.name, false, this.ap); }
    if (this.elite) eliteUpdate(this, dt, d, tg);
  }

  damage(dmg, pierce, crit) {
    if (this.dead) return 0;
    if (this.shield > 0) {
      const a = Math.round(Math.min(this.shield, dmg)); this.shield -= a; dmg -= a; this.flash = 0.06; this.aggro = true;
      G.text(this.x + rnd(-8, 8), this.y - this.r * 2 - 6, '' + a, '#8ac8ff');
      if (this.shield <= 0) { G.text(this.x, this.y - this.r * 2 - 22, 'SHIELD BROKEN', '#8ac8ff', 1.1); G.burst(this.x, this.y - this.r, '#8ac8ff', 20, 220); Snd.play('boom', 0.4); }
      if (dmg <= 0) return a;
    }
    const d = pierce ? Math.round(dmg) : Math.max(Math.round(dmg * 0.15), Math.round(dmg - this.def));
    this.hp -= d; this.flash = 0.1; this.aggro = true;
    if (crit) G.text(this.x + rnd(-8, 8), this.y - this.r * 2 - 10, d + '!', '#ffe36a', 1.1);
    else G.text(this.x + rnd(-8, 8), this.y - this.r * 2 - 6, '' + d, d > 150 ? '#ffb040' : '#ffffff');
    if (this.d.coinHit && Math.random() < 0.35) G.gainGold(2 + (this.evt ? (this.evt.lv || 0) * 3 : 0), this.x, this.y - this.r);
    if (this.hp <= 0) { this.dead = true; G.onKill(this); } else Snd.play('ehit', 0.5);
    return d;
  }

  draw(ctx) {
    const sc = this.d.scale || 1;
    if (this.elite || this.cursed) drawEliteMark(ctx, this);
    Pix.shadow(ctx, this.x, this.y, this.r * 0.9);
    Pix.draw(ctx, monsterSprite(this.d, Math.floor(this.t * 8) % 8, this.flash > 0, this.face), this.x, this.y);
    if (this.elite || this.shield > 0 || this.cursed) drawEliteOver(ctx, this);
    if (this.stun > 0) { ctx.fillStyle = '#ffe36a'; for (let i = 0; i < 3; i++) { const a = this.t * 6 + i * 2.1; ctx.fillRect(Math.round((this.x + Math.cos(a) * 10) * PK) / PK, Math.round((this.y - this.r * 2.4 + Math.sin(a) * 3) * PK) / PK, 2, 2); } }
    if (this.hp < this.maxHp && !this.isBoss) {
      const w = Math.max(20, Math.round(this.r * 2 / 2) * 2), x = Math.round((this.x - w / 2) * PK) / PK, y = Math.round((this.y + 5) * PK) / PK;
      ctx.fillStyle = '#140e1e'; ctx.fillRect(x - 2, y - 2, w + 4, 6);
      ctx.fillStyle = '#ff4a5a'; ctx.fillRect(x, y, Math.max(2, Math.round(w * this.hp / this.maxHp / 2) * 2), 2);
    }
  }
}

class Boss extends Enemy {
  constructor(key, x, y, mul = 1) {
    const def = BOSSES[key];
    super(key, x, y, mul, def);
    this.isBoss = true; this.phase = 0; this.dmgMul = def.dmgMul || 1; this.ap = def.ap || 0;
    this.atkT = def.phases[0].map(a => 1 + Math.random() * a.cd);
  }
  get attacks() { return this.d.phases[this.phase]; }
  get aggroRange() { return 480; }
  get baseDmg() { for (const a of this.d.phases[0]) if (a.dmg) return a.dmg; return 30; }
  damage(dmg, pierce, crit) {
    if (this.dormant) { if (Math.random() < 0.15) G.text(this.x, this.y - this.r * 2 - 6, 'IMMUNE', '#9a9ab0'); return 0; }
    if (this.shieldT > 0) { if (Math.random() < 0.2) G.text(this.x, this.y - this.r * 2 - 6, 'SHIELDED', '#8ad8ff'); return 0; }
    return super.damage(dmg, pierce, crit);
  }
  setPhase(ph) {
    this.phase = ph; this.atkT = this.attacks.map(a => 0.8 + Math.random() * a.cd);
    const mv = (this.d.moves && this.d.moves[ph]) || {};
    this.aiMode = mv.ai || null; this.spdMul = mv.spd || 1;
    if (ph === 0) return;
    this.dashT = 0;
    if (mv.shield) this.shieldT = mv.shield;
    const last = ph === this.d.phases.length - 1;
    Snd.play('roar'); G.shake(8);
    G.text(this.x, this.y - 90, last ? 'FINAL PHASE' : 'PHASE ' + (ph + 1), last ? '#ff4a5a' : '#ffb04a', 1.4);
    this.windup = { kind: 'nova', t: 0.8, max: 0.8 };
  }
  update(dt) {
    if (this.dormant) { this.t += dt; this.aggro = false; return; }
    if (this.phase === 0 && this.aiMode === undefined) this.setPhase(0);
    const n = this.d.phases.length;
    const ph = Math.min(n - 1, Math.floor((1 - this.hp / this.maxHp) * n));
    if (ph > this.phase) this.setPhase(ph);
    if (this.shieldT > 0) this.shieldT -= dt;
    if (this.windup) {
      const w = this.windup;
      w.t -= dt; this.t += dt; this.flash -= dt; this.contactT -= dt;
      if (w.kind === 'dash') this.face = Math.cos(w.ang) >= 0 ? 1 : -1;
      if (w.t <= 0) { this.windup = null; this.unleash(w); }
      return;
    }
    // dash: charge straight at where the player was, leaving a trail of lingering bullets
    if (this.dashT > 0) {
      this.dashT -= dt; this.t += dt; this.flash -= dt; this.contactT -= dt;
      const a = this.dashA, s = this.dashSpd;
      if (!moveCircle(G.map, this, Math.cos(a) * s * dt, Math.sin(a) * s * dt)) this.dashT = 0;
      this.face = Math.cos(a) >= 0 ? 1 : -1;
      if (this.dashTrail) { this.trailT -= dt; if (this.trailT <= 0) { this.trailT = 0.05; G.eshots.push({ x: this.x, y: this.y - this.r * 0.5, vx: 0, vy: 0, r: 6, dmg: this.dashDmg * 0.7 * this.mul * this.dmgMul, ap: this.ap, c: this.d.color2 || '#ffffff', life: 1.4, shape: 'orb', src: this.name, a: 0 }); } }
      if (Math.random() < 0.6) G.dust(this.x, this.y);
      const p = G.player;
      if (p && !p.dead && Math.hypot(p.x - this.x, p.y - this.y) < this.r + p.r && this.contactT <= 0) { this.contactT = 0.6; p.hurt(this.dashDmg * this.mul * this.dmgMul, this.name, false, this.ap); }
      return;
    }
    super.update(dt);
    if (!this.wasAggro && this.aggro) { this.wasAggro = true; Snd.play('roar'); G.bossMusic(true); }
  }
  // what a wind-up turns into once its warning runs out
  unleash(w) {
    const p = G.player;
    if (w.kind === 'blink') {
      G.burst(this.x, this.y - this.r, this.d.color, 24, 200);
      if (bossSpotOK(w.x, w.y)) { this.x = w.x; this.y = w.y; }
      G.burst(this.x, this.y - this.r, this.d.color2 || '#ffffff', 24, 200); Snd.play('portal', 0.6);
      firePattern(this, { t: 'ring', n: w.a.ring || 16, spd: w.a.spd || 140, dmg: w.a.dmg }, p);
    } else if (w.kind === 'dash') {
      const a = w.a;
      this.dashT = a.time || 0.55; this.dashA = w.ang; this.dashSpd = a.spd || 420;
      this.dashTrail = a.trail; this.trailT = 0; this.dashDmg = a.dmg || 40;
      Snd.play('roar', 0.5);
    } else if (w.kind === 'nova') {
      firePattern(this, { t: 'ring', n: 24, spd: 150, dmg: this.baseDmg }, p);
      G.shake(6); Snd.play('boom', 0.6);
    }
  }
  drawWindup(ctx) {
    const w = this.windup; if (!w) return;
    const px = v => Math.round(v * PK) / PK, k = 1 - w.t / w.max, blink = Math.floor(w.t * 14) % 2;
    const col = blink ? '#ffffff' : '#ff3a4a';
    if (w.kind === 'blink') {
      // where it will land, and the ring of bullets it will fire
      const R = 40 + k * 50, n = 28;
      ctx.globalAlpha = 0.16 + k * 0.22; ctx.fillStyle = '#ff3a4a'; ctx.beginPath(); ctx.ellipse(px(w.x), px(w.y - 10), R, R * 0.8, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
      for (let i = 0; i < n; i++) { const an = i / n * TAU + G.time, x = px(w.x + Math.cos(an) * R), y = px(w.y - 10 + Math.sin(an) * R * 0.8); ctx.fillStyle = '#140e1e'; ctx.fillRect(x - 3, y - 3, 6, 6); ctx.fillStyle = col; ctx.fillRect(x - 2, y - 2, 4, 4); }
      ctx.globalAlpha = 0.5 + k * 0.4; ctx.fillStyle = this.d.color; ctx.beginPath(); ctx.ellipse(px(w.x), px(w.y), 26, 11, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
      Pix.textWorld(ctx, '!', w.x, w.y - 44, col, 2);
    } else if (w.kind === 'dash') {
      // the lane it will charge down
      const L = (w.a.spd || 420) * (w.a.time || 0.55), ca = Math.cos(w.ang), sa = Math.sin(w.ang), nx = -sa, ny = ca, half = this.r;
      ctx.fillStyle = col;
      for (let d = this.r; d < L; d += 14) for (const sd of [-1, 1]) ctx.fillRect(px(this.x + ca * d + nx * half * sd) - 2, px(this.y - 6 + sa * d + ny * half * sd * 0.8) - 2, 4, 4);
      ctx.globalAlpha = 0.12 + k * 0.2; ctx.fillStyle = '#ff3a4a';
      ctx.save(); ctx.translate(px(this.x), px(this.y - 6)); ctx.rotate(w.ang); ctx.fillRect(this.r, -half, (L - this.r) * k, half * 2); ctx.restore(); ctx.globalAlpha = 1;
    } else if (w.kind === 'nova') {
      const R = this.r * (1.4 + k * 2.2), n = 32;
      ctx.globalAlpha = 0.12 + k * 0.2; ctx.fillStyle = '#ff3a4a'; ctx.beginPath(); ctx.ellipse(px(this.x), px(this.y - this.r), R, R * 0.8, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
      for (let i = 0; i < n; i++) { const an = i / n * TAU, x = px(this.x + Math.cos(an) * R), y = px(this.y - this.r + Math.sin(an) * R * 0.8); ctx.fillStyle = '#140e1e'; ctx.fillRect(x - 3, y - 3, 6, 6); ctx.fillStyle = col; ctx.fillRect(x - 2, y - 2, 4, 4); }
    }
    Pix.textWorld(ctx, '!', this.x, this.y - this.r * 2 - 34 + Math.round(Math.sin(G.time * 20) * 2), col, 2);
  }
  draw(ctx) {
    super.draw(ctx);
    this.drawWindup(ctx);
    if (this.shieldT > 0) {
      const R = this.r * 1.6, n = 20, cy = this.y - this.r;
      ctx.fillStyle = Math.floor(this.t * 10) % 2 ? '#8ad8ff' : '#ffffff';
      for (let i = 0; i < n; i++) { const an = i / n * TAU + this.t * 2; ctx.fillRect(Math.round((this.x + Math.cos(an) * R) * PK) / PK - 2, Math.round((cy + Math.sin(an) * R * 0.8) * PK) / PK - 2, 4, 4); }
    }
    if (this.dashWarn > 0) { this.dashWarn -= 1 / 60; }
  }
}

// is (x, y) a legal spot for a boss to blink to?
function bossSpotOK(x, y) {
  const m = G.map, tx = Math.floor(x / T), ty = Math.floor(y / T);
  if (!m.walkable(tx, ty) || m.blocked(tx + 1, ty) || m.blocked(tx - 1, ty) || m.blocked(tx, ty - 1)) return false;
  if (G.arena && Math.hypot(x - G.arena.x, y - G.arena.y) > G.arena.r - 40) return false;
  if (m.sealed && m.bossRoom) { const br = m.bossRoom; if (Math.abs(tx - br.cx) > br.half - 1 || Math.abs(ty - br.cy) > br.half - 1) return false; }
  if (m.arena && Math.hypot(x - m.center.x, y - m.center.y) > 13 * T) return false;
  return true;
}

// a bullet with special movement: acceleration, curving, homing, waving or splitting
function adv(src, a, c, ang, spd, o = {}) {
  G.eshots.push(Object.assign({ x: src.x, y: src.y - src.r, bx: src.x, by: src.y - src.r, vx: 0, vy: 0, adv: true, age: 0, spd, a: ang, r: a.r || 6, dmg: a.dmg * src.mul, c, life: 2.5, shape: a.shape || 'orb', src: src.name }, o));
}

function firePattern(src, a, target) {
  const n0 = G.eshots.length, w0 = G.warns.length;
  firePatternRaw(src, a, target);
  const m = src.dmgMul || 1, ap = src.ap || 0;
  if (m === 1 && !ap) return;
  for (let i = n0; i < G.eshots.length; i++) { const s = G.eshots[i]; if (s.boosted) continue; s.boosted = true; s.dmg *= m; s.ap = ap; }
  for (let i = w0; i < G.warns.length; i++) { const w = G.warns[i]; if (w.boosted) continue; w.boosted = true; w.dmg *= m; w.ap = ap; }
}
function firePatternRaw(src, a, target) {
  const base = Math.atan2(target.y - 10 - (src.y - src.r), target.x - src.x);
  const ox = src.x, oy = src.y - src.r;
  const c = a.c || src.d.color2 || shade(src.d.color, 0.45);
  const mk = ang => G.eshots.push({ x: ox, y: oy, vx: Math.cos(ang) * a.spd, vy: Math.sin(ang) * a.spd, r: a.r || 5, dmg: a.dmg * src.mul, c, life: (a.range || 420) / a.spd, shape: a.shape || 'orb', src: src.name, a: ang });
  switch (a.t) {
    case 'aim': { const n = a.n || 1; for (let i = 0; i < n; i++) mk(n > 1 ? base + (i / (n - 1) - 0.5) * (a.spread || 0.5) : base); break; }
    case 'ring': { const n = a.n; src.ring += 0.17; for (let i = 0; i < n; i++) mk(src.ring + i / n * TAU); break; }
    case 'spiral': { const n = a.n; src.spin += a.turn || 0.3; for (let i = 0; i < n; i++) mk(src.spin + i / n * TAU); break; }
    case 'burst': for (let i = 0; i < a.n; i++) src.queue.push({ t: i * (a.gap || 0.1), a }); return;
    // a line of bullets across your path with a gap to slip through
    case 'wall': {
      const n = a.n || 13, sp = a.spacing || 16, gw = a.gapW || 3, g0 = irnd(1, n - gw - 1);
      const px = -Math.sin(base), py = Math.cos(base);
      for (let i = 0; i < n; i++) {
        if (i >= g0 && i < g0 + gw) continue;
        const off = (i - (n - 1) / 2) * sp;
        G.eshots.push({ x: ox + px * off, y: oy + py * off, vx: Math.cos(base) * a.spd, vy: Math.sin(base) * a.spd, r: a.r || 6, dmg: a.dmg * src.mul, c, life: 560 / a.spd, shape: a.shape || 'orb', src: src.name, a: base });
      }
      break;
    }
    case 'scatter': for (let i = 0; i < a.n; i++) adv(src, a, c, base + rnd(-0.5, 0.5) * (a.spread || 1), a.spd * rnd(0.55, 1.15)); break;
    case 'homing': { const n = a.n || 3; for (let i = 0; i < n; i++) adv(src, a, c, base + (n > 1 ? (i / (n - 1) - 0.5) * (a.spread || 1) : 0) + Math.PI * 0.0, a.spd, { home: a.turn || 2, homeT: a.homeT || 1.5, life: 3.2 }); break; }
    case 'boomerang': {
      const n = a.n || 8, acc = -a.spd * 1.1, life = (2 * a.spd / -acc) + 0.6;
      for (let i = 0; i < n; i++) { const an = a.ring ? src.ring + i / n * TAU : base + (n > 1 ? (i / (n - 1) - 0.5) * (a.spread || 1) : 0); adv(src, a, c, an, a.spd, { acc, life }); }
      src.ring += 0.2; break;
    }
    case 'split': { const n = a.n || 1; for (let i = 0; i < n; i++) adv(src, a, c, base + (n > 1 ? (i / (n - 1) - 0.5) * (a.spread || 0.6) : 0), a.spd, { r: a.r || 8, split: { at: a.at || 0.9, into: a.into || 8, spd: a.spd2 || a.spd, dmg: a.dmg }, life: 3 }); break; }
    case 'swirl': {
      const n = a.n || 12; src.swirlSign = a.alt ? -(src.swirlSign || 1) : 1;
      src.ring += 0.13;
      for (let i = 0; i < n; i++) adv(src, a, c, src.ring + i / n * TAU, a.spd, { curve: (a.curve || 0.9) * src.swirlSign, life: 4 });
      break;
    }
    case 'wave': { const n = a.n || 1; for (let i = 0; i < n; i++) adv(src, a, c, base + (n > 1 ? (i / (n - 1) - 0.5) * (a.spread || 0.6) : 0), a.spd, { wave: a.amp || 26, wf: a.freq || 8, life: 3 }); break; }
    // seeds dropped around you that burst into rings
    case 'mines': {
      for (let i = 0; i < a.n; i++) {
        const an = Math.random() * TAU, d = rnd(30, a.rad || 120), x = target.x + Math.cos(an) * d, y = target.y - 10 + Math.sin(an) * d;
        G.eshots.push({ x, y, vx: 0, vy: 0, adv: true, age: 0, spd: 0, a: 0, r: 7, dmg: a.dmg * src.mul, c, life: (a.at || 1.2) + 0.1, shape: 'mine', src: src.name, split: { at: a.at || 1.2, into: a.into || 8, spd: a.spd || 130, dmg: a.dmg } });
      }
      break;
    }
    // marked circles on the ground that explode after a moment
    case 'mortar': {
      for (let i = 0; i < (a.n || 1); i++) {
        const an = Math.random() * TAU, d = i === 0 ? 0 : rnd(20, a.spreadR || 100);
        G.warns.push({ kind: 'circle', x: target.x + Math.cos(an) * d, y: target.y + Math.sin(an) * d, r: a.r || 50, t: a.delay || 1.1, max: a.delay || 1.1, dmg: a.dmg * src.mul, c, src });
      }
      Snd.play('ability', 0.4); return;
    }
    // a warning line, then a beam along it
    case 'laser': {
      const n = a.n || 1;
      for (let i = 0; i < n; i++) G.warns.push({ kind: 'line', x: ox, y: oy, a: base + (n > 1 ? (i / (n - 1) - 0.5) * (a.spread || 0.8) : 0), len: a.len || 560, t: a.delay || 0.85, max: a.delay || 0.85, dmg: a.dmg * src.mul, c, src });
      return;
    }
    // teleport near you, then a ring
    case 'blink': {
      for (let k = 0; k < 20; k++) {
        const an = Math.random() * TAU, d = rnd(150, 230), x = target.x + Math.cos(an) * d, y = target.y + Math.sin(an) * d;
        if (!bossSpotOK(x, y)) continue;
        src.windup = { kind: 'blink', x, y, a, t: a.warn || 0.85, max: a.warn || 0.85 };
        Snd.play('cloak', 0.5);
        break;
      }
      return;
    }
    case 'dash': {
      src.windup = { kind: 'dash', a, ang: Math.atan2(target.y - src.y, target.x - src.x), t: a.warn || 0.7, max: a.warn || 0.7 };
      G.parts.push({ t: 'ring', x: src.x, y: src.y - src.r, life: 0.4, max: 0.4, r: src.r * 2, c: '#ff6a5a' });
      return;
    }
    case 'summon': {
      src.minions = src.minions.filter(e => !e.dead);
      for (let i = 0; i < a.n && src.minions.length < (a.max || 4); i++) {
        const ang = Math.random() * TAU, e = new Enemy(a.what, src.x + Math.cos(ang) * 50, src.y + Math.sin(ang) * 50, src.mul);
        e.aggro = true; e.noLoot = true; src.minions.push(e); G.enemies.push(e);
        G.burst(e.x, e.y - 10, src.d.color, 10, 100);
      }
      return;
    }
  }
  if (Math.random() < 0.5) Snd.play('eshoot', 0.4);
}

// ================= Loot bags & portals =================
class Bag {
  constructor(x, y, items) {
    this.x = x; this.y = y; this.items = items; this.life = 120; this.t = 0; this.id = uid();
    this.rarity = 'common';
    for (const it of items) if (RARITY_ORDER.indexOf(itemLook(it)) > RARITY_ORDER.indexOf(this.rarity)) this.rarity = itemLook(it);
    if (items.some(i => i.kind === 'essence') && this.rarity === 'common') this.rarity = 'rare';
    this.color = items.some(i => i.kind === 'essence') && this.rarity !== 'mythic' ? '#5ad8e8' : RARITY[this.rarity].bag;
  }
  get beam() { return { mythic: [130, 14], legendary: [100, 12], epic: [70, 9], rare: [40, 6] }[this.rarity]; }
  update(dt) {
    this.t += dt; this.life -= dt; if (this.life <= 0 || !this.items.length) this.dead = true;
    const bm = this.beam;
    if (bm && this.rarity !== 'rare' && Math.random() < dt * (this.rarity === 'mythic' ? 14 : 6)) G.parts.push({ t: 'dot', x: this.x + rnd(-bm[1], bm[1]) * 0.6, y: this.y - rnd(0, 20), vx: 0, vy: -rnd(40, 80), life: rnd(0.6, 1.1), max: 1.1, s: 3, c: Math.random() < 0.4 ? '#ffffff' : this.color });
  }
  // light beam over good loot, drawn above the scenery so trees and rocks never hide it
  drawBeam(ctx) {
    const bm = this.beam;
    if (!bm || (this.life < 10 && Math.floor(this.life * 6) % 2)) return;
    const [h, w] = bm, pulse = 0.8 + Math.sin(this.t * 5) * 0.2, x = Math.round(this.x * PK) / PK, hh = h * Math.min(1, this.t * 3), y0 = this.y - 10;
    for (let i = 0; i < 10; i++) { ctx.globalAlpha = (0.08 + i * 0.055) * pulse; ctx.fillStyle = this.color; ctx.fillRect(x - w / 2, y0 - hh + i * hh / 10, w, hh / 10 + 1); }
    ctx.globalAlpha = 0.9 * pulse; ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 1, y0 - hh * 0.8, 2, hh * 0.8);
    ctx.globalAlpha = 0.35 * pulse; ctx.fillStyle = this.color; ctx.beginPath(); ctx.ellipse(x, this.y, w * 1.5, w * 0.6, 0, 0, TAU); ctx.fill();
    ctx.globalAlpha = 1;
  }
  draw(ctx) {
    if (this.life < 10 && Math.floor(this.life * 6) % 2) return;
    Pix.shadow(ctx, this.x, this.y + 2, 8);
    const sp = Pix.get('bag|' + this.color, 40, 40, 20, 30, g => drawBag(g, 0, 0, this.color, 0, 'common', true));
    Pix.draw(ctx, sp, this.x, this.y + (Math.floor(this.t * 3) % 2 ? -2 : 0));
  }
}

class Portal {
  constructor(x, y, kind, key, life = 90) {
    this.x = x; this.y = y; this.kind = kind; this.key = key; this.life = life; this.t = 0;
    this.name = kind === 'dungeon' ? DUNGEONS[key].name : kind === 'realm' ? 'The Wilds' : kind === 'hub' ? 'Haven' : 'Exit';
    this.color = kind === 'dungeon' ? DUNGEONS[key].accent : kind === 'realm' ? '#7ad0ff' : '#ffd06a';
  }
  update(dt) { this.t += dt; this.life -= dt; if (this.life <= 0) this.dead = true; }
  draw(ctx) {
    Pix.shadow(ctx, this.x, this.y + 4, 16);
    const f = Math.floor(this.t * 8) % 8;
    Pix.draw(ctx, Pix.get('pt|' + this.color + '|' + f, 80, 90, 40, 70, g => drawPortal(g, 0, 0, this.color, f * 0.4, 1, true)), this.x, this.y);
    Pix.textWorld(ctx, this.name, this.x, this.y - 62, '#ffffff');
  }
}

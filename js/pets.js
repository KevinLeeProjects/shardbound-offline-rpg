'use strict';
// Pets: account-wide companions that follow your hero. Level them up with gold.
const PET_MAX = 10;
const PETS = {
  mendling: {
    name: 'Mendling', rarity: 'common', price: 0, color: '#ff8ab0', look: 'blob',
    desc: 'Heals you whenever you are hurt.',
    stats: L => ({ heal: 6 + L * 6, cd: 5.5 - L * 0.35 }),
    text: s => `Heals ${s.heal} HP every ${s.cd.toFixed(1)}s`,
  },
  glimmer: {
    name: 'Glimmer', rarity: 'common', price: 600, color: '#6ab0ff', look: 'orb',
    desc: 'Restores your mana so you can use abilities more often.',
    stats: L => ({ mana: 5 + L * 4, cd: 5 - L * 0.3 }),
    text: s => `Restores ${s.mana} MP every ${s.cd.toFixed(1)}s`,
  },
  emberkit: {
    name: 'Emberkit', rarity: 'rare', price: 1800, color: '#ff8a3a', look: 'fox',
    desc: 'Spits fireballs at nearby enemies.',
    stats: L => ({ dmg: 20 + L * 18, cd: 1.3 - L * 0.06 }),
    text: s => `Fireball for ${s.dmg} damage every ${s.cd.toFixed(2)}s`,
  },
  shellguard: {
    name: 'Shellguard', rarity: 'rare', price: 2000, color: '#5ab86a', look: 'turtle',
    desc: 'Raises your Defense and slowly heals you.',
    stats: L => ({ def: Math.round(2 + L * 1.5), heal: 4 + L * 3, cd: 4 }),
    text: s => `+${s.def} DEF, heals ${s.heal} HP every ${s.cd}s`,
  },
  zephyr: {
    name: 'Zephyr', rarity: 'epic', price: 3500, color: '#e8f4ff', look: 'bird',
    desc: 'Makes you faster and quicker to attack.',
    stats: L => ({ spd: 2 + L, dex: 2 + L }),
    text: s => `+${s.spd} SPD and +${s.dex} DEX`,
  },
  starmoth: {
    name: 'Starmoth', rarity: 'epic', price: 4500, color: '#b07aff', look: 'moth',
    desc: 'Restores both health and mana.',
    stats: L => ({ heal: 5 + L * 4, mana: 4 + L * 3, cd: 5 - L * 0.3 }),
    text: s => `Heals ${s.heal} HP and ${s.mana} MP every ${s.cd.toFixed(1)}s`,
  },
  goldbug: {
    name: 'Goldbug', rarity: 'epic', price: 4000, color: '#ffd23a', look: 'beetle',
    desc: 'Finds extra gold from every kill.',
    stats: L => ({ gold: 10 + L * 6, wis: Math.round(L / 2) }),
    text: s => `+${s.gold}% gold${s.wis ? `, +${s.wis} WIS` : ''}`,
  },
};
const PET_RARITY_COL = { common: '#c8c8d8', rare: '#4aa8ff', epic: '#b866ff' };
function petUpgradeCost(lvl) { return lvl >= PET_MAX ? null : Math.round(150 * Math.pow(lvl, 1.6) / 10) * 10; }
function activePetData() {
  const d = Save.data, p = d.pets && d.pets.find(x => x.sp === d.activePet);
  return p && PETS[p.sp] ? p : null;
}
function petStats(p) { return PETS[p.sp].stats(p.lvl); }
// passive stat bonuses from the active pet (added to the hero's stats)
function petPassive() {
  const p = activePetData(); if (!p) return {};
  const s = petStats(p), b = {};
  for (const k of ['def', 'spd', 'dex', 'wis']) if (s[k]) b[k] = s[k];
  return b;
}
function petGoldMul() { const p = activePetData(); return p && p.sp === 'goldbug' ? 1 + petStats(p).gold / 100 : 1; }

// ---------- the pet in the world ----------
class PetActor {
  constructor(data, x, y) { this.data = data; this.x = x; this.y = y; this.t = Math.random() * 5; this.cd = 1.5; this.face = 1; this.flash = 0; }
  get def() { return PETS[this.data.sp]; }
  update(dt) {
    const p = G.player; if (!p || p.dead) return;
    this.t += dt; this.flash -= dt;
    // follow a spot just behind the hero
    const face = Math.cos(p.aim) >= 0 ? 1 : -1;
    const tx = p.x - face * 26, ty = p.y + 6;
    const d = Math.hypot(tx - this.x, ty - this.y);
    if (d > 500) { this.x = tx; this.y = ty; }
    const k = 1 - Math.exp(-(d > 60 ? 6 : 3.5) * dt);
    if (Math.abs(tx - this.x) > 2) this.face = tx > this.x ? 1 : -1;
    this.x += (tx - this.x) * k; this.y += (ty - this.y) * k;
    // ability
    const s = petStats(this.data);
    if (!s.cd) return;
    this.cd -= dt;
    if (this.cd > 0) return;
    const sp = this.data.sp;
    if (sp === 'emberkit') {
      const e = G.nearestEnemy(this.x, this.y - 14, 280);
      if (!e) { this.cd = 0.2; return; }
      const a = Math.atan2(e.y - e.r - (this.y - 14), e.x - this.x);
      G.pshots.push({ x: this.x, y: this.y - 14, bx: this.x, by: this.y - 14, vx: Math.cos(a) * 360, vy: Math.sin(a) * 360, a, life: 0.85, max: 0.85, dmg: s.dmg, pierce: false, hit: null, look: 'bolt', c: '#ff8a3a', r: 5, t: 0 });
      this.cd = s.cd; this.flash = 0.15;
      return;
    }
    const needHp = s.heal && p.hp < p.maxHp - 1, needMp = s.mana && p.mp < p.maxMp - 1;
    if (!needHp && !needMp) { this.cd = 0.3; return; }
    if (needHp) { const b = p.hp; p.hp = Math.min(p.maxHp, p.hp + s.heal); G.text(p.x + 8, p.y - 38, '+' + Math.round(p.hp - b), '#6aff8a'); }
    if (needMp) { p.mp = Math.min(p.maxMp, p.mp + s.mana); G.text(p.x - 8, p.y - 30, '+' + s.mana + ' MP', '#7aa8ff'); }
    for (let i = 0; i < 8; i++) G.parts.push({ t: 'dot', x: p.x + rnd(-10, 10), y: p.y - rnd(0, 24), vx: 0, vy: -rnd(30, 60), life: 0.6, max: 0.6, s: 2.5, c: needHp ? '#6aff8a' : '#7aa8ff' });
    G.parts.push({ t: 'ring', x: this.x, y: this.y - 12, life: 0.35, max: 0.35, r: 22, c: this.def.color });
    this.cd = s.cd; this.flash = 0.2;
  }
  draw(ctx) {
    Pix.shadow(ctx, this.x, this.y, 6);
    const f = Math.floor(this.t * 6) % 4;
    const sp = Pix.get(`pet|${this.data.sp}|${f}|${this.face}|${this.flash > 0 ? 1 : 0}`, 50, 50, 25, 40, g => drawPet(g, this.data.sp, 0, 0, f, this.face, this.flash > 0));
    Pix.draw(ctx, sp, this.x, this.y);
  }
}

// ---------- pet art ----------
function drawPet(g, sp, x, y, f, face, flash) {
  const P = PETS[sp], col = flash ? '#ffffff' : P.color, dk = flash ? '#ffffff' : shade(P.color, -0.35), lt = flash ? '#ffffff' : shade(P.color, 0.35);
  const bob = [0, -1, -2, -1][f];
  g.save(); g.translate(x, y + bob); g.scale(face, 1);
  const eye = (ex, ey, r = 1.6) => { g.fillStyle = '#1a1424'; g.beginPath(); g.arc(ex, ey, r, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.fillRect(ex - 0.6, ey - 1.2, 1, 1); };
  switch (P.look) {
    case 'blob':
      g.fillStyle = col; g.beginPath(); g.moveTo(-9, -2); g.quadraticCurveTo(-10, -16, 0, -17); g.quadraticCurveTo(10, -16, 9, -2); g.quadraticCurveTo(0, 1, -9, -2); g.fill();
      g.fillStyle = lt; g.beginPath(); g.ellipse(-3, -12, 3, 2, -0.4, 0, TAU); g.fill();
      g.fillStyle = '#5ad86a'; g.beginPath(); g.ellipse(2, -19, 4, 2, -0.5, 0, TAU); g.fill();
      eye(-2, -8); eye(4, -8);
      g.fillStyle = '#fff'; g.fillRect(-1, -5, 3, 1); break;
    case 'orb':
      g.fillStyle = col; g.beginPath(); g.arc(0, -11, 8, 0, TAU); g.fill();
      g.fillStyle = lt; g.beginPath(); g.arc(-2, -13, 4, 0, TAU); g.fill();
      g.fillStyle = col; for (let i = 0; i < 3; i++) { const a = f * 0.5 + i * 2.1; g.fillRect(Math.cos(a) * 12 - 1.5, -11 + Math.sin(a) * 6 - 1.5, 3, 3); }
      eye(-2, -11); eye(3, -11); break;
    case 'fox':
      g.fillStyle = '#ffd04a'; g.beginPath(); g.moveTo(-8, -7); g.quadraticCurveTo(-16, -12 - f, -13, -18); g.quadraticCurveTo(-11, -11, -6, -9); g.fill();
      g.fillStyle = col; g.beginPath(); g.ellipse(-1, -7, 7, 5, 0, 0, TAU); g.fill();
      g.beginPath(); g.ellipse(5, -12, 5, 4.5, 0, 0, TAU); g.fill();
      g.beginPath(); g.moveTo(2, -15); g.lineTo(3, -21); g.lineTo(6, -16); g.moveTo(6, -16); g.lineTo(9, -20); g.lineTo(9, -14); g.fill();
      g.fillStyle = '#fff4e0'; g.beginPath(); g.ellipse(8, -10, 2.5, 2, 0, 0, TAU); g.fill();
      g.fillStyle = dk; g.fillRect(-6, -3, 2, 3); g.fillRect(2, -3, 2, 3);
      eye(6, -13, 1.3); break;
    case 'turtle':
      g.fillStyle = '#c8e0a0'; g.beginPath(); g.ellipse(8, -6, 4, 3.5, 0, 0, TAU); g.fill(); g.fillRect(-7, -3, 3, 3); g.fillRect(3, -3, 3, 3);
      g.fillStyle = col; g.beginPath(); g.arc(-1, -5, 9, Math.PI, 0); g.fill();
      g.fillStyle = dk; g.fillRect(-10, -6, 18, 2); g.fillRect(-2, -13, 2, 7); g.fillRect(-6, -11, 2, 5); g.fillRect(3, -11, 2, 5);
      eye(9, -7, 1.2); break;
    case 'bird': {
      const w = [0, -3, -5, -3][f];
      g.fillStyle = lt; g.beginPath(); g.moveTo(-2, -12); g.quadraticCurveTo(-12, -18 + w, -14, -10 + w); g.quadraticCurveTo(-8, -10, -2, -9); g.fill();
      g.fillStyle = col; g.beginPath(); g.ellipse(0, -11, 6.5, 5, 0, 0, TAU); g.fill();
      g.beginPath(); g.arc(5, -15, 4, 0, TAU); g.fill();
      g.fillStyle = '#7ac0ff'; g.beginPath(); g.moveTo(-6, -10); g.lineTo(-11, -7); g.lineTo(-6, -8); g.fill();
      g.fillStyle = '#ffb030'; g.beginPath(); g.moveTo(8, -16); g.lineTo(12, -14); g.lineTo(8, -13); g.fill();
      eye(6, -16, 1.2); break;
    }
    case 'moth': {
      const w = [1, 0.8, 0.6, 0.8][f];
      g.fillStyle = col; g.beginPath(); g.ellipse(-6, -15, 7 * w, 6, -0.5, 0, TAU); g.ellipse(6, -15, 7 * w, 6, 0.5, 0, TAU); g.fill();
      g.fillStyle = lt; g.beginPath(); g.ellipse(-5, -9, 5 * w, 4, 0.4, 0, TAU); g.ellipse(5, -9, 5 * w, 4, -0.4, 0, TAU); g.fill();
      g.fillStyle = '#ffe36a'; g.fillRect(-7, -16, 2, 2); g.fillRect(5, -16, 2, 2);
      g.fillStyle = dk; g.beginPath(); g.ellipse(0, -11, 2.5, 7, 0, 0, TAU); g.fill();
      g.strokeStyle = dk; g.lineWidth = 1; g.beginPath(); g.moveTo(-1, -17); g.lineTo(-4, -22); g.moveTo(1, -17); g.lineTo(4, -22); g.stroke();
      eye(-1, -16, 1); eye(1.5, -16, 1); break;
    }
    case 'beetle':
      g.fillStyle = dk; for (const lx of [-6, -1, 4]) { g.fillRect(lx, -3, 2, 3); }
      g.fillStyle = col; g.beginPath(); g.ellipse(-1, -8, 8, 6, 0, 0, TAU); g.fill();
      g.fillStyle = dk; g.fillRect(-1.5, -14, 1.5, 12);
      g.fillStyle = lt; g.beginPath(); g.ellipse(-4, -10, 2.5, 1.5, -0.4, 0, TAU); g.fill();
      g.fillStyle = '#3a2a10'; g.beginPath(); g.arc(7, -8, 3.5, 0, TAU); g.fill();
      g.strokeStyle = '#3a2a10'; g.lineWidth = 1; g.beginPath(); g.moveTo(9, -10); g.lineTo(12, -14); g.stroke();
      g.fillStyle = '#fff'; g.fillRect(8, -9, 1, 1); break;
  }
  g.restore();
}
function petIconURL(sp, lvl) {
  const key = 'peticon|' + sp;
  let u = ICON_CACHE.get(key);
  if (!u) {
    const s = Pix.get(`pet|${sp}|0|1|0`, 50, 50, 25, 40, g => drawPet(g, sp, 0, 0, 0, 1, false));
    const c = mkCanvas(128, 128), g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    const k = 4;
    g.drawImage(s.c, Math.round(64 - s.ox * k), Math.round(112 - s.oy * k), s.c.width * k, s.c.height * k);
    u = c.toDataURL(); ICON_CACHE.set(key, u);
  }
  return u;
}

// ---------- pets screen ----------
Object.assign(UI, {
  openPets(fromGame) {
    if (fromGame) { if (G.state !== 'play') return; G.state = 'paused'; Snd.duck(true); this.show('pets'); }
    else this.show('pets', true);
  },
  closePets() {
    if (this.stack.length) { this.back(); return; }
    if (G.state === 'paused') G.state = 'play';
    Snd.duck(false); this.show(null);
  },
  on_pets() {
    const d = Save.data, list = $('#petList'); list.innerHTML = '';
    $$('.goldCount').forEach(e => e.textContent = d.gold);
    for (const [k, P] of Object.entries(PETS)) {
      const own = d.pets.find(p => p.sp === k);
      const card = document.createElement('div');
      card.className = 'ccard pet' + (own ? '' : ' unowned') + (d.activePet === k ? ' active' : '');
      const lvl = own ? own.lvl : 1;
      const cur = P.text(P.stats(lvl));
      const nxt = own && lvl < PET_MAX ? P.text(P.stats(lvl + 1)) : null;
      const up = own ? petUpgradeCost(lvl) : null;
      let btns = '';
      if (!own) btns = `<button class="${d.gold >= P.price ? 'gold' : ''}" data-pet="adopt" data-sp="${k}">Adopt <i class="coin-ico"></i> ${P.price}</button>`;
      else {
        btns = d.activePet === k ? `<button class="small" data-pet="unset" data-sp="${k}">Following you</button>` : `<button class="gold" data-pet="use" data-sp="${k}">Take along</button>`;
        btns += up != null ? `<button class="small ${d.gold >= up ? 'gold' : ''}" data-pet="up" data-sp="${k}">Level up <i class="coin-ico"></i> ${up}</button>` : `<button class="small" disabled>Max level</button>`;
      }
      card.innerHTML = `<img class="petimg" src="${petIconURL(k)}"><div class="nm">${P.name}</div>
        <div class="rar" style="color:${PET_RARITY_COL[P.rarity]}">${P.rarity}${own ? ` · Lv ${lvl}/${PET_MAX}` : ''}</div>
        <div class="ds">${P.desc}<br><b>${cur}</b>${nxt ? `<br><span class="nx">Next: ${nxt}</span>` : ''}</div>${btns}`;
      list.appendChild(card);
    }
    list.querySelectorAll('[data-pet]').forEach(b => b.onclick = () => this.petAction(b.dataset.pet, b.dataset.sp));
  },
  petAction(a, sp) {
    const d = Save.data, P = PETS[sp], own = d.pets.find(p => p.sp === sp);
    if (a === 'adopt' && !own) {
      if (d.gold < P.price) { this.toast(`You need ${P.price} gold`, '#ffd23a'); Snd.play('error'); return; }
      Save.addGold(-P.price); d.pets.push({ sp, lvl: 1 }); d.activePet = sp;
      Snd.play('level'); this.toast(`${P.name} joined you!`, P.color);
    } else if (a === 'use') { d.activePet = sp; Snd.play('equip'); }
    else if (a === 'unset') { d.activePet = null; Snd.play('select'); }
    else if (a === 'up' && own) {
      const c = petUpgradeCost(own.lvl);
      if (c == null) return;
      if (d.gold < c) { this.toast(`You need ${c} gold`, '#ffd23a'); Snd.play('error'); return; }
      Save.addGold(-c); own.lvl++; Snd.play('level'); this.toast(`${P.name} reached level ${own.lvl}!`, P.color);
    }
    Save.write();
    G.refreshPet();
    this.on_pets();
  },
});

// pet house in Haven
function drawKennel(g) {
  g.fillStyle = '#7a4a2a'; g.fillRect(-18, -22, 36, 22);
  g.fillStyle = '#5a3420'; for (let y = -18; y < 0; y += 6) g.fillRect(-18, y, 36, 1.5);
  g.fillStyle = '#c0402a'; g.beginPath(); g.moveTo(-23, -20); g.lineTo(0, -38); g.lineTo(23, -20); g.closePath(); g.fill();
  g.fillStyle = '#8a2a1a'; g.fillRect(-23, -21, 46, 3);
  g.fillStyle = '#1a1020'; g.beginPath(); g.arc(0, -8, 8, Math.PI, 0); g.lineTo(8, 0); g.lineTo(-8, 0); g.fill();
  g.fillStyle = '#ffd23a'; g.beginPath(); g.arc(0, -28, 3.5, 0, TAU); g.fill();
  g.fillStyle = '#ff8ab0'; g.beginPath(); g.arc(13, -1, 3, 0, TAU); g.fill();
}

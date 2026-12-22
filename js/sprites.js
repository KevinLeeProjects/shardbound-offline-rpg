'use strict';
// All characters, monsters, items and effects are drawn in code.
const SKIN = '#ffd9b8';
const HERO_PAL = {
  ranger: { body: '#3f7a3a', dark: '#2a5226', hood: '#2f5e2c', trim: '#c8a060' },
  vanguard: { body: '#3a5aa8', dark: '#263e78', hood: '#b8c0cc', trim: '#e04a4a' },
  sorcerer: { body: '#5a3a9a', dark: '#3c2470', hood: '#4a2a8a', trim: '#ffd25a' },
  mender: { body: '#efe9da', dark: '#c8bfa8', hood: '#ffffff', trim: '#e0a830' },
  shade: { body: '#2c2c3c', dark: '#1a1a26', hood: '#22222e', trim: '#9a5ae0' },
  paladin: { body: '#e8e4d8', dark: '#9a9488', hood: '#d0d6e0', trim: '#f0c030' },
  warlock: { body: '#2a1a3a', dark: '#180e24', hood: '#3a1a4a', trim: '#7aff5a' },
  hunter: { body: '#7a5a34', dark: '#4a3420', hood: '#5a7a34', trim: '#e0d0a0' },
  alchemist: { body: '#3a7a7a', dark: '#24504f', hood: '#6a4a2a', trim: '#ff9a3a' },
  ninja: { body: '#24283a', dark: '#141624', hood: '#1c2030', trim: '#e04a4a' },
  berserker: { body: '#8a3a2a', dark: '#5a241a', hood: '#a0a6b0', trim: '#e0b060' },
};

function drawWeaponSprite(ctx, type, color, t) {
  ctx.lineCap = 'round';
  switch (type) {
    case 'bow':
      ctx.strokeStyle = '#8a5a2a'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.arc(-2, 0, 11, -1.2, 1.2); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(-2 + Math.cos(-1.2) * 11, Math.sin(-1.2) * 11); ctx.lineTo(-2 + Math.cos(1.2) * 11, Math.sin(1.2) * 11); ctx.stroke(); break;
    case 'staff': {
      ctx.strokeStyle = '#6a4a2a'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(16, 0); ctx.stroke();
      const g = ctx.createRadialGradient(18, 0, 0, 18, 0, 8); g.addColorStop(0, '#fff'); g.addColorStop(0.4, color); g.addColorStop(1, rgba('#000000', 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(18, 0, 8, 0, TAU); ctx.fill(); break;
    }
    case 'blade':
      ctx.fillStyle = '#d8dee8'; ctx.beginPath(); ctx.moveTo(4, -2); ctx.lineTo(20, -1.5); ctx.lineTo(23, 0); ctx.lineTo(20, 1.5); ctx.lineTo(4, 2); ctx.fill();
      ctx.fillStyle = '#c98a1a'; ctx.fillRect(2, -5, 3, 10); ctx.fillStyle = '#5a3a20'; ctx.fillRect(-3, -1.5, 5, 3); break;
    case 'wand':
      ctx.strokeStyle = '#e0b040'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-2, 0); ctx.lineTo(11, 0); ctx.stroke();
      ctx.fillStyle = color; ctx.beginPath(); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + t * 3; ctx.lineTo(13 + Math.cos(a) * 4, Math.sin(a) * 4); ctx.lineTo(13 + Math.cos(a + 0.63) * 1.7, Math.sin(a + 0.63) * 1.7); } ctx.fill(); break;
    case 'katana':
      ctx.strokeStyle = '#e8eef8'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(3, 0); ctx.quadraticCurveTo(13, -1.5, 22, -3.5); ctx.stroke();
      ctx.fillStyle = '#c0a040'; ctx.fillRect(1, -3, 2, 6); ctx.fillStyle = '#2a2a3a'; ctx.fillRect(-5, -1.3, 6, 2.6); break;
    case 'dagger':
      ctx.fillStyle = '#d8dee8'; ctx.beginPath(); ctx.moveTo(3, -1.8); ctx.lineTo(12, 0); ctx.lineTo(3, 1.8); ctx.fill();
      ctx.fillStyle = '#7a4ac0'; ctx.fillRect(0, -3, 2.5, 6); ctx.fillStyle = '#333'; ctx.fillRect(-4, -1, 4, 2); break;
  }
}

function drawHero(ctx, cls, x, y, o) {
  const p = HERO_PAL[cls], t = o.t || 0, aim = o.aim || 0;
  const face = Math.cos(aim) >= 0 ? 1 : -1;
  const bob = o.moving ? Math.abs(Math.sin(t * 12)) * 1.6 : Math.sin(t * 2) * 0.5;
  const step = o.moving ? Math.sin(t * 12) * 3 : 0;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha = o.alpha;
  ctx.translate(x, y);
  if (o.scale) ctx.scale(o.scale, o.scale);
  if (!o.noShadow) { ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(0, 0, 10, 3.5, 0, 0, TAU); ctx.fill(); }
  const W = o.flash > 0 ? '#ffffff' : null, c = col => W || col;
  const weaponBehind = Math.sin(aim) < -0.3;
  const wType = CLASSES[cls].weapon, wCol = o.wcol || '#c49cff';
  const drawW = () => { ctx.save(); ctx.translate(face * 4, -11 - bob); ctx.rotate(aim); drawWeaponSprite(ctx, wType, wCol, t); ctx.restore(); };
  if (weaponBehind) drawW();
  // legs
  ctx.fillStyle = c(p.dark);
  ctx.beginPath(); ctx.ellipse(-3.5 + step * 0.5, -2.5, 3, 2.6, 0, 0, TAU); ctx.ellipse(3.5 - step * 0.5, -2.5, 3, 2.6, 0, 0, TAU); ctx.fill();
  // body
  ctx.translate(0, -bob);
  const robe = cls === 'sorcerer' || cls === 'mender' || cls === 'warlock' || cls === 'alchemist';
  ctx.fillStyle = c(p.body);
  ctx.beginPath();
  if (robe) { ctx.moveTo(-8, -3); ctx.lineTo(-6, -16); ctx.lineTo(6, -16); ctx.lineTo(8, -3); ctx.quadraticCurveTo(0, -1, -8, -3); }
  else rrect(ctx, -7, -17, 14, 13, 4);
  ctx.fill();
  ctx.fillStyle = c(p.trim); ctx.fillRect(-7, -9, 14, 2);
  if (cls === 'vanguard') { ctx.fillStyle = c('#c8ced8'); rrect(ctx, -8, -17, 16, 6, 3); ctx.fill(); ctx.fillStyle = c('#3a5aa8'); ctx.fillRect(-2.5, -11, 5, 7); }
  if (cls === 'paladin') { ctx.fillStyle = c('#f0c030'); rrect(ctx, -8.5, -17, 17, 5, 2.5); ctx.fill(); ctx.fillStyle = c('#f0c030'); ctx.fillRect(-1.2, -12, 2.4, 7); ctx.fillRect(-3.5, -10, 7, 2.2); }
  if (cls === 'berserker') { ctx.fillStyle = c('#a0a6b0'); ctx.beginPath(); ctx.arc(-7, -15, 4, 0, TAU); ctx.arc(7, -15, 4, 0, TAU); ctx.fill(); ctx.fillStyle = c('#5a3a20'); ctx.fillRect(-7, -8, 14, 2); }
  if (cls === 'hunter') { ctx.strokeStyle = c('#4a3420'); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-6, -17); ctx.lineTo(6, -5); ctx.stroke(); }
  if (cls === 'alchemist') { ctx.fillStyle = c('#7aff5a'); ctx.fillRect(-6, -9, 3, 4); ctx.fillStyle = c('#ff6a9a'); ctx.fillRect(3, -9, 3, 4); }
  if (cls === 'ninja') { ctx.fillStyle = c(p.trim); ctx.fillRect(-7, -10, 14, 2); }
  if (cls === 'shade') { ctx.fillStyle = c(p.trim); ctx.beginPath(); ctx.moveTo(-6, -15); ctx.quadraticCurveTo(-12 - Math.sin(t * 8) * 2, -12, -14 * face, -8); ctx.lineTo(-5, -12); ctx.fill(); }
  // head
  const hy = -22;
  ctx.fillStyle = c(SKIN); ctx.beginPath(); ctx.arc(0, hy, 6.5, 0, TAU); ctx.fill();
  // eyes
  if (!W) { ctx.fillStyle = '#2a2030'; ctx.fillRect(face * 1.5 - 1, hy - 1, 1.6, 2.4); ctx.fillRect(face * 4.2 - 1, hy - 1, 1.6, 2.4); }
  // headgear
  ctx.fillStyle = c(p.hood);
  switch (cls) {
    case 'ranger':
      ctx.beginPath(); ctx.arc(0, hy - 1, 7.5, Math.PI * 1.02, Math.PI * 1.98); ctx.lineTo(7.5, hy + 2); ctx.lineTo(-7.5 * face - 2 * face, hy + 4); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-face * 5, hy - 5); ctx.lineTo(-face * 12, hy - 1); ctx.lineTo(-face * 6, hy + 1); ctx.fill(); break;
    case 'vanguard':
      ctx.beginPath(); ctx.arc(0, hy - 1, 7.5, Math.PI, 0); ctx.lineTo(7.5, hy + 1); ctx.lineTo(-7.5, hy + 1); ctx.fill();
      ctx.fillStyle = c('#2a2a3a'); ctx.fillRect(face > 0 ? 0 : -7, hy - 1, 7, 1.6);
      ctx.fillStyle = c(p.trim); ctx.beginPath(); ctx.moveTo(0, hy - 8); ctx.quadraticCurveTo(-face * 8, hy - 14, -face * 12, hy - 6); ctx.quadraticCurveTo(-face * 5, hy - 9, 0, hy - 6); ctx.fill(); break;
    case 'sorcerer':
      ctx.beginPath(); ctx.ellipse(0, hy - 4, 10, 2.6, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-6, hy - 4); ctx.lineTo(-face * 3, hy - 20); ctx.lineTo(-face * 8, hy - 18); ctx.lineTo(6, hy - 4); ctx.fill();
      ctx.fillStyle = c(p.trim); ctx.beginPath(); ctx.arc(-face * 1, hy - 9, 1.6, 0, TAU); ctx.fill(); break;
    case 'mender':
      ctx.beginPath(); ctx.arc(0, hy - 1, 7.8, Math.PI * 0.9, Math.PI * 2.1); ctx.lineTo(6, hy + 6); ctx.lineTo(-6, hy + 6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = c(SKIN); ctx.beginPath(); ctx.arc(face * 1.5, hy + 0.5, 4.6, 0, TAU); ctx.fill();
      if (!W) { ctx.fillStyle = '#2a2030'; ctx.fillRect(face * 1 - 1, hy - 0.5, 1.5, 2.2); ctx.fillRect(face * 3.6 - 1, hy - 0.5, 1.5, 2.2); }
      ctx.strokeStyle = c(p.trim); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(0, hy - 1, 7.8, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke(); break;
    case 'paladin':
      ctx.beginPath(); ctx.arc(0, hy - 1, 7.6, Math.PI, 0); ctx.lineTo(7.6, hy + 3); ctx.lineTo(-7.6, hy + 3); ctx.fill();
      ctx.fillStyle = c('#2a2a3a'); ctx.fillRect(face > 0 ? -1 : -7, hy - 1, 8, 1.8); ctx.fillRect(face * 2.5 - 0.8, hy - 1, 1.6, 4);
      ctx.fillStyle = c(p.trim); ctx.fillRect(-1, hy - 9, 2, 8);
      ctx.fillStyle = c('#ffffff'); ctx.beginPath(); ctx.moveTo(0, hy - 8); ctx.quadraticCurveTo(-face * 9, hy - 16, -face * 13, hy - 5); ctx.quadraticCurveTo(-face * 6, hy - 9, 0, hy - 6); ctx.fill(); break;
    case 'warlock':
      ctx.beginPath(); ctx.arc(0, hy - 1, 7.8, Math.PI * 0.95, Math.PI * 2.05); ctx.lineTo(7, hy + 5); ctx.lineTo(-7, hy + 5); ctx.closePath(); ctx.fill();
      ctx.fillStyle = c('#d8d0c0'); ctx.beginPath(); ctx.moveTo(-5, hy - 5); ctx.quadraticCurveTo(-11, hy - 9, -9, hy - 15); ctx.lineTo(-4, hy - 7); ctx.moveTo(5, hy - 5); ctx.quadraticCurveTo(11, hy - 9, 9, hy - 15); ctx.lineTo(4, hy - 7); ctx.fill();
      ctx.fillStyle = c('#120a1a'); ctx.beginPath(); ctx.arc(face * 1.5, hy + 0.5, 4.6, 0, TAU); ctx.fill();
      if (!W) { ctx.fillStyle = '#7aff5a'; ctx.fillRect(face * 1 - 1, hy - 0.5, 1.8, 1.6); ctx.fillRect(face * 3.8 - 1, hy - 0.5, 1.8, 1.6); } break;
    case 'hunter':
      ctx.beginPath(); ctx.ellipse(0, hy - 4, 9, 2.4, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(0, hy - 4, 6.2, Math.PI, 0); ctx.fill();
      ctx.fillStyle = c('#e04a4a'); ctx.beginPath(); ctx.moveTo(-face * 4, hy - 7); ctx.quadraticCurveTo(-face * 10, hy - 16, -face * 12, hy - 13); ctx.quadraticCurveTo(-face * 8, hy - 10, -face * 3, hy - 6); ctx.fill(); break;
    case 'alchemist':
      ctx.beginPath(); ctx.ellipse(0, hy - 5, 10, 2.6, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); rrect(ctx, -5.5, hy - 13, 11, 9, 2); ctx.fill();
      ctx.fillStyle = c(p.trim); ctx.fillRect(-5.5, hy - 7, 11, 1.8);
      ctx.fillStyle = c('#ffd25a'); ctx.beginPath(); ctx.arc(face * 1.5, hy - 1.5, 2.2, 0, TAU); ctx.arc(face * 5, hy - 1.5, 2.2, 0, TAU); ctx.fill();
      ctx.fillStyle = c('#8ad8ff'); ctx.beginPath(); ctx.arc(face * 1.5, hy - 1.5, 1.2, 0, TAU); ctx.arc(face * 5, hy - 1.5, 1.2, 0, TAU); ctx.fill(); break;
    case 'ninja':
      ctx.beginPath(); ctx.arc(0, hy, 7, Math.PI * 0.9, Math.PI * 2.1); ctx.fill();
      ctx.fillRect(-7, hy + 1, 14, 5.5);
      ctx.fillStyle = c(p.trim); ctx.fillRect(-7, hy - 4, 14, 2.2);
      ctx.beginPath(); ctx.moveTo(-face * 6, hy - 3); ctx.lineTo(-face * 13, hy - 1 + Math.sin(t * 10) * 2); ctx.lineTo(-face * 12, hy + 2 + Math.sin(t * 10 + 1) * 2); ctx.lineTo(-face * 6, hy - 1); ctx.fill(); break;
    case 'berserker':
      ctx.beginPath(); ctx.arc(0, hy - 1, 7.4, Math.PI, 0); ctx.lineTo(7.4, hy); ctx.lineTo(-7.4, hy); ctx.fill();
      ctx.fillStyle = c('#f0e8d8'); ctx.beginPath(); ctx.moveTo(-6, hy - 4); ctx.quadraticCurveTo(-13, hy - 6, -12, hy - 15); ctx.lineTo(-5, hy - 7); ctx.moveTo(6, hy - 4); ctx.quadraticCurveTo(13, hy - 6, 12, hy - 15); ctx.lineTo(5, hy - 7); ctx.fill();
      ctx.fillStyle = c('#c0702a'); ctx.beginPath(); ctx.moveTo(-5, hy + 2); ctx.lineTo(5, hy + 2); ctx.lineTo(face * 1, hy + 9); ctx.closePath(); ctx.fill(); break;
    case 'shade':
      ctx.beginPath(); ctx.arc(0, hy - 1, 7.8, Math.PI * 0.95, Math.PI * 2.05); ctx.lineTo(7, hy + 5); ctx.lineTo(-7, hy + 5); ctx.closePath(); ctx.fill();
      ctx.fillStyle = c('#111118'); ctx.beginPath(); ctx.arc(face * 1.5, hy + 0.5, 4.6, 0, TAU); ctx.fill();
      if (!W) { ctx.fillStyle = '#d0a0ff'; ctx.fillRect(face * 1 - 1, hy - 0.5, 1.8, 1.4); ctx.fillRect(face * 3.8 - 1, hy - 0.5, 1.8, 1.4); } break;
  }
  ctx.translate(0, bob);
  if (!weaponBehind) drawW();
  if (cls === 'vanguard') { ctx.fillStyle = c('#8a92a2'); ctx.beginPath(); ctx.ellipse(-face * 7, -11 - bob, 4, 6, 0, 0, TAU); ctx.fill(); ctx.fillStyle = c(p.trim); ctx.beginPath(); ctx.arc(-face * 7, -11 - bob, 1.6, 0, TAU); ctx.fill(); }
  ctx.restore();
}

// ---------- monsters ----------
function drawMonster(ctx, look, x, y, o) {
  const s = o.scale || 1, t = o.t || 0, C = o.flash > 0 ? () => '#ffffff' : c => c;
  const col = o.color, c2 = o.color2 || shade(col, 0.4), dk = shade(col, -0.35);
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  if (o.alpha != null) ctx.globalAlpha = o.alpha;
  const shadow = (w, dy = 0) => { if (o.noShadow) return; ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(0, dy, w, w * 0.35, 0, 0, TAU); ctx.fill(); };
  const eyes = (ex, ey, sp, r, ec = '#fff', pc = '#111') => { ctx.fillStyle = C(ec); ctx.beginPath(); ctx.arc(ex - sp, ey, r, 0, TAU); ctx.arc(ex + sp, ey, r, 0, TAU); ctx.fill(); if (!(o.flash > 0)) { ctx.fillStyle = pc; ctx.beginPath(); ctx.arc(ex - sp + 0.5, ey + 0.3, r * 0.5, 0, TAU); ctx.arc(ex + sp + 0.5, ey + 0.3, r * 0.5, 0, TAU); ctx.fill(); } };
  const glowEyes = (ex, ey, sp, r, gc) => { ctx.fillStyle = C(gc); ctx.shadowColor = gc; ctx.shadowBlur = 6; ctx.beginPath(); ctx.arc(ex - sp, ey, r, 0, TAU); ctx.arc(ex + sp, ey, r, 0, TAU); ctx.fill(); ctx.shadowBlur = 0; };
  switch (look) {
    case 'crab': {
      shadow(13);
      ctx.strokeStyle = C(dk); ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) for (const sd of [-1, 1]) { const w = Math.sin(t * 14 + i) * 2; ctx.beginPath(); ctx.moveTo(sd * 6, -6 + i * 2); ctx.lineTo(sd * 13, -2 + i * 3 + w); ctx.stroke(); }
      for (const sd of [-1, 1]) { ctx.fillStyle = C(col); ctx.beginPath(); ctx.ellipse(sd * 13, -14 + Math.sin(t * 5 + sd) * 1.5, 5, 4, sd * 0.5, 0, TAU); ctx.fill(); ctx.fillStyle = C(dk); ctx.beginPath(); ctx.moveTo(sd * 13, -14); ctx.lineTo(sd * 18, -17); ctx.lineTo(sd * 15, -12); ctx.fill(); }
      ctx.fillStyle = C(col); ctx.beginPath(); ctx.ellipse(0, -8, 11, 7.5, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = C(c2); ctx.beginPath(); ctx.ellipse(-3, -11, 5, 2.5, -0.3, 0, TAU); ctx.fill();
      ctx.strokeStyle = C(dk); ctx.beginPath(); ctx.moveTo(-3, -14); ctx.lineTo(-4, -19); ctx.moveTo(3, -14); ctx.lineTo(4, -19); ctx.stroke();
      eyes(0, -19, 4, 2.2); break;
    }
    case 'wisp': {
      const fy = -14 + Math.sin(t * 3) * 3; shadow(8);
      const g = ctx.createRadialGradient(0, fy, 1, 0, fy, 16); g.addColorStop(0, rgba(col, 0.9)); g.addColorStop(1, rgba(col, 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, fy, 16, 0, TAU); ctx.fill();
      ctx.fillStyle = C(col);
      ctx.beginPath(); ctx.moveTo(-8, fy); ctx.quadraticCurveTo(-6, fy + 10, Math.sin(t * 8) * 4, fy + 14 + Math.sin(t * 6) * 2); ctx.quadraticCurveTo(6, fy + 10, 8, fy); ctx.arc(0, fy, 8, 0, Math.PI, true); ctx.fill();
      ctx.fillStyle = C('#ffffff'); ctx.beginPath(); ctx.arc(0, fy, 4.5, 0, TAU); ctx.fill();
      eyes(0, fy - 1, 3, 1.4, '#222', '#222'); break;
    }
    case 'bird': {
      const fy = -18 + Math.sin(t * 4) * 2, f = Math.sin(t * 16);
      shadow(7, 0);
      ctx.fillStyle = C(shade(col, -0.15));
      for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sd * 3, fy); ctx.quadraticCurveTo(sd * 10, fy - 8 - f * 6, sd * 18, fy - 2 - f * 8); ctx.quadraticCurveTo(sd * 10, fy + 2, sd * 3, fy + 3); ctx.fill(); }
      ctx.fillStyle = C(col); ctx.beginPath(); ctx.ellipse(0, fy, 5.5, 7, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = C('#ffb030'); ctx.beginPath(); ctx.moveTo(-2, fy - 4); ctx.lineTo(0, fy); ctx.lineTo(2, fy - 4); ctx.fill();
      eyes(0, fy - 5, 2.2, 1.3, '#222', '#222'); break;
    }
    case 'beast': {
      shadow(14);
      const f = o.face || 1, st = Math.sin(t * 14) * 3;
      ctx.scale(f, 1);
      ctx.fillStyle = C(dk); for (const [lx, ph] of [[-7, 1], [-3, -1], [5, 1], [9, -1]]) ctx.fillRect(lx, -6 + (ph * st > 0 ? -1 : 0), 3, 6);
      ctx.fillStyle = C(col); ctx.beginPath(); ctx.ellipse(0, -10, 13, 7, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(12, -13, 6.5, 5.5, 0.2, 0, TAU); ctx.fill();
      ctx.fillStyle = C(dk); ctx.beginPath(); ctx.moveTo(9, -17); ctx.lineTo(10, -22); ctx.lineTo(13, -17); ctx.fill();
      ctx.fillStyle = C(c2); ctx.beginPath(); ctx.ellipse(-2, -14, 7, 2.5, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = C('#f0e8d8'); ctx.beginPath(); ctx.moveTo(16, -11); ctx.lineTo(20, -14); ctx.lineTo(17, -9); ctx.fill();
      ctx.fillStyle = C('#ff4a3a'); ctx.beginPath(); ctx.arc(14, -15, 1.5, 0, TAU); ctx.fill(); break;
    }
    case 'humanoid': case 'skeleton': {
      shadow(9);
      const sk = look === 'skeleton', st = Math.sin(t * 10) * 2;
      ctx.fillStyle = C(sk ? '#d8d0c0' : dk); ctx.fillRect(-4 + st * 0.3, -6, 3, 6); ctx.fillRect(1 - st * 0.3, -6, 3, 6);
      ctx.fillStyle = C(sk ? '#3a3430' : col); rrect(ctx, -6, -17, 12, 12, 3); ctx.fill();
      if (sk) { ctx.strokeStyle = C('#e8e0d0'); ctx.lineWidth = 1.2; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-5, -14 + i * 3); ctx.lineTo(5, -14 + i * 3); ctx.stroke(); } }
      ctx.fillStyle = C(sk ? '#ece4d4' : col); ctx.beginPath(); ctx.arc(0, -22, 6, 0, TAU); ctx.fill();
      if (!sk) { ctx.beginPath(); ctx.moveTo(-5, -24); ctx.lineTo(-11, -27); ctx.lineTo(-5, -20); ctx.moveTo(5, -24); ctx.lineTo(11, -27); ctx.lineTo(5, -20); ctx.fill(); }
      if (o.color === '#8a5ac0') { ctx.fillStyle = C('#5a3a90'); ctx.beginPath(); ctx.arc(0, -23, 7.5, Math.PI, 0); ctx.lineTo(7, -18); ctx.lineTo(-7, -18); ctx.fill(); }
      if (sk) { ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(-2.3, -22, 1.8, 0, TAU); ctx.arc(2.3, -22, 1.8, 0, TAU); ctx.fill(); }
      else glowEyes(0, -22, 2.4, 1.4, '#ffe040');
      ctx.strokeStyle = C('#8a5a2a'); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(9, -12, 7, -1.2, 1.2); ctx.stroke(); break;
    }
    case 'plant': {
      shadow(12);
      ctx.fillStyle = C('#efe2c8'); rrect(ctx, -5, -12, 10, 12, 4); ctx.fill();
      const pf = 1 + Math.sin(t * 3) * 0.05;
      ctx.fillStyle = C(col); ctx.beginPath(); ctx.ellipse(0, -14, 14 * pf, 9 * pf, 0, Math.PI, 0); ctx.quadraticCurveTo(0, -10, -14 * pf, -14); ctx.fill();
      ctx.fillStyle = C('#fff4e8'); [[-6, -18, 2.5], [3, -20, 2], [8, -15, 1.8], [-1, -15, 1.4]].forEach(([a, b, r]) => { ctx.beginPath(); ctx.arc(a, b, r, 0, TAU); ctx.fill(); });
      eyes(0, -6, 2.6, 1.6, '#222', '#222'); break;
    }
    case 'golem': {
      shadow(17);
      const st = Math.sin(t * 5) * 2;
      ctx.fillStyle = C(dk); rrect(ctx, -12, -10 + Math.max(0, st), 9, 10, 3); ctx.fill(); rrect(ctx, 3, -10 + Math.max(0, -st), 9, 10, 3); ctx.fill();
      ctx.fillStyle = C(col); rrect(ctx, -15, -34, 30, 26, 8); ctx.fill();
      ctx.fillStyle = C(dk); rrect(ctx, -22, -32 + st, 8, 18, 4); ctx.fill(); rrect(ctx, 14, -32 - st, 8, 18, 4); ctx.fill();
      ctx.fillStyle = C(shade(col, 0.15)); rrect(ctx, -9, -44, 18, 12, 5); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.fillRect(-15, -22, 30, 2); ctx.fillRect(-4, -34, 2, 12);
      glowEyes(0, -39, 4, 1.8, c2);
      const g = ctx.createRadialGradient(0, -22, 0, 0, -22, 7); g.addColorStop(0, '#fff'); g.addColorStop(0.5, c2); g.addColorStop(1, rgba('#000000', 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -22, 7, 0, TAU); ctx.fill(); break;
    }
    case 'imp': {
      const fy = -6 + Math.sin(t * 6) * 2; shadow(8);
      const f = Math.sin(t * 18);
      ctx.fillStyle = C(dk);
      for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sd * 4, fy - 12); ctx.lineTo(sd * (14 + f * 2), fy - 20 - f * 3); ctx.lineTo(sd * 12, fy - 10); ctx.lineTo(sd * 15, fy - 8); ctx.closePath(); ctx.fill(); }
      ctx.fillStyle = C(col); ctx.beginPath(); ctx.ellipse(0, fy - 10, 7, 8, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = C('#3a1a10'); ctx.beginPath(); ctx.moveTo(-4, fy - 16); ctx.lineTo(-6, fy - 22); ctx.lineTo(-2, fy - 17); ctx.moveTo(4, fy - 16); ctx.lineTo(6, fy - 22); ctx.lineTo(2, fy - 17); ctx.fill();
      glowEyes(0, fy - 11, 2.5, 1.5, '#ffe060');
      ctx.strokeStyle = C(col); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, fy - 3); ctx.quadraticCurveTo(6, fy + 2, 9, fy - 2); ctx.stroke(); break;
    }
    case 'knight': {
      shadow(13);
      const st = Math.sin(t * 10) * 2;
      ctx.fillStyle = C(dk); ctx.fillRect(-6 + st * 0.4, -8, 5, 8); ctx.fillRect(1 - st * 0.4, -8, 5, 8);
      ctx.fillStyle = C(col); rrect(ctx, -9, -26, 18, 19, 5); ctx.fill();
      ctx.fillStyle = C(shade(col, 0.2)); rrect(ctx, -11, -27, 22, 6, 3); ctx.fill();
      ctx.fillStyle = C(shade(col, 0.1)); ctx.beginPath(); ctx.arc(0, -32, 8, 0, TAU); ctx.fill();
      ctx.fillStyle = '#120e1e'; ctx.fillRect(-6, -33, 12, 3);
      glowEyes(0, -31.5, 3, 1.3, c2);
      ctx.fillStyle = C(c2); ctx.beginPath(); ctx.moveTo(0, -40); ctx.quadraticCurveTo(6, -48, 10, -40); ctx.quadraticCurveTo(5, -43, 0, -38); ctx.fill();
      ctx.fillStyle = C('#c8ced8'); ctx.beginPath(); ctx.moveTo(12, -12); ctx.lineTo(14, -38); ctx.lineTo(16, -12); ctx.fill(); ctx.fillStyle = C('#7a5a2a'); ctx.fillRect(10, -13, 8, 3); break;
    }
    case 'drake': {
      const fy = -14 + Math.sin(t * 4) * 2, f = Math.sin(t * 9);
      shadow(14);
      ctx.fillStyle = C(dk);
      for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sd * 4, fy - 6); ctx.quadraticCurveTo(sd * 16, fy - 22 - f * 6, sd * 26, fy - 10 - f * 8); ctx.lineTo(sd * 20, fy - 4); ctx.lineTo(sd * 15, fy - 6); ctx.lineTo(sd * 10, fy); ctx.closePath(); ctx.fill(); }
      ctx.strokeStyle = C(col); ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, fy); ctx.quadraticCurveTo(-4 + Math.sin(t * 3) * 4, fy + 10, 4, fy + 16); ctx.stroke();
      ctx.fillStyle = C(col); ctx.beginPath(); ctx.ellipse(0, fy - 4, 7, 10, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(0, fy - 16, 6, 6.5, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = C(c2); ctx.beginPath(); ctx.ellipse(0, fy - 2, 4, 6, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = C('#3a1a10'); ctx.beginPath(); ctx.moveTo(-4, fy - 20); ctx.lineTo(-7, fy - 27); ctx.lineTo(-2, fy - 21); ctx.moveTo(4, fy - 20); ctx.lineTo(7, fy - 27); ctx.lineTo(2, fy - 21); ctx.fill();
      glowEyes(0, fy - 17, 2.6, 1.4, '#ffe060'); break;
    }
    case 'ghost': {
      const fy = -10 + Math.sin(t * 3) * 3;
      shadow(8);
      ctx.globalAlpha *= 0.85;
      ctx.fillStyle = C(col); ctx.beginPath(); ctx.arc(0, fy - 10, 9, Math.PI, 0); ctx.lineTo(9, fy + 4);
      for (let i = 0; i < 4; i++) ctx.quadraticCurveTo(9 - i * 4.5 - 2.25, fy + 8 + Math.sin(t * 8 + i) * 2, 9 - (i + 1) * 4.5, fy + 4);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#1a2030'; ctx.beginPath(); ctx.ellipse(-3, fy - 10, 2, 3, 0, 0, TAU); ctx.ellipse(3, fy - 10, 2, 3, 0, 0, TAU); ctx.ellipse(0, fy - 3, 2, 2.5, 0, 0, TAU); ctx.fill(); break;
    }
    case 'witch': {
      const fy = -6 + Math.sin(t * 2.5) * 4;
      shadow(11);
      const g = ctx.createRadialGradient(0, fy - 16, 2, 0, fy - 16, 30); g.addColorStop(0, rgba(c2, 0.4)); g.addColorStop(1, rgba(c2, 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, fy - 16, 30, 0, TAU); ctx.fill();
      ctx.fillStyle = C(dk); ctx.beginPath(); ctx.moveTo(-10, fy); ctx.lineTo(-6, fy - 22); ctx.lineTo(6, fy - 22); ctx.lineTo(10, fy); ctx.quadraticCurveTo(0, fy + 4 + Math.sin(t * 6) * 2, -10, fy); ctx.fill();
      ctx.fillStyle = C('#b8e0a8'); ctx.beginPath(); ctx.arc(0, fy - 26, 6, 0, TAU); ctx.fill();
      glowEyes(0, fy - 26, 2.4, 1.3, c2);
      ctx.fillStyle = C(col); ctx.beginPath(); ctx.ellipse(0, fy - 30, 11, 3, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-6, fy - 30); ctx.lineTo(4, fy - 50); ctx.lineTo(9, fy - 46); ctx.lineTo(6, fy - 30); ctx.fill();
      ctx.strokeStyle = C('#5a3a20'); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(12, fy); ctx.lineTo(16, fy - 30); ctx.stroke();
      ctx.fillStyle = C(c2); ctx.beginPath(); ctx.arc(16, fy - 32, 3.5, 0, TAU); ctx.fill(); break;
    }
    case 'king': {
      const fy = -4 + Math.sin(t * 2) * 2;
      shadow(16);
      const g = ctx.createRadialGradient(0, fy - 24, 4, 0, fy - 24, 40); g.addColorStop(0, rgba(c2, 0.35)); g.addColorStop(1, rgba(c2, 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, fy - 24, 40, 0, TAU); ctx.fill();
      ctx.fillStyle = C('#1a1030'); ctx.beginPath(); ctx.moveTo(-14, fy - 30); ctx.quadraticCurveTo(-22 - Math.sin(t * 3) * 3, fy - 8, -16, fy + 2); ctx.lineTo(16, fy + 2); ctx.quadraticCurveTo(22 + Math.sin(t * 3) * 3, fy - 8, 14, fy - 30); ctx.fill();
      ctx.fillStyle = C(col); rrect(ctx, -10, fy - 32, 20, 28, 6); ctx.fill();
      ctx.fillStyle = C(shade(col, -0.3)); ctx.beginPath(); ctx.arc(0, fy - 38, 9, 0, TAU); ctx.fill();
      ctx.fillStyle = '#08060f'; ctx.beginPath(); ctx.arc(0, fy - 37, 7, 0, TAU); ctx.fill();
      glowEyes(0, fy - 38, 3, 1.6, c2);
      ctx.fillStyle = C('#ffd25a'); ctx.beginPath(); ctx.moveTo(-9, fy - 44); ctx.lineTo(-9, fy - 54); ctx.lineTo(-4, fy - 48); ctx.lineTo(0, fy - 57); ctx.lineTo(4, fy - 48); ctx.lineTo(9, fy - 54); ctx.lineTo(9, fy - 44); ctx.closePath(); ctx.fill();
      ctx.fillStyle = C(c2); ctx.beginPath(); ctx.arc(0, fy - 49, 1.8, 0, TAU); ctx.fill(); break;
    }
  }
  ctx.restore();
}

// ---------- items ----------
function drawItemIcon(g, it, S, noLabel) {
  g.save(); g.scale(S / 32, S / 32);
  const tc = isUT(it) ? TIER_COL[11] : TIER_COL[it.tier] || '#aaa';
  const gl = g.createRadialGradient(16, 16, 2, 16, 16, 16); gl.addColorStop(0, rgba(RARITY[itemLook(it)].col, itemLook(it) === 'common' ? 0.12 : 0.35)); gl.addColorStop(1, rgba('#000000', 0));
  g.fillStyle = gl; g.fillRect(0, 0, 32, 32);
  g.translate(16, 16); g.lineCap = 'round'; g.lineJoin = 'round';
  const metal = tc;
  switch (it.type) {
    case 'bow': g.rotate(-0.78); g.strokeStyle = shade(metal, -0.2); g.lineWidth = 3.5; g.beginPath(); g.arc(-4, 0, 12, -1.25, 1.25); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 1; g.beginPath(); g.moveTo(-4 + Math.cos(-1.25) * 12, Math.sin(-1.25) * 12); g.lineTo(-4 + Math.cos(1.25) * 12, Math.sin(1.25) * 12); g.stroke(); break;
    case 'staff': g.rotate(-0.78); g.strokeStyle = '#7a5530'; g.lineWidth = 3; g.beginPath(); g.moveTo(-13, 0); g.lineTo(8, 0); g.stroke(); g.fillStyle = metal; g.beginPath(); g.arc(10, 0, 5.5, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.arc(8.5, -1.5, 1.8, 0, TAU); g.fill(); break;
    case 'blade': g.rotate(-0.78); g.fillStyle = '#e8ecf2'; g.beginPath(); g.moveTo(-4, -2.5); g.lineTo(12, -2); g.lineTo(15, 0); g.lineTo(12, 2); g.lineTo(-4, 2.5); g.fill(); g.fillStyle = metal; g.fillRect(-6, -6, 3, 12); g.fillStyle = '#5a3a20'; g.fillRect(-12, -1.5, 6, 3); break;
    case 'wand': g.rotate(-0.78); g.strokeStyle = shade(metal, -0.15); g.lineWidth = 3; g.beginPath(); g.moveTo(-10, 0); g.lineTo(6, 0); g.stroke(); g.fillStyle = '#fff6c0'; g.beginPath(); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; g.lineTo(9 + Math.cos(a) * 5, Math.sin(a) * 5); g.lineTo(9 + Math.cos(a + 0.63) * 2, Math.sin(a + 0.63) * 2); } g.fill(); break;
    case 'dagger': g.rotate(-0.78); g.fillStyle = '#e8ecf2'; g.beginPath(); g.moveTo(-1, -3); g.lineTo(12, 0); g.lineTo(-1, 3); g.fill(); g.fillStyle = metal; g.fillRect(-4, -5, 3, 10); g.fillStyle = '#333'; g.fillRect(-10, -1.5, 6, 3); break;
    case 'katana': g.rotate(-0.78); g.strokeStyle = '#eef2fa'; g.lineWidth = 3; g.beginPath(); g.moveTo(-4, 0); g.quadraticCurveTo(5, -1.5, 14, -4); g.stroke(); g.fillStyle = metal; g.fillRect(-6, -4, 2.5, 8); g.fillStyle = '#2a2a3a'; g.fillRect(-13, -1.5, 7, 3); break;
    case 'seal': g.fillStyle = shade(metal, -0.3); g.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, r = i % 2 ? 10 : 12; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); g.fillStyle = metal; g.beginPath(); g.arc(0, 0, 8, 0, TAU); g.fill(); g.fillStyle = '#fff6d0'; g.fillRect(-1.5, -6, 3, 12); g.fillRect(-5, -2, 10, 3); break;
    case 'skull': g.fillStyle = '#e8e0d0'; g.beginPath(); g.arc(0, -2, 9, 0, TAU); g.fill(); g.fillRect(-5, 4, 10, 6); g.fillStyle = metal; g.beginPath(); g.arc(-3.5, -2, 2.6, 0, TAU); g.arc(3.5, -2, 2.6, 0, TAU); g.fill(); g.fillStyle = '#2a2030'; g.fillRect(-3, 6, 1.5, 4); g.fillRect(1.5, 6, 1.5, 4); break;
    case 'trap': g.fillStyle = '#8a8a96'; g.beginPath(); g.ellipse(0, 4, 12, 6, 0, 0, TAU); g.fill(); g.strokeStyle = '#d0d0d8'; g.lineWidth = 2.2; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(i * 4.5, 2); g.lineTo(i * 4.5 + 2, -6); g.stroke(); } g.fillStyle = metal; g.beginPath(); g.arc(0, 4, 3.5, 0, TAU); g.fill(); break;
    case 'flask': g.fillStyle = 'rgba(220,235,255,.6)'; g.beginPath(); g.moveTo(-3, -11); g.lineTo(3, -11); g.lineTo(3, -4); g.lineTo(10, 10); g.lineTo(-10, 10); g.lineTo(-3, -4); g.closePath(); g.fill(); g.fillStyle = '#5ae04a'; g.beginPath(); g.moveTo(-6, 2); g.lineTo(6, 2); g.lineTo(9, 9); g.lineTo(-9, 9); g.closePath(); g.fill(); g.fillStyle = metal; g.fillRect(-4, -13, 8, 3); break;
    case 'star': g.fillStyle = shade(metal, -0.1); g.beginPath(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; g.lineTo(Math.cos(a) * 13, Math.sin(a) * 13); g.lineTo(Math.cos(a + 0.78) * 4, Math.sin(a + 0.78) * 4); } g.fill(); g.fillStyle = '#2a2030'; g.beginPath(); g.arc(0, 0, 2.2, 0, TAU); g.fill(); break;
    case 'helm': g.fillStyle = shade(metal, -0.15); g.beginPath(); g.arc(0, 2, 9, Math.PI, 0); g.lineTo(9, 9); g.lineTo(-9, 9); g.fill(); g.fillStyle = '#f0e8d8'; g.beginPath(); g.moveTo(-8, 0); g.quadraticCurveTo(-15, -2, -13, -11); g.lineTo(-6, -3); g.moveTo(8, 0); g.quadraticCurveTo(15, -2, 13, -11); g.lineTo(6, -3); g.fill(); g.fillStyle = '#2a2030'; g.fillRect(-6, 3, 12, 2); break;
    case 'quiver': g.rotate(0.4); g.fillStyle = shade(metal, -0.25); rrect(g, -5, -8, 10, 18, 3); g.fill(); g.strokeStyle = '#ddd'; g.lineWidth = 1.5; for (const dx of [-3, 0, 3]) { g.beginPath(); g.moveTo(dx, -8); g.lineTo(dx, -14); g.stroke(); } g.fillStyle = metal; for (const dx of [-3, 0, 3]) { g.beginPath(); g.moveTo(dx - 2, -14); g.lineTo(dx, -12); g.lineTo(dx + 2, -14); g.fill(); } break;
    case 'orb': { const og = g.createRadialGradient(-3, -3, 1, 0, 0, 11); og.addColorStop(0, '#fff'); og.addColorStop(0.5, metal); og.addColorStop(1, shade(metal, -0.5)); g.fillStyle = og; g.beginPath(); g.arc(0, 0, 10, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 1; g.beginPath(); g.ellipse(0, 0, 10, 4, 0.5, 0, TAU); g.stroke(); break; }
    case 'shield': g.fillStyle = shade(metal, -0.2); g.beginPath(); g.moveTo(0, -12); g.lineTo(10, -8); g.lineTo(9, 3); g.quadraticCurveTo(6, 10, 0, 13); g.quadraticCurveTo(-6, 10, -9, 3); g.lineTo(-10, -8); g.closePath(); g.fill(); g.fillStyle = metal; g.beginPath(); g.moveTo(0, -8); g.lineTo(6, -5); g.lineTo(5, 3); g.quadraticCurveTo(3, 7, 0, 9); g.quadraticCurveTo(-3, 7, -5, 3); g.lineTo(-6, -5); g.closePath(); g.fill(); break;
    case 'relic': g.fillStyle = metal; g.beginPath(); g.moveTo(-8, -9); g.lineTo(8, -9); g.quadraticCurveTo(8, 2, 0, 3); g.quadraticCurveTo(-8, 2, -8, -9); g.fill(); g.fillRect(-1.5, 2, 3, 7); g.fillRect(-6, 9, 12, 3); g.fillStyle = '#ff6a8a'; g.beginPath(); g.arc(0, -4, 2.5, 0, TAU); g.fill(); break;
    case 'cloak': g.fillStyle = shade(metal, -0.3); g.beginPath(); g.moveTo(-4, -11); g.lineTo(4, -11); g.quadraticCurveTo(12, 4, 9, 13); g.lineTo(-9, 13); g.quadraticCurveTo(-12, 4, -4, -11); g.fill(); g.fillStyle = metal; g.beginPath(); g.arc(0, -10, 3, 0, TAU); g.fill(); break;
    case 'leather': case 'robe': case 'heavy': {
      const bc = it.type === 'heavy' ? shade(metal, -0.1) : it.type === 'robe' ? shade(metal, -0.3) : '#8a5a34';
      g.fillStyle = bc; g.beginPath(); g.moveTo(-6, -11); g.lineTo(-12, -6); g.lineTo(-9, 0); g.lineTo(-7, -2); g.lineTo(-7, it.type === 'robe' ? 13 : 10); g.lineTo(7, it.type === 'robe' ? 13 : 10); g.lineTo(7, -2); g.lineTo(9, 0); g.lineTo(12, -6); g.lineTo(6, -11); g.lineTo(3, -8); g.lineTo(-3, -8); g.closePath(); g.fill();
      g.fillStyle = metal; g.fillRect(-7, 1, 14, 2.5); if (it.type === 'heavy') { g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(-5, -6, 3, 6); } break;
    }
    case 'ring': g.strokeStyle = metal; g.lineWidth = 3.5; g.beginPath(); g.arc(0, 3, 8, 0, TAU); g.stroke(); { const s = Object.keys(it.bonus)[0] || 'hp'; g.fillStyle = STAT_COL[s] || '#fff'; } g.beginPath(); g.moveTo(0, -11); g.lineTo(5, -6); g.lineTo(0, -1); g.lineTo(-5, -6); g.closePath(); g.fill(); g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.moveTo(0, -10); g.lineTo(2, -6); g.lineTo(0, -4); g.fill(); break;
    case 'key': {
      const kc = DUNGEONS[it.dkey] ? DUNGEONS[it.dkey].accent : '#ffd23a';
      g.rotate(-0.6);
      g.fillStyle = kc; g.beginPath(); g.arc(-6, 0, 6.5, 0, TAU); g.fill();
      g.fillStyle = '#140e1e'; g.beginPath(); g.arc(-6, 0, 2.6, 0, TAU); g.fill();
      g.fillStyle = kc; g.fillRect(-1, -2, 15, 4); g.fillRect(8, 1, 2.5, 5); g.fillRect(12, 1, 2.5, 4);
      g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(-9, -4, 3, 2); g.fillRect(0, -2, 12, 1.2);
      break;
    }
    case 'essence': case 'potion': {
      const c = it.type === 'potion' ? (it.pot === 'hp' ? '#ff4d6d' : '#4d8dff') : STAT_COL[it.stat];
      g.fillStyle = 'rgba(220,235,255,.45)'; g.beginPath(); g.arc(0, 4, 9, 0, TAU); g.fill(); g.fillRect(-3, -10, 6, 8);
      g.fillStyle = c; g.beginPath(); g.arc(0, 4, 7.5, 0, TAU); g.fill();
      g.fillStyle = '#9a6a3a'; g.fillRect(-3.5, -13, 7, 4);
      g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.arc(-3, 1, 2, 0, TAU); g.fill();
      if (it.type === 'essence') { g.strokeStyle = '#fff'; g.lineWidth = 1; g.beginPath(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; g.moveTo(0, 4); g.lineTo(Math.cos(a) * 5, 4 + Math.sin(a) * 5); } g.stroke(); }
      break;
    }
  }
  g.restore();
  if (!noLabel && it.kind !== 'essence' && it.kind !== 'potion' && it.kind !== 'key') {
    g.save(); g.scale(S / 32, S / 32);
    g.font = '900 8px sans-serif'; g.textAlign = 'right'; g.textBaseline = 'bottom';
    const label = isUT(it) ? 'UT' : 'T' + it.tier;
    g.lineWidth = 2.5; g.strokeStyle = 'rgba(0,0,0,.8)'; g.strokeText(label, 31, 32); g.fillStyle = itemLook(it) === 'common' ? '#ddd' : RARITY[itemLook(it)].col; g.fillText(label, 31, 32);
    g.restore();
  }
}
const ICON_CACHE = new Map();
function itemIconURL(it) {
  const k = [it.type, it.tier, itemLook(it), it.pot || it.stat || it.dkey || '', it.kind === 'ring' ? Object.keys(it.bonus)[0] : ''].join('|');
  let u = ICON_CACHE.get(k);
  if (!u) { u = iconCanvas(it, 64).toDataURL(); ICON_CACHE.set(k, u); }
  return u;
}

function drawBag(ctx, x, y, color, t, rarity, noShadow) {
  ctx.save(); ctx.translate(x, y + Math.sin(t * 3) * 1.5);
  if (rarity === 'mythic' || rarity === 'legendary' || rarity === 'epic') {
    const h = { mythic: 90, legendary: 70 }[rarity] || 50;
    const g = ctx.createLinearGradient(0, -h, 0, 0); g.addColorStop(0, rgba(color, 0)); g.addColorStop(1, rgba(color, 0.5));
    ctx.fillStyle = g; ctx.fillRect(-5, -h, 10, h);
  }
  if (!noShadow) { ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(0, 2, 9, 3, 0, 0, TAU); ctx.fill(); }
  ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(-8, 0); ctx.quadraticCurveTo(-11, -12, -4, -14); ctx.lineTo(4, -14); ctx.quadraticCurveTo(11, -12, 8, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = shade(color, -0.3); ctx.fillRect(-5, -16, 10, 3);
  ctx.fillStyle = shade(color, 0.3); ctx.beginPath(); ctx.ellipse(-3, -8, 2, 3.5, 0, 0, TAU); ctx.fill();
  ctx.restore();
}

function drawPortal(ctx, x, y, color, t, s = 1, noShadow) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const g = ctx.createRadialGradient(0, -20, 3, 0, -20, 34);
  g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(0.4, rgba(color, 0.7)); g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, -20, 26, 32, 0, 0, TAU); ctx.fill();
  for (let i = 0; i < 3; i++) {
    ctx.save(); ctx.translate(0, -20); ctx.rotate(t * (1.6 + i * 0.6) * (i % 2 ? -1 : 1));
    ctx.strokeStyle = i === 0 ? '#ffffff' : color; ctx.lineWidth = 2.5 - i * 0.5;
    ctx.beginPath(); ctx.ellipse(0, 0, 12 + i * 4, 18 + i * 4, 0, 0, Math.PI * 1.4); ctx.stroke(); ctx.restore();
  }
  if (!noShadow) { ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(0, 4, 16, 4, 0, 0, TAU); ctx.fill(); }
  ctx.restore();
}

function drawChest(ctx, x, y, t, open) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(0, 2, 18, 5, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#7a4a24'; rrect(ctx, -16, -18, 32, 20, 3); ctx.fill();
  ctx.fillStyle = '#9a6030'; rrect(ctx, -16, -26, 32, 10, 5); ctx.fill();
  ctx.fillStyle = '#e0b040'; ctx.fillRect(-16, -17, 32, 3); ctx.fillRect(-3, -20, 6, 9);
  ctx.fillStyle = '#ffe9a0'; ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 3); ctx.beginPath(); ctx.arc(0, -15, 1.5, 0, TAU); ctx.fill();
  ctx.restore();
}

function drawClassPortrait(cv, cls) {
  const g = cv.getContext('2d'); g.clearRect(0, 0, cv.width, cv.height);
  g.imageSmoothingEnabled = false;
  const sp = heroSprite(cls, -0.4, 0, false, '#c49cff');
  const k = Math.max(1, Math.floor(cv.height / 26));
  g.fillStyle = rgba(HERO_PAL[cls].trim, 0.25);
  g.fillRect(cv.width / 2 - 8 * k, cv.height * 0.88 - k * 2, 16 * k, k * 3);
  g.drawImage(sp.c, Math.round(cv.width / 2 - sp.ox * k), Math.round(cv.height * 0.9 - sp.oy * k), sp.c.width * k, sp.c.height * k);
}

'use strict';
// Pixel-art pipeline: the whole game is drawn into a small buffer (1 art pixel = 2 world units)
// and scaled up with hard edges. Sprites are rasterised once, alpha-snapped and given a dark outline.
const PK = 0.5;                 // art pixels per world unit
const OUTLINE = [20, 14, 30];

const Pix = {
  cache: new Map(),
  get(key, w, h, ax, ay, draw, outline = true) {
    let s = this.cache.get(key);
    if (s) return s;
    const pw = Math.ceil(w * PK) + 2, ph = Math.ceil(h * PK) + 2;
    const c = mkCanvas(pw, ph), g = c.getContext('2d');
    const ox = Math.round(ax * PK) + 1, oy = Math.round(ay * PK) + 1;
    g.translate(ox, oy); g.scale(PK, PK);
    draw(g);
    this.crisp(c, outline);
    s = { c, ox, oy };
    if (this.cache.size > 2500) this.cache.clear();
    this.cache.set(key, s);
    return s;
  },
  crisp(c, outline) {
    const W = c.width, H = c.height, g = c.getContext('2d');
    const im = g.getImageData(0, 0, W, H), d = im.data;
    for (let i = 3; i < d.length; i += 4) d[i] = d[i] >= 96 ? 255 : 0;
    if (outline) {
      const a = new Uint8Array(W * H);
      for (let i = 0; i < W * H; i++) a[i] = d[i * 4 + 3];
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = y * W + x;
        if (a[i]) continue;
        if ((x > 0 && a[i - 1]) || (x < W - 1 && a[i + 1]) || (y > 0 && a[i - W]) || (y < H - 1 && a[i + W])) {
          d[i * 4] = OUTLINE[0]; d[i * 4 + 1] = OUTLINE[1]; d[i * 4 + 2] = OUTLINE[2]; d[i * 4 + 3] = 255;
        }
      }
    }
    g.putImageData(im, 0, 0);
  },
  // draw a sprite at world position (ctx is in world units, scaled by PK)
  draw(ctx, s, x, y) {
    ctx.drawImage(s.c, (Math.round(x * PK) - s.ox) / PK, (Math.round(y * PK) - s.oy) / PK, s.c.width / PK, s.c.height / PK);
  },
  shadow(ctx, x, y, w) {
    w = Math.max(3, Math.round(w * PK));
    const s = this.get('sh' + w, w * 4 + 4, w * 2 + 4, w * 2 + 2, w + 2, g => {
      g.fillStyle = '#000'; g.beginPath(); g.ellipse(0, 0, w * 2, w * 0.75, 0, 0, TAU); g.fill();
    }, false);
    ctx.globalAlpha = 0.28; this.draw(ctx, s, x, y); ctx.globalAlpha = 1;
  },

  // ---------- 3x5 bitmap font ----------
  glyphs: (() => {
    const src = {
      '0': '111101101101111', '1': '010110010010111', '2': '111001111100111', '3': '111001111001111', '4': '101101111001001',
      '5': '111100111001111', '6': '111100111101111', '7': '111001010010010', '8': '111101111101111', '9': '111101111001111',
      A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111',
      F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010',
      K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010',
      P: '110101110100100', Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010',
      U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101', Y: '101101010010010',
      Z: '111001010100111', '+': '000010111010000', '-': '000000111000000', '!': '010010010000010', '.': '000000000000010',
      "'": '010010000000000', ':': '000010000010000', '/': '001001010100100', '%': '101001010100101', '(': '010100100100010',
      ')': '010001001001010', '?': '110001010000010', ',': '000000000010100', ' ': '000000000000000', '&': '010101010101011',
    };
    return src;
  })(),
  textW(str) { return str.length * 4 - 1; },
  // returns a cached canvas with the text in pixel font + outline
  textCanvas(str, col) {
    str = String(str).toUpperCase();
    const key = 'tx|' + str + '|' + col;
    let c = this.cache.get(key);
    if (c) return c;
    const W = this.textW(str) + 2, H = 7;
    c = mkCanvas(Math.max(1, W), H);
    const g = c.getContext('2d');
    const plot = (fill, dx, dy) => {
      g.fillStyle = fill;
      for (let i = 0; i < str.length; i++) {
        const gl = this.glyphs[str[i]] || this.glyphs['?'];
        for (let b = 0; b < 15; b++) if (gl[b] === '1') g.fillRect(1 + i * 4 + (b % 3) + dx, 1 + Math.floor(b / 3) + dy, 1, 1);
      }
    };
    const o = `rgb(${OUTLINE})`;
    plot(o, -1, 0); plot(o, 1, 0); plot(o, 0, -1); plot(o, 0, 1); plot(o, 1, 1);
    plot(col, 0, 0);
    if (this.cache.size > 2500) this.cache.clear();
    this.cache.set(key, c);
    return c;
  },
  // pixel-space text (ctx untransformed, buffer pixels); align: 'left' | 'center' | 'right'
  textPx(ctx, str, x, y, col = '#fff', align = 'left', sc = 1) {
    const c = this.textCanvas(str, col);
    let dx = align === 'center' ? -Math.floor(c.width * sc / 2) : align === 'right' ? -c.width * sc : 0;
    ctx.drawImage(c, Math.round(x + dx), Math.round(y), c.width * sc, c.height * sc);
  },
  // world-space text, centred
  textWorld(ctx, str, x, y, col = '#fff', sc = 1) {
    const c = this.textCanvas(str, col);
    const px = Math.round(x * PK - c.width * sc / 2), py = Math.round(y * PK - c.height * sc / 2);
    ctx.drawImage(c, px / PK, py / PK, c.width * sc / PK, c.height * sc / PK);
  },
};

// ---------- cached sprite helpers ----------
function heroSprite(cls, aim, frame, flash, wcol) {
  const ai = ((Math.round(aim / (TAU / 16)) % 16) + 16) % 16;
  return Pix.get(`h|${cls}|${ai}|${frame}|${flash ? 1 : 0}|${wcol}`, 84, 84, 42, 64, g =>
    drawHero(g, cls, 0, 0, { aim: ai * TAU / 16, t: frame ? frame * 0.13 : 0, moving: frame > 0, flash: flash ? 1 : 0, wcol, noShadow: true }));
}
function monsterSprite(d, frame, flash, face) {
  const s = d.scale || 1;
  return Pix.get(`m|${d.look}|${d.color}|${d.color2}|${s}|${frame}|${flash ? 1 : 0}|${face}`, 96 * s, 96 * s, 48 * s, 76 * s, g =>
    drawMonster(g, d.look, 0, 0, { color: d.color, color2: d.color2, scale: s, t: frame / 8, flash: flash ? 1 : 0, face, noShadow: true }));
}
function objSprite(m, o, tx, ty, t) {
  const h = hash2(tx, ty, m.seed + 4);
  const anim = o === OB.FOUNTAIN || o === OB.CRYSTAL || o === OB.STARSHARD;
  const fr = anim ? Math.floor(t * 6) % 6 : 0;
  const zoneDark = (o === OB.ROCK || o === OB.CRYSTAL) && m.kind === 'realm' ? m.zoneAt(tx * T, ty * T) : 0;
  const key = `o|${o}|${Math.floor(h * 5)}|${zoneDark}|${fr}|${o === OB.PILLAR ? m.name : ''}`;
  return Pix.get(key, 96, 112, 48, 90, g => {
    g.translate(-(tx * T + 16), -(ty * T + 26));
    World.drawObj(g, m, o, tx, ty, fr / 6, true);
  });
}
function iconCanvas(it, out = 64) {
  const s = Pix.get(`ic|${it.type}|${it.tier}|${itemLook(it)}|${it.pot || it.stat || it.dkey || ''}|${it.kind === 'ring' ? Object.keys(it.bonus)[0] : ''}`, 32, 32, 0, 0, g => drawItemIcon(g, it, 32, true));
  const c = mkCanvas(out, out), g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  const k = out / s.c.width;
  g.drawImage(s.c, 0, 0, out, out);
  if (it.kind !== 'essence' && it.kind !== 'potion' && it.kind !== 'key') {
    const label = isUT(it) ? 'UT' : 'T' + it.tier;
    const col = itemLook(it) === 'common' ? '#e8e8e8' : RARITY[itemLook(it)].col;
    const tc = Pix.textCanvas(label, col), sc = Math.max(1, Math.floor(k * 0.9));
    g.drawImage(tc, out - tc.width * sc, out - tc.height * sc, tc.width * sc, tc.height * sc);
  }
  return c;
}

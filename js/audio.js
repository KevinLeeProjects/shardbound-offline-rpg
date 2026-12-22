'use strict';
// Every sound and song is synthesized live with the Web Audio API: no audio files needed.
const Snd = {
  ctx: null, master: null, sfx: null, mus: null, noiseBuf: null,
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const c = this.ctx = new AC();
    this.master = c.createGain(); this.master.gain.value = 0.8; this.master.connect(c.destination);
    this.sfx = c.createGain(); this.sfx.gain.value = 0.55; this.sfx.connect(this.master);
    this.mus = c.createGain(); this.mus.gain.value = 0; this.mus.connect(this.master);
    const len = c.sampleRate;
    this.noiseBuf = c.createBuffer(1, len, c.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.applySettings();
    if (this.want) this.startMusic(this.want);
  },
  applySettings() {
    if (!this.ctx) return;
    const s = Save.data.set;
    this.mus.gain.setTargetAtTime(s.music ? (this.ducked ? 0.12 : 0.32) : 0, this.ctx.currentTime, 0.1);
  },
  duck(on) { this.ducked = on; this.applySettings(); },
  tone(type, f0, f1, dur, vol, delay = 0, dest) {
    const c = this.ctx, t = c.currentTime + delay;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest || this.sfx);
    o.start(t); o.stop(t + dur + 0.02);
  },
  noise(dur, vol, type, f0, f1, delay = 0, dest) {
    const c = this.ctx, t = c.currentTime + delay;
    const s = c.createBufferSource(); s.buffer = this.noiseBuf;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(f0, t);
    if (f1 && f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(dest || this.sfx);
    s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  },
  play(name, vol = 1) {
    if (!this.ctx || !Save.data.set.sfx) return;
    const now = this.ctx.currentTime;
    this.last = this.last || {};
    if (this.last[name] && now - this.last[name] < 0.045) return;   // avoid stacking the same sound
    this.last[name] = now;
    const T_ = (ty, f0, f1, d, v, dl) => this.tone(ty, f0, f1, d, v * vol, dl), N = (d, v, ty, f0, f1, dl) => this.noise(d, v * vol, ty, f0, f1, dl);
    switch (name) {
      case 'bow': N(0.06, 0.12, 'highpass', 2500, 5000); T_('triangle', 900, 500, 0.06, 0.05); break;
      case 'staff': T_('sine', 700, 1100, 0.09, 0.07); T_('triangle', 1400, 900, 0.07, 0.03); break;
      case 'blade': N(0.09, 0.25, 'bandpass', 2400, 600); break;
      case 'wand': T_('square', 1200, 1600, 0.05, 0.035); break;
      case 'dagger': N(0.05, 0.15, 'highpass', 3000, 6000); break;
      case 'ehit': T_('square', 260, 120, 0.06, 0.06); break;
      case 'kill': T_('triangle', 500, 90, 0.22, 0.18); N(0.18, 0.18, 'lowpass', 1800, 200); break;
      case 'hurt': T_('sawtooth', 240, 90, 0.18, 0.14); N(0.12, 0.2, 'lowpass', 1500, 200); break;
      case 'eshoot': T_('square', 480, 300, 0.07, 0.03); break;
      case 'ability': T_('triangle', 300, 900, 0.25, 0.2); N(0.25, 0.2, 'bandpass', 800, 3000); break;
      case 'boom': N(0.5, 0.5, 'lowpass', 1200, 60); T_('sine', 120, 40, 0.4, 0.35); break;
      case 'heal': [523, 659, 784, 1047].forEach((f, i) => T_('sine', f, f, 0.22, 0.15, i * 0.06)); break;
      case 'cloak': T_('sine', 900, 200, 0.4, 0.15); break;
      case 'potion': T_('sine', 400, 900, 0.18, 0.18); N(0.15, 0.1, 'bandpass', 1500, 3000); break;
      case 'loot': T_('triangle', 880, 880, 0.08, 0.12); T_('triangle', 1175, 1175, 0.12, 0.12, 0.07); break;
      case 'lootrare': [784, 988, 1319].forEach((f, i) => T_('triangle', f, f, 0.16, 0.15, i * 0.07)); break;
      case 'lootepic': [659, 880, 1047, 1319, 1760].forEach((f, i) => T_('square', f, f, 0.18, 0.07, i * 0.07)); break;
      case 'lootmythic': [523, 659, 784, 1047, 1319, 1568, 2093].forEach((f, i) => T_('triangle', f, f, 0.35, 0.18, i * 0.08)); N(1, 0.08, 'highpass', 6000, 9000); break;
      case 'pickup': T_('square', 660, 990, 0.07, 0.07); break;
      case 'level': [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => T_('square', f, f, 0.2, 0.08, i * 0.08)); break;
      case 'portal': T_('sine', 200, 800, 0.6, 0.2); N(0.6, 0.15, 'bandpass', 400, 2400); break;
      case 'roar': T_('sawtooth', 110, 40, 0.9, 0.25); N(0.8, 0.3, 'lowpass', 800, 100); break;
      case 'bossdie': N(1.6, 0.6, 'lowpass', 2000, 40); T_('sawtooth', 200, 30, 1.5, 0.25); break;
      case 'die': [440, 370, 311, 220, 165].forEach((f, i) => T_('triangle', f, f * 0.95, 0.3, 0.2, i * 0.18)); break;
      case 'select': T_('triangle', 660, 880, 0.07, 0.15); break;
      case 'equip': T_('square', 300, 600, 0.08, 0.08); N(0.06, 0.15, 'bandpass', 2000, 2000); break;
      case 'error': T_('square', 200, 150, 0.15, 0.08); break;
    }
  },

  // ---------- Procedural music ----------
  songs: {
    title:  { bpm: 92,  root: 57, scale: [0, 2, 3, 5, 7, 8, 10], prog: [0, 5, 2, 6], seed: 3 },
    hub:    { bpm: 84,  root: 60, scale: [0, 2, 4, 5, 7, 9, 11], prog: [0, 3, 5, 4], seed: 9 },
    zone0:  { bpm: 104, root: 62, scale: [0, 2, 4, 5, 7, 9, 11], prog: [0, 4, 5, 3], seed: 11 },
    zone1:  { bpm: 112, root: 60, scale: [0, 2, 4, 5, 7, 9, 10], prog: [0, 6, 3, 4], seed: 21 },
    zone2:  { bpm: 100, root: 57, scale: [0, 2, 3, 5, 7, 8, 10], prog: [0, 5, 3, 4], seed: 31 },
    zone3:  { bpm: 118, root: 55, scale: [0, 1, 3, 5, 7, 8, 10], prog: [0, 1, 5, 6], seed: 41 },
    zone4:  { bpm: 128, root: 52, scale: [0, 1, 4, 5, 7, 8, 10], prog: [0, 1, 0, 6], seed: 51 },
    zone5:  { bpm: 136, root: 47, scale: [0, 2, 3, 6, 7, 8, 11], prog: [0, 6, 1, 5], seed: 57 },
    crypt:  { bpm: 96,  root: 50, scale: [0, 2, 3, 5, 7, 8, 11], prog: [0, 5, 3, 4], seed: 61 },
    forge:  { bpm: 132, root: 52, scale: [0, 1, 4, 5, 7, 8, 10], prog: [0, 6, 5, 1], seed: 71 },
    throne: { bpm: 120, root: 49, scale: [0, 2, 3, 6, 7, 8, 11], prog: [0, 3, 5, 4], seed: 81 },
    boss:   { bpm: 148, root: 50, scale: [0, 2, 3, 5, 7, 8, 11], prog: [0, 0, 5, 4], seed: 77 },
  },
  cur: null, step: 0, nextT: 0, timer: null,
  startMusic(key) {
    this.want = key;
    if (!this.ctx) return;
    if (this.cur && this.cur.key === key) return;
    const s = this.songs[key]; if (!s) return;
    const r = mulberry32(s.seed);
    const lead = [];
    let deg = 7;
    for (let i = 0; i < 64; i++) {
      if (r() < (i % 4 === 0 ? 0.25 : 0.55)) { lead.push(null); continue; }
      deg = clamp(deg + Math.floor(r() * 5) - 2, 4, 12);
      lead.push(deg);
    }
    this.cur = Object.assign({ key, lead }, s);
    this.step = 0; this.nextT = this.ctx.currentTime + 0.1;
    if (!this.timer) this.timer = setInterval(() => this.tick(), 30);
  },
  stopMusic() { this.cur = null; this.want = null; },
  midi(m) { return 440 * Math.pow(2, (m - 69) / 12); },
  note(s, deg) { return s.root + s.scale[((deg % 7) + 7) % 7] + 12 * Math.floor(deg / 7); },
  tick() {
    const s = this.cur; if (!s || !this.ctx) return;
    const sd = 60 / s.bpm / 4;
    while (this.nextT < this.ctx.currentTime + 0.15) {
      const st = this.step, dl = this.nextT - this.ctx.currentTime;
      const chord = s.prog[Math.floor(st / 16) % s.prog.length];
      if (st % 4 === 0) this.tone('triangle', this.midi(this.note(s, chord) - 24), this.midi(this.note(s, chord) - 24), sd * 3.5, 0.28, dl, this.mus);
      if (st % 2 === 0) {
        const tones = [chord, chord + 2, chord + 4, chord + 7];
        const f = this.midi(this.note(s, tones[(st / 2) % 4]));
        this.tone('square', f, f, sd * 1.4, 0.035, dl, this.mus);
      }
      const ld = s.lead[st % 64];
      if (ld != null) { const f = this.midi(this.note(s, ld)); this.tone('triangle', f, f, sd * 1.8, 0.11, dl, this.mus); }
      if (st % 4 === 2) this.noise(0.04, 0.05, 'highpass', 7000, 7000, dl, this.mus);
      if (s.bpm > 120 && st % 8 === 0) this.noise(0.12, 0.25, 'lowpass', 180, 60, dl, this.mus);
      this.step++; this.nextT += sd;
    }
  },
};

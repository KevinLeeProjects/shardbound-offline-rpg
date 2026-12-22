'use strict';
// Everything is stored on the device with localStorage. Nothing is sent anywhere.
const VAULT_BASE = 12, VAULT_MAX = 48;
const VAULT_COSTS = [300, 600, 1000, 1600, 2400, 3500, 5000, 7000, 9500];      // each adds 4 slots
const SLOT_BASE = 2, SLOT_MAX = 8;
const SLOT_COSTS = [800, 1600, 3000, 5000, 8000, 12000];                        // each adds 1 hero slot

const Save = {
  KEY: 'shardbound-save-v1',
  data: null,
  defaults() {
    return {
      v: 2, gold: 0,
      vault: Array(VAULT_BASE).fill(null), chars: [], charSlots: SLOT_BASE, cur: -1,
      best: {}, deaths: 0, graveyard: [], quests: [], bounties: 0, dust: 0, seenSeason: -1,
      pets: [{ sp: 'mendling', lvl: 1 }], activePet: 'mendling',
      set: { sfx: true, music: true, shake: true, autoaim: true },
    };
  },
  load() {
    let d = null;
    try { d = JSON.parse(localStorage.getItem(this.KEY)); } catch (e) { d = null; }
    const def = this.defaults();
    if (!d || typeof d !== 'object') d = def;
    // migrate the first version: one hero + Soul Shards
    if (!d.v || d.v < 2) {
      d.chars = d.char ? [d.char] : [];
      d.gold = (d.gold || 0) + (d.shards || 0) * 10;
      delete d.char; delete d.shards; delete d.unlocked;
      d.v = 2;
    }
    for (const k in def) if (d[k] === undefined) d[k] = def[k];
    d.set = Object.assign(def.set, d.set || {});
    if (!Array.isArray(d.vault)) d.vault = def.vault;
    while (d.vault.length < VAULT_BASE) d.vault.push(null);
    if (!Array.isArray(d.chars)) d.chars = [];
    d.chars = d.chars.filter(c => c && CLASSES[c.cls]);
    if (!Array.isArray(d.pets)) d.pets = def.pets;
    if (!d.pets.some(p => p.sp === 'mendling')) d.pets.unshift({ sp: 'mendling', lvl: 1 });
    d.charSlots = Math.max(d.charSlots || SLOT_BASE, d.chars.length);
    migrateItems(d);
    this.data = d;
    try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {}
    return d;
  },
  write() { try { localStorage.setItem(this.KEY, JSON.stringify(this.data)); } catch (e) {} },
  reset() { this.data = this.defaults(); this.write(); },
  addGold(n) { this.data.gold = Math.max(0, Math.round(this.data.gold + n)); },
  addDust(n) { this.data.dust = Math.max(0, Math.round((this.data.dust || 0) + n)); },
  vaultUpgradeCost() { const i = (this.data.vault.length - VAULT_BASE) / 4; return this.data.vault.length >= VAULT_MAX ? null : VAULT_COSTS[i]; },
  slotUpgradeCost() { const i = this.data.charSlots - SLOT_BASE; return this.data.charSlots >= SLOT_MAX ? null : SLOT_COSTS[i]; },
};

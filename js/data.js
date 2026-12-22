'use strict';
// ================= Classes =================
const STATS = ['hp', 'mp', 'atk', 'def', 'spd', 'dex', 'vit', 'wis'];
const STAT_NAMES = { hp: 'Health', mp: 'Mana', atk: 'Attack', def: 'Defense', spd: 'Speed', dex: 'Dexterity', vit: 'Vitality', wis: 'Wisdom' };
const STAT_SHORT = { hp: 'HP', mp: 'MP', atk: 'ATK', def: 'DEF', spd: 'SPD', dex: 'DEX', vit: 'VIT', wis: 'WIS' };

const CLASSES = {
  ranger: {
    name: 'Ranger', weapon: 'bow', ability: 'quiver', armor: 'leather', cost: 0,
    desc: 'Long-range archer. Ability: Piercing Volley, a heavy arrow that passes through every enemy in a line.',
    base: { hp: 130, mp: 100, atk: 12, def: 0, spd: 12, dex: 12, vit: 12, wis: 10 },
    grow: { hp: 24, mp: 6, atk: 1.6, def: 0, spd: 1.1, dex: 1.4, vit: 1.1, wis: 1 },
    cap: { hp: 700, mp: 260, atk: 75, def: 25, spd: 50, dex: 50, vit: 40, wis: 50 },
  },
  vanguard: {
    name: 'Vanguard', weapon: 'blade', ability: 'shield', armor: 'heavy', cost: 0,
    desc: 'Armored fighter. Short-range blade that cleaves through groups. Ability: Shield Slam, a ring of force that stuns.',
    base: { hp: 200, mp: 90, atk: 14, def: 6, spd: 10, dex: 10, vit: 14, wis: 8 },
    grow: { hp: 30, mp: 5, atk: 1.5, def: 0.4, spd: 1, dex: 1.1, vit: 1.4, wis: 0.8 },
    cap: { hp: 800, mp: 220, atk: 70, def: 40, spd: 50, dex: 50, vit: 75, wis: 40 },
  },
  sorcerer: {
    name: 'Sorcerer', weapon: 'staff', ability: 'orb', armor: 'robe', cost: 0,
    desc: 'Glass cannon. Staff fires twin weaving bolts. Ability: Arc Burst, an explosion around a target point.',
    base: { hp: 100, mp: 130, atk: 14, def: 0, spd: 11, dex: 11, vit: 9, wis: 13 },
    grow: { hp: 20, mp: 8, atk: 1.8, def: 0, spd: 1, dex: 1.3, vit: 0.9, wis: 1.3 },
    cap: { hp: 650, mp: 330, atk: 80, def: 25, spd: 50, dex: 60, vit: 40, wis: 60 },
  },
  mender: {
    name: 'Mender', weapon: 'wand', ability: 'relic', armor: 'robe', cost: 0,
    desc: 'Tough to kill thanks to healing. Wand sparks fly far. Ability: Mending Light heals you and raises defense.',
    base: { hp: 110, mp: 150, atk: 12, def: 0, spd: 12, dex: 11, vit: 11, wis: 16 },
    grow: { hp: 22, mp: 9, atk: 1.3, def: 0, spd: 1.1, dex: 1.2, vit: 1.2, wis: 1.6 },
    cap: { hp: 680, mp: 360, atk: 60, def: 25, spd: 55, dex: 55, vit: 45, wis: 75 },
  },
  shade: {
    name: 'Shade', weapon: 'dagger', ability: 'cloak', armor: 'leather', cost: 0,
    desc: 'Fast striker with rapid daggers. Ability: Veil, invisible to enemies for a few seconds.',
    base: { hp: 140, mp: 100, atk: 13, def: 0, spd: 16, dex: 14, vit: 10, wis: 10 },
    grow: { hp: 24, mp: 6, atk: 1.5, def: 0, spd: 1.5, dex: 1.6, vit: 1, wis: 1 },
    cap: { hp: 720, mp: 250, atk: 60, def: 25, spd: 75, dex: 75, vit: 40, wis: 50 },
  },
  paladin: {
    name: 'Paladin', weapon: 'blade', ability: 'seal', armor: 'heavy', cost: 0,
    desc: 'Holy knight with a cleaving blade. Ability: Sacred Seal heals you and raises your Attack for a few seconds.',
    base: { hp: 190, mp: 100, atk: 13, def: 5, spd: 10, dex: 10, vit: 13, wis: 11 },
    grow: { hp: 28, mp: 6, atk: 1.4, def: 0.4, spd: 1, dex: 1.1, vit: 1.3, wis: 1.1 },
    cap: { hp: 780, mp: 260, atk: 65, def: 40, spd: 50, dex: 50, vit: 60, wis: 55 },
  },
  warlock: {
    name: 'Warlock', weapon: 'staff', ability: 'skull', armor: 'robe', cost: 0,
    desc: 'Dark caster. Ability: Soul Skull blasts a spot and drains life from every enemy it hits.',
    base: { hp: 100, mp: 130, atk: 15, def: 0, spd: 11, dex: 10, vit: 9, wis: 13 },
    grow: { hp: 20, mp: 8, atk: 1.8, def: 0, spd: 1, dex: 1.2, vit: 0.9, wis: 1.3 },
    cap: { hp: 650, mp: 320, atk: 80, def: 25, spd: 50, dex: 55, vit: 40, wis: 60 },
  },
  hunter: {
    name: 'Hunter', weapon: 'bow', ability: 'trap', armor: 'leather', cost: 0,
    desc: 'Trapper archer. Ability: Snare Trap lands on a spot, then bursts and stuns everything nearby.',
    base: { hp: 135, mp: 100, atk: 12, def: 0, spd: 12, dex: 13, vit: 11, wis: 10 },
    grow: { hp: 24, mp: 6, atk: 1.5, def: 0, spd: 1.1, dex: 1.5, vit: 1.1, wis: 1 },
    cap: { hp: 700, mp: 250, atk: 70, def: 25, spd: 50, dex: 60, vit: 40, wis: 50 },
  },
  alchemist: {
    name: 'Alchemist', weapon: 'wand', ability: 'flask', armor: 'robe', cost: 0,
    desc: 'Potion thrower. Ability: Toxic Flask leaves a poison cloud that ignores enemy defense.',
    base: { hp: 110, mp: 140, atk: 12, def: 0, spd: 12, dex: 12, vit: 10, wis: 14 },
    grow: { hp: 21, mp: 9, atk: 1.4, def: 0, spd: 1.1, dex: 1.2, vit: 1, wis: 1.5 },
    cap: { hp: 670, mp: 340, atk: 65, def: 25, spd: 55, dex: 55, vit: 40, wis: 70 },
  },
  ninja: {
    name: 'Ninja', weapon: 'katana', ability: 'star', armor: 'leather', cost: 0,
    desc: 'Swift swordsman. Katana slashes at mid range. Ability: Shuriken Storm throws a fan of piercing stars.',
    base: { hp: 140, mp: 100, atk: 13, def: 0, spd: 15, dex: 13, vit: 10, wis: 10 },
    grow: { hp: 24, mp: 6, atk: 1.5, def: 0, spd: 1.4, dex: 1.5, vit: 1, wis: 1 },
    cap: { hp: 720, mp: 250, atk: 70, def: 25, spd: 70, dex: 70, vit: 40, wis: 50 },
  },
  berserker: {
    name: 'Berserker', weapon: 'katana', ability: 'helm', armor: 'heavy', cost: 0,
    desc: 'Wild warrior in heavy plate. Ability: Rage makes you faster and swing much quicker for a few seconds.',
    base: { hp: 210, mp: 90, atk: 14, def: 5, spd: 11, dex: 11, vit: 14, wis: 8 },
    grow: { hp: 31, mp: 5, atk: 1.6, def: 0.4, spd: 1.1, dex: 1.2, vit: 1.5, wis: 0.8 },
    cap: { hp: 820, mp: 220, atk: 75, def: 40, spd: 60, dex: 60, vit: 75, wis: 40 },
  },
};
const MAX_LEVEL = 20;
const xpFor = lvl => Math.round(50 + lvl * lvl * 20);
// past the level cap, XP fills a bonus bar that pays gold and an Essence each time
const BONUS_XP = 8000, BONUS_GOLD = 300;

function newCharacter(cls) {
  const c = CLASSES[cls];
  return {
    cls, level: 1, xp: 0, stats: Object.assign({}, c.base), ess: {},
    equip: { weapon: starterItem(c.weapon), ability: starterItem(c.ability), armor: null, ring: null },
    inv: Array(8).fill(null), pots: { hp: 2, mp: 1 }, kills: 0, bossKills: 0, created: Date.now(), time: 0,
  };
}

// ================= Items =================
const KIND = {
  bow: 'weapon', staff: 'weapon', blade: 'weapon', wand: 'weapon', dagger: 'weapon', katana: 'weapon',
  quiver: 'ability', orb: 'ability', shield: 'ability', relic: 'ability', cloak: 'ability',
  seal: 'ability', skull: 'ability', trap: 'ability', flask: 'ability', star: 'ability', helm: 'ability',
  leather: 'armor', robe: 'armor', heavy: 'armor', ring: 'ring', essence: 'essence', potion: 'potion',
};
const TYPE_NOUN = {
  bow: 'Bow', staff: 'Staff', blade: 'Blade', wand: 'Wand', dagger: 'Dagger', katana: 'Katana',
  quiver: 'Quiver', orb: 'Orb', shield: 'Shield', relic: 'Relic', cloak: 'Veil',
  seal: 'Seal', skull: 'Skull', trap: 'Trap', flask: 'Flask', star: 'Shuriken', helm: 'Warhelm',
  leather: 'Hide Vest', robe: 'Robe', heavy: 'Plate', ring: 'Ring',
};
const TIER_ADJ = ['Crude', 'Plain', 'Sturdy', 'Fine', 'Tempered', 'Runed', 'Gleaming', 'Mythril', 'Astral', 'Sunforged', 'Voidforged'];
const TIER_COL = ['#9a9a9a', '#b8a888', '#7cc46a', '#5ac0c8', '#5a90e8', '#8a6ae8', '#c45ae0', '#e0609a', '#e88a3a', '#f0c030', '#fff0a0', '#ffd24a'];
// An item's rarity is just how many enchant slots it has (0-4); more slots are rarer.
// 'mythic' is not a rarity: it's the look used for UT (Mythic) items and their loot bags.
const RARITY = {
  common: { name: 'Common', col: '#8a8a9a', bag: '#9a7a52' },
  uncommon: { name: 'Uncommon', col: '#5ad06a', bag: '#4a9a4a' },
  rare: { name: 'Rare', col: '#4aa8ff', bag: '#3a7ae0' },
  epic: { name: 'Epic', col: '#b866ff', bag: '#9040e0' },
  legendary: { name: 'Legendary', col: '#ff5a5a', bag: '#d03a3a' },
  mythic: { name: 'Mythic', col: '#ffb020', bag: '#ffc020' },
};
const SLOT_RARITY = ['common', 'uncommon', 'rare', 'epic', 'legendary'];
const RARITY_ORDER = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic'];
const SLOT_WEIGHT = [40, 30, 18, 9, 3];   // chance (%) of 0..4 slots with no luck
// roll a slot count; luck (0 = normal drop, ~1 = boss) makes more slots likelier
function rollSlotCount(rng = Math.random, luck = 0) {
  const w = SLOT_WEIGHT.map((x, n) => x * Math.pow(1 + luck * 0.6, n)), tot = w.reduce((a, b) => a + b, 0);
  let r = rng() * tot;
  for (let n = 0; n < 4; n++) { if ((r -= w[n]) < 0) return n; }
  return 4;
}
const slotChance = (n, luck = 0) => { const w = SLOT_WEIGHT.map((x, k) => x * Math.pow(1 + luck * 0.6, k)); return w[n] / w.reduce((a, b) => a + b, 0); };
const isUT = it => !!(it && it.uniq && UNIQUES[it.uniq]);
// the look of an item: its UT look if it's a Mythic, otherwise its slot rarity
const itemLook = it => isUT(it) ? 'mythic' : (it && RARITY[it.rarity] ? it.rarity : 'common');

const WEAPON_BASE = {
  bow: { shots: 1, spread: 0.1, speed: 430, range: 300, dmg: [20, 34], rate: 1, look: 'arrow', color: '#f0e0b0', snd: 'bow' },
  staff: { shots: 2, spread: 0, speed: 380, range: 270, dmg: [17, 30], rate: 1, wave: 1, look: 'bolt', color: '#c49cff', snd: 'staff' },
  blade: { shots: 1, spread: 0, speed: 330, range: 105, dmg: [42, 62], rate: 1, pierce: true, look: 'slash', color: '#ffffff', snd: 'blade', r: 13 },
  wand: { shots: 1, spread: 0, speed: 460, range: 290, dmg: [22, 40], rate: 1, look: 'spark', color: '#ffe680', snd: 'wand' },
  dagger: { shots: 1, spread: 0, speed: 420, range: 185, dmg: [15, 26], rate: 1.4, look: 'dagger', color: '#d8e2f0', snd: 'dagger' },
  katana: { shots: 1, spread: 0, speed: 380, range: 150, dmg: [30, 46], rate: 1.15, look: 'katana', color: '#e8f0ff', snd: 'blade', r: 9 },
};

// Mythic (UT) items. Each has a fixed power tier, comes from one place, and has a special effect no tiered item has.
// fx (weapons): bounce = ricochets off walls, explode = splash on hit, chain = jumps to more enemies, home = curves toward enemies,
//   boomer = flies back to you, split = bursts into shards on hit, leech = heals you for part of the damage, crit = chance for big hits,
//   poison = damage over time, stun = chance to stun normal enemies
// fx (armor / rings): regen, mpRegen, dodge, block (seconds between blocked hits), nova (bullet ring when hit), lastStand, killHeal, critAdd, costMul
// a (abilities): extra ability effects, see Player.useAbility
const UNIQUES = {
  // ---------- Lesser (tier 3-4) ----------
  tidecaller: { type: 'bow', tier: 3, name: 'Tidecaller Bow', w: { color: '#7ad8ff' }, fx: { bounce: 2 }, bonus: { dex: 2 }, note: 'Arrows ricochet off walls twice' },
  gullfeather: { type: 'dagger', tier: 3, name: 'Gullfeather Knives', w: { pierce: true, color: '#f0f4ff' }, fx: { boomer: true }, bonus: { spd: 3 }, note: 'Knives fly back to you, hitting again' },
  saltcutter: { type: 'blade', tier: 3, name: 'Saltcutter', w: { color: '#bfe8ff' }, fx: { leech: 0.05 }, bonus: { vit: 3 }, note: 'Heals you for 5% of damage dealt' },
  coralband: { type: 'ring', tier: 3, name: 'Coral Band', fx: { killHeal: 6 }, bonus: { hp: 30, vit: 2 }, note: 'Heal 6 HP on every kill' },
  sparkwillow: { type: 'wand', tier: 4, name: 'Sparkwillow Wand', w: { color: '#d8ff7a' }, fx: { chain: 1 }, bonus: { wis: 3 }, note: 'Sparks jump to a second enemy' },
  reedwind: { type: 'katana', tier: 4, name: 'Reedwind Katana', w: { color: '#a8e88a' }, fx: { bounce: 1, stun: [0.12, 0.5] }, bonus: { spd: 3 }, note: 'Crescents ricochet and can stun' },
  emberroot: { type: 'staff', tier: 4, name: 'Emberroot Staff', w: { color: '#ffb04a' }, fx: { explode: [36, 0.45] }, bonus: { atk: 3 }, note: 'Bolts burst on impact' },
  heartmend: { type: 'relic', tier: 4, name: 'Heartmend Chalice', a: { healMul: 1.4, mpGain: 40 }, bonus: { vit: 4 }, note: 'Bigger heal that also restores 40 MP' },
  snarecoil: { type: 'trap', tier: 4, name: 'Snarecoil', a: { traps: 3, radiusMul: 0.85 }, bonus: { dex: 3 }, note: 'Lays three traps in a triangle' },
  reefhide: { type: 'leather', tier: 4, name: 'Reefhide Vest', fx: { regen: 3 }, bonus: { vit: 3 }, note: 'Regenerate 3 HP every second' },
  // ---------- Greater (tier 5-7) ----------
  galequiver: { type: 'quiver', tier: 5, name: 'Gale Quiver', a: { count: 3, home: 3 }, bonus: { dex: 4 }, note: 'Three homing volleys' },
  dawnseal: { type: 'seal', tier: 5, name: 'Seal of Dawn', a: { healMul: 1.3, mightMul: 1.3, clear: 150 }, bonus: { vit: 4, hp: 30 }, note: 'Also erases enemy bullets around you' },
  mossweave: { type: 'robe', tier: 5, name: 'Mossweave Robe', fx: { mpRegen: 4 }, bonus: { wis: 4, mp: 30 }, note: 'Regenerate 4 MP every second' },
  thornweaver: { type: 'bow', tier: 6, name: 'Thornweaver', w: { shots: 3, spread: 0.16, pierce: true, color: '#8aff6a' }, fx: { poison: 0.6 }, bonus: { dex: 4 }, note: 'Three piercing thorns that poison' },
  dawnspark: { type: 'wand', tier: 6, name: 'Dawnspark', w: { shots: 2, spread: 0.1, pierce: true, color: '#fff6c0' }, fx: { stun: [0.2, 0.8] }, bonus: { wis: 5 }, note: 'Piercing twin sparks that often stun' },
  nightmantle: { type: 'cloak', tier: 6, name: 'Nightmantle', a: { durMul: 1.4, veilSpd: 1.45 }, bonus: { spd: 5 }, note: 'Longer veil, and you move 45% faster while veiled' },
  whisperfang: { type: 'dagger', tier: 6, name: 'Whisperfang', w: { shots: 3, spread: 0.2, color: '#c0a0ff' }, fx: { poison: 0.5, crit: [0.15, 2.5] }, bonus: { spd: 4 }, note: 'Fan of poisoned daggers, 15% crits' },
  galestar: { type: 'star', tier: 6, name: 'Galestar', a: { countAdd: 3, home: 3.5 }, bonus: { spd: 4 }, note: 'Extra stars that seek enemies' },
  emberloop: { type: 'ring', tier: 6, name: 'Emberloop', fx: { critAdd: 0.12 }, bonus: { atk: 4, dex: 3 }, note: '+12% critical hit chance (3x damage)' },
  emberplate: { type: 'heavy', tier: 6, name: 'Emberplate', fx: { lastStand: [0.35, 25] }, bonus: { hp: 40, vit: 3 }, note: '+25 DEF while below 35% HP' },
  oathbreaker: { type: 'blade', tier: 7, name: 'Oathbreaker', w: { shots: 2, spread: 0.35, color: '#ff5a7a' }, fx: { crit: [0.25, 2.5], leech: 0.04 }, bonus: { def: 4 }, note: 'Twin arcs, 25% crits, small life steal' },
  cindercall: { type: 'staff', tier: 7, name: 'Cindercall', w: { shots: 3, color: '#ff8a3a' }, fx: { explode: [44, 0.5] }, bonus: { atk: 4 }, note: 'Triple embers that explode' },
  stormglass: { type: 'orb', tier: 7, name: 'Stormglass Orb', a: { radiusMul: 1.35, echo: true }, bonus: { wis: 5 }, note: 'Bigger blast that strikes a second time' },
  moonedge: { type: 'katana', tier: 7, name: 'Moonedge', w: { shots: 2, spread: 0.25, pierce: true, color: '#c0d8ff' }, fx: { crit: [0.3, 2.2] }, bonus: { dex: 5 }, note: 'Twin piercing crescents, 30% crits' },
  // ---------- Ancient (tier 8-10) ----------
  plaguebrew: { type: 'flask', tier: 8, name: 'Plaguebrew', a: { dotMul: 1.4, durMul: 2, stunTick: 0.25 }, bonus: { wis: 6 }, note: 'Poison cloud lasts twice as long and keeps enemies dazed' },
  bulwark: { type: 'shield', tier: 8, name: 'Bulwark of Ages', a: { countAdd: 8, stunMul: 1.5, healHit: 8 }, bonus: { def: 6, hp: 40 }, note: 'Dense ring that heals 8 HP per enemy hit' },
  skypiercer: { type: 'bow', tier: 9, name: 'Skypiercer', w: { shots: 3, spread: 0.12, pierce: true, color: '#fff0a0' }, fx: { home: 4, crit: [0.2, 2.5] }, bonus: { dex: 6 }, note: 'Seeking arrows with 20% crits' },
  rimefang: { type: 'wand', tier: 9, name: 'Rimefang Wand', w: { shots: 2, spread: 0.12, color: '#bff0ff' }, fx: { split: 4, stun: [0.15, 0.6] }, bonus: { wis: 6 }, note: 'Sparks shatter into 4 shards on hit' },
  abyssfang: { type: 'dagger', tier: 9, name: 'Abyssfang', w: { shots: 3, spread: 0.18, color: '#3ae0c0' }, fx: { home: 3, leech: 0.06 }, bonus: { spd: 6, dex: 4 }, note: 'Seeking daggers that steal life' },
  gravecaller: { type: 'skull', tier: 9, name: 'Gravecaller Skull', a: { radiusMul: 1.3, drainMul: 1.4, bolts: 6 }, bonus: { wis: 6 }, note: 'Releases 6 seeking spirits from the blast' },
  furycrown: { type: 'helm', tier: 9, name: 'Crown of Fury', a: { durMul: 1.5, rageLeech: 0.08 }, bonus: { atk: 5, def: 6 }, note: 'Longer Rage that steals 8% life' },
  wraithhide: { type: 'leather', tier: 9, name: 'Wraithhide', fx: { dodge: 0.15 }, bonus: { dex: 6, spd: 6 }, note: '15% chance to dodge any hit' },
  voidband: { type: 'ring', tier: 9, name: 'Ring of the Void', fx: { costMul: 0.7, mpRegen: 2 }, bonus: { mp: 60, wis: 5 }, note: 'Abilities cost 30% less mana' },
  voidscepter: { type: 'staff', tier: 10, name: 'Scepter of the Hollow', w: { shots: 2, color: '#b07aff' }, fx: { chain: 3 }, bonus: { atk: 6, wis: 4 }, note: 'Bolts chain through 3 more enemies' },
  dawnforged: { type: 'blade', tier: 10, name: 'Dawnforged Greatblade', w: { shots: 3, spread: 0.3, color: '#ffe36a' }, fx: { explode: [50, 0.5], leech: 0.05 }, bonus: { atk: 6, def: 5 }, note: 'Holy arcs that explode and steal life' },
  aegis: { type: 'heavy', tier: 10, name: 'Aegis of the Fallen', fx: { block: 5 }, bonus: { hp: 80, vit: 6 }, note: 'Fully blocks one hit every 5 seconds' },
  eclipseedge: { type: 'katana', tier: 10, name: 'Eclipse Edge', w: { shots: 2, spread: 0.3, pierce: true, color: '#ff8af0' }, fx: { split: 3, leech: 0.05, crit: [0.15, 2.5] }, bonus: { dex: 6, atk: 4 }, note: 'Crescents shatter, steal life and crit' },
  starweave: { type: 'robe', tier: 10, name: 'Starweave Robe', fx: { nova: 3, mpRegen: 3 }, bonus: { mp: 80, wis: 8, atk: 4 }, note: 'When hit, unleash a ring of stars (every 3s)' },
  sovereign: { type: 'ring', tier: 10, name: 'Sovereign Band', fx: { regen: 4, mpRegen: 2 }, bonus: { hp: 60, mp: 60, atk: 5, def: 5, spd: 5, dex: 5, vit: 5, wis: 5 }, note: 'Every stat, plus HP and MP regeneration' },
};
const UT_GRADE = t => t <= 4 ? 'Lesser' : t <= 7 ? 'Greater' : 'Ancient';
// where each Mythic comes from: bosses (by key) and monster groups (zone index or dungeon key)
const UT_SOURCES = {
  bosses: { tidecrab: ['tidecaller', 'gullfeather'], bramble: ['emberroot', 'heartmend', 'snarecoil', 'reefhide'], witch: ['thornweaver', 'galequiver'],
    warden: ['oathbreaker', 'dawnseal'], cgolem: ['cindercall', 'stormglass'], reaver: ['moonedge', 'galestar'], tyrant: ['bulwark', 'plaguebrew'],
    wyrm: ['skypiercer'], seraph: ['furycrown', 'gravecaller'], hollow: ['voidscepter'], rime: ['rimefang', 'wraithhide'], maw: ['abyssfang'],
    champ: ['dawnforged', 'aegis'], eclipse: ['eclipseedge', 'starweave', 'sovereign'] },
  zones: [['saltcutter', 'coralband'], ['sparkwillow', 'reedwind'], ['dawnspark', 'nightmantle'], ['whisperfang', 'emberloop', 'emberplate'], []],
  dungeons: { crypt: ['mossweave'], throne: ['voidband'] },
};
// chance a boss drops one of its Mythics
function bossUtChance(key) { return { hollow: 0.3, eclipse: 0.4 }[key] || (BOSSES[key].tier >= 10 ? 0.15 : 0.12); }
const MONSTER_UT_CHANCE = 0.002, DUNGEON_MONSTER_UT_CHANCE = 0.004;
function utSources(k) {
  const out = [];
  for (const [b, l] of Object.entries(UT_SOURCES.bosses)) if (l.includes(k)) out.push(BOSSES[b].name);
  UT_SOURCES.zones.forEach((l, i) => { if (l.includes(k)) out.push(`Monsters in ${ZONES[i].name}`); });
  for (const [d, l] of Object.entries(UT_SOURCES.dungeons)) if (l.includes(k)) out.push(`Monsters in ${DUNGEONS[d].name}`);
  return out;
}
// pick one Mythic from a list, favoring ones your class can use
function rollUT(list) {
  if (!list || !list.length) return null;
  const cls = G.player ? G.player.char.cls : null;
  const mine = cls ? list.filter(k => canEquip(cls, { kind: KIND[UNIQUES[k].type], type: UNIQUES[k].type })) : [];
  const k = mine.length && Math.random() < 0.65 ? pick(mine) : pick(list);
  return makeItem(UNIQUES[k].type, UNIQUES[k].tier, 'mythic', Math.random, k);
}
function utFx(it) { return it && it.uniq && UNIQUES[it.uniq] ? UNIQUES[it.uniq].fx || {} : {}; }

function rollBonus(rng, n, size) {
  const b = {};
  for (let i = 0; i < n; i++) {
    const s = STATS[Math.floor(rng() * STATS.length)];
    const v = s === 'hp' || s === 'mp' ? Math.round(size * 6 * (0.6 + rng() * 0.8)) : Math.max(1, Math.round(size * (0.6 + rng() * 0.8)));
    b[s] = (b[s] || 0) + v;
  }
  return b;
}
function addBonus(a, b) { for (const k in b) a[k] = (a[k] || 0) + b[k]; return a; }

function makeItem(type, tier, kindOrLuck, rng = Math.random, uniqKey, ringStat) {
  const luck = typeof kindOrLuck === 'number' ? kindOrLuck : 0;
  let rarity = kindOrLuck === 'mythic' ? 'mythic' : 'common';
  tier = clamp(tier | 0, 0, 10);
  if (type === 'essence') return makeEssence(STATS[Math.floor(rng() * STATS.length)]);
  if (type === 'potion') return { id: uid(), type: 'potion', kind: 'potion', pot: rng() < 0.6 ? 'hp' : 'mp', tier: 0, rarity: 'common', name: 'Potion' };
  const it = { id: uid(), type, kind: KIND[type], tier, rarity, bonus: {} };
  let u = null;
  if (rarity === 'mythic') {
    const keys = Object.keys(UNIQUES).filter(k => UNIQUES[k].type === type);
    uniqKey = uniqKey || keys[Math.floor(rng() * keys.length)];
    u = UNIQUES[uniqKey];
    if (!u) { rarity = it.rarity = 'common'; }
    else { it.uniq = uniqKey; it.tier = tier = u.tier != null ? u.tier : tier; }
  }
  it.name = u ? u.name : `${TIER_ADJ[tier]} ${TYPE_NOUN[type]}`;
  const pow = u ? 1.15 : 1;
  if (it.kind === 'weapon') {
    const b = WEAPON_BASE[type], m = (1 + tier * 0.22) * pow;
    const w = { shots: b.shots, spread: b.spread, speed: b.speed, range: b.range * (1 + tier * 0.015), rate: b.rate * (1 + tier * 0.02), look: b.look, color: b.color, snd: b.snd, wave: b.wave || 0, pierce: !!b.pierce, r: b.r || 4 };
    if (type === 'bow') w.shots = 1 + (tier >= 4 ? 1 : 0) + (tier >= 8 ? 1 : 0);
    if (type === 'wand' && tier >= 6) w.pierce = true;
    if (type === 'dagger' && tier >= 7) w.shots = 2, w.spread = 0.12;
    if (type === 'katana' && tier >= 6) w.pierce = true;
    w.dmg = [Math.round(b.dmg[0] * m), Math.round(b.dmg[1] * m)];
    if (u) Object.assign(w, u.w, { dmg: w.dmg });
    it.w = w;
  } else if (it.kind === 'ability') {
    const a = { mp: 30 + tier * 4, tier };
    if (u) Object.assign(a, u.a);
    it.a = a;
  } else if (it.kind === 'armor') {
    const def = { leather: 4 + tier * 2.2, robe: 2 + tier * 1.6, heavy: 7 + tier * 2.8 }[type];
    it.bonus.def = Math.round(def * pow);
    if (type === 'leather') it.bonus.dex = 1 + Math.round(tier * 0.5);
    if (type === 'robe') it.bonus.mp = 10 + tier * 8;
    if (type === 'heavy') it.bonus.hp = 10 + tier * 9;
  } else if (it.kind === 'ring') {
    const s = ringStat || STATS[Math.floor(rng() * STATS.length)];
    it.rs = s;
    it.bonus[s] = s === 'hp' || s === 'mp' ? 15 + tier * 12 : 1 + Math.round(tier * 0.8);
    it.name = `${TIER_ADJ[tier]} Ring of ${STAT_NAMES[s]}`;
  }
  if (u) { it.bonus = addBonus(Object.assign({}, it.bonus), u.bonus); it.note = u.note; }
  it.slots = Array(rollSlotCount(rng, luck)).fill(null);
  it.rarity = SLOT_RARITY[it.slots.length]; it.v = 3;
  return it;
}
const ESS_NAMES = { hp: 'Life', mp: 'Mana', atk: 'Might', def: 'Guarding', spd: 'Swiftness', dex: 'Precision', vit: 'Vigor', wis: 'Insight' };
const STAT_COL = { hp: '#ff4d6d', mp: '#4d8dff', atk: '#c050ff', def: '#9aa0b0', spd: '#40d090', dex: '#ff9a3a', vit: '#ff6060', wis: '#50c8ff' };
function makeEssence(stat) { return { id: uid(), type: 'essence', kind: 'essence', stat, tier: 0, rarity: 'rare', name: `Essence of ${ESS_NAMES[stat]}` }; }

// what can a class equip
function canEquip(cls, it) {
  const c = CLASSES[cls];
  if (!it) return false;
  if (it.kind === 'weapon') return it.type === c.weapon;
  if (it.kind === 'ability') return it.type === c.ability;
  if (it.kind === 'armor') return it.type === c.armor;
  if (it.kind === 'ring') return true;
  return false;
}
// gold you get for selling an item
function sellValue(it) {
  if (!it) return 0;
  if (it.kind === 'potion') return 10;
  if (it.kind === 'essence') return 150;
  if (it.kind === 'key') return Math.round((KEY_PRICE[it.dkey] || 500) * 0.4);
  const r = (isUT(it) ? 15 : 1) * (1 + (enchantable(it) ? it.slots.length : 0) * 0.75);
  return Math.round(5 * Math.pow(it.tier + 1, 1.6) * r);
}
function itemValue(it) { return it ? it.tier + (enchantable(it) ? it.slots.length : 0) + (isUT(it) ? 6 : 0) : -1; }

// loot: biased towards the player's class so most drops are usable
function rollLoot(tier, opts = {}) {
  const items = [];
  const cls = G.player ? G.player.char.cls : 'ranger';
  const c = CLASSES[cls];
  const n = opts.count || 1;
  for (let i = 0; i < n; i++) {
    // better sources (bosses, events) roll more enchant slots
    const luck = opts.luck != null ? opts.luck : clamp(((opts.epic || 0.04) - 0.04) * 4 + ((opts.rare || 0.16) - 0.16), 0, 1.5);
    let type;
    if (Math.random() < 0.6) type = pick([c.weapon, c.ability, c.armor, 'ring']);
    else type = pick(Object.keys(TYPE_NOUN));
    const t = clamp(tier + irnd(-1, 1), 0, 10);
    items.push(makeItem(type, t, luck));
  }
  return items;
}

// ================= Enemies =================
// attacks: aim (n bullets in an arc toward the player), ring, spiral, burst (rapid aimed shots), summon
const ENEMIES = {
  // zone 0 - shore
  crabling: { name: 'Crabling', look: 'crab', color: '#e8735a', hp: 45, def: 0, spd: 42, r: 11, xp: 6, ai: 'chase', contact: 10, attacks: [{ t: 'aim', n: 1, spd: 150, dmg: 9, cd: 1.5, c: '#ffb09a' }] },
  sprite: { name: 'Sand Sprite', look: 'wisp', color: '#ffd86a', hp: 32, def: 0, spd: 60, r: 9, xp: 6, ai: 'wander', attacks: [{ t: 'aim', n: 3, spread: 0.6, spd: 130, dmg: 8, cd: 1.9, c: '#ffe9a0' }] },
  gull: { name: 'Reef Gull', look: 'bird', color: '#e6eef4', hp: 38, def: 0, spd: 90, r: 10, xp: 7, ai: 'orbit', orbit: 110, attacks: [{ t: 'aim', n: 1, spd: 180, dmg: 10, cd: 1.3, c: '#ffffff' }] },
  // zone 1 - meadows
  boar: { name: 'Thornboar', look: 'beast', color: '#8a5a3c', hp: 130, def: 2, spd: 70, r: 13, xp: 20, ai: 'charge', contact: 20, attacks: [{ t: 'aim', n: 2, spread: 0.3, spd: 165, dmg: 16, cd: 1.7, c: '#e0c080' }] },
  goblin: { name: 'Goblin Skirmisher', look: 'humanoid', color: '#6fbf4a', hp: 95, def: 1, spd: 66, r: 11, xp: 18, ai: 'kite', keep: 170, attacks: [{ t: 'aim', n: 1, spd: 230, dmg: 18, cd: 1.1, c: '#c8ff6a', shape: 'shard' }] },
  shroom: { name: 'Puffcap', look: 'plant', color: '#d0504a', hp: 150, def: 2, spd: 0, r: 13, xp: 20, ai: 'still', attacks: [{ t: 'ring', n: 8, spd: 110, dmg: 15, cd: 2.2, c: '#ff9a9a' }] },
  // zone 2 - duskwood
  wolf: { name: 'Dusk Wolf', look: 'beast', color: '#5a5a74', hp: 220, def: 4, spd: 112, r: 13, xp: 45, ai: 'chase', contact: 26, attacks: [{ t: 'aim', n: 3, spread: 0.5, spd: 200, dmg: 22, cd: 1.6, c: '#c0c0ff' }] },
  wisp: { name: 'Hex Wisp', look: 'wisp', color: '#a070ff', hp: 170, def: 2, spd: 80, r: 10, xp: 42, ai: 'orbit', orbit: 140, attacks: [{ t: 'spiral', n: 2, spd: 125, dmg: 20, cd: 0.28, turn: 0.38, c: '#d0a0ff' }] },
  treant: { name: 'Gnarlroot', look: 'golem', color: '#4a6a3a', hp: 520, def: 8, spd: 26, r: 18, xp: 70, ai: 'chase', attacks: [{ t: 'aim', n: 5, spread: 0.9, spd: 140, dmg: 28, cd: 2.0, r: 7, c: '#9adf6a' }] },
  // zone 3 - ashen barrens
  imp: { name: 'Cinder Imp', look: 'imp', color: '#ff6a3a', hp: 280, def: 6, spd: 108, r: 11, xp: 80, ai: 'kite', keep: 150, attacks: [{ t: 'burst', n: 3, spd: 240, dmg: 32, cd: 1.7, gap: 0.12, c: '#ffb04a', shape: 'shard' }] },
  golem: { name: 'Ash Golem', look: 'golem', color: '#7a6a66', hp: 950, def: 14, spd: 30, r: 19, xp: 140, ai: 'chase', attacks: [{ t: 'ring', n: 12, spd: 120, dmg: 38, cd: 2.4, r: 7, c: '#d0c0b0' }] },
  scorp: { name: 'Glass Scorpion', look: 'crab', color: '#5ad0e0', hp: 400, def: 10, spd: 88, r: 13, xp: 100, ai: 'chase', contact: 35, attacks: [{ t: 'aim', n: 1, spd: 310, dmg: 44, cd: 0.95, c: '#b0ffff', shape: 'shard' }] },
  // zone 4 - emberheart
  flame: { name: 'Flame Wraith', look: 'wisp', color: '#ff9a2a', hp: 720, def: 15, spd: 88, r: 12, xp: 200, ai: 'orbit', orbit: 150, attacks: [{ t: 'spiral', n: 3, spd: 150, dmg: 44, cd: 0.2, turn: 0.32, c: '#ffd06a' }] },
  voidknight: { name: 'Void Knight', look: 'knight', color: '#5a3a9a', hp: 1500, def: 25, spd: 68, r: 15, xp: 320, ai: 'charge', contact: 60, attacks: [{ t: 'ring', n: 10, spd: 140, dmg: 52, cd: 2.0, c: '#b08aff' }, { t: 'aim', n: 3, spread: 0.4, spd: 230, dmg: 50, cd: 1.3, c: '#e0c0ff', shape: 'shard' }] },
  whelp: { name: 'Magma Whelp', look: 'drake', color: '#d04020', hp: 1100, def: 18, spd: 98, r: 15, xp: 260, ai: 'orbit', orbit: 160, attacks: [{ t: 'aim', n: 5, spread: 0.8, spd: 200, dmg: 48, cd: 1.5, c: '#ff7a3a' }] },
  // dungeon
  skeleton: { name: 'Crypt Archer', look: 'skeleton', color: '#e8e0d0', hp: 320, def: 6, spd: 60, r: 11, xp: 70, ai: 'kite', keep: 180, attacks: [{ t: 'aim', n: 1, spd: 240, dmg: 30, cd: 1.1, c: '#f0f0e0', shape: 'shard' }] },
  ghost: { name: 'Mournful Shade', look: 'ghost', color: '#a8d0d8', hp: 260, def: 4, spd: 90, r: 11, xp: 65, ai: 'orbit', orbit: 120, attacks: [{ t: 'aim', n: 3, spread: 0.6, spd: 170, dmg: 26, cd: 1.5, c: '#c0f0ff' }] },
  // endgame
  frostwraith: { name: 'Frost Wraith', look: 'wisp', color: '#8ad8ff', hp: 900, def: 18, spd: 95, r: 12, xp: 240, ai: 'orbit', orbit: 150, attacks: [{ t: 'spiral', n: 3, spd: 150, dmg: 50, cd: 0.2, turn: 0.3, c: '#d0f4ff' }] },
  icegolem: { name: 'Glacier Golem', look: 'golem', color: '#a0c8e8', hp: 2000, def: 30, spd: 32, r: 19, xp: 380, ai: 'chase', attacks: [{ t: 'ring', n: 14, spd: 130, dmg: 60, cd: 2.2, r: 7, c: '#e0f4ff' }, { t: 'aim', n: 3, spread: 0.4, spd: 240, dmg: 55, cd: 1.4, c: '#b0e8ff', shape: 'shard' }] },
  rimearcher: { name: 'Rime Archer', look: 'skeleton', color: '#d0f0ff', hp: 800, def: 16, spd: 64, r: 11, xp: 220, ai: 'kite', keep: 200, attacks: [{ t: 'burst', n: 3, spd: 300, dmg: 52, cd: 1.5, gap: 0.1, c: '#e8faff', shape: 'shard' }] },
  deepcrab: { name: 'Abyss Crab', look: 'crab', color: '#2a8a8a', hp: 1400, def: 28, spd: 70, r: 15, xp: 320, ai: 'chase', contact: 70, attacks: [{ t: 'aim', n: 5, spread: 0.8, spd: 200, dmg: 56, cd: 1.6, c: '#7affe0' }] },
  eel: { name: 'Gloom Eel', look: 'drake', color: '#3ac0b0', hp: 1100, def: 20, spd: 115, r: 14, xp: 300, ai: 'orbit', orbit: 170, attacks: [{ t: 'aim', n: 3, spread: 0.3, spd: 280, dmg: 54, cd: 1.0, c: '#a0fff0', shape: 'shard' }] },
  drowned: { name: 'Drowned Soul', look: 'ghost', color: '#6ab0a0', hp: 950, def: 16, spd: 90, r: 12, xp: 260, ai: 'orbit', orbit: 130, attacks: [{ t: 'ring', n: 10, spd: 120, dmg: 50, cd: 1.8, c: '#b0ffe8' }] },
  champion: { name: 'Pit Champion', look: 'knight', color: '#c0a060', hp: 1800, def: 30, spd: 80, r: 15, xp: 400, ai: 'charge', contact: 70, attacks: [{ t: 'aim', n: 5, spread: 0.6, spd: 240, dmg: 58, cd: 1.3, c: '#ffe0a0', shape: 'shard' }] },
  bonemage: { name: 'Bone Conjurer', look: 'humanoid', color: '#8a5ac0', hp: 420, def: 6, spd: 40, r: 12, xp: 90, ai: 'kite', keep: 220, attacks: [{ t: 'ring', n: 10, spd: 110, dmg: 30, cd: 2.1, c: '#c08aff' }] },
};

// ================= Bosses =================
const BOSSES = {
  tidecrab: { name: 'Tidecrab Matriarch', look: 'crab', color: '#ff6a4a', scale: 2.3, hp: 1400, def: 2, spd: 34, r: 26, xp: 160, tier: 2, ai: 'chase',
    phases: [[{ t: 'ring', n: 14, spd: 105, dmg: 14, cd: 2.2 }, { t: 'aim', n: 3, spread: 0.5, spd: 165, dmg: 13, cd: 1.2 }],
      [{ t: 'ring', n: 18, spd: 125, dmg: 15, cd: 1.6 }, { t: 'spiral', n: 2, spd: 135, dmg: 13, cd: 0.17, turn: 0.42 }]], color2: '#ffc0a0' },
  bramble: { name: 'Bramble Colossus', look: 'golem', color: '#5f8a3a', scale: 2.2, hp: 4200, def: 6, spd: 30, r: 30, xp: 450, tier: 4, ai: 'chase', portals: [['crypt', 0.35]],
    phases: [[{ t: 'ring', n: 16, spd: 115, dmg: 24, cd: 2.2 }, { t: 'aim', n: 5, spread: 0.8, spd: 160, dmg: 22, cd: 1.4 }],
      [{ t: 'ring', n: 22, spd: 130, dmg: 24, cd: 1.6 }, { t: 'summon', what: 'boar', n: 2, cd: 7, max: 4 }, { t: 'aim', n: 7, spread: 1, spd: 170, dmg: 22, cd: 1.6 }]], color2: '#b0e070' },
  witch: { barrier: '#b070ff', name: 'The Hexwood Witch', look: 'witch', color: '#8a4fd0', scale: 1.8, hp: 8000, def: 10, spd: 62, r: 20, xp: 950, tier: 6, ai: 'orbit', orbit: 170, portals: [['crypt', 0.7]],
    phases: [[{ t: 'spiral', n: 4, spd: 125, dmg: 34, cd: 0.14, turn: 0.22 }, { t: 'aim', n: 3, spread: 0.3, spd: 260, dmg: 38, cd: 1.1, shape: 'shard' }],
      [{ t: 'ring', n: 24, spd: 120, dmg: 34, cd: 1.5 }, { t: 'spiral', n: 3, spd: 140, dmg: 34, cd: 0.12, turn: -0.3 }, { t: 'summon', what: 'wisp', n: 2, cd: 8, max: 4 }]], color2: '#e0b0ff' },
  cgolem: { name: 'Cinder Colossus', look: 'golem', color: '#c0603a', scale: 2.5, hp: 14000, def: 20, spd: 34, r: 34, xp: 1700, tier: 8, ai: 'chase', portals: [['forge', 0.6], ['crucible', 0.3]],
    phases: [[{ t: 'ring', n: 20, spd: 130, dmg: 48, cd: 1.8, r: 7 }, { t: 'burst', n: 5, spd: 260, dmg: 45, cd: 2, gap: 0.1, shape: 'shard' }],
      [{ t: 'ring', n: 28, spd: 140, dmg: 48, cd: 1.3, r: 7 }, { t: 'spiral', n: 4, spd: 150, dmg: 44, cd: 0.13, turn: 0.25 }, { t: 'summon', what: 'imp', n: 2, cd: 8, max: 4 }]], color2: '#ffb070' },
  wyrm: { name: 'Magma Wyrm', look: 'drake', color: '#e04a1a', scale: 2.4, hp: 24000, def: 26, spd: 70, r: 30, xp: 3200, tier: 9, ai: 'orbit', orbit: 200, portals: [['throne', 0.55], ['depths', 0.35]],
    phases: [[{ t: 'aim', n: 9, spread: 1.4, spd: 210, dmg: 58, cd: 1.4 }, { t: 'spiral', n: 3, spd: 150, dmg: 52, cd: 0.14, turn: 0.28 }],
      [{ t: 'ring', n: 30, spd: 150, dmg: 58, cd: 1.3 }, { t: 'burst', n: 6, spd: 300, dmg: 55, cd: 1.6, gap: 0.08, shape: 'shard' }, { t: 'summon', what: 'whelp', n: 1, cd: 9, max: 3 }]], color2: '#ffd060' },
  warden: { name: 'The Grave Warden', look: 'knight', color: '#d8d0c0', scale: 2.2, hp: 10000, def: 15, spd: 45, r: 26, xp: 1400, tier: 7, ai: 'chase', essences: 2,
    phases: [[{ t: 'ring', n: 18, spd: 120, dmg: 40, cd: 1.8 }, { t: 'aim', n: 5, spread: 0.6, spd: 220, dmg: 38, cd: 1.2, shape: 'shard' }],
      [{ t: 'spiral', n: 4, spd: 135, dmg: 38, cd: 0.12, turn: 0.27 }, { t: 'summon', what: 'skeleton', n: 3, cd: 8, max: 6 }, { t: 'ring', n: 24, spd: 120, dmg: 40, cd: 2 }]], color2: '#a0ff9a' },
  tyrant: { name: 'The Forge Tyrant', look: 'golem', color: '#ff8a3a', scale: 2.6, hp: 20000, def: 26, spd: 40, r: 34, xp: 2600, tier: 9, ai: 'chase', essences: 3,
    phases: [[{ t: 'ring', n: 24, spd: 135, dmg: 55, cd: 1.6, r: 7 }, { t: 'burst', n: 5, spd: 280, dmg: 52, cd: 1.6, gap: 0.09, shape: 'shard' }],
      [{ t: 'spiral', n: 5, spd: 150, dmg: 52, cd: 0.12, turn: 0.21 }, { t: 'ring', n: 30, spd: 120, dmg: 55, cd: 1.8, r: 7 }, { t: 'summon', what: 'golem', n: 1, cd: 10, max: 2 }]], color2: '#ffe08a' },
  hollow: { name: 'The Hollow King', look: 'king', color: '#7a3aff', scale: 2.4, hp: 42000, def: 34, spd: 60, r: 28, xp: 6000, tier: 10, ai: 'orbit', orbit: 180, essences: 5, mythic: 0.35, portals: [['eclipse', 0.6]],
    phases: [[{ t: 'spiral', n: 5, spd: 140, dmg: 65, cd: 0.13, turn: 0.2 }, { t: 'aim', n: 7, spread: 0.9, spd: 250, dmg: 62, cd: 1.3, shape: 'shard' }],
      [{ t: 'ring', n: 32, spd: 150, dmg: 66, cd: 1.2 }, { t: 'spiral', n: 4, spd: 160, dmg: 62, cd: 0.1, turn: -0.26 }, { t: 'summon', what: 'voidknight', n: 1, cd: 9, max: 3 }],
      [{ t: 'ring', n: 36, spd: 170, dmg: 70, cd: 1 }, { t: 'burst', n: 8, spd: 320, dmg: 64, cd: 1.4, gap: 0.06, shape: 'shard' }, { t: 'spiral', n: 6, spd: 130, dmg: 60, cd: 0.16, turn: 0.18 }]], color2: '#ff60e0' },
};

Object.assign(BOSSES, {
  reaver: { barrier: '#e0b050', name: 'Dune Reaver', look: 'crab', color: '#d0a050', scale: 2.4, hp: 16000, def: 22, spd: 60, r: 30, xp: 1900, tier: 8, ai: 'chase', contact: 70, portals: [['forge', 0.5], ['crucible', 0.35]],
    phases: [[{ t: 'ring', n: 20, spd: 135, dmg: 48, cd: 1.7 }, { t: 'aim', n: 5, spread: 0.7, spd: 240, dmg: 46, cd: 1.2, shape: 'shard' }],
      [{ t: 'spiral', n: 4, spd: 150, dmg: 46, cd: 0.12, turn: 0.3 }, { t: 'burst', n: 6, spd: 300, dmg: 48, cd: 1.5, gap: 0.08, shape: 'shard' }, { t: 'summon', what: 'scorp', n: 2, cd: 8, max: 4 }]], color2: '#ffe0a0' },
  seraph: { barrier: '#ff7a2a', name: 'Pyre Seraph', look: 'witch', color: '#ff7a2a', scale: 2.2, hp: 26000, def: 26, spd: 75, r: 24, xp: 3400, tier: 9, ai: 'orbit', orbit: 190, portals: [['frost', 0.45], ['depths', 0.35]],
    phases: [[{ t: 'spiral', n: 5, spd: 140, dmg: 55, cd: 0.13, turn: 0.22 }, { t: 'aim', n: 3, spread: 0.3, spd: 300, dmg: 58, cd: 1, shape: 'shard' }],
      [{ t: 'ring', n: 30, spd: 150, dmg: 58, cd: 1.3 }, { t: 'spiral', n: 3, spd: 160, dmg: 55, cd: 0.1, turn: -0.3 }, { t: 'summon', what: 'flame', n: 2, cd: 9, max: 4 }],
      [{ t: 'ring', n: 36, spd: 170, dmg: 62, cd: 1.1 }, { t: 'burst', n: 8, spd: 320, dmg: 58, cd: 1.4, gap: 0.06, shape: 'shard' }]], color2: '#ffe080' },
  rime: { name: 'The Rime Sovereign', look: 'king', color: '#6ac8ff', scale: 2.4, hp: 38000, def: 32, spd: 55, r: 28, xp: 5200, tier: 10, ai: 'orbit', orbit: 170, essences: 4, mythic: 0.2, portals: [['eclipse', 0.3]],
    phases: [[{ t: 'spiral', n: 6, spd: 130, dmg: 60, cd: 0.15, turn: 0.18 }, { t: 'aim', n: 5, spread: 0.5, spd: 280, dmg: 60, cd: 1.2, shape: 'shard' }],
      [{ t: 'ring', n: 30, spd: 140, dmg: 64, cd: 1.3, r: 7 }, { t: 'summon', what: 'icegolem', n: 1, cd: 10, max: 2 }, { t: 'burst', n: 6, spd: 320, dmg: 60, cd: 1.5, gap: 0.07, shape: 'shard' }],
      [{ t: 'spiral', n: 8, spd: 150, dmg: 64, cd: 0.14, turn: -0.2 }, { t: 'ring', n: 36, spd: 120, dmg: 66, cd: 1.6, r: 7 }]], color2: '#e0f8ff' },
  maw: { name: 'Leviathan Maw', look: 'drake', color: '#1aa0a0', scale: 2.8, hp: 40000, def: 30, spd: 80, r: 32, xp: 5400, tier: 10, ai: 'orbit', orbit: 200, essences: 4, mythic: 0.2, portals: [['eclipse', 0.3]],
    phases: [[{ t: 'aim', n: 11, spread: 1.6, spd: 220, dmg: 60, cd: 1.3 }, { t: 'ring', n: 24, spd: 130, dmg: 58, cd: 1.8 }],
      [{ t: 'spiral', n: 4, spd: 170, dmg: 60, cd: 0.1, turn: 0.33 }, { t: 'summon', what: 'eel', n: 2, cd: 9, max: 4 }, { t: 'aim', n: 7, spread: 0.9, spd: 260, dmg: 62, cd: 1.2, shape: 'shard' }],
      [{ t: 'ring', n: 40, spd: 160, dmg: 66, cd: 1.1 }, { t: 'burst', n: 10, spd: 330, dmg: 60, cd: 1.6, gap: 0.05, shape: 'shard' }]], color2: '#a0fff0' },
  champ: { name: 'The Ashen Champion', look: 'knight', color: '#e0b060', scale: 2.4, hp: 30000, def: 30, spd: 70, r: 26, xp: 4500, tier: 10, ai: 'charge', contact: 90, essences: 3, mythic: 0.18, portals: [['eclipse', 0.25]],
    phases: [[{ t: 'aim', n: 7, spread: 0.8, spd: 260, dmg: 58, cd: 1.1, shape: 'shard' }, { t: 'ring', n: 20, spd: 140, dmg: 56, cd: 2 }],
      [{ t: 'burst', n: 8, spd: 320, dmg: 58, cd: 1.3, gap: 0.06, shape: 'shard' }, { t: 'summon', what: 'champion', n: 1, cd: 9, max: 2 }, { t: 'ring', n: 28, spd: 150, dmg: 60, cd: 1.5 }],
      [{ t: 'spiral', n: 6, spd: 160, dmg: 60, cd: 0.12, turn: 0.25 }, { t: 'aim', n: 9, spread: 1.2, spd: 280, dmg: 62, cd: 1 }]], color2: '#fff0b0' },
  eclipse: { name: 'Eclipse Avatar', look: 'king', color: '#ff4ad0', scale: 2.9, hp: 70000, def: 38, spd: 65, r: 32, xp: 10000, tier: 10, ai: 'orbit', orbit: 190, essences: 6, mythic: 0.5,
    phases: [[{ t: 'spiral', n: 6, spd: 150, dmg: 70, cd: 0.12, turn: 0.2 }, { t: 'aim', n: 7, spread: 0.8, spd: 280, dmg: 68, cd: 1.1, shape: 'shard' }],
      [{ t: 'ring', n: 36, spd: 160, dmg: 72, cd: 1.1 }, { t: 'spiral', n: 4, spd: 170, dmg: 68, cd: 0.09, turn: -0.28 }, { t: 'summon', what: 'voidknight', n: 1, cd: 8, max: 3 }],
      [{ t: 'ring', n: 40, spd: 180, dmg: 74, cd: 0.9 }, { t: 'burst', n: 10, spd: 340, dmg: 70, cd: 1.2, gap: 0.05, shape: 'shard' }, { t: 'spiral', n: 8, spd: 130, dmg: 66, cd: 0.15, turn: 0.16 }]], color2: '#ffd0ff' },
});

// ================= Boss fights: each boss has its own moves and phases =================
// moves[i]: how the boss acts in phase i (ai = movement style, shield = seconds of invulnerability when the phase starts, spd = speed multiplier)
const ATTACK_NAMES = { aim: 'Aimed volley', ring: 'Bullet ring', spiral: 'Spiral', burst: 'Rapid burst', summon: 'Summons', wall: 'Bullet wall (find the gap)', scatter: 'Scatter shot', homing: 'Homing orbs', boomerang: 'Boomerangs', split: 'Splitting orbs', swirl: 'Swirling rings', wave: 'Wavy stream', mines: 'Bursting mines', mortar: 'Ground slams (marked)', laser: 'Laser beams (marked)', blink: 'Teleport', dash: 'Charging dash' };
const MOVE_NAMES = { chase: 'chases you', orbit: 'circles you', still: 'holds its ground', charge: 'charges', kite: 'keeps its distance' };
const BOSS_FIGHTS = {
  tidecrab: { moves: [{ ai: 'chase' }, { ai: 'orbit', shield: 1.5 }], phases: [
    [{ t: 'wall', n: 11, gapW: 3, spd: 95, dmg: 14, cd: 2.6 }, { t: 'aim', n: 3, spread: 0.5, spd: 150, dmg: 13, cd: 1.4 }],
    [{ t: 'boomerang', n: 12, ring: true, spd: 170, dmg: 14, cd: 2.4 }, { t: 'dash', cd: 4.5, spd: 360, time: 0.5, dmg: 16 }, { t: 'aim', n: 3, spread: 0.5, spd: 150, dmg: 13, cd: 1.8 }]] },
  bramble: { moves: [{ ai: 'chase' }, { ai: 'still', shield: 2 }], phases: [
    [{ t: 'mines', n: 4, rad: 110, at: 1.3, into: 6, spd: 120, dmg: 22, cd: 3.2 }, { t: 'aim', n: 5, spread: 0.8, spd: 160, dmg: 22, cd: 1.6 }],
    [{ t: 'swirl', n: 10, spd: 115, curve: 0.8, alt: true, dmg: 22, cd: 1.6 }, { t: 'mortar', n: 2, r: 48, spreadR: 70, delay: 1.2, dmg: 30, cd: 2.8 }, { t: 'summon', what: 'boar', n: 2, cd: 9, max: 3 }]] },
  witch: { moves: [{ ai: 'orbit' }, { ai: 'orbit', shield: 1.5 }, { ai: 'still', shield: 2 }], phases: [
    [{ t: 'homing', n: 3, spread: 0.8, spd: 120, turn: 2.2, homeT: 1.6, dmg: 34, cd: 1.8 }, { t: 'spiral', n: 3, spd: 120, dmg: 32, cd: 0.2, turn: 0.25 }],
    [{ t: 'blink', cd: 3.5, ring: 16, spd: 130, dmg: 34 }, { t: 'split', n: 2, spread: 0.5, spd: 150, at: 0.9, into: 8, spd2: 130, dmg: 34, cd: 2.2 }],
    [{ t: 'swirl', n: 12, spd: 110, curve: 1.0, alt: true, dmg: 32, cd: 1.3 }, { t: 'mines', n: 3, rad: 120, at: 1.2, into: 8, spd: 120, dmg: 34, cd: 3 }, { t: 'summon', what: 'wisp', n: 2, cd: 10, max: 3 }]] },
  warden: { moves: [{ ai: 'chase' }, { ai: 'orbit', shield: 2 }], phases: [
    [{ t: 'wall', n: 13, gapW: 3, spd: 130, dmg: 38, cd: 2.2 }, { t: 'aim', n: 3, spread: 0.4, spd: 230, dmg: 38, cd: 1.2, shape: 'shard' }],
    [{ t: 'boomerang', n: 8, spread: 1.6, spd: 220, dmg: 38, cd: 2.2 }, { t: 'mines', n: 4, rad: 130, at: 1.4, into: 6, spd: 140, dmg: 38, cd: 3.4 }, { t: 'summon', what: 'skeleton', n: 2, cd: 8, max: 4 }]] },
  cgolem: { moves: [{ ai: 'chase' }, { ai: 'chase', shield: 2 }, { ai: 'chase', spd: 1.3 }], phases: [
    [{ t: 'mortar', n: 3, r: 50, spreadR: 100, delay: 1.2, dmg: 55, cd: 2.8 }, { t: 'ring', n: 16, spd: 120, dmg: 46, cd: 2.2, r: 7 }],
    [{ t: 'wall', n: 15, gapW: 3, spd: 150, dmg: 46, cd: 2 }, { t: 'split', n: 1, spd: 140, at: 1, into: 12, spd2: 140, dmg: 46, cd: 2.4, r: 9 }],
    [{ t: 'dash', cd: 3.5, spd: 420, time: 0.6, trail: true, dmg: 50 }, { t: 'ring', n: 20, spd: 130, dmg: 46, cd: 1.8, r: 7 }, { t: 'summon', what: 'imp', n: 2, cd: 9, max: 3 }]] },
  reaver: { moves: [{ ai: 'chase' }, { ai: 'orbit', shield: 1.5 }], phases: [
    [{ t: 'dash', cd: 3, spd: 440, time: 0.55, trail: true, dmg: 48 }, { t: 'scatter', n: 12, spread: 1.2, spd: 200, dmg: 44, cd: 1.8 }],
    [{ t: 'blink', cd: 3, ring: 18, spd: 140, dmg: 46 }, { t: 'boomerang', n: 7, spread: 1.2, spd: 260, dmg: 46, cd: 2 }, { t: 'summon', what: 'scorp', n: 2, cd: 9, max: 3 }]] },
  tyrant: { moves: [{ ai: 'chase' }, { ai: 'chase', shield: 2 }, { ai: 'still', shield: 2 }], phases: [
    [{ t: 'mortar', n: 1, r: 80, spreadR: 0, delay: 1.0, dmg: 70, cd: 2.2 }, { t: 'ring', n: 20, spd: 130, dmg: 52, cd: 2, r: 7 }],
    [{ t: 'dash', cd: 3.2, spd: 420, time: 0.6, trail: true, dmg: 55 }, { t: 'wall', n: 15, gapW: 3, spd: 160, dmg: 52, cd: 2.2 }],
    [{ t: 'swirl', n: 14, spd: 130, curve: 0.9, alt: true, dmg: 50, cd: 1.2, r: 7 }, { t: 'split', n: 3, spread: 0.9, spd: 160, at: 0.8, into: 8, spd2: 150, dmg: 50, cd: 2.4 }, { t: 'summon', what: 'golem', n: 1, cd: 12, max: 1 }]] },
  wyrm: { moves: [{ ai: 'orbit' }, { ai: 'orbit', shield: 1.5 }, { ai: 'still', shield: 2 }], phases: [
    [{ t: 'wave', n: 3, spread: 0.5, spd: 200, amp: 26, freq: 9, dmg: 54, cd: 0.6 }, { t: 'aim', n: 7, spread: 1.2, spd: 200, dmg: 54, cd: 2 }],
    [{ t: 'laser', n: 1, len: 560, delay: 0.9, dmg: 70, cd: 2.6 }, { t: 'spiral', n: 3, spd: 150, dmg: 52, cd: 0.16, turn: 0.28 }],
    [{ t: 'swirl', n: 14, spd: 140, curve: 0.9, alt: true, dmg: 54, cd: 1.3 }, { t: 'mortar', n: 4, r: 50, spreadR: 130, delay: 1.2, dmg: 65, cd: 2.8 }, { t: 'summon', what: 'whelp', n: 1, cd: 11, max: 2 }]] },
  seraph: { moves: [{ ai: 'orbit' }, { ai: 'orbit', shield: 1.5 }, { ai: 'still', shield: 2 }], phases: [
    [{ t: 'homing', n: 5, spread: 1.4, spd: 150, turn: 2, homeT: 1.4, dmg: 55, cd: 1.8 }, { t: 'spiral', n: 4, spd: 140, dmg: 52, cd: 0.16, turn: 0.22 }],
    [{ t: 'blink', cd: 3.2, ring: 20, spd: 150, dmg: 55 }, { t: 'laser', n: 3, spread: 0.9, len: 560, delay: 0.9, dmg: 70, cd: 3 }],
    [{ t: 'swirl', n: 16, spd: 130, curve: 1.0, alt: true, dmg: 55, cd: 1.1 }, { t: 'split', n: 3, spread: 1, spd: 170, at: 0.8, into: 10, spd2: 150, dmg: 55, cd: 2.6 }]] },
  hollow: { moves: [{ ai: 'orbit' }, { ai: 'orbit', shield: 2 }, { ai: 'still', shield: 2.5 }], phases: [
    [{ t: 'spiral', n: 5, spd: 140, dmg: 62, cd: 0.14, turn: 0.2 }, { t: 'homing', n: 4, spread: 1, spd: 150, turn: 2.4, homeT: 1.6, dmg: 62, cd: 2 }],
    [{ t: 'blink', cd: 2.8, ring: 24, spd: 150, dmg: 64 }, { t: 'laser', n: 4, spread: 1.3, len: 600, delay: 0.85, dmg: 80, cd: 3 }, { t: 'summon', what: 'voidknight', n: 1, cd: 10, max: 2 }],
    [{ t: 'swirl', n: 18, spd: 140, curve: 0.9, alt: true, dmg: 62, cd: 1.1 }, { t: 'wall', n: 17, gapW: 3, spd: 170, dmg: 64, cd: 2.4 }, { t: 'mines', n: 4, rad: 140, at: 1.2, into: 8, spd: 150, dmg: 62, cd: 3.2 }]] },
  rime: { moves: [{ ai: 'orbit' }, { ai: 'chase', shield: 2 }, { ai: 'still', shield: 2 }], phases: [
    [{ t: 'wall', n: 15, gapW: 3, spd: 160, dmg: 60, cd: 2, shape: 'shard' }, { t: 'scatter', n: 14, spread: 1.4, spd: 220, dmg: 58, cd: 1.8, shape: 'shard' }],
    [{ t: 'mines', n: 5, rad: 140, at: 1.2, into: 8, spd: 150, dmg: 60, cd: 3 }, { t: 'split', n: 2, spread: 0.6, spd: 170, at: 0.9, into: 10, spd2: 160, dmg: 60, cd: 2.4 }, { t: 'summon', what: 'icegolem', n: 1, cd: 12, max: 1 }],
    [{ t: 'swirl', n: 16, spd: 140, curve: -1, alt: true, dmg: 60, cd: 1.1 }, { t: 'laser', n: 2, spread: 0.6, len: 600, delay: 0.8, dmg: 80, cd: 2.6 }]] },
  maw: { moves: [{ ai: 'orbit' }, { ai: 'chase', shield: 1.5 }, { ai: 'still', shield: 2 }], phases: [
    [{ t: 'wave', n: 5, spread: 1, spd: 210, amp: 30, freq: 8, dmg: 58, cd: 0.8 }, { t: 'boomerang', n: 14, ring: true, spd: 220, dmg: 58, cd: 2.6 }],
    [{ t: 'dash', cd: 2.8, spd: 480, time: 0.6, trail: true, dmg: 62 }, { t: 'scatter', n: 16, spread: 1.6, spd: 220, dmg: 58, cd: 1.8 }, { t: 'summon', what: 'eel', n: 2, cd: 10, max: 3 }],
    [{ t: 'swirl', n: 20, spd: 120, curve: 1.2, dmg: 58, cd: 0.9 }, { t: 'mines', n: 5, rad: 150, at: 1.3, into: 8, spd: 150, dmg: 60, cd: 3 }]] },
  champ: { moves: [{ ai: 'charge' }, { ai: 'chase', shield: 1.5 }, { ai: 'orbit', shield: 1.5 }], phases: [
    [{ t: 'aim', n: 7, spread: 0.8, spd: 260, dmg: 58, cd: 1.3, shape: 'shard' }, { t: 'wall', n: 15, gapW: 3, spd: 170, dmg: 56, cd: 2.4 }],
    [{ t: 'dash', cd: 2.5, spd: 500, time: 0.55, trail: true, dmg: 62 }, { t: 'mortar', n: 3, r: 55, spreadR: 110, delay: 1.1, dmg: 70, cd: 2.6 }, { t: 'summon', what: 'champion', n: 1, cd: 10, max: 1 }],
    [{ t: 'blink', cd: 2.6, ring: 22, spd: 160, dmg: 60 }, { t: 'laser', n: 3, spread: 0.7, len: 600, delay: 0.8, dmg: 80, cd: 2.8 }, { t: 'boomerang', n: 9, spread: 1.8, spd: 260, dmg: 58, cd: 2.2 }]] },
  eclipse: { moves: [{ ai: 'orbit' }, { ai: 'orbit', shield: 2 }, { ai: 'still', shield: 2.5 }, { ai: 'chase', shield: 2, spd: 1.3 }], phases: [
    [{ t: 'homing', n: 5, spread: 1.4, spd: 160, turn: 2.4, homeT: 1.6, dmg: 68, cd: 1.8 }, { t: 'spiral', n: 5, spd: 150, dmg: 66, cd: 0.15, turn: 0.2 }],
    [{ t: 'blink', cd: 2.6, ring: 24, spd: 160, dmg: 68 }, { t: 'laser', n: 4, spread: 1.4, len: 620, delay: 0.8, dmg: 85, cd: 2.8 }, { t: 'split', n: 3, spread: 1, spd: 180, at: 0.8, into: 10, spd2: 160, dmg: 66, cd: 2.6 }],
    [{ t: 'swirl', n: 20, spd: 140, curve: 1, alt: true, dmg: 66, cd: 1.1 }, { t: 'wall', n: 19, gapW: 3, spd: 180, dmg: 68, cd: 2.2 }, { t: 'mortar', n: 4, r: 55, spreadR: 130, delay: 1.1, dmg: 80, cd: 2.6 }],
    [{ t: 'dash', cd: 2.4, spd: 520, time: 0.55, trail: true, dmg: 70 }, { t: 'ring', n: 32, spd: 160, dmg: 66, cd: 1.4 }, { t: 'mines', n: 5, rad: 150, at: 1.1, into: 8, spd: 160, dmg: 66, cd: 2.8 }, { t: 'summon', what: 'voidknight', n: 1, cd: 10, max: 2 }]] },
};
for (const k in BOSS_FIGHTS) Object.assign(BOSSES[k], BOSS_FIGHTS[k]);

// ================= Zones & dungeons =================
const ZONES = [
  { name: 'Saltreach Shore', lvl: '1-4', tier: 0, enemies: ['crabling', 'sprite', 'gull'], boss: 'tidecrab', music: 'zone0', mul: 1, tint: null },
  { name: 'Greenmarch Meadows', lvl: '4-8', tier: 2, enemies: ['boar', 'goblin', 'shroom'], boss: 'bramble', music: 'zone1', mul: 1 },
  { name: 'Duskwood', lvl: '8-13', tier: 4, enemies: ['wolf', 'wisp', 'treant'], boss: 'witch', music: 'zone2', mul: 1 },
  { name: 'Ashen Barrens', lvl: '13-18', tier: 6, enemies: ['imp', 'golem', 'scorp'], boss: 'cgolem', bosses: ['cgolem', 'reaver'], music: 'zone3', mul: 1 },
  { name: 'Emberheart', lvl: '18-20', tier: 8, enemies: ['flame', 'voidknight', 'whelp'], boss: 'wyrm', bosses: ['wyrm', 'seraph'], music: 'zone4', mul: 1 },
];
const DUNGEONS = {
  crypt: { sealBoss: true, name: 'Mossgrave Crypt', floor: '#4a4a44', floor2: '#55554c', wall: '#26261f', wallTop: '#5a5a4e', accent: '#7ab060', enemies: ['skeleton', 'ghost', 'bonemage'], boss: 'warden', tier: 6, rooms: 8, music: 'crypt', mul: 1 },
  forge: { name: 'Cinder Forge', floor: '#4a3630', floor2: '#553f36', wall: '#24140f', wallTop: '#6a4030', accent: '#ff8a3a', enemies: ['imp', 'golem', 'scorp'], boss: 'tyrant', tier: 8, rooms: 9, music: 'forge', mul: 1.3 },
  throne: { sealBoss: true, name: 'The Hollow Throne', floor: '#2e2a46', floor2: '#36314f', wall: '#120f24', wallTop: '#3e3570', accent: '#a070ff', enemies: ['voidknight', 'flame', 'ghost'], boss: 'hollow', tier: 10, rooms: 10, music: 'throne', mul: 1.25 },
  frost: { sealBoss: true, name: 'Frostvault', floor: '#4a5a70', floor2: '#53647a', wall: '#141c2c', wallTop: '#5a7090', accent: '#8ad8ff', enemies: ['frostwraith', 'icegolem', 'rimearcher'], boss: 'rime', tier: 10, rooms: 11, music: 'crypt', mul: 1.2, endgame: true },
  depths: { name: 'Abyssal Depths', floor: '#1e3a40', floor2: '#234449', wall: '#08161a', wallTop: '#1e5058', accent: '#3ae0c0', enemies: ['deepcrab', 'eel', 'drowned'], boss: 'maw', tier: 10, rooms: 11, music: 'throne', mul: 1.25, endgame: true },
  crucible: { name: 'The Crucible', arena: true, floor: '#5a4030', floor2: '#64483a', wall: '#20140c', wallTop: '#704a30', accent: '#ffb040', enemies: ['imp', 'golem', 'scorp', 'champion'], boss: 'champ', tier: 9, music: 'forge', mul: 1.15, endgame: true,
    waves: [['imp', 'imp', 'scorp', 'scorp', 'imp'], ['golem', 'champion', 'imp', 'imp', 'scorp'], ['champion', 'champion', 'scorp', 'golem', 'imp', 'imp']] },
  eclipse: { name: 'Eclipse Arena', arena: true, floor: '#2a1e3a', floor2: '#322444', wall: '#0e0818', wallTop: '#4a2a6a', accent: '#ff4ad0', enemies: ['voidknight', 'flame', 'champion'], boss: 'eclipse', tier: 10, music: 'throne', mul: 1, endgame: true,
    waves: [['voidknight', 'flame', 'flame', 'champion', 'champion'], ['@warden', '@tyrant'], ['@rime'], ['@maw']] },
};

// ================= Seven more biomes =================
// The Wilds is a set of rings: easiest on the outside, hardest at the core. Each ring can hold several biomes side by side.
Object.assign(ENEMIES, {
  // Glimmer Reef (ring 1)
  reefling: { name: 'Reefling', look: 'crab', color: '#ff8fb0', hp: 50, def: 0, spd: 46, r: 11, xp: 7, ai: 'chase', contact: 10, attacks: [{ t: 'aim', n: 2, spread: 0.4, spd: 150, dmg: 9, cd: 1.6, c: '#ffd0e0' }] },
  jelly: { name: 'Drift Jelly', look: 'wisp', color: '#7af0ff', hp: 36, def: 0, spd: 50, r: 10, xp: 7, ai: 'wander', attacks: [{ t: 'ring', n: 6, spd: 100, dmg: 8, cd: 2.4, c: '#c0fbff' }] },
  coralsnap: { name: 'Coral Snapper', look: 'plant', color: '#ff7a5a', hp: 70, def: 0, spd: 0, r: 12, xp: 8, ai: 'still', attacks: [{ t: 'aim', n: 3, spread: 0.5, spd: 160, dmg: 10, cd: 1.8, c: '#ffb09a' }] },
  // Mirefen Marsh (ring 2)
  bogtoad: { name: 'Bog Toad', look: 'beast', color: '#6a8a3a', hp: 140, def: 2, spd: 60, r: 13, xp: 20, ai: 'chase', contact: 18, attacks: [{ t: 'aim', n: 3, spread: 0.6, spd: 170, dmg: 16, cd: 1.7, c: '#b0d060' }] },
  mirewisp: { name: 'Mire Lantern', look: 'wisp', color: '#c8e05a', hp: 110, def: 1, spd: 70, r: 10, xp: 19, ai: 'orbit', orbit: 130, attacks: [{ t: 'spiral', n: 2, spd: 115, dmg: 14, cd: 0.32, turn: 0.4, c: '#e8ff9a' }] },
  shambler: { name: 'Peat Shambler', look: 'golem', color: '#5a6a3a', hp: 300, def: 4, spd: 28, r: 17, xp: 28, ai: 'chase', attacks: [{ t: 'ring', n: 10, spd: 105, dmg: 18, cd: 2.4, r: 7, c: '#a8c070' }] },
  // Frostpine Tundra (ring 3)
  frostwolf: { name: 'Rime Wolf', look: 'beast', color: '#b8d8f0', hp: 240, def: 4, spd: 115, r: 13, xp: 46, ai: 'chase', contact: 26, attacks: [{ t: 'aim', n: 3, spread: 0.5, spd: 205, dmg: 22, cd: 1.6, c: '#e0f4ff' }] },
  snowsprite: { name: 'Snow Sprite', look: 'wisp', color: '#f0f8ff', hp: 160, def: 2, spd: 85, r: 10, xp: 42, ai: 'kite', keep: 170, attacks: [{ t: 'burst', n: 3, spd: 230, dmg: 20, cd: 1.8, gap: 0.12, c: '#c8ecff', shape: 'shard' }] },
  yeti: { name: 'Frost Yeti', look: 'golem', color: '#e0e8f0', hp: 560, def: 8, spd: 34, r: 18, xp: 72, ai: 'chase', contact: 30, attacks: [{ t: 'ring', n: 12, spd: 120, dmg: 26, cd: 2.3, r: 7, c: '#bfe6ff' }] },
  // Sunscar Dunes (ring 4)
  dunestalker: { name: 'Dune Stalker', look: 'humanoid', color: '#d8a860', hp: 320, def: 7, spd: 100, r: 11, xp: 85, ai: 'kite', keep: 170, attacks: [{ t: 'aim', n: 2, spread: 0.2, spd: 300, dmg: 36, cd: 1.1, c: '#fff0b0', shape: 'shard' }] },
  sandworm: { name: 'Sand Wyrmling', look: 'drake', color: '#c89850', hp: 700, def: 10, spd: 80, r: 15, xp: 120, ai: 'orbit', orbit: 150, attacks: [{ t: 'aim', n: 5, spread: 0.8, spd: 190, dmg: 34, cd: 1.6, c: '#ffd890' }] },
  sunwisp: { name: 'Sunmote', look: 'wisp', color: '#ffd040', hp: 260, def: 5, spd: 90, r: 10, xp: 80, ai: 'orbit', orbit: 140, attacks: [{ t: 'spiral', n: 3, spd: 140, dmg: 30, cd: 0.22, turn: 0.35, c: '#fff080' }] },
  // Crystal Hollows (ring 4)
  shardling: { name: 'Shardling', look: 'imp', color: '#7ab0ff', hp: 300, def: 8, spd: 105, r: 11, xp: 85, ai: 'kite', keep: 150, attacks: [{ t: 'burst', n: 3, spd: 250, dmg: 34, cd: 1.7, gap: 0.1, c: '#c0e0ff', shape: 'shard' }] },
  prismgolem: { name: 'Prism Golem', look: 'golem', color: '#8a9aff', hp: 1000, def: 16, spd: 30, r: 19, xp: 145, ai: 'chase', attacks: [{ t: 'ring', n: 14, spd: 120, dmg: 38, cd: 2.3, r: 7, c: '#d0d8ff' }] },
  glimmerbat: { name: 'Glimmer Bat', look: 'bird', color: '#b080ff', hp: 280, def: 5, spd: 120, r: 10, xp: 85, ai: 'orbit', orbit: 120, attacks: [{ t: 'aim', n: 2, spread: 0.3, spd: 260, dmg: 32, cd: 1.1, c: '#e0c8ff' }] },
  // Sporeveil Grotto (ring 5)
  sporeling: { name: 'Sporeling', look: 'plant', color: '#b060c0', hp: 800, def: 14, spd: 0, r: 13, xp: 200, ai: 'still', attacks: [{ t: 'ring', n: 10, spd: 120, dmg: 44, cd: 2, c: '#e0a0f0' }] },
  mycoknight: { name: 'Myco Knight', look: 'knight', color: '#8a5a9a', hp: 1500, def: 24, spd: 66, r: 15, xp: 320, ai: 'charge', contact: 58, attacks: [{ t: 'aim', n: 3, spread: 0.4, spd: 230, dmg: 50, cd: 1.3, c: '#e0b0ff', shape: 'shard' }] },
  sporebat: { name: 'Rot Flier', look: 'bird', color: '#a0c060', hp: 700, def: 12, spd: 125, r: 11, xp: 210, ai: 'orbit', orbit: 130, attacks: [{ t: 'burst', n: 3, spd: 260, dmg: 44, cd: 1.6, gap: 0.1, c: '#d0ff8a' }] },
  // Starfall Rift (the core)
  voidling: { name: 'Voidling', look: 'ghost', color: '#6a4aff', hp: 1400, def: 22, spd: 95, r: 12, xp: 360, ai: 'orbit', orbit: 140, ap: 0.3, dmgMul: 1.2, attacks: [{ t: 'spiral', n: 3, spd: 150, dmg: 56, cd: 0.2, turn: 0.3, c: '#b0a0ff' }] },
  starstalker: { name: 'Star Stalker', look: 'knight', color: '#2a2a5a', hp: 2200, def: 30, spd: 72, r: 15, xp: 460, ai: 'charge', contact: 70, ap: 0.3, dmgMul: 1.2, attacks: [{ t: 'aim', n: 5, spread: 0.6, spd: 250, dmg: 60, cd: 1.3, c: '#fff0a0', shape: 'shard' }] },
  riftwyrm: { name: 'Rift Serpent', look: 'drake', color: '#4a2a8a', hp: 1900, def: 26, spd: 100, r: 15, xp: 420, ai: 'orbit', orbit: 170, ap: 0.3, dmgMul: 1.2, attacks: [{ t: 'scatter', n: 8, spread: 1, spd: 220, dmg: 56, cd: 1.6, c: '#d0b0ff' }] },
});

Object.assign(BOSSES, {
  reefqueen: { name: 'The Coral Empress', look: 'witch', color: '#ff7aa0', scale: 2.0, hp: 1600, def: 2, spd: 40, r: 22, xp: 180, tier: 2, ai: 'orbit', orbit: 150, color2: '#ffe0ec',
    moves: [{ ai: 'orbit' }, { ai: 'orbit', shield: 1.5 }],
    phases: [[{ t: 'wave', n: 2, spread: 0.5, spd: 140, amp: 22, wf: 8, dmg: 13, cd: 1.8 }, { t: 'ring', n: 12, spd: 110, dmg: 14, cd: 2.4 }],
      [{ t: 'scatter', n: 10, spread: 1, spd: 170, dmg: 13, cd: 2 }, { t: 'homing', n: 2, spread: 0.8, spd: 110, turn: 1.8, homeT: 1.4, dmg: 14, cd: 2.4 }, { t: 'summon', what: 'reefling', n: 2, cd: 9, max: 3 }]] },
  bogmother: { name: 'The Mirefen Hydra', look: 'drake', color: '#5a8a3a', scale: 2.3, hp: 4600, def: 6, spd: 50, r: 28, xp: 480, tier: 4, ai: 'orbit', orbit: 170, color2: '#d0f080', portals: [['crypt', 0.4]],
    moves: [{ ai: 'orbit' }, { ai: 'chase', shield: 2 }],
    phases: [[{ t: 'aim', n: 5, spread: 1, spd: 170, dmg: 22, cd: 1.5 }, { t: 'mines', n: 3, rad: 110, at: 1.3, into: 6, spd: 120, dmg: 22, cd: 3.2 }],
      [{ t: 'swirl', n: 10, spd: 110, curve: 0.9, alt: true, dmg: 22, cd: 1.7 }, { t: 'mortar', n: 2, r: 48, spreadR: 70, delay: 1.2, dmg: 28, cd: 2.8 }, { t: 'summon', what: 'bogtoad', n: 2, cd: 9, max: 3 }]] },
  frostjarl: { barrier: '#8ad8ff', name: 'The Frost Jarl', look: 'knight', color: '#9ad0f0', scale: 2.2, hp: 8600, def: 10, spd: 55, r: 22, xp: 1000, tier: 6, ai: 'chase', contact: 40, color2: '#eaf8ff', portals: [['crypt', 0.6]],
    moves: [{ ai: 'chase' }, { ai: 'orbit', shield: 1.5 }, { ai: 'chase', spd: 1.25 }],
    phases: [[{ t: 'wall', n: 13, gapW: 3, spd: 120, dmg: 34, cd: 2.4 }, { t: 'aim', n: 3, spread: 0.3, spd: 250, dmg: 36, cd: 1.2, shape: 'shard' }],
      [{ t: 'dash', cd: 4, spd: 400, time: 0.5, dmg: 40, trail: true }, { t: 'scatter', n: 12, spread: 1.2, spd: 200, dmg: 32, cd: 2 }],
      [{ t: 'laser', n: 3, spread: 0.9, len: 520, delay: 0.9, dmg: 40, cd: 3 }, { t: 'spiral', n: 3, spd: 130, dmg: 32, cd: 0.16, turn: 0.3 }, { t: 'summon', what: 'frostwolf', n: 2, cd: 10, max: 3 }]] },
  dunelord: { name: 'Azkar the Sunscorched', look: 'king', color: '#e0b040', scale: 2.3, hp: 15000, def: 20, spd: 55, r: 28, xp: 1800, tier: 8, ai: 'orbit', orbit: 180, color2: '#fff0a0', portals: [['forge', 0.5], ['crucible', 0.3]],
    moves: [{ ai: 'orbit' }, { ai: 'still', shield: 2 }, { ai: 'orbit', spd: 1.3 }],
    phases: [[{ t: 'wave', n: 3, spread: 0.7, spd: 160, amp: 26, wf: 7, dmg: 46, cd: 1.6 }, { t: 'mortar', n: 3, r: 52, spreadR: 90, delay: 1.2, dmg: 54, cd: 3 }],
      [{ t: 'laser', n: 4, spread: 1.4, len: 560, delay: 0.9, dmg: 54, cd: 2.8 }, { t: 'ring', n: 22, spd: 130, dmg: 46, cd: 1.8 }, { t: 'summon', what: 'dunestalker', n: 2, cd: 9, max: 3 }],
      [{ t: 'blink', cd: 3.5, ring: 18, spd: 140, dmg: 48 }, { t: 'scatter', n: 14, spread: 1.4, spd: 220, dmg: 46, cd: 1.6 }]] },
  prism: { name: 'The Prismatic Behemoth', look: 'golem', color: '#7a8aff', scale: 2.5, hp: 15500, def: 22, spd: 32, r: 34, xp: 1850, tier: 8, ai: 'chase', color2: '#e0e8ff', portals: [['forge', 0.4], ['crucible', 0.4]],
    moves: [{ ai: 'chase' }, { ai: 'still', shield: 2.5 }, { ai: 'chase', spd: 1.2 }],
    phases: [[{ t: 'split', n: 2, spread: 0.5, spd: 150, at: 0.9, into: 8, spd2: 140, dmg: 46, cd: 2.2 }, { t: 'ring', n: 20, spd: 125, dmg: 46, cd: 1.9, r: 7 }],
      [{ t: 'laser', n: 5, spread: 2.4, len: 520, delay: 1, dmg: 54, cd: 3 }, { t: 'mines', n: 4, rad: 130, at: 1.3, into: 8, spd: 140, dmg: 46, cd: 3.2 }],
      [{ t: 'swirl', n: 14, spd: 120, curve: 1, alt: true, dmg: 46, cd: 1.4 }, { t: 'summon', what: 'shardling', n: 2, cd: 9, max: 4 }]] },
  myconid: { name: 'Mycelia the Rotbloom', look: 'plant', color: '#a050c0', scale: 2.6, hp: 25000, def: 26, spd: 22, r: 32, xp: 3300, tier: 9, ai: 'still', color2: '#f0b0ff', portals: [['throne', 0.45], ['depths', 0.4]],
    moves: [{ ai: 'still' }, { ai: 'still', shield: 2 }, { ai: 'chase', spd: 2 }],
    phases: [[{ t: 'mines', n: 5, rad: 150, at: 1.3, into: 8, spd: 130, dmg: 56, cd: 2.8 }, { t: 'homing', n: 3, spread: 1, spd: 120, turn: 2, homeT: 1.6, dmg: 56, cd: 1.8 }],
      [{ t: 'swirl', n: 16, spd: 115, curve: 1, alt: true, dmg: 54, cd: 1.4 }, { t: 'mortar', n: 4, r: 56, spreadR: 110, delay: 1.2, dmg: 62, cd: 2.6 }, { t: 'summon', what: 'sporeling', n: 2, cd: 9, max: 4 }],
      [{ t: 'blink', cd: 3.2, ring: 20, spd: 150, dmg: 58 }, { t: 'spiral', n: 5, spd: 145, dmg: 54, cd: 0.13, turn: 0.24 }]] },
  astral: { barrier: '#a080ff', name: 'The Astral Devourer', look: 'drake', color: '#3a2a8a', scale: 3.0, hp: 60000, def: 36, spd: 70, r: 34, xp: 9000, tier: 10, ai: 'orbit', orbit: 200, essences: 5, color2: '#fff0c0', portals: [['eclipse', 0.45], ['frost', 0.3]],
    moves: [{ ai: 'orbit' }, { ai: 'orbit', shield: 1.5 }, { ai: 'chase', spd: 1.2 }, { ai: 'orbit', spd: 1.4, shield: 2 }],
    phases: [[{ t: 'spiral', n: 6, spd: 150, dmg: 66, cd: 0.12, turn: 0.2 }, { t: 'homing', n: 3, spread: 1, spd: 130, turn: 2.2, homeT: 1.6, dmg: 66, cd: 2 }],
      [{ t: 'laser', n: 5, spread: 1.8, len: 600, delay: 0.9, dmg: 72, cd: 2.8 }, { t: 'ring', n: 32, spd: 150, dmg: 66, cd: 1.4 }, { t: 'summon', what: 'voidling', n: 2, cd: 9, max: 3 }],
      [{ t: 'dash', cd: 4, spd: 460, time: 0.55, dmg: 80, trail: true }, { t: 'split', n: 3, spread: 0.8, spd: 160, at: 0.9, into: 8, spd2: 150, dmg: 66, cd: 2 }, { t: 'wall', n: 15, gapW: 3, spd: 150, dmg: 70, cd: 2.6 }],
      [{ t: 'blink', cd: 3, ring: 24, spd: 160, dmg: 70 }, { t: 'swirl', n: 18, spd: 130, curve: 1.1, alt: true, dmg: 66, cd: 1.2 }, { t: 'mortar', n: 4, r: 60, spreadR: 120, delay: 1.1, dmg: 80, cd: 2.6 }]] },
});

Object.assign(UNIQUES, {
  pearlstring: { type: 'ring', tier: 3, name: 'Pearlstring', fx: { regen: 2 }, bonus: { wis: 2, mp: 20 }, note: 'Regenerate 2 HP every second' },
  hydrafang: { type: 'dagger', tier: 5, name: 'Hydrafang', w: { shots: 2, spread: 0.3, color: '#b0ff6a' }, fx: { poison: 0.5, split: 2 }, bonus: { dex: 3 }, note: 'Twin fangs that poison and splinter' },
  jarlhorn: { type: 'helm', tier: 6, name: "Jarl's Warhorn", a: { durMul: 1.4, rageLeech: 0.04 }, bonus: { vit: 4, def: 3 }, note: 'Longer Rage that heals you as you hit' },
  sunlance: { type: 'wand', tier: 8, name: 'Sunlance', w: { shots: 1, pierce: true, color: '#ffe060' }, fx: { explode: [45, 0.45], crit: [0.15, 2] }, bonus: { wis: 4, atk: 3 }, note: 'Piercing sunbeams that burst and crit' },
  prismheart: { type: 'robe', tier: 8, name: 'Prismheart Robe', fx: { mpRegen: 3, critAdd: 0.08 }, bonus: { wis: 5, mp: 40 }, note: 'Fast mana regen and +8% crit chance' },
  rotbloom: { type: 'staff', tier: 9, name: 'Rotbloom Staff', w: { shots: 2, color: '#d080ff' }, fx: { poison: 0.7, chain: 1 }, bonus: { wis: 5, atk: 4 }, note: 'Spore bolts that poison and leap to another foe' },
  riftcleaver: { type: 'katana', tier: 10, name: 'Riftcleaver', w: { shots: 3, spread: 0.35, pierce: true, color: '#a080ff' }, fx: { home: 2.5, chain: 1, crit: [0.2, 2.4] }, bonus: { atk: 6, dex: 4 }, note: 'Seeking crescents that chain and crit' },
  starfallplate: { type: 'heavy', tier: 10, name: 'Starfall Plate', fx: { block: 4, regen: 3 }, bonus: { def: 8, vit: 6, hp: 80 }, note: 'Blocks a hit every 4s and regenerates' },
});
Object.assign(UT_SOURCES.bosses, { reefqueen: ['pearlstring'], bogmother: ['hydrafang'], frostjarl: ['jarlhorn'], dunelord: ['sunlance'], prism: ['prismheart'], myconid: ['rotbloom'], astral: ['riftcleaver', 'starfallplate'] });

// every region belongs to a ring (0 = outer shore ... 5 = the core)
ZONES.forEach((z, i) => { z.ring = i; });
Object.assign(ZONES[3], { tint: 'rgba(60,40,40,.1)', rock: '#5a4a46' });
Object.assign(ZONES[4], { tint: 'rgba(120,20,0,.12)', rock: '#5a4a46' });
ZONES.push(
  { name: 'Glimmer Reef', ring: 0, lvl: '1-4', tier: 1, enemies: ['reefling', 'jelly', 'coralsnap'], boss: 'reefqueen', rock: '#d8a0a8', tuft: 'rgba(60,140,120,.6)' },
  { name: 'Mirefen Marsh', ring: 1, lvl: '4-8', tier: 3, enemies: ['bogtoad', 'mirewisp', 'shambler'], boss: 'bogmother', tint: 'rgba(40,70,30,.08)' },
  { name: 'Frostpine Tundra', ring: 2, lvl: '8-13', tier: 5, enemies: ['frostwolf', 'snowsprite', 'yeti'], boss: 'frostjarl', tint: 'rgba(200,230,255,.07)', rock: '#9aa8b8', tuft: 'rgba(150,170,190,.6)' },
  { name: 'Sunscar Dunes', ring: 3, lvl: '13-18', tier: 6, enemies: ['dunestalker', 'sandworm', 'sunwisp'], boss: 'dunelord', tint: 'rgba(255,170,60,.07)', rock: '#b08a5a', tuft: 'rgba(140,110,50,.6)' },
  { name: 'Crystal Hollows', ring: 3, lvl: '13-18', tier: 7, enemies: ['shardling', 'prismgolem', 'glimmerbat'], boss: 'prism', tint: 'rgba(60,90,220,.08)', rock: '#4a5478', shard: '#7ab0ff' },
  { name: 'Sporeveil Grotto', ring: 4, lvl: '18-20', tier: 8, enemies: ['sporeling', 'mycoknight', 'sporebat'], boss: 'myconid', tint: 'rgba(110,30,130,.1)', rock: '#5a4060', tuft: 'rgba(200,140,220,.55)' },
  { name: 'Starfall Rift', ring: 5, lvl: '20', tier: 10, enemies: ['voidling', 'starstalker', 'riftwyrm'], boss: 'astral', tint: 'rgba(30,0,70,.2)', rock: '#2a2448', shard: '#b090ff', tuft: 'rgba(160,140,255,.5)' },
);
const RING_COUNT = 6;
const zonesInRing = r => ZONES.map((z, i) => i).filter(i => ZONES[i].ring === r);
const zoneRing = z => (ZONES[z] ? ZONES[z].ring : -1);
const zoneOr0 = z => (ZONES[z] ? z : 0);


// ================= Mythic scaling: every class can find a Mythic for each of the 8 stats =================
// Tiered items of a type all scale with the same stat. Each Mythic has its own fixed stat.
// For every class: its weapon type's Mythics cover 4 stats and its ability type's Mythics cover the other 4.
Object.assign(UNIQUES, {
  // ----- Lesser -----
  runewind: { type: 'quiver', tier: 4, sc: 'wis', name: 'Runewind Quiver', a: { count: 2, sfx: { stun: [0.35, 0.7] } }, bonus: { wis: 3 }, note: 'Two rune arrows that often stun' },
  thornroot: { type: 'trap', tier: 3, sc: 'vit', name: 'Thornroot Snare', a: { cloud: 0.7 }, bonus: { vit: 3 }, note: 'Leaves a patch of poison thorns where it bursts' },
  quicksilver: { type: 'orb', tier: 4, sc: 'spd', name: 'Quicksilver Orb', a: { rage: 2.2 }, bonus: { spd: 3 }, note: 'Each blast gives 2s of +25% speed and +35% attack rate' },
  bonechime: { type: 'skull', tier: 4, sc: 'dex', name: 'Bonechime Skull', a: { bolts: 3 }, bonus: { dex: 3 }, note: 'Releases 3 seeking spirits from the blast' },
  runeward: { type: 'shield', tier: 4, sc: 'wis', name: 'Runeward Shield', a: { countAdd: 2, mpGain: 20 }, bonus: { wis: 3 }, note: 'Refunds 20 MP on every slam' },
  tideseal: { type: 'seal', tier: 4, sc: 'mp', name: 'Seal of the Tide', a: { mpGain: 30 }, bonus: { mp: 25 }, note: 'Also restores 30 MP' },
  stonevow: { type: 'relic', tier: 3, sc: 'def', name: 'Stonevow Relic', a: { wardMul: 1.7 }, bonus: { def: 3 }, note: 'Grants 70% more DEF' },
  viperflask: { type: 'flask', tier: 4, sc: 'dex', name: 'Viper Flask', a: { clouds: 2, dotMul: 0.75 }, bonus: { dex: 3 }, note: 'Throws two poison clouds side by side' },
  mistveil: { type: 'cloak', tier: 4, sc: 'wis', name: 'Mistveil', a: { mpGain: 25 }, bonus: { wis: 3 }, note: 'Refunds 25 MP as you vanish' },
  moonstar: { type: 'star', tier: 4, sc: 'mp', name: 'Moonstar', a: { countAdd: 1, mpGain: 15 }, bonus: { mp: 25 }, note: 'An extra star, and refunds 15 MP' },
  // ----- Greater -----
  lifewood: { type: 'bow', tier: 5, sc: 'hp', name: 'Lifewood Longbow', w: { shots: 2, spread: 0.14, color: '#ff8aa0' }, fx: { leech: 0.05 }, bonus: { hp: 40 }, note: 'Twin arrows that heal you for 5% of damage' },
  bastion: { type: 'quiver', tier: 7, sc: 'def', name: 'Bastion Quiver', a: { count: 2, ward: 14 }, bonus: { def: 4 }, note: 'Two arrows, and +14 DEF for 4s' },
  manaweb: { type: 'trap', tier: 5, sc: 'mp', name: 'Manaweb Snare', a: { stunMul: 1.5, mpGain: 25 }, bonus: { mp: 40 }, note: 'Stuns 50% longer and refunds 25 MP' },
  wardstone: { type: 'orb', tier: 7, sc: 'def', name: 'Wardstone Orb', a: { radiusMul: 1.15, ward: 16 }, bonus: { def: 4 }, note: 'Bigger blast, and +16 DEF for 4s' },
  wraithflit: { type: 'skull', tier: 6, sc: 'spd', name: 'Wraithflit Skull', a: { drainMul: 1.2, rage: 2.5 }, bonus: { spd: 4 }, note: 'Blast also gives 2.5s of +25% speed and +35% attack rate' },
  spikewall: { type: 'shield', tier: 6, sc: 'dex', name: 'Spikewall Shield', a: { countAdd: 4, sfx: { split: 2 } }, bonus: { dex: 4 }, note: 'Shockwaves shatter into shards on hit' },
  edgeseal: { type: 'seal', tier: 7, sc: 'dex', name: 'Seal of Edges', a: { mightMul: 1.5 }, bonus: { dex: 4 }, note: '50% bigger ATK boost' },
  hawkeye: { type: 'relic', tier: 5, sc: 'dex', name: 'Hawkeye Relic', a: { nova: 12 }, bonus: { dex: 4 }, note: 'Also fires a ring of 12 light bolts' },
  ironbrew: { type: 'flask', tier: 6, sc: 'def', name: 'Ironbrew Flask', a: { ward: 16 }, bonus: { def: 4 }, note: 'Throwing it gives +16 DEF for 4s' },
  ironshroud: { type: 'cloak', tier: 7, sc: 'def', name: 'Shroud of Iron', a: { ward: 20 }, bonus: { def: 5 }, note: '+20 DEF for 4s as you vanish' },
  ironstar: { type: 'star', tier: 7, sc: 'def', name: 'Ironstar', a: { ward: 14, sfx: { stun: [0.3, 0.6] } }, bonus: { def: 4 }, note: 'Stars can stun, and +14 DEF for 4s' },
  sagehelm: { type: 'helm', tier: 5, sc: 'wis', name: 'Sagehelm', a: { durMul: 1.2, clear: 110 }, bonus: { wis: 4 }, note: 'Longer Rage that erases nearby enemy bullets' },
  // ----- Ancient -----
  bloodtide: { type: 'blade', tier: 8, sc: 'hp', name: 'Bloodtide Cleaver', w: { shots: 2, spread: 0.3, color: '#ff4a6a' }, fx: { leech: 0.06, explode: [40, 0.35] }, bonus: { hp: 60, vit: 3 }, note: 'Twin crimson arcs that burst and steal life' },
  heartstring: { type: 'quiver', tier: 9, sc: 'vit', name: 'Heartstring Quiver', a: { count: 3, sfx: { leech: 0.08 } }, bonus: { vit: 6 }, note: 'Three arrows that steal 8% life' },
  ironjaw: { type: 'trap', tier: 8, sc: 'def', name: 'Ironjaw Trap', a: { radiusMul: 1.3, ward: 18 }, bonus: { def: 5 }, note: 'Huge trap, and +18 DEF for 4s' },
  crimsonmoon: { type: 'orb', tier: 9, sc: 'hp', name: 'Crimson Moon Orb', a: { echo: true, selfHeal: 60 }, bonus: { hp: 60 }, note: 'Strikes twice and heals you' },
  cryptguard: { type: 'skull', tier: 8, sc: 'def', name: 'Cryptguard Skull', a: { radiusMul: 1.2, ward: 20 }, bonus: { def: 5 }, note: 'Bigger blast, and +20 DEF for 4s' },
  galeguard: { type: 'shield', tier: 9, sc: 'spd', name: 'Galeguard', a: { countAdd: 4, rage: 3, clear: 130 }, bonus: { spd: 6 }, note: 'Erases nearby bullets and gives 3s of speed and attack rate' },
  swiftseal: { type: 'seal', tier: 9, sc: 'spd', name: 'Swiftlight Seal', a: { healMul: 1.2, rage: 4 }, bonus: { spd: 6 }, note: 'Also gives 4s of +25% speed and +35% attack rate' },
  lifespring: { type: 'relic', tier: 9, sc: 'hp', name: 'Lifespring Relic', a: { healMul: 1.7, clear: 110 }, bonus: { hp: 70 }, note: 'Huge heal that erases nearby bullets' },
  vitaeflask: { type: 'flask', tier: 9, sc: 'hp', name: 'Vitae Flask', a: { durMul: 1.3, selfHeal: 70 }, bonus: { hp: 70 }, note: 'Longer cloud, and heals you' },
  lifeweave: { type: 'cloak', tier: 9, sc: 'hp', name: 'Lifeweave Veil', a: { selfHeal: 90, nova: 14 }, bonus: { hp: 70 }, note: 'Heals you and releases a ring of blades as you vanish' },
  leechstar: { type: 'star', tier: 9, sc: 'vit', name: 'Leechstar', a: { countAdd: 2, sfx: { leech: 0.06 } }, bonus: { vit: 6 }, note: 'Extra stars that steal 6% life' },
  manaforge: { type: 'helm', tier: 8, sc: 'mp', name: 'Manaforge Helm', a: { durMul: 1.2, mpGain: 40 }, bonus: { mp: 60 }, note: 'Longer Rage that also restores 40 MP' },
});
// the stat each older Mythic scales with
for (const [k, st] of Object.entries({
  tidecaller: 'spd', thornweaver: 'dex', skypiercer: 'atk', emberroot: 'atk', cindercall: 'mp', voidscepter: 'wis', rotbloom: 'vit',
  saltcutter: 'vit', oathbreaker: 'def', dawnforged: 'atk', sparkwillow: 'wis', dawnspark: 'spd', rimefang: 'mp', sunlance: 'atk',
  gullfeather: 'spd', whisperfang: 'dex', abyssfang: 'atk', hydrafang: 'vit', reedwind: 'spd', moonedge: 'dex', eclipseedge: 'atk', riftcleaver: 'hp',
  galequiver: 'mp', snarecoil: 'wis', stormglass: 'dex', gravecaller: 'hp', bulwark: 'mp', dawnseal: 'wis', heartmend: 'vit',
  plaguebrew: 'vit', nightmantle: 'mp', galestar: 'wis', furycrown: 'vit', jarlhorn: 'def',
})) UNIQUES[k].sc = st;

// Final scaling stat of every Mythic weapon and ability. Spread so each grade (Lesser, Greater, Ancient)
// has at least two Mythics for every stat, and each class can still find one for all 8 stats.
const MYTHIC_SCALE = {
  tidecaller: 'spd', gullfeather: 'dex', saltcutter: 'vit', sparkwillow: 'vit', reedwind: 'spd', emberroot: 'atk',
  heartmend: 'wis', snarecoil: 'mp', galequiver: 'mp', dawnseal: 'dex', thornweaver: 'vit', dawnspark: 'spd',
  nightmantle: 'mp', whisperfang: 'spd', galestar: 'mp', oathbreaker: 'def', cindercall: 'mp', stormglass: 'dex',
  moonedge: 'dex', plaguebrew: 'wis', bulwark: 'mp', skypiercer: 'atk', rimefang: 'mp', abyssfang: 'wis',
  gravecaller: 'dex', furycrown: 'vit', voidscepter: 'wis', dawnforged: 'atk', eclipseedge: 'atk', hydrafang: 'vit',
  jarlhorn: 'def', sunlance: 'dex', rotbloom: 'vit', riftcleaver: 'wis', runewind: 'wis', thornroot: 'dex',
  quicksilver: 'spd', bonechime: 'hp', runeward: 'wis', tideseal: 'mp', stonevow: 'def', viperflask: 'def',
  mistveil: 'atk', moonstar: 'hp', lifewood: 'hp', bastion: 'def', manaweb: 'wis', wardstone: 'def',
  wraithflit: 'spd', spikewall: 'dex', edgeseal: 'wis', hawkeye: 'atk', ironbrew: 'atk', ironshroud: 'def',
  ironstar: 'def', sagehelm: 'hp', bloodtide: 'hp', heartstring: 'dex', ironjaw: 'def', crimsonmoon: 'hp',
  cryptguard: 'def', galeguard: 'spd', swiftseal: 'spd', lifespring: 'hp', vitaeflask: 'hp', lifeweave: 'hp',
  leechstar: 'vit', manaforge: 'mp',
};
for (const [k, st] of Object.entries(MYTHIC_SCALE)) {
  const u = UNIQUES[k], old = u.sc;
  // its fixed bonus follows the new stat
  if (old && old !== st && u.bonus[old] != null && u.bonus[st] == null) { const v = u.bonus[old], hpmp = x => x === 'hp' || x === 'mp'; u.bonus = Object.assign({}, u.bonus); delete u.bonus[old]; u.bonus[st] = hpmp(st) && !hpmp(old) ? v * 10 : !hpmp(st) && hpmp(old) ? Math.max(2, Math.round(v / 10)) : v; }
  u.sc = st;
}
Object.assign(UNIQUES.sagehelm, { name: 'Bloodward Helm' }); Object.assign(UNIQUES.heartstring, { name: 'Hawkstring Quiver' });
Object.assign(UNIQUES.moonstar, { name: 'Heartstar' }); Object.assign(UNIQUES.ironbrew, { name: 'Warbrew Flask' }); Object.assign(UNIQUES.manaweb, { name: 'Runeweb Snare' });

// four more dungeons to drop them
Object.assign(BOSSES, {
  bellwright: { name: 'The Drowned Bellwright', look: 'knight', color: '#3aa0a0', scale: 2.1, hp: 3200, def: 4, spd: 45, r: 24, xp: 380, tier: 3, ai: 'chase', color2: '#c0fff0',
    moves: [{ ai: 'chase' }, { ai: 'still', shield: 1.5 }],
    phases: [[{ t: 'ring', n: 14, spd: 110, dmg: 18, cd: 2 }, { t: 'wave', n: 2, spread: 0.5, spd: 150, amp: 20, wf: 8, dmg: 17, cd: 1.7 }],
      [{ t: 'swirl', n: 10, spd: 105, curve: 0.8, alt: true, dmg: 18, cd: 1.8 }, { t: 'mortar', n: 2, r: 44, spreadR: 60, delay: 1.3, dmg: 22, cd: 3 }, { t: 'summon', what: 'jelly', n: 2, cd: 9, max: 3 }]] },
  oracle: { barrier: '#9aff6a', name: 'The Briar Oracle', look: 'witch', color: '#4a9a4a', scale: 2.0, hp: 9500, def: 12, spd: 60, r: 22, xp: 1150, tier: 6, ai: 'orbit', orbit: 170, color2: '#e0ffb0',
    moves: [{ ai: 'orbit' }, { ai: 'still', shield: 2 }, { ai: 'orbit', spd: 1.25 }],
    phases: [[{ t: 'homing', n: 2, spread: 0.8, spd: 115, turn: 1.8, homeT: 1.4, dmg: 34, cd: 2.2 }, { t: 'scatter', n: 10, spread: 1, spd: 180, dmg: 32, cd: 1.8 }],
      [{ t: 'mines', n: 4, rad: 130, at: 1.3, into: 6, spd: 125, dmg: 34, cd: 3 }, { t: 'wall', n: 13, gapW: 3, spd: 120, dmg: 36, cd: 2.6 }],
      [{ t: 'spiral', n: 4, spd: 135, dmg: 34, cd: 0.14, turn: 0.26 }, { t: 'laser', n: 3, spread: 1.2, len: 500, delay: 1, dmg: 40, cd: 3 }, { t: 'summon', what: 'treant', n: 1, cd: 10, max: 2 }]] },
  cartographer: { name: 'The Star Cartographer', look: 'king', color: '#4a6ae0', scale: 2.3, hp: 17500, def: 22, spd: 55, r: 26, xp: 2000, tier: 8, ai: 'orbit', orbit: 180, color2: '#d0e0ff',
    moves: [{ ai: 'orbit' }, { ai: 'still', shield: 2 }, { ai: 'orbit', spd: 1.3 }],
    phases: [[{ t: 'split', n: 2, spread: 0.6, spd: 150, at: 0.9, into: 8, spd2: 140, dmg: 48, cd: 2.2 }, { t: 'aim', n: 5, spread: 0.6, spd: 250, dmg: 46, cd: 1.3, shape: 'shard' }],
      [{ t: 'laser', n: 4, spread: 1.6, len: 560, delay: 0.95, dmg: 56, cd: 2.8 }, { t: 'swirl', n: 14, spd: 120, curve: 1, alt: true, dmg: 46, cd: 1.6 }],
      [{ t: 'blink', cd: 3.4, ring: 18, spd: 145, dmg: 50 }, { t: 'mortar', n: 3, r: 52, spreadR: 100, delay: 1.2, dmg: 58, cd: 2.8 }, { t: 'summon', what: 'glimmerbat', n: 2, cd: 9, max: 4 }]] },
  saint: { barrier: '#ffe0a0', name: 'The Reliquary Saint', look: 'knight', color: '#f0e0b0', scale: 2.5, hp: 48000, def: 34, spd: 65, r: 28, xp: 6500, tier: 10, ai: 'chase', contact: 90, essences: 4, color2: '#fffbe0',
    moves: [{ ai: 'chase' }, { ai: 'orbit', shield: 2 }, { ai: 'still', shield: 1.5 }, { ai: 'chase', spd: 1.3 }],
    phases: [[{ t: 'aim', n: 7, spread: 0.9, spd: 260, dmg: 62, cd: 1.2, shape: 'shard' }, { t: 'ring', n: 26, spd: 140, dmg: 60, cd: 1.7 }],
      [{ t: 'homing', n: 3, spread: 1, spd: 130, turn: 2.2, homeT: 1.6, dmg: 64, cd: 2 }, { t: 'wall', n: 15, gapW: 3, spd: 145, dmg: 68, cd: 2.6 }, { t: 'summon', what: 'starstalker', n: 1, cd: 10, max: 2 }],
      [{ t: 'laser', n: 6, spread: 2.6, len: 600, delay: 0.9, dmg: 72, cd: 2.6 }, { t: 'mines', n: 5, rad: 150, at: 1.3, into: 8, spd: 140, dmg: 62, cd: 3 }],
      [{ t: 'dash', cd: 3.8, spd: 450, time: 0.5, dmg: 80, trail: true }, { t: 'spiral', n: 6, spd: 150, dmg: 62, cd: 0.12, turn: 0.22 }, { t: 'scatter', n: 16, spread: 1.4, spd: 230, dmg: 62, cd: 1.6 }]] },
});
Object.assign(DUNGEONS, {
  belfry: { sealBoss: true, name: 'The Drowned Belfry', floor: '#2e4a4c', floor2: '#345254', wall: '#0e2224', wallTop: '#2e6062', accent: '#5ae0d0', enemies: ['reefling', 'jelly', 'bogtoad'], boss: 'bellwright', tier: 3, rooms: 7, music: 'crypt', mul: 1 },
  sanctum: { sealBoss: true, name: 'Thornveil Sanctum', floor: '#3a4a30', floor2: '#425436', wall: '#16200e', wallTop: '#4a6a30', accent: '#9aff6a', enemies: ['wolf', 'treant', 'frostwolf', 'snowsprite'], boss: 'oracle', tier: 6, rooms: 9, music: 'crypt', mul: 1.1 },
  observatory: { name: 'The Sunken Observatory', floor: '#2a3050', floor2: '#30385a', wall: '#0c1024', wallTop: '#3a4a80', accent: '#7aa0ff', enemies: ['shardling', 'glimmerbat', 'sunwisp', 'prismgolem'], boss: 'cartographer', tier: 8, rooms: 10, music: 'forge', mul: 1.2 },
  reliquary: { sealBoss: true, name: 'The Hollow Reliquary', floor: '#4a4438', floor2: '#544d40', wall: '#1a160e', wallTop: '#706040', accent: '#ffe0a0', enemies: ['voidling', 'starstalker', 'mycoknight', 'drowned'], boss: 'saint', tier: 10, rooms: 11, music: 'throne', mul: 1.25, endgame: true },
});
// portals to the new dungeons from Wilds bosses
const addPortal = (b, dk, ch) => { (BOSSES[b].portals = BOSSES[b].portals || []).push([dk, ch]); };
addPortal('tidecrab', 'belfry', 0.3); addPortal('reefqueen', 'belfry', 0.35); addPortal('bogmother', 'belfry', 0.3);
addPortal('witch', 'sanctum', 0.4); addPortal('frostjarl', 'sanctum', 0.4);
addPortal('dunelord', 'observatory', 0.35); addPortal('prism', 'observatory', 0.35); addPortal('cgolem', 'observatory', 0.25);
addPortal('astral', 'reliquary', 0.3); addPortal('myconid', 'reliquary', 0.35); addPortal('hollow', 'reliquary', 0.3);
// where the new Mythics drop
Object.assign(UT_SOURCES.bosses, {
  bellwright: ['runewind', 'quicksilver', 'runeward', 'tideseal'],
  oracle: ['wraithflit', 'spikewall', 'ironbrew', 'sagehelm'],
  cartographer: ['ironjaw', 'cryptguard', 'manaforge', 'bloodtide'],
  saint: ['heartstring', 'galeguard', 'lifespring', 'lifeweave'],
});
UT_SOURCES.bosses.frostjarl.push('manaweb'); UT_SOURCES.bosses.dunelord.push('ironshroud'); UT_SOURCES.bosses.myconid.push('crimsonmoon', 'vitaeflask');
Object.assign(UT_SOURCES.dungeons, { belfry: ['stonevow', 'viperflask'], sanctum: ['lifewood', 'hawkeye'] });
Object.assign(UT_SOURCES.zones, { 5: ['mistveil', 'moonstar'], 6: ['thornroot', 'bonechime'], 7: [], 8: ['bastion', 'edgeseal'], 9: ['wardstone', 'ironstar'], 10: ['swiftseal', 'leechstar'], 11: [] });

// Endgame bosses hit through part of your defense (ap = share of DEF ignored) and hit harder,
// so a full set of T10 armor can't shrug them off.
for (const b of Object.values(BOSSES)) {
  const t = b.tier || 1;
  if (b.ap === undefined) b.ap = t >= 10 ? 0.5 : t >= 9 ? 0.4 : t >= 8 ? 0.25 : 0;
  if (b.dmgMul === undefined) b.dmgMul = t >= 10 ? 1.5 : t >= 9 ? 1.3 : t >= 8 ? 1.15 : 1;
}
BOSSES.eclipse.dmgMul = 1.9; BOSSES.eclipse.ap = 0.55; BOSSES.eclipse.hp = Math.round(BOSSES.eclipse.hp * 1.3);
// monsters in the hardest dungeons also hit through some defense
const DUNGEON_MONSTER_POWER = t => t >= 10 ? { ap: 0.3, dmgMul: 1.25 } : t >= 9 ? { ap: 0.2, dmgMul: 1.1 } : null;

// ================= Enchant slots =================
// Every weapon, ability, armor and ring drops with 0-4 enchant slots (rarer items have more).
// At the Enchanter in Haven, Runic Dust + gold puts a random stat into a slot, or rerolls one.
const ENCHANT_KINDS = ['weapon', 'ability', 'armor', 'ring'];
const enchantable = it => !!it && ENCHANT_KINDS.includes(it.kind);
// one enchant: a random stat, sized by the item's tier. 10% are Greater (x1.6).
function rollEnchant(tier, rng = Math.random, focus) {
  const s = focus || STATS[Math.floor(rng() * STATS.length)];
  const base = 1 + tier * 0.35, greater = rng() < 0.1, q = (0.7 + rng() * 0.6) * (greater ? 1.6 : 1);
  const v = s === 'hp' || s === 'mp' ? Math.round(base * 6 * q) : Math.max(1, Math.round(base * q));
  return { s, v, g: greater || undefined };
}
function enchantBonus(it) {
  const b = {};
  if (it && it.slots) for (const e of it.slots) if (e) b[e.s] = (b[e.s] || 0) + e.v;
  return b;
}
// a focused enchant always gives the stat you pick: 3x dust (2x for the season's stat) and 2x gold
const enchantCost = (it, focus) => { const b = { dust: 2 + it.tier, gold: 40 + it.tier * 35 }; if (!focus) return b; return { dust: b.dust * (focus === curSeason().buff ? 2 : 3), gold: b.gold * 2 }; };
// Runic Dust you get for salvaging an item
function salvageValue(it) {
  if (!enchantable(it)) return 0;
  const r = (isUT(it) ? 8 : 1) * (1 + it.slots.length * 0.9);
  return Math.max(1, Math.round((1 + it.tier * 0.6) * r));
}
// give slots to items made before enchanting existed
function migrateItems(d) {
  const fix = it => {
    if (!enchantable(it) || it.v === 3) return;
    let slots = Array.isArray(it.slots) ? it.slots.slice(0, 4) : Array(rollSlotCount()).fill(null);
    const ringStat = it.kind === 'ring' ? (it.rs || STATS.find(st => (it.name || '').endsWith(STAT_NAMES[st])) || Object.keys(it.bonus || {})[0]) : null;
    const n = makeItem(it.type, it.tier, isUT(it) ? 'mythic' : 0, Math.random, isUT(it) ? it.uniq : undefined, ringStat);
    for (const k of Object.keys(it)) if (k !== 'id') delete it[k];
    Object.assign(it, n, { id: it.id || n.id, slots, rarity: SLOT_RARITY[slots.length], v: 3 });
  };
  (d.vault || []).forEach(fix);
  for (const c of d.chars || []) { Object.values(c.equip || {}).forEach(fix); (c.inv || []).forEach(fix); }
}

// ================= Ability scaling =================
// Each ability grows with one stat: damage x(0.5 + stat/ref); heals and durations grow half as fast.
const ABILITY_SCALE = { quiver: 'atk', helm: 'atk', orb: 'wis', relic: 'wis', skull: 'wis', flask: 'wis', trap: 'dex', star: 'dex', shield: 'def', seal: 'vit', cloak: 'spd' };
const SCALE_REF = { atk: 50, wis: 40, dex: 40, def: 40, vit: 45, spd: 40, hp: 330, mp: 220 };
const SCALE_OFF = { hp: 200, mp: 40 };   // HP/MP only start counting above this (6 HP or MP counts about like 1 of another stat)
// Tiered weapons and abilities all scale with TIER_SCALE. Mythics have their own (UNIQUES[k].sc).
// every tiered weapon and ability scales with the same stat; Mythics are where the other stats live
const TIER_SCALE = 'atk';
const tierScale = type => TIER_SCALE;
function itemScale(it) {
  if (!it) return 'atk';
  const u = it.uniq && UNIQUES[it.uniq];
  return (u && u.sc) || tierScale(it.type);
}
// every stat a type can scale with (tiered first, then its Mythics')
const SCALE_POOL = {};
for (const t of Object.keys(KIND)) if (KIND[t] === 'weapon' || KIND[t] === 'ability') {
  const l = [tierScale(t)];
  for (const u of Object.values(UNIQUES)) if (u.type === t && u.sc && !l.includes(u.sc)) l.push(u.sc);
  SCALE_POOL[t] = l;
}
const statTag = st => `<b style="color:${STAT_COL[st]}">${STAT_SHORT[st]}</b>`;
function scaleList(type) { return SCALE_POOL[type].map(statTag).join(', '); }

// ================= Seasons =================
// Every 2 days (by the device clock) a new season starts for everyone: +30% to one stat, -20% to another.
const SEASON_DAYS = 2, SEASON_BUFF = 0.3, SEASON_COST = 0.2;
const seasonIndex = (now = Date.now()) => Math.floor(now / 86400000 / SEASON_DAYS);
function seasonAt(i, depth = 0) {
  let buff = STATS[Math.floor(hash2(i, 7, 4242) * STATS.length)];
  if (depth === 0 && seasonAt(i - 1, 1).buff === buff) buff = STATS[(STATS.indexOf(buff) + 3) % STATS.length];   // never the same twice in a row
  let cost = STATS[Math.floor(hash2(i, 13, 777) * STATS.length)];
  if (cost === buff) cost = STATS[(STATS.indexOf(buff) + 5) % STATS.length];
  return { i, buff, cost, name: `Season of ${ESS_NAMES[buff]}`, ends: (i + 1) * SEASON_DAYS * 86400000 };
}
const curSeason = () => seasonAt(seasonIndex());
function seasonLeft(s = curSeason()) {
  const ms = Math.max(0, s.ends - Date.now()), h = Math.floor(ms / 3600000);
  return h >= 24 ? `${Math.floor(h / 24)}d ${h % 24}h` : `${h}h ${Math.floor(ms / 60000) % 60}m`;
}
const seasonText = (s = curSeason()) => `+${SEASON_BUFF * 100}% ${STAT_NAMES[s.buff]} · −${SEASON_COST * 100}% ${STAT_NAMES[s.cost]}`;
// "Epic (3 slots)" in the rarity's colour
const rarityTag = it => { const r = SLOT_RARITY[Math.min(4, (it.slots || []).length)]; return `<b style="color:${RARITY[r].col}">${RARITY[r].name}</b> (${it.slots.length} slot${it.slots.length === 1 ? '' : 's'})`; };

// starting gear: plain, no slots
function starterItem(type) { const it = makeItem(type, 0, 0); it.slots = []; it.rarity = 'common'; return it; }

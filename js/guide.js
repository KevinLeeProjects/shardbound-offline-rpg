'use strict';
// In-game guide: every class, item, monster and boss, plus where loot comes from.
const Guide = {
  tab: 'classes',
  tabs: [
    ['classes', 'Classes'], ['weapons', 'Weapons'], ['abilities', 'Abilities'], ['armor', 'Armor'], ['rings', 'Rings'],
    ['mythics', 'Mythics'], ['essences', 'Essences'], ['monsters', 'Monsters'], ['bosses', 'Bosses & Dungeons'], ['events', 'Events & Bounties'], ['enchants', 'Enchants & Seasons'], ['pets', 'Pets'], ['gold', 'Gold'],
  ],
  rng: () => 0.5,

  // which places drop a given item tier (loot rolls base tier -1..+1)
  sources(t) {
    const fits = b => t >= b - 1 && t <= b + 2;
    const out = [];
    const regions = ZONES.filter(z => fits(z.tier)).map(z => z.name);
    if (regions.length) out.push(`Monsters in ${regions.join(', ')}`);
    const dung = Object.values(DUNGEONS).filter(d => fits(d.tier - 1)).map(d => d.name);
    if (dung.length) out.push(`Monsters in ${dung.join(', ')}`);
    const bosses = Object.values(BOSSES).filter(b => fits(b.tier)).map(b => b.name);
    if (bosses.length) out.push(`Bosses: ${bosses.join(', ')}`);
    return out.join(' · ') || 'Rare drops only';
  },
  bossWhere(key) {
    const z = ZONES.find(z => (z.bosses || [z.boss]).includes(key));
    if (z) return `World boss in ${z.name}`;
    const d = Object.values(DUNGEONS).find(d => d.boss === key);
    if (d) return `Final boss of ${d.name}${d.arena ? ' (arena)' : ''}`;
    const a = Object.values(DUNGEONS).filter(d => d.waves && d.waves.some(w => w.includes('@' + key))).map(d => d.name);
    return a.length ? `Boss wave in ${a.join(', ')}` : '';
  },
  usedBy(type) { return Object.values(CLASSES).filter(c => c.weapon === type || c.ability === type || c.armor === type).map(c => c.name).join(', ') || 'Every class'; },
  icon(it) { return `<img class="gi" src="${itemIconURL(it)}">`; },
  monsterIcon(d) {
    const key = 'gm|' + d.name;
    let u = ICON_CACHE.get(key);
    if (!u) {
      const sp = monsterSprite(d, 0, false, 1), c = mkCanvas(64, 64), g = c.getContext('2d');
      g.imageSmoothingEnabled = false;
      const k = Math.max(1, Math.floor(Math.min(60 / sp.c.width, 60 / sp.c.height) * 2) / 2);
      g.drawImage(sp.c, Math.round(32 - sp.c.width * k / 2), Math.round(32 - sp.c.height * k / 2), sp.c.width * k, sp.c.height * k);
      u = c.toDataURL(); ICON_CACHE.set(key, u);
    }
    return `<img class="gi" src="${u}">`;
  },
  bonusText(b) { return Object.keys(b || {}).filter(k => b[k]).map(k => `+${Math.round(b[k])} ${STAT_SHORT[k]}`).join(' '); },

  render() {
    $('#guideTabs').innerHTML = this.tabs.map(([k, n]) => `<button class="small ${k === this.tab ? 'gold' : ''}" data-gtab="${k}">${n}</button>`).join('');
    $$('#guideTabs [data-gtab]').forEach(b => b.onclick = () => { Snd.play('select'); this.tab = b.dataset.gtab; this.render(); $('#guideBody').scrollTop = 0; });
    $('#guideBody').innerHTML = this['tab_' + this.tab]();
    $$('#guideBody canvas[data-cls]').forEach(cv => drawClassPortrait(cv, cv.dataset.cls));
  },

  tab_classes() {
    return Object.entries(CLASSES).map(([k, c]) => `<div class="grow">
      <canvas data-cls="${k}" width="96" height="96" class="gp"></canvas>
      <div class="gt"><b>${c.name}</b> <span class="dim">${TYPE_NOUN[c.weapon]} · ${TYPE_NOUN[c.ability]} · ${TYPE_NOUN[c.armor]}</span><br>${c.desc}
      <div class="caps">Max stats: ${STATS.map(s => `${STAT_SHORT[s]} ${c.cap[s]}`).join(' · ')}</div></div></div>`).join('');
  },
  tierTable(type) {
    let h = `<h3>${TYPE_NOUN[type]} <span class="dim">used by ${this.usedBy(type)}</span></h3>${SCALE_POOL[type] ? `<div class="scl">Every tiered ${TYPE_NOUN[type]} scales with ${statTag(tierScale(type))}.${SCALE_POOL[type].length > 1 ? ` Mythic ones can scale with ${SCALE_POOL[type].slice(1).filter(x => x !== tierScale(type)).map(statTag).join(', ') || statTag(tierScale(type))} (see Mythics).` : ''}</div>` : ''}<table class="gtab"><tr><th></th><th>Item</th><th>Stats</th><th>Where to find</th></tr>`;
    for (let t = 0; t <= 10; t++) {
      const it = makeItem(type, t, 'common', this.rng);
      let st = '';
      if (it.w) st = `${it.w.dmg[0]}-${it.w.dmg[1]} dmg${it.w.shots > 1 ? ' ×' + it.w.shots : ''} · ${Math.round(it.w.range / T)} tiles${it.w.pierce ? ' · pierces' : ''}`;
      else if (it.a) st = `${it.a.mp} MP. ${UI.abilityText(it)}`;
      else st = this.bonusText(it.bonus);
      h += `<tr><td>${this.icon(it)}</td><td><b>T${t}</b> ${it.name}</td><td>${st}</td><td class="src">${t === 0 ? 'Starting gear · ' : ''}${this.sources(t)}</td></tr>`;
    }
    return h + '</table>';
  },
  tab_weapons() { return this.note('Items of the same tier and type are identical except for their enchant slots. Rarity is the number of slots: ' + this.rarityLine() + '.') + Object.keys(WEAPON_BASE).map(t => this.tierTable(t)).join(''); },
  tab_abilities() { return this.note('Abilities cost mana. Tap the big button (or Space) to use.') + Object.keys(KIND).filter(k => KIND[k] === 'ability').map(t => this.tierTable(t)).join(''); },
  tab_armor() { return ['leather', 'robe', 'heavy'].map(t => this.tierTable(t)).join(''); },
  tab_rings() {
    let h = this.note('Rings fit every class. Each ring boosts one random stat (HP and MP rings give much bigger numbers).') + `<table class="gtab"><tr><th></th><th>Tier</th><th>Bonus</th><th>Where to find</th></tr>`;
    for (let t = 0; t <= 10; t++) {
      const it = makeItem('ring', t, 'common', this.rng);
      h += `<tr><td>${this.icon(it)}</td><td><b>T${t}</b> ${TIER_ADJ[t]} Ring</td><td>+${1 + Math.round(t * 0.8)} to a stat, or +${15 + t * 12} HP/MP</td><td class="src">${this.sources(t)}</td></tr>`;
    }
    return h + '</table>';
  },
  tab_mythics() {
    let h = this.note('Mythic (UT) items each come from one specific boss or region, and each has a special effect that normal tiered items never have. Weaker bosses drop Lesser Mythics, the hardest bosses drop Ancient ones. Bosses drop one of their Mythics about 12% of the time (15% for tier 10 bosses, 30% for The Hollow King, 40% for the Eclipse Avatar). Monsters drop their region\'s Mythics very rarely. You usually get one your class can use.');
    h += this.mythicScaleTable();
    const grades = [['Lesser', 'Tier 3-4 · early bosses, regions and the Drowned Belfry', '#9ad8ff'], ['Greater', 'Tier 5-7 · mid-game bosses, regions and dungeons', '#c08aff'], ['Ancient', 'Tier 8-10 · endgame bosses and dungeons', '#ffb020']];
    const list = Object.entries(UNIQUES).sort((x, y) => x[1].tier - y[1].tier || x[1].type.localeCompare(y[1].type));
    for (const [g, sub, col] of grades) {
      h += `<h3 style="color:${col}">${g} Mythics <span class="dim">${sub}</span></h3><table class="gtab"><tr><th></th><th>Item</th><th>Special effect</th><th>Stats</th><th>Drops from</th></tr>`;
      for (const [k, u] of list) {
        if (UT_GRADE(u.tier) !== g) continue;
        const it = makeItem(u.type, u.tier, 'mythic', this.rng, k);
        let st = '';
        if (it.w) st = `${it.w.dmg[0]}-${it.w.dmg[1]} dmg${it.w.shots > 1 ? ' ×' + it.w.shots : ''}${it.w.pierce ? ', pierces' : ''}. `;
        if (it.a) st = `${it.a.mp} MP. `;
        h += `<tr><td>${this.icon(it)}</td><td><b class="myth">${u.name}</b><br><span class="dim">T${u.tier} ${TYPE_NOUN[u.type]} · ${this.usedBy(u.type)}</span>${u.sc ? `<br>Scales with ${statTag(u.sc)}` : ''}</td><td><i>&#9733; ${u.note}</i></td><td>${st}${this.bonusText(it.bonus)}</td><td class="src">${utSources(k).join('<br>')}</td></tr>`;
      }
      h += '</table>';
    }
    return h;
  },
  tab_essences() {
    let h = this.note('Drink an Essence to raise a stat permanently (+1, or +5 for HP/MP) until your class maximum. Bosses from The Hexwood Witch onward always drop 1+, dungeon bosses drop 2-5. Monsters in the inner rings of The Wilds (Ashen Barrens, Sunscar Dunes, Crystal Hollows and everything closer to the center) and in dungeons sometimes drop them. Sells for 150 gold.');
    h += `<table class="gtab"><tr><th></th><th>Essence</th><th>Raises</th></tr>`;
    for (const st of STATS) h += `<tr><td>${this.icon(makeEssence(st))}</td><td><b>Essence of ${ESS_NAMES[st]}</b></td><td>${STAT_NAMES[st]}</td></tr>`;
    return h + '</table>';
  },
  tab_monsters() {
    const groups = ZONES.map(z => [z.name + ` (level ${z.lvl})`, z.enemies]);
    for (const d of Object.values(DUNGEONS)) groups.push([d.name + ' (dungeon)', d.enemies]);
    return groups.map(([n, list]) => `<h3>${n}</h3><table class="gtab"><tr><th></th><th>Monster</th><th>HP</th><th>XP</th><th>Gold</th></tr>` +
      list.map(k => { const e = ENEMIES[k]; return `<tr><td>${this.monsterIcon(e)}</td><td><b>${e.name}</b></td><td>${e.hp}</td><td>${e.xp}</td><td>~${Math.round(e.xp * 0.4)}</td></tr>`; }).join('') + '</table>').join('');
  },
  tab_bosses() {
    const barr = Object.values(BOSSES).filter(b => b.barrier).map(b => b.name).join(', ');
    const sealed = Object.values(DUNGEONS).filter(d => d.sealBoss).map(d => d.name).join(', ');
    let h = this.note(`Each region of The Wilds has a main world boss that returns about 2 minutes after it dies, plus a rarer second boss every 4-6 minutes. ${barr} trap you inside a barrier when they notice you. In ${sealed} the boss is immune until you step into its room, then the doors seal shut. Arenas are sealed rings fought in waves. Bosses change their moves at each phase (shown below). Marked circles and lines on the ground are about to explode: step out of them. A flashing red ! over a boss means a big move is coming: a dotted lane shows where it will charge, a red circle shows where it will teleport and burst, and a growing ring means a phase-change blast. Endgame bosses (and monsters in the hardest dungeons) hit through part of your defense, so heavy armor alone won't save you. Bullet walls always have a gap. Bosses can open a portal to a dungeon, which lasts 90 seconds.`);
    h += `<table class="gtab"><tr><th></th><th>Boss</th><th>Where</th><th>Phases</th><th>Loot</th></tr>`;
    for (const [k, b] of Object.entries(BOSSES)) {
      const portal = (b.portals || []).map(([dk, ch]) => `<br>${Math.round(ch * 100)}% chance to open <b>${DUNGEONS[dk].name}</b>`).join('');
      const ess = b.essences || (b.tier >= 6 ? 1 : 0);
      h += `<tr><td>${this.monsterIcon(b)}</td><td><b>${b.name}</b><br><span class="dim">${b.hp} HP</span></td><td>${this.bossWhere(k)}${portal}</td><td class="ph">${this.phaseText(b)}</td><td class="src">3-5 items around T${b.tier} · ${ess ? ess + '-' + (ess + 1) + ' Essences · ' : ''}~${Math.round(b.xp * 0.5)} gold<br>${Math.round(bossUtChance(k) * 100)}% Mythic: <b class="myth">${(UT_SOURCES.bosses[k] || []).map(u => UNIQUES[u].name).join(', ')}</b></td></tr>`;
    }
    h += `</table><h3>Dungeons</h3><table class="gtab"><tr><th>Dungeon</th><th>Monsters</th><th>Loot</th></tr>`;
    for (const d of Object.values(DUNGEONS)) {
      const from = Object.values(BOSSES).filter(b => (b.portals || []).some(([dk]) => DUNGEONS[dk] === d)).map(b => b.name).join(', ');
      const kind = d.arena ? `Arena · ${d.waves.length + 1} waves` : d.endgame ? 'Endgame dungeon' : 'Dungeon';
      h += `<tr><td><b style="color:${d.accent}">${d.name}</b><br><span class="dim">${kind}. Portal from ${from}</span></td><td>${d.enemies.map(e => ENEMIES[e].name).join(', ')}</td><td class="src">Monster loot around T${d.tier - 1}. Boss: ${BOSSES[d.boss].name}<br>Key: <b>${KEY_PRICE[Object.keys(DUNGEONS).find(k => DUNGEONS[k] === d)]}g</b> at the Key Shop</td></tr>`;
    }
    return h + '</table>';
  },
  phaseText(b) {
    return b.phases.map((ph, i) => {
      const mv = (b.moves && b.moves[i]) || {};
      const atk = [...new Set(ph.map(a => ATTACK_NAMES[a.t] + (a.t === 'summon' ? ' ' + ENEMIES[a.what].name + 's' : '')))].join(', ');
      return `<b>${i + 1}.</b> <i>${MOVE_NAMES[mv.ai || b.ai] || ''}${mv.shield ? ', shielded at start' : ''}</i>: ${atk}`;
    }).join('<br>');
  },
  tab_events() {
    const ev = Object.values(EVENT_KINDS).map(k => `<tr><td><b style="color:${k.c}">${k.name}</b></td><td>${k.desc}</td></tr>`).join('');
    const el = Object.values(ELITE_MODS).map(k => `<tr><td><b style="color:${k.c}">${k.name}</b></td><td>${k.tip}</td></tr>`).join('');
    return `<div class="gt">
      <h3>Wilds events</h3>Every couple of minutes something happens somewhere in The Wilds, near the region you are in. A banner announces it, a flashing diamond marks it on the minimap and an arrow at the screen edge points the way. Its timer shows under your health bars. Only one event runs at a time. Leaving The Wilds lets a Gilded Scuttler escape and abandons a camp you are defending.
      <table class="gtab">${ev}</table>
      <h3>Elite monsters</h3>About 1 in 12 monster packs is led by a glowing elite with its name above it. Elites have 3× health and one special power, drop 4× gold and always drop loot from one tier higher (sometimes an Essence).
      <table class="gtab">${el}</table>
      <h3>Past level 20</h3>Once a hero reaches level 20, XP fills a purple <b>bonus bar</b> instead (under your health and mana). Every ${BONUS_XP} XP it pays <b>${BONUS_GOLD} gold</b> and an <b>Essence</b> for a stat that isn't maxed yet, so you can keep pushing your hero to its stat caps. The backpack shows how many bonus bars you've filled.
      <h3>Bounty board</h3>The board in Haven (bottom right) always has 3 bounties, picked for your hero's level: clear monsters in a region, hunt a world boss, clear a dungeon, defeat elites or finish events. They pay gold and sometimes a dungeon key or an Essence. Progress counts for all your heroes and survives death. When one is done, a <b>!</b> appears over the board: walk up and tap <b>Claim</b>. Don't like one? <b>Swap</b> it for 50 gold.
    </div>`;
  },
  // for each class: which Mythic weapon / ability scales with each stat
  rarityLine() { return SLOT_RARITY.map((r, n) => `<b style="color:${RARITY[r].col}">${RARITY[r].name}</b> ${n}`).join(' · '); },
  mythicScaleTable() {
    let h = `<h3>Mythics by scaling stat</h3><div class="gt">Every class has a Mythic weapon or ability for each of the 8 stats, so whatever the season, there's one to hunt. Tiered items all scale with ${STAT_NAMES[TIER_SCALE]}.</div><table class="gtab mst"><tr><th>Class</th>${STATS.map(st => `<th style="color:${STAT_COL[st]}">${STAT_SHORT[st]}</th>`).join('')}</tr>`;
    for (const [k, c] of Object.entries(CLASSES)) {
      h += `<tr><td><b>${c.name}</b><br><span class="dim">${TYPE_NOUN[c.weapon]} · ${TYPE_NOUN[c.ability]}</span></td>`;
      for (const st of STATS) {
        const l = Object.values(UNIQUES).filter(u => u.sc === st && (u.type === c.weapon || u.type === c.ability));
        h += `<td>${l.map(u => `<span class="myth">${u.name}</span> <span class="dim">T${u.tier}</span>`).join('<br>') || '<span class="dim">-</span>'}</td>`;
      }
      h += '</tr>';
    }
    h += '</table>';
    // grade x stat: which Mythics to chase in each season, at each stage of the game
    h += `<h3>Mythics by grade and stat</h3><div class="gt">Each grade has at least two Mythics for every stat, so any season has something to chase early, mid and late game.</div><table class="gtab mst"><tr><th>Stat</th><th>Lesser <span class="dim">T3-4</span></th><th>Greater <span class="dim">T5-7</span></th><th>Ancient <span class="dim">T8-10</span></th></tr>`;
    for (const st of STATS) {
      h += `<tr><td>${statTag(st)}</td>`;
      for (const g of ['Lesser', 'Greater', 'Ancient']) h += `<td>${Object.values(UNIQUES).filter(u => u.sc === st && UT_GRADE(u.tier) === g).map(u => `<span class="myth">${u.name}</span> <span class="dim">${this.usedBy(u.type)}</span>`).join('<br>')}</td>`;
      h += '</tr>';
    }
    return h + '</table>';
  },
  tab_enchants() {
    const sea = curSeason(), next = seasonAt(sea.i + 1);
    const ab = Object.keys(SCALE_POOL).map(t => `<tr><td>${this.icon(makeItem(t, 4, 'common', this.rng))}</td><td><b>${TYPE_NOUN[t]}</b><br><span class="dim">${KIND[t]}</span></td><td>${this.usedBy(t)}</td><td>${statTag(tierScale(t))}</td><td>${Object.values(UNIQUES).filter(u => u.type === t).sort((x, y) => STATS.indexOf(x.sc) - STATS.indexOf(y.sc)).map(u => `${statTag(u.sc)} ${u.name}`).join('<br>')}</td></tr>`).join('');
    return `<div class="gt">
      <h3>Season now: <span style="color:${STAT_COL[sea.buff]}">${sea.name}</span></h3>${seasonText(sea)} for every hero. Ends in ${seasonLeft(sea)}, then the <b>${next.name}</b> begins (${seasonText(next)}).<br>
      A new season starts every ${SEASON_DAYS} days by your device's clock. It boosts one stat by ${SEASON_BUFF * 100}% and lowers another by ${SEASON_COST * 100}%, counting everything: base stats, gear, enchants and pets. Your backpack marks them with ▲ and ▼.
      <h3>Enchant slots = rarity</h3>Items have no random stats. Every weapon, ability, armor and ring drops with 0 to 4 empty enchant slots, shown as little diamonds on the item, and that number is its rarity: ${this.rarityLine()}. Normal drops: ${[0,1,2,3,4].map(n => `${n} slots ${Math.round(slotChance(n) * 100)}%`).join(', ')}. Bosses, events and bounties roll more slots (a boss drop has about ${Math.round(slotChance(4, 1.08) * 100)}% to be Legendary). Mythics (UTs) roll slots the same way.
      <h3>The Enchanter</h3>The glowing altar at the bottom of Haven. Pick any item you're wearing or carrying, or one in your Vault, and pay <b style="color:${DUST_COL}">Runic Dust</b> plus gold to fill a slot. Roll for <b>Any</b> stat at normal cost (all 8 equally likely), or <b>focus</b> on the stat you want: a focused roll always gives that stat for 3× dust and 2× gold (only 2× dust if it's the season's stat). 1 roll in 10 is <b>Greater ★</b> (1.6× bigger). Don't like it? Reroll the same slot. Higher tier items roll bigger numbers and cost more (Tier ${0}: ${enchantCost({ tier: 0 }).dust} dust + ${enchantCost({ tier: 0 }).gold} gold, Tier 10: ${enchantCost({ tier: 10 }).dust} dust + ${enchantCost({ tier: 10 }).gold} gold). A slot that matches the season's stat counts for even more.
      <h3>Runic Dust</h3>Salvage gear you don't need at the Enchanter (more for more slots and higher tiers; Mythics give about 8× as much). World and dungeon bosses, elite monsters, Wilds events and bounties also drop dust.
      <h3>Which stat your gear scales with</h3>Every tiered weapon and ability scales with ${statTag(TIER_SCALE)}. Mythics each have their own stat: every grade (Lesser, Greater, Ancient) has at least two Mythics for each of the 8 stats, and every class can find one for all 8 (see the Mythics tab). Heals, buffs and durations grow half as fast. The stat is shown in the item's corner and its details, along with your current multiplier. 6 MP or HP counts about as much as 1 point of another stat (HP only above 200, MP above 40), matching the bigger HP/MP enchant numbers. Armor and rings don't scale; they just give stats.<br><b>Example:</b> in a Season of Mana, look for an ability or weapon that scales with MP and has lots of slots, then focus-enchant every slot with MP.
      <table class="gtab"><tr><th></th><th>Item</th><th>Used by</th><th>Tiered</th><th>Mythics</th></tr>${ab}</table>
    </div>`;
  },
  tab_gold() {
    const v = VAULT_COSTS.map((c, i) => `${VAULT_BASE + (i + 1) * 4} slots: ${c}g`).join(' · ');
    const sl = SLOT_COSTS.map((c, i) => `${SLOT_BASE + i + 1} heroes: ${c}g`).join(' · ');
    return `<div class="gt">
      <h3>Earning gold</h3>Every monster drops gold (stronger monsters drop more). Bosses drop a big pile. When a hero dies you get bonus gold: 20 per level, 50 per boss slain and 1 per kill. You can also <b>sell</b> any item from the backpack, Vault or a loot bag.
      <h3>Selling prices</h3>5-230g by tier, +75% per enchant slot · Mythic ×15 · Essences 150g · Potions 10g.
      <h3>Dungeon keys</h3>Buy a key at the Key Shop stall in Haven, then tap it in your backpack and choose <b>Use key</b> to open that dungeon's portal right where you stand (anywhere except inside a dungeon). ${Object.keys(KEY_PRICE).sort((a, b) => KEY_PRICE[a] - KEY_PRICE[b]).map(k => `${DUNGEONS[k].name}: ${KEY_PRICE[k]}g`).join(' · ')}. Keys can be stored in the Vault and sell for 40% of their price.
      <h3>Vault space</h3>Open the Vault in Haven and tap <b>Expand +4</b>. ${v}.
      <h3>Hero slots</h3>On the Your heroes screen, tap the locked slot. ${sl}.
      <p class="dim">Gold is shared by all heroes and kept when a hero dies.</p></div>`;
  },
  tab_pets() {
    let h = this.note('Pets follow your hero everywhere and are shared by all heroes, so they are never lost when a hero dies. You start with a Mendling. Adopt more and level them up (max level ' + PET_MAX + ') with gold at the Pet House in Haven, or from the pause menu. Only one pet can follow you at a time.');
    h += `<table class="gtab"><tr><th></th><th>Pet</th><th>Level 1</th><th>Level ${PET_MAX}</th><th>Adopt</th></tr>`;
    for (const [k, P] of Object.entries(PETS)) h += `<tr><td><img class="gi" src="${petIconURL(k)}"></td><td><b style="color:${PET_RARITY_COL[P.rarity]}">${P.name}</b><br><span class="dim">${P.desc}</span></td><td>${P.text(P.stats(1))}</td><td>${P.text(P.stats(PET_MAX))}</td><td class="src">${P.price ? P.price + 'g' : 'Free'}</td></tr>`;
    let tot = 0; const costs = []; for (let l = 1; l < PET_MAX; l++) { tot += petUpgradeCost(l); costs.push(`${l + 1}: ${petUpgradeCost(l)}g`); }
    return h + `</table><p class="dim">Level-up costs: ${costs.join(' · ')} (${tot}g total).</p>`;
  },
  note(t) { return `<p class="gnote">${t}</p>`; },
};
UI.on_guide = () => Guide.render();

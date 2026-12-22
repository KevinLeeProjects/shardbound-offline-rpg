'use strict';
// The Enchanter in Haven: spend Runic Dust + gold to put a random stat into an item's enchant slot,
// reroll a slot you don't like, or salvage unwanted gear into Runic Dust.

// the enchanting altar in Haven
function drawAltar(g) {
  g.fillStyle = '#3a3450'; g.fillRect(-18, -16, 36, 16);
  g.fillStyle = '#4e4668'; g.fillRect(-20, -20, 40, 6);
  g.fillStyle = '#2a2440'; g.fillRect(-14, -12, 28, 10);
  // runes on the front
  g.fillStyle = '#b07aff'; g.fillRect(-10, -9, 2, 5); g.fillRect(-3, -10, 5, 2); g.fillRect(-2, -7, 2, 4); g.fillRect(6, -9, 4, 2); g.fillRect(8, -7, 2, 3);
  // floating crystal
  g.fillStyle = 'rgba(176,122,255,.25)'; g.beginPath(); g.arc(0, -34, 12, 0, TAU); g.fill();
  g.fillStyle = '#c8a0ff'; g.beginPath(); g.moveTo(0, -46); g.lineTo(6, -34); g.lineTo(0, -24); g.lineTo(-6, -34); g.closePath(); g.fill();
  g.fillStyle = '#8a5ae0'; g.beginPath(); g.moveTo(0, -46); g.lineTo(6, -34); g.lineTo(0, -24); g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(-2, -40, 1.5, 8);
}
const DUST_COL = '#c89aff';
function enchantLine(e) { return `+${e.v} ${STAT_SHORT[e.s]}${e.g ? ' ★' : ''}`; }

Object.assign(G, {
  gainDust(n, x, y) {
    n = Math.max(1, Math.round(n));
    Save.addDust(n);
    if (x != null) this.text(x, y - 20, `+${n} Runic Dust`, DUST_COL);
  },
});

Object.assign(UI, {
  enchSel: null, salvageArm: null, enchFocus: null,
  openEnchanter() {
    if (G.state !== 'play') return;
    G.state = 'paused'; Snd.duck(true); this.enchSel = null; this.salvageArm = null; this.show('ench');
  },
  closeEnchanter() {
    if (G.state === 'paused') G.state = 'play';
    Snd.duck(false); this.show(null); G.player.recompute(); G.save(); Save.write();
  },
  // every enchantable item you can reach here: equipped, backpack, Vault
  enchSources() {
    const c = G.player.char, out = [];
    for (const k of ENCHANT_KINDS) if (c.equip[k]) out.push({ where: 'equip', key: k, it: c.equip[k] });
    c.inv.forEach((it, i) => { if (enchantable(it)) out.push({ where: 'inv', key: i, it }); });
    Save.data.vault.forEach((it, i) => { if (enchantable(it)) out.push({ where: 'vault', key: i, it }); });
    return out;
  },
  on_ench() {
    const d = Save.data, sea = curSeason();
    $$('.goldCount').forEach(e => e.textContent = d.gold);
    $$('.dustCount').forEach(e => e.textContent = d.dust || 0);
    $('#enchSeason').innerHTML = `<b style="color:${STAT_COL[sea.buff]}">${sea.name}</b> · ${seasonText(sea)} · ends in ${seasonLeft(sea)}`;
    const list = $('#enchItems'); list.innerHTML = '';
    const src = this.enchSources();
    if (this.enchSel && !src.some(s => s.it === this.enchSel)) this.enchSel = null;
    const groups = { equip: 'Equipped', inv: 'Backpack', vault: 'Vault' };
    for (const g in groups) {
      const items = src.filter(s => s.where === g);
      if (!items.length) continue;
      list.insertAdjacentHTML('beforeend', `<div class="eh">${groups[g]}</div>`);
      const row = document.createElement('div'); row.className = 'erow';
      for (const s of items) {
        const el = this.slotEl(s.it);
        if (s.it === this.enchSel) el.classList.add('sel');
        el.onclick = () => { this.enchSel = s.it; this.salvageArm = null; Snd.play('select', 0.5); this.on_ench(); };
        row.appendChild(el);
      }
      list.appendChild(row);
    }
    this.renderEnchPanel(src.find(s => s.it === this.enchSel));
  },
  renderEnchPanel(s) {
    const pane = $('#enchPanel');
    if (!s) { pane.innerHTML = `<div class="ehint">Pick an item. Each slot can hold one random stat.<br>Enchanting costs <b style="color:${DUST_COL}">Runic Dust</b> and gold. Get dust by salvaging gear here, and from bosses, elites, events and bounties.</div>`; return; }
    const it = s.it, d = Save.data, sea = curSeason(), focus = this.enchFocus, cost = enchantCost(it, focus);
    const can = (d.dust || 0) >= cost.dust && d.gold >= cost.gold;
    const rc = RARITY[itemLook(it)].col;
    const sc = (it.w || it.a) ? itemScale(it) : null;
    let h = `<div class="ehead"><img src="${itemIconURL(it)}"><div><div class="nm" style="color:${itemLook(it) === 'common' ? '#fff' : rc}">${it.name}</div><div class="dim">${rarityTag(it)} · ${isUT(it) ? 'Mythic · ' : ''}Tier ${it.tier}</div>${sc ? `<div>Scales with <b style="color:${STAT_COL[sc]}">${STAT_NAMES[sc]}</b>${sc === sea.buff ? ' <em class="ins">in season</em>' : ''}</div>` : ''}</div></div>`;
    if (it.slots.length) {
      h += `<div class="efocus"><span>Roll for:</span><button class="chip ${focus ? '' : 'on'}" data-focus="">Any</button>` +
        STATS.map(st => `<button class="chip ${focus === st ? 'on' : ''}" data-focus="${st}" style="--c:${STAT_COL[st]}">${STAT_SHORT[st]}${st === sea.buff ? '★' : ''}</button>`).join('') + `</div>`;
      h += `<div class="ehint">${focus ? `Focused: every roll gives <b style="color:${STAT_COL[focus]}">${STAT_NAMES[focus]}</b> (the amount still rolls). Costs 3× dust and 2× gold${focus === sea.buff ? ', only 2× dust in season' : ''}.` : 'Any: a random stat at normal cost. Pick a stat above to always roll it.'}</div>`;
    }
    if (!it.slots.length) h += `<div class="ehint">This item has no enchant slots. An item's rarity is its slot count: Uncommon 1, Rare 2, Epic 3, Legendary 4.</div>`;
    it.slots.forEach((e, i) => {
      const hot = e && e.s === sea.buff;
      h += `<div class="eslot ${e ? 'full' : ''} ${hot ? 'hot' : ''}"><i class="gem" style="${e ? `background:${STAT_COL[e.s]}` : ''}"></i>
        <span>${e ? `<b style="color:${STAT_COL[e.s]}">${enchantLine(e)}</b> ${STAT_NAMES[e.s]}${hot ? ' <em>in season</em>' : ''}` : '<span class="dim">Empty slot</span>'}</span>
        <button class="small ${can ? 'gold' : ''}" data-ench="${i}">${e ? 'Reroll' : 'Enchant'} <i class="dust-ico"></i>${cost.dust} <i class="coin-ico"></i>${cost.gold}</button></div>`;
    });
    if (it.slots.length) h += `<div class="ehint">10% of rolls are Greater ★ (1.6× bigger). Higher tier items roll bigger numbers.</div>`;
    if (s.where !== 'equip') {
      const arm = this.salvageArm === it;
      h += `<button class="small danger" data-salv="1">${arm ? 'Tap again to salvage' : 'Salvage'} for <i class="dust-ico"></i>${salvageValue(it)}</button>`;
    }
    pane.innerHTML = h;
    pane.querySelectorAll('[data-ench]').forEach(b => b.onclick = () => this.doEnchant(s, +b.dataset.ench));
    pane.querySelectorAll('[data-focus]').forEach(b => b.onclick = () => { this.enchFocus = b.dataset.focus || null; Snd.play('select', 0.5); this.on_ench(); });
    const sv = pane.querySelector('[data-salv]'); if (sv) sv.onclick = () => this.doSalvage(s);
  },
  doEnchant(s, i) {
    const it = s.it, d = Save.data, cost = enchantCost(it, this.enchFocus);
    if ((d.dust || 0) < cost.dust) { this.toast(`You need ${cost.dust} Runic Dust`, DUST_COL); Snd.play('error'); return; }
    if (d.gold < cost.gold) { this.toast(`You need ${cost.gold} gold`, '#ffd23a'); Snd.play('error'); return; }
    Save.addDust(-cost.dust); Save.addGold(-cost.gold);
    const e = it.slots[i] = rollEnchant(it.tier, Math.random, this.enchFocus);
    const sea = curSeason();
    Snd.play(e.g || e.s === sea.buff ? 'level' : 'equip');
    this.toast(`${enchantLine(e)} ${STAT_NAMES[e.s]}${e.g ? ' (Greater!)' : ''}${e.s === sea.buff ? ' · in season!' : ''}`, STAT_COL[e.s]);
    G.player.recompute(); G.save(); Save.write(); this.on_ench();
  },
  doSalvage(s) {
    if (this.salvageArm !== s.it) { this.salvageArm = s.it; this.on_ench(); return; }
    const n = salvageValue(s.it);
    if (s.where === 'inv') G.player.char.inv[s.key] = null; else if (s.where === 'vault') Save.data.vault[s.key] = null; else return;
    Save.addDust(n); Snd.play('pickup');
    this.toast(`Salvaged for ${n} Runic Dust`, DUST_COL);
    this.enchSel = null; this.salvageArm = null; G.save(); Save.write(); this.on_ench();
  },
});

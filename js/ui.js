'use strict';
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];

const UI = {
  cur: null, stack: [], sel: null, vaultOpen: false, safeL: 0,

  init() {
    document.addEventListener('click', e => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      Snd.init(); Snd.play('select');
      this.act(b.dataset.act, b);
    });
    $$('[data-set]').forEach(inp => inp.addEventListener('change', () => {
      Save.data.set[inp.dataset.set] = inp.checked; Save.write(); Snd.applySettings(); this.syncAuto();
    }));
    this.initTouch();
    this.show('title');
    Snd.startMusic('title');
  },

  // ---------- screens ----------
  show(name, push) {
    if (push && this.cur) this.stack.push(this.cur); else if (!push) this.stack = [];
    $$('.screen').forEach(s => s.classList.remove('show'));
    this.cur = name;
    if (name) { const el = $('#s-' + name); el.classList.add('show'); this['on_' + name] && this['on_' + name](); }
    const inGame = G.state === 'play' || G.state === 'paused' || G.state === 'dead';
    $('#hud').classList.toggle('hidden', !inGame || name === 'title' || name === 'classes' || name === 'heroes');
    $$('.goldCount').forEach(e => e.textContent = Save.data.gold);
    $('#hud').classList.toggle('covered', !!name);
    Input.reset(); this.hideKnobs();
  },
  back() {
    const prev = this.stack.pop();
    if (prev) this.show(prev, false), this.stack.length = 0;
    else if (this.cur === 'inv') this.closeInventory();
    else if (G.state === 'paused' || this.cur === 'pause') this.resume();
    else this.show(G.state === 'play' ? null : 'title');
  },
  act(a, el) {
    switch (a) {
      case 'heroes': this.show('heroes'); break;
      case 'guide': this.show('guide', true); break;
      case 'pets': this.openPets(G.state === 'paused' ? false : !!G.player && G.state === 'play'); break;
      case 'closepets': this.closePets(); break;
      case 'closeshop': this.closeShop(); break;
      case 'closeboard': this.closeBoard(); break;
      case 'closeench': this.closeEnchanter(); break;
      case 'title': G.state = 'menu'; G.map = null; this.show('title'); Snd.startMusic('title'); break;
      case 'help': this.show('help', true); break;
      case 'settings': this.show('settings', true); break;
      case 'back': this.back(); break;
      case 'resume': this.resume(); break;
      case 'recall': this.resume(); G.recall(); break;
      case 'savequit': G.save(); G.state = 'menu'; G.map = null; this.show('title'); Snd.startMusic('title'); break;
      case 'retire': this.confirm('Retire this hero?', 'They will be gone forever, as if they had died. You will still earn gold.', () => { this.show(null); G.state = 'play'; G.player.hp = 0; G.player.dead = true; G.onDeath('Retired'); }); break;
      case 'reset': this.confirm('Erase ALL data?', 'All heroes, the Vault, gold and settings will be deleted. This cannot be undone.', () => { Save.reset(); location.reload(); }); break;
      case 'closeinv': this.closeInventory(); break;
      case 'closemap': this.closeMap(); break;
      case 'pick': this.pickClass(el.dataset.cls); break;
      case 'playhero': this.playHero(+el.dataset.i); break;
      case 'delhero': {
        const idx = +el.dataset.i, c = Save.data.chars[idx];
        this.confirm('Delete this hero?', `Your ${CLASSES[c.cls].name} (level ${c.level}) and everything they carry will be gone forever. The Vault is kept.`, () => { Save.data.chars = Save.data.chars.filter((x, k) => k !== idx); Save.write(); this.show('heroes'); });
        break;
      }
      case 'newslot': this.show('classes', true); break;
      case 'buyslot': {
        const cost = Save.slotUpgradeCost();
        if (cost == null) break;
        if (Save.data.gold < cost) { this.toast(`You need ${cost} gold`, '#ffd23a'); Snd.play('error'); break; }
        Save.addGold(-cost); Save.data.charSlots++; Save.write(); Snd.play('level'); this.toast('New hero slot unlocked!', '#ffd23a'); this.show('heroes');
        break;
      }
      case 'buyvault': {
        const cost = Save.vaultUpgradeCost();
        if (cost == null) break;
        if (Save.data.gold < cost) { this.toast(`You need ${cost} gold`, '#ffd23a'); Snd.play('error'); break; }
        Save.addGold(-cost); for (let i = 0; i < 4; i++) Save.data.vault.push(null); Save.write(); Snd.play('level'); this.toast('Vault expanded by 4 slots!', '#ffd23a'); this.renderInv();
        break;
      }
    }
  },
  confirm(title, text, yes) {
    $('#confirmTitle').textContent = title; $('#confirmText').textContent = text;
    $('#confirmYes').onclick = () => { Snd.play('select'); yes(); };
    this.show('confirm', true);
  },
  pause() { if (G.state !== 'play') return; G.state = 'paused'; Snd.duck(true); this.show('pause'); },
  resume() { if (G.state === 'paused') G.state = 'play'; Snd.duck(false); this.show(null); },

  on_title() {
    const d = Save.data;
    $('#btnPlay').textContent = d.chars.length ? 'Play' : 'New Hero';
    { const sea = curSeason(); $('#titleSeason').innerHTML = `<b style="color:${STAT_COL[sea.buff]}">${sea.name}</b>  ·  ${seasonText(sea)}  ·  ends in ${seasonLeft(sea)}`; }
    $('#titleFoot').textContent = `Gold: ${d.gold}  ·  Dust: ${d.dust || 0}  ·  Heroes: ${d.chars.length}/${d.charSlots}  ·  Fallen: ${d.deaths}  ·  Saved on this device, works offline`;
  },
  on_heroes() {
    const d = Save.data, list = $('#heroList'); list.innerHTML = '';
    for (let i = 0; i < d.charSlots; i++) {
      const c = d.chars[i], card = document.createElement('div');
      card.className = 'ccard hero';
      if (c) {
        const cv = document.createElement('canvas'); cv.width = 168; cv.height = 168; drawClassPortrait(cv, c.cls); card.appendChild(cv);
        const w = c.equip.weapon;
        card.insertAdjacentHTML('beforeend', `<div class="nm">${CLASSES[c.cls].name}</div><div class="lv">Level ${c.level}</div>
          <div class="ds">${w ? w.name : 'No weapon'}<br>${c.kills} kills · ${c.bossKills} bosses</div>
          <button class="gold" data-act="playhero" data-i="${i}">Play</button><button class="small danger" data-act="delhero" data-i="${i}">Delete</button>`);
      } else {
        card.classList.add('empty');
        card.insertAdjacentHTML('beforeend', `<div class="plus">+</div><div class="nm">Empty slot</div><div class="ds">Start a new hero of any class.</div><button class="gold" data-act="newslot">New hero</button>`);
      }
      list.appendChild(card);
    }
    const cost = Save.slotUpgradeCost();
    if (cost != null) {
      const card = document.createElement('div'); card.className = 'ccard hero empty';
      card.innerHTML = `<div class="plus">&#128274;</div><div class="nm">Locked slot</div><div class="ds">Unlock another hero slot (up to ${SLOT_MAX}).</div><button class="${d.gold >= cost ? 'gold' : ''}" data-act="buyslot"><i class="coin-ico"></i> ${cost}</button>`;
      list.appendChild(card);
    }
  },
  playHero(i) {
    const c = Save.data.chars[i]; if (!c) return;
    Save.data.cur = i; Save.write();
    this.show(null); G.startCharacter(c); this.syncHud();
  },
  on_settings() { $$('[data-set]').forEach(i => i.checked = !!Save.data.set[i.dataset.set]); },
  on_classes() {
    const list = $('#classList'); list.innerHTML = '';
    for (const k in CLASSES) {
      const c = CLASSES[k];
      const card = document.createElement('div'); card.className = 'ccard';
      const cv = document.createElement('canvas'); cv.width = 168; cv.height = 168; drawClassPortrait(cv, k);
      card.appendChild(cv);
      const bars = STATS.filter(s => s !== 'hp' && s !== 'mp').map(s => `<span>${STAT_SHORT[s]}</span><i style="width:${Math.round(c.cap[s] / 80 * 100)}%;background:${STAT_COL[s]}"></i>`).join('');
      card.insertAdjacentHTML('beforeend', `<div class="nm">${c.name}</div><div class="ds">${c.desc}</div><div class="sb">${bars}</div>
        <div class="best">${Save.data.best[k] ? 'Best level: ' + Save.data.best[k] : '&nbsp;'}</div>
        <button class="gold" data-act="pick" data-cls="${k}">Choose</button>`);
      list.appendChild(card);
    }
  },
  pickClass(k) {
    const d = Save.data;
    if (d.chars.length >= d.charSlots) { this.toast('All hero slots are full. Delete a hero or buy a new slot.', '#ffd23a'); Snd.play('error'); this.show('heroes'); return; }
    const ch = newCharacter(k);
    d.chars.push(ch); d.cur = d.chars.length - 1; Save.write();
    this.show(null);
    G.startCharacter(ch);
    this.syncHud();
  },
  showDeath(d) {
    $('#deathStats').innerHTML = `<span>Hero</span><b>${CLASSES[d.cls].name}</b><span>Level</span><b>${d.level}</b><span>Monsters slain</span><b>${d.kills}</b><span>Bosses slain</span><b>${d.bosses}</b><span>Killed by</span><b>${d.by || '?'}</b><span>Gold earned</span><b>+${d.gold}</b>`;
    this.show('death');
  },

  // ---------- toasts & banners ----------
  toast(msg, col = '#fff') {
    const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; t.style.color = col;
    $('#toasts').appendChild(t); setTimeout(() => t.remove(), 3300);
    while ($('#toasts').children.length > 4) $('#toasts').firstChild.remove();
  },
  banner(title, sub) {
    const b = $('#banner'); b.querySelector('b').textContent = title; b.querySelector('span').textContent = sub || '';
    b.classList.remove('show'); void b.offsetWidth; b.classList.add('show');
  },

  // ---------- HUD ----------
  syncHud() {
    const p = G.player; if (!p) return;
    $('#bHp b').textContent = p.char.pots.hp; $('#bMp b').textContent = p.char.pots.mp;
    const ab = p.char.equip.ability, img = $('#bAbil img');
    if (ab) { const u = itemIconURL(ab); if (img.getAttribute('src') !== u) img.src = u; $('#bAbil .cost').textContent = ab.a.mp; }
    else { img.removeAttribute('src'); $('#bAbil .cost').textContent = ''; }
    $('#bAbil').classList.toggle('nomana', !ab || p.mp < ab.a.mp);
    this.syncAuto();
  },
  syncAuto() { $('#bAuto').classList.toggle('active', !!Save.data.set.autoaim); },
  toggleAuto() { Save.data.set.autoaim = !Save.data.set.autoaim; Save.write(); this.syncAuto(); this.toast('Auto aim ' + (Save.data.set.autoaim ? 'on' : 'off')); },
  updateContext() {
    this.syncHud();
    const it = G.state === 'play' ? G.interactTarget() : null;
    const btn = $('#bAction');
    btn.classList.toggle('hidden', !it || this.cur);
    if (it) btn.textContent = it.label;
    const bag = G.state === 'play' && !this.cur ? G.nearestBag() : null;
    this.renderBagBar(bag);
  },
  renderBagBar(bag) {
    const bar = $('#bagBar');
    if (!bag) { bar.classList.add('hidden'); this.bagShown = null; return; }
    bar.classList.remove('hidden');
    const key = bag.id + ':' + bag.items.map(i => i.id).join(',');
    if (key === this.bagShown) return;
    this.bagShown = key;
    const sl = bar.querySelector('.slots'); sl.innerHTML = '';
    for (const it of bag.items) {
      const d = this.slotEl(it);
      d.onclick = () => this.takeFromBag(bag, it);
      sl.appendChild(d);
    }
  },
  takeFromBag(bag, it) {
    const c = G.player.char;
    if (it.kind === 'potion') {
      if (c.pots[it.pot] >= 6) { this.toast('Potion belt full (6)'); Snd.play('error'); return; }
      c.pots[it.pot]++;
    } else {
      const i = c.inv.indexOf(null);
      if (i < 0) { this.toast('Backpack full'); Snd.play('error'); return; }
      c.inv[i] = it;
    }
    bag.items.splice(bag.items.indexOf(it), 1);
    Snd.play('pickup');
    if (itemLook(it) !== 'common') this.toast(it.name, RARITY[itemLook(it)].col);
    this.bagShown = null; this.updateContext(); G.save();
  },
  takeAllFromBag() { const b = G.nearestBag(); if (!b) return; for (const it of [...b.items]) { const before = b.items.length; this.takeFromBag(b, it); if (b.items.length === before) break; } },

  slotEl(it, label) {
    const d = document.createElement('div');
    d.className = 'slot' + (it ? ' r-' + itemLook(it) : '');
    if (it) {
      const img = new Image(); img.src = itemIconURL(it); img.draggable = false; d.appendChild(img);
      if (G.player && (it.kind === 'weapon' || it.kind === 'ability' || it.kind === 'armor') && !canEquip(G.player.cls, it)) d.classList.add('cant');
      if (it.w || it.a) { const st = itemScale(it); d.insertAdjacentHTML('beforeend', `<span class="sct" style="color:${STAT_COL[st]}">${STAT_SHORT[st]}</span>`); }
      if (it.slots && it.slots.length) d.insertAdjacentHTML('beforeend', `<span class="pips">${it.slots.map(e => `<i${e ? ` style="background:${STAT_COL[e.s]}"` : ''}></i>`).join('')}</span>`);
    } else if (label) d.innerHTML = `<span class="lbl">${label}</span>`;
    return d;
  },

  // ---------- inventory ----------
  openInventory(vault) {
    if (!G.player || G.player.dead) return;
    this.vaultOpen = !!vault; this.sel = null;
    if (G.state === 'play') G.state = 'paused';
    this.show('inv');
  },
  closeInventory() { this.sel = null; if (G.state === 'paused') G.state = 'play'; this.show(null); G.player.recompute(); G.save(); },
  on_inv() { this.renderInv(); },
  renderInv() {
    const p = G.player, c = p.char;
    p.recompute();
    drawClassPortrait($('#invPortrait'), c.cls);
    $('#invName').textContent = CLASSES[c.cls].name;
    $('#invLevel').textContent = `Level ${c.level}` + (c.level < MAX_LEVEL ? `  ·  ${Math.floor(c.xp)}/${xpFor(c.level)} xp` : `  ·  MAX  ·  Bonus ${Math.floor(c.xp)}/${BONUS_XP}${c.bonus ? ` (×${c.bonus})` : ''}`);
    const cap = CLASSES[c.cls].cap;
    $('#statList').innerHTML = STATS.map(s => {
      const base = c.stats[s], tot = p.st[s], bonus = Math.round(tot - base), sea = curSeason();
      const mark = s === sea.buff ? ' <span class="sup">▲</span>' : s === sea.cost ? ' <span class="sdn">▼</span>' : '';
      return `<span>${STAT_NAMES[s]}${mark}</span><b class="${base >= cap[s] ? 'max' : ''}">${Math.round(tot)}${bonus ? ` <em>(${bonus > 0 ? '+' : ''}${bonus})</em>` : ''}</b>`;
    }).join('') + `<span>Kills</span><b>${c.kills}</b>`;
    { const sea = curSeason(); $('#invSeason').innerHTML = `<b style="color:${STAT_COL[sea.buff]}">${sea.name}</b> · ${seasonText(sea)} · ${seasonLeft(sea)} left · <span style="color:${DUST_COL}">${Save.data.dust || 0} dust</span>`; }
    const eq = $('#equipSlots'); eq.innerHTML = '';
    for (const k of ['weapon', 'ability', 'armor', 'ring']) {
      const d = this.slotEl(c.equip[k], k); d.onclick = () => this.select({ where: 'equip', key: k }); eq.appendChild(d);
      if (this.isSel('equip', k)) d.classList.add('sel');
    }
    const iv = $('#invSlots'); iv.innerHTML = '';
    c.inv.forEach((it, i) => { const d = this.slotEl(it); d.onclick = () => this.select({ where: 'inv', key: i }); if (this.isSel('inv', i)) d.classList.add('sel'); iv.appendChild(d); });
    $('#potHp').textContent = c.pots.hp; $('#potMp').textContent = c.pots.mp;
    $('#invGold').textContent = Save.data.gold;
    const side = $('#sidePane');
    if (this.vaultOpen) {
      side.style.display = '';
      $('#sideTitle').textContent = 'Vault';
      const vc = Save.vaultUpgradeCost();
      const vUsed = Save.data.vault.filter(Boolean).length, vLen = Save.data.vault.length;
      $('#sideHint').innerHTML = `Shared by all heroes, survives death.<br><b>${vUsed}/${vLen} slots used</b>` +
        (vc != null ? ` · upgradable to ${VAULT_MAX}` : ' · max size') +
        (vc != null ? `<br><button class="small ${Save.data.gold >= vc ? 'gold' : ''}" data-act="buyvault">Expand +4 &nbsp;<i class="coin-ico"></i> ${vc}</button>` : '');
      const vs = $('#sideSlots'); vs.innerHTML = '';
      Save.data.vault.forEach((it, i) => { const d = this.slotEl(it); d.onclick = () => this.select({ where: 'vault', key: i }); if (this.isSel('vault', i)) d.classList.add('sel'); vs.appendChild(d); });
    } else {
      const bag = G.nearestBag();
      if (bag) {
        side.style.display = ''; $('#sideTitle').textContent = 'Loot bag'; $('#sideHint').textContent = 'Tap an item to see it.';
        const vs = $('#sideSlots'); vs.innerHTML = '';
        bag.items.forEach((it, i) => { const d = this.slotEl(it); d.onclick = () => this.select({ where: 'bag', key: i, bag }); if (this.isSel('bag', i)) d.classList.add('sel'); vs.appendChild(d); });
      } else side.style.display = 'none';
    }
    this.renderDetail();
  },
  isSel(w, k) { return this.sel && this.sel.where === w && this.sel.key === k; },
  getSel() {
    const s = this.sel; if (!s) return null;
    const c = G.player.char;
    if (s.where === 'equip') return c.equip[s.key];
    if (s.where === 'inv') return c.inv[s.key];
    if (s.where === 'vault') return Save.data.vault[s.key];
    if (s.where === 'bag') return s.bag.items[s.key];
  },
  setSel(v) {
    const s = this.sel, c = G.player.char;
    if (s.where === 'equip') c.equip[s.key] = v;
    else if (s.where === 'inv') c.inv[s.key] = v;
    else if (s.where === 'vault') Save.data.vault[s.key] = v;
    else if (s.where === 'bag') { if (v) s.bag.items[s.key] = v; else s.bag.items.splice(s.key, 1); }
  },
  select(s) {
    const prev = this.sel, prevIt = prev && this.getSel();
    // tap an item, then tap an empty slot to move it there
    if (prevIt && !(prev.where === s.where && prev.key === s.key)) {
      this.sel = s; const target = this.getSel();
      if (!target && s.where !== 'bag') {
        if (s.where === 'equip' && !(canEquip(G.player.cls, prevIt) && KIND[prevIt.type] === s.key)) { this.sel = s; this.renderInv(); return; }
        this.sel = prev; this.setSel(null); this.sel = s; this.setSel(prevIt);
        Snd.play('equip'); this.sel = null; this.renderInv(); G.save(); return;
      }
    }
    this.sel = (prev && prev.where === s.where && prev.key === s.key) ? null : s;
    Snd.play('select', 0.5);
    this.renderInv();
  },
  renderDetail() {
    const det = $('#detail'), it = this.getSel();
    if (!it) { det.innerHTML = ''; return; }
    const p = G.player, c = p.char, s = this.sel;
    let lines = [];
    const rc = RARITY[itemLook(it)].col;
    lines.push(`<div class="nm" style="color:${itemLook(it) === 'common' ? '#fff' : rc}">${it.name}</div>`);
    const U = it.uniq && UNIQUES[it.uniq];
    if (it.kind === 'key') lines.push(`<div>Dungeon Key</div>`); else lines.push(`<div>${enchantable(it) ? rarityTag(it) + ' · ' : ''}${U ? UT_GRADE(U.tier) + ' Mythic · ' : ''}Tier ${it.tier} ${TYPE_NOUN[it.type] || (it.kind === 'essence' ? 'Essence' : 'Potion')}</div>`);
    if (it.w) {
      const w = it.w;
      const wm = canEquip(c.cls, it) ? p.scaleMul(itemScale(it)) : null, wc = STAT_COL[itemScale(it)];
      const dmgTxt = wm == null || Math.abs(w.dmg[1] * wm - w.dmg[1]) < 0.5 ? `${w.dmg[0]}-${w.dmg[1]}` :
        `<b>${Math.round(w.dmg[0] * wm)}-${Math.round(w.dmg[1] * wm)}</b> <span class="svb">(${w.dmg[0]}-${w.dmg[1]} <span style="color:${wc}">${wm > 1 ? '+' : '−'} ${Math.abs(Math.round(w.dmg[0] * wm) - w.dmg[0])}-${Math.abs(Math.round(w.dmg[1] * wm) - w.dmg[1])}</span>)</span>`;
      lines.push(`Damage ${dmgTxt}${w.shots > 1 ? ` × ${w.shots} shots` : ''} · Range ${Math.round(w.range / T)} tiles${w.pierce ? ' · Pierces' : ''}${w.rate !== 1 ? ` · Rate ${Math.round(w.rate * 100)}%` : ''}`);
    }
    if (it.a) lines.push(`Mana cost ${it.a.mp}. ${this.abilityText(it, canEquip(c.cls, it) ? p.scaleMul(itemScale(it)) : null)}`);
    if (it.w || it.a) { const st = itemScale(it); lines.push(`<span style="color:${STAT_COL[st]}">Scales with ${STAT_NAMES[st]}</span>${st === curSeason().buff ? ' <b style="color:#ffe36a">· in season!</b>' : ''}`); }
    const b = it.bonus || {};
    const bs = Object.keys(b).filter(k => b[k]).map(k => `+${Math.round(b[k])} ${STAT_SHORT[k]}`);
    if (bs.length) lines.push(bs.join(' · '));
    if (it.slots && it.slots.length) lines.push('Enchants: ' + it.slots.map(e => e ? `<b style="color:${STAT_COL[e.s]}">${enchantLine(e)}</b>` : '<span style="opacity:.6">◇ empty</span>').join(' · '));
    const note = U ? U.note : it.note;
    if (note) lines.push(`<i style="color:#ffd27a">&#9733; ${note}</i>`);
    if (U) lines.push(`<span style="opacity:.7;font-size:11px">Drops from ${utSources(it.uniq).join(', ')}</span>`);
    if (it.kind === 'essence') {
      const cap = CLASSES[c.cls].cap[it.stat], cur = c.stats[it.stat];
      lines.push(`Drink to permanently raise ${STAT_NAMES[it.stat]} by ${it.stat === 'hp' || it.stat === 'mp' ? 5 : 1}. ${cur >= cap ? '<span class="bad">Already at max.</span>' : `(${Math.round(cur)} / ${cap})`}`);
    }
    if (it.kind === 'potion') lines.push(it.pot === 'hp' ? 'Restores health.' : 'Restores mana.');
    if (it.kind === 'key') { const D = DUNGEONS[it.dkey]; lines.push(`Use it to open a portal to <b style="color:${D.accent}">${D.name}</b> right where you stand (not inside a dungeon). Boss: ${BOSSES[D.boss].name}.`); }
    if (['weapon', 'ability', 'armor'].includes(it.kind) && !canEquip(c.cls, it)) lines.push(`<span class="bad">Your ${CLASSES[c.cls].name} can't use this.</span>`);
    // comparison
    if (s.where !== 'equip' && KIND[it.type] in c.equip && canEquip(c.cls, it)) {
      const cur = c.equip[KIND[it.type]];
      if (cur) {
        const diff = [];
        if (it.w && cur.w) { const a = (it.w.dmg[0] + it.w.dmg[1]) / 2 * it.w.shots * it.w.rate * p.scaleMul(itemScale(it)), bb = (cur.w.dmg[0] + cur.w.dmg[1]) / 2 * cur.w.shots * cur.w.rate * p.scaleMul(itemScale(cur)); diff.push(`<span class="${a >= bb ? 'up' : 'down'}">${a >= bb ? '▲' : '▼'} ${Math.abs(Math.round((a / bb - 1) * 100))}% damage</span>`); }
        const tb = addBonus(addBonus({}, b), enchantBonus(it)), cb = addBonus(addBonus({}, cur.bonus || {}), enchantBonus(cur));
        for (const k of STATS) { const d = Math.round((tb[k] || 0) - (cb[k] || 0)); if (d) diff.push(`<span class="${d > 0 ? 'up' : 'down'}">${d > 0 ? '+' : ''}${d} ${STAT_SHORT[k]}</span>`); }
        if (diff.length) lines.push('vs equipped: ' + diff.join(' '));
      }
    }
    const acts = [];
    const canEq = canEquip(c.cls, it);
    if (s.where === 'equip') { acts.push(['Unequip', 'unequip']); }
    else {
      if (canEq) acts.push(['Equip', 'equip']);
      if (it.kind === 'essence') acts.push(['Drink', 'drink']);
      if (it.kind === 'key' && s.where !== 'vault') acts.push(['Use key', 'usekey']);
      if (it.kind === 'potion') acts.push(['Add to belt', 'belt']);
      if (s.where === 'bag') acts.push(['Take', 'take']);
      if (this.vaultOpen && s.where === 'inv') acts.push(['To vault', 'tovault']);
      if (this.vaultOpen && s.where === 'vault') acts.push(['Take', 'fromvault']);
    }
    if (s.where !== 'equip') acts.push([`Sell ${sellValue(it)}g`, 'drop']);
    det.innerHTML = `<img class="ic" src="${itemIconURL(it)}"><div class="tx">${lines.join('<br>')}</div><div class="acts">${acts.map(([l, a]) => `<button class="small ${a === 'drop' ? 'danger' : a === 'equip' || a === 'drink' || a === 'take' || a === 'usekey' ? 'gold' : ''}" data-ia="${a}">${l}</button>`).join('')}</div>`;
    det.querySelectorAll('[data-ia]').forEach(btn => btn.onclick = () => this.itemAction(btn.dataset.ia));
  },
  // a number after stat scaling: "555 (400 + 155)", with the bonus part in the scaling stat's colour.
  // m = multiplier (null = no hero to scale for, show the base number), dec = decimals
  sv(base, m, col, dec = 0) {
    const f = v => dec ? v.toFixed(dec) : String(Math.round(v));
    if (m == null) return f(base);
    const tot = base * m, ex = tot - base;
    if (Math.abs(ex) < (dec ? 0.05 : 0.5)) return f(base);
    return `<b>${f(tot)}</b> <span class="svb">(${f(base)} <span style="color:${col}">${ex > 0 ? '+' : '−'} ${f(Math.abs(ex))}</span>)</span>`;
  },
  // ability description; pass the hero's multiplier to show what it really does for them.
  // damage scales fully, heals/buffs/durations half as much (same as Player.useAbility)
  abilityText(it, am) {
    const t = it.a.tier, a = it.a, col = STAT_COL[itemScale(it)], soft = am == null ? null : 0.5 + am * 0.5;
    const D = v => this.sv(v, am, col), S = v => this.sv(v, soft, col), Sd = v => this.sv(v, soft, col, 1);
    switch (it.type) {
      case 'quiver': return `Fires ${a.count > 1 ? a.count + ' piercing arrows' : 'a piercing arrow'} for ${D(95 + t * 34)} damage.`;
      case 'orb': return `Explodes for ${D(85 + t * 32)} damage in a ${Math.round((50 + t * 4) * (a.radiusMul || 1) / T * 10) / 10}-tile radius.`;
      case 'shield': return `Ring of ${10 + t + (a.countAdd || 0)} shockwaves for ${D(60 + t * 26)} damage that stun.`;
      case 'relic': return `Heals ${S((65 + t * 24) * (a.healMul || 1))} HP and grants +${10 + t * 2} DEF for 4s.`;
      case 'cloak': return `Invisible for ${Sd((2.6 + t * 0.25) * (a.durMul || 1))}s.`;
      case 'seal': return `Heals ${S((40 + t * 16) * (a.healMul || 1))} HP and gives +${S((6 + t * 1.5) * (a.mightMul || 1))} ATK for 5s.`;
      case 'skull': return `Blast for ${D(70 + t * 28)} damage; heals ${S((15 + t * 8) * (a.drainMul || 1))} HP per enemy hit.`;
      case 'trap': return `Trap bursts after 0.6s for ${D(80 + t * 30)} damage and stuns for ${(1.2 * (a.stunMul || 1)).toFixed(1)}s.`;
      case 'flask': return `Poison cloud deals ${D((40 + t * 18) * (a.dotMul || 1))} damage per second for ${(3 * (a.durMul || 1)).toFixed(1)}s, ignoring defense.`;
      case 'star': return `Throws ${5 + Math.floor(t / 3) + (a.countAdd || 0)} piercing stars for ${D(50 + t * 20)} damage each.`;
      case 'helm': return `Rage for ${Sd((4 + t * 0.2) * (a.durMul || 1))}s: +25% speed and +35% attack rate.`;
    }
    return '';
  },
  firstFree(arr) { return arr.indexOf(null); },
  itemAction(a) {
    const it = this.getSel(), c = G.player.char, s = this.sel;
    switch (a) {
      case 'equip': {
        const slot = KIND[it.type], old = c.equip[slot];
        c.equip[slot] = it;
        this.setSel(old || null);
        if (s.where === 'bag' && !old) { /* removed from bag */ }
        Snd.play('equip'); this.sel = null; break;
      }
      case 'unequip': {
        const i = this.firstFree(c.inv);
        if (i < 0) { this.toast('Backpack full'); Snd.play('error'); return; }
        c.inv[i] = it; c.equip[s.key] = null; Snd.play('equip'); this.sel = null; break;
      }
      case 'drink': {
        const cap = CLASSES[c.cls].cap[it.stat];
        if (c.stats[it.stat] >= cap) { this.toast('That stat is already maxed'); Snd.play('error'); return; }
        c.stats[it.stat] = Math.min(cap, c.stats[it.stat] + (it.stat === 'hp' || it.stat === 'mp' ? 5 : 1));
        c.ess[it.stat] = (c.ess[it.stat] || 0) + 1;
        this.setSel(null); this.sel = null; Snd.play('level');
        this.toast(`${STAT_NAMES[it.stat]} increased!`, STAT_COL[it.stat]); break;
      }
      case 'usekey':
        if (!useKey(it)) return;
        this.setSel(null); this.sel = null; this.closeInventory(); return;
      case 'belt':
        if (c.pots[it.pot] >= 6) { this.toast('Potion belt full (6)'); Snd.play('error'); return; }
        c.pots[it.pot]++; this.setSel(null); this.sel = null; Snd.play('pickup'); break;
      case 'take': {
        const i = this.firstFree(c.inv);
        if (i < 0) { this.toast('Backpack full'); Snd.play('error'); return; }
        c.inv[i] = it; this.setSel(null); this.sel = null; Snd.play('pickup'); break;
      }
      case 'tovault': {
        const i = this.firstFree(Save.data.vault);
        if (i < 0) { this.toast('Vault full'); Snd.play('error'); return; }
        Save.data.vault[i] = it; this.setSel(null); this.sel = null; Snd.play('equip'); break;
      }
      case 'fromvault': {
        const i = this.firstFree(c.inv);
        if (i < 0) { this.toast('Backpack full'); Snd.play('error'); return; }
        c.inv[i] = it; this.setSel(null); this.sel = null; Snd.play('equip'); break;
      }
      case 'drop':
        if (isUT(it) || (enchantable(it) && it.slots.length >= 3)) { this.confirmDrop(it); return; }
        Save.addGold(sellValue(it)); this.setSel(null); this.sel = null; Snd.play('pickup'); break;
    }
    G.player.recompute(); G.save(); this.renderInv();
  },
  confirmDrop(it) {
    const det = $('#detail');
    det.querySelector('.acts').innerHTML = `<button class="small danger" id="reallyDrop">Sell ${it.name} for ${sellValue(it)}g?</button><button class="small" id="noDrop">Keep</button>`;
    $('#reallyDrop').onclick = () => { Save.addGold(sellValue(it)); Snd.play('pickup'); this.setSel(null); this.sel = null; G.save(); this.renderInv(); };
    $('#noDrop').onclick = () => this.renderDetail();
  },

  // ---------- full map & teleport ----------
  openMap() {
    if (G.state !== 'play' || !G.player || G.player.dead) return;
    G.state = 'paused'; Snd.duck(true);
    this.show('map');
  },
  closeMap() { if (G.state === 'paused') G.state = 'play'; Snd.duck(false); this.show(null); },
  on_map() {
    const m = G.map, cv = $('#bigmap');
    $('#mapTitle').textContent = m.kind === 'realm' ? 'The Wilds' : m.name;
    const S = Math.max(2, Math.floor(720 / Math.max(m.w, m.h)));
    cv.width = m.w * S; cv.height = m.h * S;
    const maxW = innerWidth - 120, maxH = innerHeight - 70;
    const k = Math.min(maxW / m.w, maxH / m.h);
    cv.style.width = Math.floor(m.w * k) + 'px'; cv.style.height = Math.floor(m.h * k) + 'px';
    this.mapS = S;
    this.drawBigMap();
    clearInterval(this.mapTimer);
    this.mapTimer = setInterval(() => { if (this.cur === 'map') this.drawBigMap(); else clearInterval(this.mapTimer); }, 250);
  },
  drawBigMap() {
    const m = G.map, cv = $('#bigmap'), g = cv.getContext('2d'), S = this.mapS;
    g.imageSmoothingEnabled = false;
    g.drawImage(G.minimapImg, 0, 0, cv.width, cv.height);
    const u = Math.max(2, Math.round(S * 0.9));
    const dot = (x, y, col, r) => { const px = Math.floor(x / T * S), py = Math.floor(y / T * S); g.fillStyle = '#140e1e'; g.fillRect(px - r - 1, py - r - 1, r * 2 + 3, r * 2 + 3); g.fillStyle = col; g.fillRect(px - r, py - r, r * 2 + 1, r * 2 + 1); };
    if (m.kind === 'realm') {
      // label each region at the middle of its arc (average direction and distance from the center)
      if (!m.labels) {
        const acc = {}, hx = m.w / 2, hy = m.h / 2;
        for (let y = 0; y < m.h; y += 3) for (let x = 0; x < m.w; x += 3) {
          const z = m.zone[y * m.w + x]; if (z === 255) continue;
          const dx = x - hx, dy = y - hy, d = Math.hypot(dx, dy) || 1, a = acc[z] || (acc[z] = { c: 0, s: 0, d: 0, n: 0 });
          a.c += dx / d; a.s += dy / d; a.d += d; a.n++;
        }
        m.labels = Object.entries(acc).map(([z, a]) => {
          const ang = Math.atan2(a.s, a.c), r = Math.hypot(a.c, a.s) / a.n < 0.2 ? 0 : a.d / a.n;
          return { z: +z, x: hx + Math.cos(ang) * r, y: hy + Math.sin(ang) * r };
        });
      }
      const sc = Math.max(1, Math.round(8 / (7 * ((cv.clientWidth / cv.width) || 1))));   // about 8 screen px tall
      const placed = [];
      for (const l of m.labels) {
        const c = Pix.textCanvas(ZONES[l.z].name, '#ffffff'), w = c.width * sc, h = c.height * sc;
        let x = clamp(Math.round(l.x * S - w / 2), 2, cv.width - w - 2), y = Math.round(l.y * S - h / 2);
        // keep labels from overlapping each other
        for (let k = 0; k < 6 && placed.some(b => x < b.x + b.w && b.x < x + w && y < b.y + b.h + 2 && b.y < y + h + 2); k++) y += h + 3;
        placed.push({ x, y, w, h });
        g.drawImage(c, x, y, w, h);
      }
    }
    for (const b of G.bags) dot(b.x, b.y, b.color, u);
    for (const pt of G.portals) dot(pt.x, pt.y, pt.color, u + 1);
    if (G.chest) dot(G.chest.x, G.chest.y, '#e0b040', u);
    for (const e of G.enemies) if (e.isBoss) dot(e.x, e.y, '#ff2a2a', u + 2);
    const blink = Math.floor(performance.now() / 300) % 2;
    dot(G.player.x, G.player.y, blink ? '#ffffff' : '#ffe36a', u + 1);
  },
  mapTap(e) {
    const m = G.map, cv = $('#bigmap'), r = cv.getBoundingClientRect();
    const tx = Math.floor((e.clientX - r.left) / r.width * m.w), ty = Math.floor((e.clientY - r.top) / r.height * m.h);
    // nearest walkable tile to the tap
    let best = null;
    for (let rad = 0; rad <= 8 && !best; rad++) {
      let bd = Infinity;
      for (let y = ty - rad; y <= ty + rad; y++) for (let x = tx - rad; x <= tx + rad; x++) {
        if (Math.max(Math.abs(x - tx), Math.abs(y - ty)) !== rad || !m.walkable(x, y)) continue;
        const d = (x - tx) ** 2 + (y - ty) ** 2; if (d < bd) { bd = d; best = { x, y }; }
      }
    }
    if (G.arena || G.map.sealed || (G.map.arena && !G.map.done)) { this.toast('A barrier blocks your teleport. Win the fight first!', '#ff9a8a'); Snd.play('error'); return; }
    if (!best) { this.toast("Can't teleport there", '#ff9a8a'); Snd.play('error'); return; }
    const p = G.player;
    G.burst(p.x, p.y - 12, '#c49cff', 18, 140);
    p.x = best.x * T + T / 2; p.y = best.y * T + T / 2;
    G.eshots = G.eshots.filter(s => Math.hypot(s.x - p.x, s.y - p.y) > 200);
    G.cam.x = p.x - G.vw / 2; G.cam.y = p.y - 12 - G.vh / 2;
    G.burst(p.x, p.y - 12, '#c49cff', 24, 160);
    G.parts.push({ t: 'ring', x: p.x, y: p.y - 10, life: 0.5, max: 0.5, r: 50, c: '#c49cff' });
    Snd.play('portal');
    this.closeMap();
    G.drawMinimap();
  },

  // ---------- touch controls ----------
  hideKnobs() { $('#knobL').classList.remove('on'); $('#knobR').classList.remove('on'); },
  initTouch() {
    const R = 50;
    const knob = (zone, kEl, onMove, onEnd) => {
      let id = null, ox = 0, oy = 0;
      const inner = kEl.querySelector('i');
      zone.addEventListener('pointerdown', e => {
        if (id !== null || e.pointerType === 'mouse') return; Snd.init();
        id = e.pointerId; ox = e.clientX; oy = e.clientY;
        try { zone.setPointerCapture(id); } catch (_) {}
        kEl.style.left = ox + 'px'; kEl.style.top = oy + 'px'; kEl.classList.add('on'); inner.style.transform = '';
        onMove(0, 0, true, 0, 0, ox, oy); e.preventDefault();
      });
      zone.addEventListener('pointermove', e => {
        if (e.pointerId !== id) return;
        let dx = e.clientX - ox, dy = e.clientY - oy;
        const d = Math.hypot(dx, dy);
        if (d > R) { dx *= R / d; dy *= R / d; }
        inner.style.transform = `translate(${dx}px,${dy}px)`;
        onMove(dx / R, dy / R, false, e.clientX - ox, e.clientY - oy);
      });
      const end = e => { if (e.pointerId !== id) return; id = null; kEl.classList.remove('on'); onEnd(); };
      zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end);
    };
    knob($('#zoneL'), $('#knobL'), (x, y) => { const m = Math.hypot(x, y); const k = m < 0.15 ? 0 : Math.min(1, (m - 0.15) / 0.75) / (m || 1); Input.stickL.x = x * k; Input.stickL.y = y * k; }, () => { Input.stickL.x = Input.stickL.y = 0; });
    // right side: touching shoots toward your finger; dragging turns it into an aim stick
    knob($('#zoneR'), $('#knobR'), (x, y, start, rx, ry, cx, cy) => {
      if (start) {
        const p = G.player; if (!p) return;
        const psx = (p.x - G.cam.x) * G.cssScale, psy = (p.y - 11 - G.cam.y) * G.cssScale;
        Input.stickR.active = true; Input.stickR.ang = Math.atan2(cy - psy, cx - psx);
        return;
      }
      if (Math.hypot(rx, ry) > 14) { Input.stickR.active = true; Input.stickR.ang = Math.atan2(ry, rx); }
    }, () => { Input.stickR.active = false; });
    const tap = (sel, fn) => $(sel).addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); Snd.init(); fn(); });
    tap('#bAbil', () => { if (G.state === 'play') Input.abilityPressed = true; });
    tap('#bHp', () => { if (G.state === 'play' && G.player.usePotion('hp')) this.syncHud(); });
    tap('#bMp', () => { if (G.state === 'play' && G.player.usePotion('mp')) this.syncHud(); });
    tap('#bAuto', () => this.toggleAuto());
    tap('#bAction', () => G.interact());
    tap('#bInv', () => this.openInventory(false));
    tap('#bHome', () => { if (G.map && G.map.kind !== 'hub') G.recall(); });
    tap('#bPause', () => this.pause());
    tap('#bTakeAll', () => this.takeAllFromBag());
    tap('#mini', () => this.openMap());
    $('#bigmap').addEventListener('pointerdown', e => { e.preventDefault(); this.mapTap(e); });
    // desktop mouse aim/fire on the canvas area
    const cv = G.canvas;
    const pos = e => { Input.mouse.x = e.clientX / G.cssScale; Input.mouse.y = e.clientY / G.cssScale; };
    addEventListener('pointermove', e => { if (e.pointerType === 'mouse') pos(e); });
    for (const z of [$('#zoneL'), $('#zoneR')]) {
      z.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') { this.hideKnobs(); pos(e); Input.mouse.down = true; Input.stickL.x = Input.stickL.y = 0; Input.stickR.active = false; } }, true);
    }
    addEventListener('pointerup', e => { if (e.pointerType === 'mouse') { Input.mouse.down = false; Input.stickR.active = false; Input.stickL.x = Input.stickL.y = 0; this.hideKnobs(); } });
    document.addEventListener('contextmenu', e => e.preventDefault());
    document.addEventListener('visibilitychange', () => { if (document.hidden) { G.save(); if (G.state === 'play') this.pause(); } });
    addEventListener('pagehide', () => G.save());
  },
};

// ---------- boot ----------
Save.load();
G.init();
UI.init();
Snd.applySettings && Snd.applySettings();
if ('serviceWorker' in navigator && location.protocol !== 'file:') addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));

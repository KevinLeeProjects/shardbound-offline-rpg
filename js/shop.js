'use strict';
// Dungeon keys: buy them at the Key Shop in Haven, use one to open that dungeon's portal right where you stand.
const KEY_PRICE = { belfry: 450, crypt: 600, sanctum: 1500, observatory: 2200, reliquary: 3400, forge: 1200, crucible: 2000, frost: 2400, depths: 2400, throne: 3000, eclipse: 6000 };
function makeKey(dk) { return { id: uid(), type: 'key', kind: 'key', dkey: dk, tier: 0, rarity: 'rare', name: `${DUNGEONS[dk].name} Key`, bonus: {} }; }
function keysOwned(dk) {
  const n = arr => arr.filter(it => it && it.kind === 'key' && it.dkey === dk).length;
  return n(Save.data.vault) + (G.player && !G.player.dead ? n(G.player.char.inv) : 0);
}
function useKey(it) {
  const p = G.player;
  if (!p || p.dead) return false;
  if (G.map.kind === 'dungeon') { UI.toast("Keys can't be used inside a dungeon", '#ff9a8a'); Snd.play('error'); return false; }
  const D = DUNGEONS[it.dkey];
  G.portals.push(new Portal(p.x + 46, p.y - 6, 'dungeon', it.dkey, 120));
  G.burst(p.x + 46, p.y - 30, D.accent, 30, 200); G.shake(4); Snd.play('portal');
  UI.toast(`A portal to ${D.name} opened!`, D.accent);
  return true;
}

// the shop stall in Haven
function drawStall(g) {
  g.fillStyle = '#6a4a2a'; g.fillRect(-20, -14, 40, 14);
  g.fillStyle = '#8a6438'; g.fillRect(-20, -16, 40, 4);
  g.fillStyle = '#4a3020'; g.fillRect(-18, -34, 3, 20); g.fillRect(15, -34, 3, 20);
  for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? '#ffe36a' : '#c03a3a'; g.beginPath(); g.moveTo(-22 + i * 8.8, -34); g.lineTo(-22 + (i + 1) * 8.8, -34); g.lineTo(-22 + (i + 1) * 8.8, -29); g.quadraticCurveTo(-22 + (i + 0.5) * 8.8, -25, -22 + i * 8.8, -29); g.fill(); }
  g.fillStyle = '#a07a3a'; g.fillRect(-23, -37, 46, 4);
  const keyAt = (x, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, -21, 2.6, 0, TAU); g.fill(); g.fillRect(x + 1, -22, 6, 2); g.fillRect(x + 5, -22, 1.6, 4); };
  keyAt(-14, '#7ab060'); keyAt(-3, '#ff8a3a'); keyAt(8, '#a070ff');
}

Object.assign(UI, {
  openShop(fromGame) {
    if (fromGame) { if (G.state !== 'play') return; G.state = 'paused'; Snd.duck(true); this.show('shop'); }
    else this.show('shop', true);
  },
  closeShop() {
    if (this.stack.length) { this.back(); return; }
    if (G.state === 'paused') G.state = 'play';
    Snd.duck(false); this.show(null);
  },
  on_shop() {
    const list = $('#shopList'); list.innerHTML = '';
    $$('.goldCount').forEach(e => e.textContent = Save.data.gold);
    const order = Object.keys(KEY_PRICE).sort((a, b) => KEY_PRICE[a] - KEY_PRICE[b]);
    for (const dk of order) {
      const D = DUNGEONS[dk], price = KEY_PRICE[dk], own = keysOwned(dk);
      const card = document.createElement('div');
      card.className = 'ccard key';
      card.innerHTML = `<img class="petimg" src="${itemIconURL(makeKey(dk))}"><div class="nm" style="color:${D.accent}">${D.name}</div>
        <div class="rar">${D.arena ? 'Arena' : 'Dungeon'} · loot T${D.tier - 1}-${D.tier}</div>
        <div class="ds">Boss: <b>${BOSSES[D.boss].name}</b><br>Mythics: ${(UT_SOURCES.bosses[D.boss] || []).map(u => UNIQUES[u].name).join(', ') || '-'}${own ? `<br><span class="nx">You own ${own}</span>` : ''}</div>
        <button class="${Save.data.gold >= price ? 'gold' : ''}" data-key="${dk}">Buy <i class="coin-ico"></i> ${price}</button>`;
      list.appendChild(card);
    }
    list.querySelectorAll('[data-key]').forEach(b => b.onclick = () => this.buyKey(b.dataset.key));
  },
  buyKey(dk) {
    const price = KEY_PRICE[dk], d = Save.data;
    if (d.gold < price) { this.toast(`You need ${price} gold`, '#ffd23a'); Snd.play('error'); return; }
    const key = makeKey(dk), inv = G.player && !G.player.dead ? G.player.char.inv : null;
    let i = inv ? inv.indexOf(null) : -1, where = 'backpack';
    if (i >= 0) inv[i] = key;
    else { i = d.vault.indexOf(null); where = 'Vault'; if (i < 0) { this.toast('Backpack and Vault are full', '#ff9a8a'); Snd.play('error'); return; } d.vault[i] = key; }
    Save.addGold(-price); Snd.play('level');
    this.toast(`${key.name} added to your ${where}`, DUNGEONS[dk].accent);
    G.save(); Save.write(); this.on_shop();
  },
});

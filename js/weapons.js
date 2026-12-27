function selectWeapon(i) {
  if (!active() || paused || p.slot === i) return;
  p.tap = 0;
  p.slot = i;
  p.flash = 0;
  p.swing = 0;
  p.lock = Math.max(0.12, p.lock);
  beep(280 + i * 90, 0.09, 'triangle', 130);
}
const loot = {
  health: { name: '+1 HEALTH', color: '#ff746b' },
  haste: { name: 'FAST ATTACK', color: '#ffda64', duration: 8 },
  shield: { name: 'INVINCIBLE', color: '#73e4ff', duration: 3 },
  power: { name: '2x DAMAGE', color: '#e89aff', duration: 8 },
};
let pickups = [];
function dropPickup(o, roll = Math.random()) {
  if (o.king || roll >= 0.12) return;
  const type = Object.keys(loot)[Math.floor(roll / 0.03)];
  pickups.push({ x: o.x, y: o.y, type, life: 10 });
}

function updatePickups(dt) {
  for (const type in p.boosts) p.boosts[type] = Math.max(0, p.boosts[type] - dt);
  p.healed = Math.max(0, p.healed - dt);
  pickups = pickups.filter(item => {
    if ((item.life -= dt) <= 0) return false;
    if (dist(item, p) > 34 || !clear(item, p)) return true;
    if (item.type === 'health') {
      if (p.hp >= 5) return true;
      p.hp++;
      p.healed = 1.2;
    } else {
      p.boosts[item.type] = loot[item.type].duration;
    }
    play('pickup-' + item.type, 0.2);
    return false;
  });
}

function damage(o, n) {
  if (o.hp <= 0) return;
  o.flash = 0.09;
  const wasEnraged = enraged(o);
  const multiplier = stunnedWarden(o) ? 1 + stunBonus : 1;
  o.hp = Math.max(0, o.hp - n * multiplier);
  if (o.hp && !wasEnraged && enraged(o)) {
    o.flare = 0.6;
    play('wardenRoar', o.charge > 0 ? 0.24 : 0.38, 1, stereo(o));
  }
  if (!o.hp) {
    kills++;
    let reward = o.king ? 100 : o.brute ? 25 : o.spitter ? 20 : o.runner ? 15 : 5;
    cash += reward;
    earned += reward;
    bloodSpray(o);
    dropPickup(o);
  }
}
let batReach = 105,
  batArc = Math.PI / 2;
function batHits() {
  let hit = false;
  for (let o of z) {
    if (
      o.hp > 0 &&
      !p.struck?.has(o) &&
      clear(o, p) &&
      dist(p, o) <= batReach + (o.king ? 22 : o.brute ? 10 : 0) &&
      Math.cos(angle(p, o) - p.swingAngle) >= -1e-9
    ) {
      p.struck?.add(o);
      damage(o, p.boosts.power ? 4 : 2);
      hit = true;
    }
  }
  if (hit) play('timber', 0.32, 0.78);
}
// A reload uses the weapon's own timer, so stowing it never interrupts the refill.
function reloadGun() {
  const w = p.weapons[p.slot];
  if (phase !== 'fight' || paused || !w.cap || w.reloading || w.rounds >= w.cap) return;
  w.reloading = true;
  w.wait = w.reload;
  play('scrape', 0.09, 1.65);
}

function combat(dt) {
  for (let w of p.weapons) {
    w.wait = Math.max(0, w.wait - dt);
    if (w.reloading && !w.wait) {
      w.reloading = false;
      w.rounds = w.cap;
      if (w === p.weapons[p.slot]) beep(620, 0.1);
    }
  }
  p.lock -= dt;
  p.flash -= dt;
  p.swing -= dt;
  if (p.roll.left > 0) return;
  let w = p.weapons[p.slot],
    bat = p.slot === 1,
    shotgun = p.slot === 2;
  let auto = keys.Space || (pad.active && pad.buttons[6]) || (bat && p.tap > 0);
  p.tap = Math.max(0, p.tap - dt);
  if (bat && p.swing > 0) batHits();
  let visible = auto ? z.filter((o) => o.hp && clear(o, p)) : [];
  let target = visible.length ? visible.reduce((a, b) => (dist(a, p) < dist(b, p) ? a : b)) : null;
  if (target) p.a = angle(p, target);
  let attack = held || (pad.active && pad.buttons[7]) || (bat ? auto : target && (!shotgun || dist(p, target) <= 275));
  if (w.wait || p.lock > 0 || !attack) return;
  const speed = p.boosts.haste ? 1.5 : 1;
  w.wait = w.interval = w.delay / speed;
  p.lock = 0.12 / speed;
  if (bat) {
    p.struck = new Set();
    p.tap = 0;
    p.swing = 0.23;
    p.swingAngle = p.a;
    play('scrape', 0.15, 1.8);
    batHits();
    return;
  }
  p.flash = 0.085;
  if (!--w.rounds) reloadGun();
  play('blast', shotgun ? 0.46 : 0.32, shotgun ? 0.78 : 1.36, 0, 0, false, 0.38);
  if (shotgun) beep(75, 0.4, 'square', 20);
  for (let i = shotgun ? -4 - levels[2] : 0; i <= (shotgun ? 4 + levels[2] : 0); i++) {
    let a = p.a + (i * 0.083 * 4) / (4 + levels[2]),
      s = shotgun ? 790 : 680;
    bullets.push({
      x: p.x,
      y: p.y,
      vx: s * Math.cos(a),
      vy: s * Math.sin(a),
      damage: p.boosts.power ? 2 : 1,
      life: shotgun ? 0.38 : 1.5,
    });
  }
}
function drawWeapon() {
  if (p.slot === 1) {
    let f = 1 - Math.max(0, p.swing) / 0.23;
    local(0, 0, p.swing > 0 ? p.swingAngle - p.a : 0, () => {
      if (p.swing > 0) {
        for (let i = 0; i < 3; i++) {
          g.beginPath();
          g.arc(0, 0, batReach - 12 - i * 7, -batArc, batArc * (2 * f - 1));
          g.strokeStyle = ['#fff3ba', '#ffc77588', '#ffeecc55'][i];
          g.lineWidth = 4 - i;
          g.stroke();
        }
      }
      local(0, 0, p.swing > 0 ? batArc * (2 * f - 1) : -0.52, () => {
        if (p.swing > 0) g.scale(1 + 0.34 * Math.sin(Math.PI * f), 1);
        paint('#d6924c', 12, -3, 28, -3, 54, -7, 65, -6, 68, -3, 68, 4, 64, 7, 50, 6, 28, 3, 12, 3);
        line('#ffe3a0', 2, 32, -2, 55, -5, 64, -4);
        line('#854327', 1, 39, 1, 54, 3, 61, 2);
        for (let x = 14; x < 28; x += 3) line(pen, 2, x, -3, x + 2, 3);
        oval(17, 1, 5, 5, '#ffbd72');
      });
    });
    return;
  }
  const w = p.weapons[p.slot];
  if (!w.reloading) return drawGun(0);
  const progress = 1 - w.wait / w.reload;
  // Leave the final muzzle flash aligned with its shot, then tuck the gun inward.
  const lift = Math.sin(Math.PI * Math.max(0, (progress - 0.08) / 0.92));
  local(-4 * lift, 0, -0.72 * lift, () => drawGun(progress));
}

function drawGun(progress) {
  const shotgun = p.slot === 2;
  if (shotgun) {
    paint('#72392a', 9, -5, 28, -6, 35, -3, 35, 6, 10, 6);
    paint('#485365', 22, -5, 56, -5, 56, 2, 49, 2, 49, 5, 22, 5);
    line('#d0d5c0', 1.6, 24, -3, 54, -3);
    g.save();
    const rack = Math.max(0, 1 - Math.abs(progress - 0.88) / 0.09);
    g.translate(-8 * rack, 0);
    paint('#bf6a32', 25, 0, 42, -1, 43, 6, 26, 7);
    for (let x = 28; x < 42; x += 4) line(pen, 1, x, 1, x, 5);
    g.restore();
    dot(52, -5, 2, red);
  } else {
    paint('#495966', 11, -4, 32, -5, 34, -3, 34, 4, 10, 4);
    line('#cfdfcc', 1.6, 16, -2, 31, -3);
    line(pen, 3, 28, -4, 28, 4);
  }
  if (progress > 0) drawReloadHand(progress, shotgun);
  if (p.flash > 0)
    local(shotgun ? 56 : 34, 0, 0, () => {
      if (shotgun) g.scale(1.6, 1.6);
      glow(4, 0, 67, '#ffb337dd');
      poly('#fff1ad', 0, 0, 9, -9, 7, -3, 26, 1, 7, 4, 8, 9);
    });
}
function drawReloadHand(progress, shotgun) {
  const feed = Math.min(1, Math.max(0, (progress - 0.1) / 0.68));
  const cycles = shotgun ? p.weapons[2].cap - p.weapons[2].rounds : 1;
  const reach = Math.sin(Math.PI * feed * cycles) ** 2;
  const x = (shotgun ? 25 : 16) - 13 * reach;
  const y = 7 + 22 * reach;
  line(pen, 12, -8, 12, 2, 20, x, y);
  line('#385a60', 8, -8, 12, 2, 20, x, y);
  line('#89adad', 1.5, -8, 15, 2, 23, x, y + 3);
  if (reach > 0.05) {
    box(x - 4, y - 11, 8, 13, pen);
    box(x - 3, y - 10, 6, 11, shotgun ? '#cc3826' : '#8999a6');
    box(x - 3, y - 10, 6, 3, '#ffcf71');
  }
  oval(x, y, 6, 5, '#ac7653');
}
function moveBullets(dt) {
  bullets = bullets.filter((b) => {
    if ((b.life -= dt) <= 0) return false;
    let prev = { x: b.x, y: b.y };
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (!clear(prev, b)) return false;
    let hit = z.find((o) => o.hp && dist(o, b) < (o.king ? 39 : o.brute ? 28 : 19) && clear(o, b));
    if (hit) {
      damage(hit, b.damage || 1);
      return false;
    }
    return b.x > 60 * scale && b.x < 900 * scale && b.y > 90 * scale && b.y < 550 * scale;
  });
}

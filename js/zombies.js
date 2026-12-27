function spawnEnemy(wardenGate = null) {
  const king = !!wardenGate;
  const open = gates.filter(q => !q.done);
  const q = wardenGate || open[Math.floor(rand() * open.length)];
  waveCount++;
  let runner = !king && night >= 3 && waveCount % [0, 0, 0, 10, 7, 5][night] === 0;
  let brute = !king && !runner && night >= 2 && waveCount % [0, 0, 9, 8, 6, 4][night] === 0;
  const spitter = !king && !runner && !brute && night >= 4 && waveCount % 9 === (night === 4 ? 4 : 2);
  const mode = difficulties[runMode];
  let hp = king ? mode.wardenHp : brute ? 8 : spitter ? 4 : 2;
  let speed = king
    ? 118
    : brute
      ? 47 + night * 3
      : runner
        ? 270 + 20 * (night - 3)
        : (64 + rand() * 30 + (30 - time) * 1.7) * nights[night - 1].speed;
  let o = { x: q.x, y: q.y, hp, maxHp: hp, runner, brute, king, speed, flash: 0, a: angle(q, p) };
  if (spitter) Object.assign(o, { spitter, speed: 88, cool: 0.9, windup: 0 });
  if (!king) o.speed *= mode.speed;
  let targets = gates.filter((v) => v.done && !v.attacker);
  let busy = gates.filter((v) => v.attacker).length;
  if (!king && !spitter && targets.length && busy < (night >= 3 ? 2 : 1) && (waveCount % 4 === 3 || brute)) {
    besiege(targets[Math.floor(rand() * targets.length)], o);
  } else {
    if (king && q.broken) {
      q.age = 0;
      knock(q, true, true);
    }
    breach(q);
    z.push(o);
  }
  if (king) {
    boss = o;
    o.charge = 0;
    o.cool = 0;
  }
  // Preserve the lighter spawn rate in the latter part of the final wave.
  const spacing = night === nights.length && time <= 22 ? 1.8 : 1;
  spawn = (spacing * (0.33 + 0.023 * time)) / (nights[night - 1].rate * mode.rate);
}
const enraged = o => o.king && o.hp <= o.maxHp / 2;
const slamWindup = 0.95;
const slamCue = 0.3;
function slam(o, dt) {
  o.cool -= dt;
  if (o.charge > 0) {
    const before = o.charge;
    o.charge = Math.max(0, o.charge - dt);
    if (before > slamCue && o.charge <= slamCue)
      play('slamClank', 0.25, 1, stereo(o));
    if (!o.charge) {
      // Shorten recovery only. The chase interval and both warning cues stay fixed.
      o.cool = enraged(o) ? 2.5 : 2.8;
      slamFx = 0.32;
      beep(128, 0.46, 'square', 22);
      impactDebris(o);
      if (clear(o, p) && dist(o, p) <= slamRadius) hurt(2);
    }
    return true;
  }
  if (o.cool > 1.95) return true;
  if (o.cool <= 0 && dist(o, p) < 135 && clear(o, p)) {
    o.charge = slamWindup;
    o.a = angle(o, p);
    play('slamGrowl', 0.28, 1, stereo(o));
    return true;
  }
  return false;
}
const rushWindup = 0.8;
const rushCue = 0.24;
const crashStun = 1.5;
const stunWarning = 0.6;
const stunnedWarden = o => o.king && o.stun > 0;
const stunBonus = 0.5;
function insideRushBounds(o) {
  return o.x >= 85 * scale && o.x <= 875 * scale && o.y >= 117 * scale && o.y <= 517 * scale;
}
function wardenRush(o, dt) {
  o.rushCooldown = Math.max(0, (o.rushCooldown || 0) - dt);
  if (o.stun > 0) {
    const before = o.stun;
    o.stun = Math.max(0, before - dt);
    if (before > stunWarning && o.stun <= stunWarning)
      o.restartCue = play('coilRestart', 0.27, 1, stereo(o), 0, false, 0);
    return true;
  }
  if (!o.rush) {
    // Slam owns close range and its recovery. Lock the heading before the warning.
    if (!enraged(o) || o.charge || o.cool > 0 || o.rushCooldown || o.flare) return false;
    if (!insideRushBounds(o)) return false;
    const range = dist(o, p);
    if (range < 175 || range > 490 || !clear(o, p, 12)) return false;
    o.a = angle(o, p);
    o.rush = { windup: rushWindup, remaining: range + 85 };
    play('coilRise', 0.27, 1, stereo(o));
    return true;
  }
  const rush = o.rush;
  if (rush.windup > 0) {
    const before = rush.windup;
    rush.windup = Math.max(0, before - dt);
    if (before > rushCue && rush.windup <= rushCue) play('coilSnap', 0.3, 1, stereo(o));
    if (!rush.windup) play('scrape', 0.32, 1.4, stereo(o));
    return true;
  }

  const travel = Math.min(rush.remaining, 860 * dt);
  const next = { x: o.x + travel * Math.cos(o.a), y: o.y + travel * Math.sin(o.a) };
  const blocked = !clear(o, next, 12) || !insideRushBounds(next);
  if (!blocked) {
    Object.assign(o, next);
    rush.remaining -= travel;
    if (!rush.hit && dist(o, p) < 47 && clear(o, p)) {
      rush.hit = true;
      hurt(2);
    }
  }
  if (blocked || rush.remaining <= 0) {
    if (blocked) {
      o.stun = crashStun;
      play('wallCrash', 0.46, 1, stereo(o), 0, false, 0.38);
      impactDebris(o, true);
    }
    o.rush = null;
    o.rushCooldown = 5;
    // A crash replaces the ordinary 0.75s recovery, then pursuit resumes.
    o.cool = blocked ? 1.95 : 2.7;
  }
  return true;
}

function wardenCrown() {
  paint('#997646', -5, -12, -18, -17, -11, -6, -23, 0, -11, 6, -18, 17, -5, 12);
  line(gold, 1, -8, -11, -8, 11);
  line(gold, 1, -19, 0, -12, -3);
  diamond(-10, 0, 3, '#a52043');
}

// One clock drives the sound, inscriptions and discharge, even with audio muted.
function advanceHeartbeat(o, dt) {
  const before = o.heartbeat || 0;
  o.flare = Math.max(0, (o.flare || 0) - dt);
  o.heartbeat = before + dt * (enraged(o) ? 1.5 : 1);
  for (const offset of [0.8, 0.98]) {
    if (Math.floor(before - offset) < Math.floor(o.heartbeat - offset))
      play('heart', offset === 0.8 ? 0.13 : 0.08, offset === 0.8 ? 0.94 : 1.18, stereo(o));
  }
}

function wardenCoil(age, power, side) {
  line('#281b24', 4, -14, 18, -9, 23, 3, 23);
  line('#b46a37', 2, -14, 18, -9, 23, 3, 23);
  for (const x of [-10, 3]) {
    line(pen, 4, x, 19, x, 25);
    line('#d69b58', 2, x, 19, x, 25);
    dot(x, 23, 2.6, pen);
    dot(x, 23, 1.7, gold);
    if (power) glow(x, 23, 7 * power, '#63deffff');
  }
  if (power < 0.55 || reducedMotion.matches) return;
  const bend = Math.sin(Math.floor(age * 24) * 7 + side) * 3;
  const arc = [-10, 23, -8, 29 + bend, -4, 26, -2, 31 - bend, 3, 23];
  line('#408dff88', 3, ...arc);
  line('#c8faff', 1, ...arc);
  line('#81dfff', 0.6, -4, 26, -5, 31, -3 + bend, 34);
}

// Local coil coordinates keep sparks on the contacts as the Warden straightens.
function restartSparks(left, power, side) {
  const still = reducedMotion.matches;
  const progress = 1 - left / stunWarning;
  const heat = still ? 0.65 : (0.38 + 0.62 * progress) * (0.65 + 0.35 * power);
  for (const x of [-10, 3]) glow(x, 24, 6 + 11 * heat, '#ffb527da');
  if (still) return;

  // Staggered bursts use the stun clock so pause freezes every spark in place.
  const count = 4 + Math.floor(12 * progress ** 2);
  for (let i = 0; i < count; i++) {
    const cycle = progress * 4 + i * 0.618;
    const age = cycle % 1;
    const a = Math.sin(i * 4.7 + side + Math.floor(cycle) * 2.4) * 1.16;
    const x = i % 2 ? 3 : -10;
    const reach = (9 + 24 * heat) * (0.6 + 0.1 * (i % 5));
    const d = reach * age;
    const tail = Math.max(0, d - 3 - 5 * heat);
    const dx = Math.sin(a), dy = Math.cos(a);
    const tipX = x + dx * d, tipY = 24 + dy * d;
    const streak = [x + dx * tail, 24 + dy * tail, tipX, tipY];
    g.save();
    g.globalAlpha *= Math.min(1, (1 - age) * 3);
    line('#ff9b2780', 2.2, ...streak);
    line(i % 3 ? '#fff2aa' : '#b2faff', 0.95, ...streak);
    dot(tipX, tipY, 0.9, '#fffcee');
    g.restore();
  }
}

function wardenRunePower(o) {
  if (!o.king || o.fallen) return 0;
  if (!stunnedWarden(o)) return runePulse(o.heartbeat || 0);
  if (o.stun > stunWarning) return 0.45;
  if (reducedMotion.matches) return 1;
  // Two dips on the simulation clock, ending at full brightness.
  return 0.61 + 0.39 * Math.cos(tau * 2 * o.stun / stunWarning);
}

function heavy(o) {
  const age = o.heartbeat || 0;
  const rage = !o.fallen && enraged(o);
  const power = wardenRunePower(o);
  const stunned = !o.fallen && stunnedWarden(o);
  const redRunes = rage && !(stunned && o.stun <= stunWarning);
  let k = o.king,
    size = k ? 2.18 : 1.55;
  if (rage) {
    const flare = reducedMotion.matches ? 0 : (o.flare || 0) / 0.6;
    glow(o.x, o.y, 90 + 22 * (stunned ? 0.45 : power) + 55 * flare, '#ff002a99');
  } else if (k && !o.fallen) glow(o.x, o.y, 94, '#ff4d2966');
  local(o.x, o.y, o.a || 0, () => {
    g.scale(size, size);
    let skin = o.flash > 0 ? cream : k ? '#918483' : '#8f978a',
      metal = k ? '#69212b' : '#304861',
      rim = k ? '#ce9c52' : '#85a2be';
    // Plant both feet, raise the fists, then drive them forward on impact.
    const charging = k && o.charge > 0;
    const lift = charging ? Math.min(1, (slamWindup - o.charge) / (slamWindup - slamCue)) : 0;
    const strike = charging ? Math.max(0, 1 - o.charge / 0.14) ** 2 : 0;
    const raised = lift * (2 - lift) * (1 - strike);
    const thrust = strike || (k ? slamFx / 0.32 : 0);
    const rush = !o.fallen && o.rush;
    const brace = rush?.windup ? 1 - rush.windup / rushWindup : 0;
    const running = rush && !rush.windup;
    let stride = o.fallen || stunned || charging || thrust || rush ? 0 : Math.sin(performance.now() * 0.005) * 3;
    oval(-2, 3, 23, 23, '#1a112388');
    for (let s of [-1, 1]) oval(-15 + stride * s, 10 * s, 10, 6, '#3c2930');
    if (stunned) {
      const slump = Math.min(1, o.stun * 5);
      g.translate(-5 * slump, 0);
      g.rotate(0.28 * slump);
    }
    if (rush) {
      // Lean back and draw the arms in, then lead with one shoulder.
      const ready = rush.windup <= rushCue;
      for (const side of [-1, 1]) {
        const y = 21 * side;
        glow(-4, y, ready ? 22 : 10 + 10 * brace, ready ? '#abffffff' : '#327bffff');
        if (running && !reducedMotion.matches) {
          poly('#75dcffa8', 0, y, -57, y * 0.75, -5, y - side * 6);
          line('#d4ffff', 1, -10, y, -38, y * 0.87);
        }
      }
      g.translate(running ? 5 : -7 * brace, 0);
      g.rotate(running ? -0.24 : 0.32 * brace);
    }
    g.translate(-4 * raised + 4 * thrust, 0);
    oval(-4, 0, 17, 21, metal);
    for (let s of [-1, 1]) {
      g.save();
      g.scale(1, s);
      g.save();
      g.translate(1, 15);
      g.rotate(1.12 * raised - 0.22 * thrust);
      g.translate(-1, -15);
      const x = 18 + s * stride + 9 * thrust + 4 * raised - 8 * brace + (running ? 8 * s : 0);
      oval(x / 2, 17, x / 2 + 6, 7, skin, -0.18);
      g.translate(x, 15);
      g.scale(1 + 0.35 * raised, 1 + 0.35 * raised);
      g.translate(-x, -15);
      if (charging) glow(x, 15, 20, o.charge <= slamCue ? '#fff693fa' : '#ff4f24bb');
      paint(skin, x - 8, 11, x - 3, 8, x + 6, 9, x + 9, 14, x + 7, 21, x - 3, 22, x - 8, 17);
      line(metal, 3, x - 6, 10, x - 4, 20);
      for (let j of [-3, 0, 3]) line(pen, 1, x + 3, 15 + j, x + 7, 15 + j);
      if (charging && o.charge <= slamCue) line('#fff4ac', 2, x - 4, 10, x + 6, 11, x + 8, 16);
      if (k) bindingRune(x - 1, 15, 0.38, power, redRunes);
      g.restore();
      paint(metal, -17, 12, -7, 25, 4, 24, 10, 15, 3, 8);
      line(rim, 2, -13, 14, -6, 21, 4, 20);
      for (let u of [-8, -2, 4]) dot(u, 16, 1.2, rim);
      line('#0f0c13', 1.3, -8, 11, -7, 17, 0, 19, 5, 16);
      line(rim, 1, -6, 12, 0, 14, 5, 13);
      if (k) wardenCoil(age, stunned ? 0 : rush ? 1.4 : power, s);
      if (stunned && o.stun <= stunWarning) restartSparks(o.stun, power, s);
      if (brace && rush.windup <= rushCue) {
        glow(-4, 28, 18, '#42dfffff');
        line('#ecffff', 2, -10, 23, -6, 31, -2, 27, 3, 33, 8, 25);
        diamond(-4, 29, 4, '#ffffff');
      }
      g.restore();
    }
    paint(skin, -13, -7, -6, -13, 7, -12, 13, -8, 16, 0, 12, 9, 3, 12, -8, 11, -13, 5);
    for (let j of [-1, 1]) {
      line(rim, 1, -5, j * 10, 6, j * 10, 12, j * 6);
      poly('#1c1418', 0, j * 8, 8, j * 9, 9, j * 2, 1, j * 3);
    }
    line('#35252b', 1, -5, 0, 8, 0);
    if (k) {
      if (!o.fallen) wardenCrown();
      bindingRune(-3, 0, 0.45, power, redRunes);
    } else {
      paint('#627990', -4, -12, -10, -10, -14, 0, -10, 10, -4, 12);
      line(rim, 2, -7, -9, -10, 0, -7, 9);
    }
    for (let s of [-1, 1]) {
      oval(4, s * 6, 4, 4, pen);
      if (charging) glow(5, s * 6, 8 + 6 * lift, '#ff3718ee');
      if (!o.fallen) dot(5, s * 6, 2.3 + lift, charging ? '#fff8bf' : rage ? '#ff283e' : k ? gold : red);
      line(pen, 2, -1, s * 10, 3, s * 2);
    }
    paint('#171316', 8, -6, 14, -5, 16, 0, 14, 5, 8, 6);
    for (let j of [-4, -2, 0, 2, 4]) line(rim, 1, 9, j, 14 - Math.abs(j) * 0.5, j);
    for (let s of [-1, 1]) {
      line('#453329', 1, -3, 8 * s, 2, 11 * s, 7, 9 * s);
      dot(2, 10 * s, 1, gold);
    }
  });
  if (!k) {
    box(o.x - 24, o.y - 47, 48, 7, ink);
    box(o.x - 23, o.y - 46, (46 * o.hp) / o.maxHp, 5, '#9ae0ec');
  }
}
const spitWindup = 0.85;
function spit(o, dt) {
  if (o.windup > 0) {
    o.windup = Math.max(0, o.windup - dt);
    if (!o.windup) {
      bile.push({ x: o.x, y: o.y, a: o.a, life: 1.25 });
      o.cool = 2.6;
    }
    return true;
  }
  o.cool -= dt;
  const range = dist(o, p);
  if (range > 355 || range < 55 || !clear(o, p, 9)) return false;
  o.a = angle(o, p);
  if (o.cool <= 0) {
    // Lock the shot before the warning so stepping aside always works.
    o.windup = spitWindup;
    play('spitGurgle', 0.21, 1, stereo(o), 0, false, 0.12);
    return true;
  }
  return o.cool < 1.8 && range < 245;
}
function moveBile(dt) {
  bile = bile.filter(b => {
    const next = { x: b.x + 350 * dt * Math.cos(b.a), y: b.y + 350 * dt * Math.sin(b.a) };
    if (!clear(b, next, 8) || (b.life -= dt) <= 0) return false;
    Object.assign(b, next);
    if (dist(b, p) > 24 || p.roll.guard > 0) return true;
    hurt(1);
    return false;
  });
}
function moveZombies(dt) {
  z = z.filter((o) => o.hp);
  let costs;
  for (let o of z) {
    o.flash -= dt;
    if (o.king && (wardenRush(o, dt) || slam(o, dt))) {
      if (!p.hp) return;
      continue;
    }
    const aiming = o.spitter && spit(o, dt);
    if (aiming) {
      if (dist(o, p) < 27) hurt(1);
      if (!p.hp) return;
      continue;
    }
    let goal = clear(o, p, 12) ? p : chase(o, (costs ??= routeCosts()));
    o.a = angle(o, goal);
    const speed = o.speed + (enraged(o) ? 20 : 0);
    let move = Math.min(dist(o, goal), speed * dt);
    o.x += Math.cos(o.a) * move;
    o.y += Math.sin(o.a) * move;
    if (clear(o, p) && dist(p, o) < (o.king ? 47 : o.brute ? 36 : 27)) {
      hurt(1);
      if (!p.hp) return;
    }
  }
}

function box(x, y, w, h, col) {
  g.fillStyle = col;
  g.fillRect(Math.round(x), Math.round(y), w, h);
}
function dot(x, y, r, col) {
  g.fillStyle = col;
  g.beginPath();
  g.arc(x, y, r, 0, tau);
  g.fill();
}
function label(s, x, y, size, col = cream, align = 'center') {
  g.fillStyle = col;
  g.font = '600 ' + size + 'px "Segoe UI",Arial,sans-serif';
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.fillText(s, x, y);
}
function glow(x, y, r, col) {
  let a = g.createRadialGradient(x, y, 0, x, y, r);
  a.addColorStop(0, col);
  a.addColorStop(1, 'transparent');
  dot(x, y, r, a);
}
function local(x, y, a, f) {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  f();
  g.restore();
}

function poly(color, ...pts) {
  g.beginPath();
  for (let i = 0; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
  g.closePath();
  g.fillStyle = color;
  g.fill();
}
function panel(x, y, w, h, base, hi) {
  box(x - 2, y - 2, w + 4, h + 6, '#150f19ce');
  box(x, y, w, h, base);
  box(x, y, w, 2, hi);
  box(x, y, 2, h, hi);
  box(x, y + h - 3, w, 3, '#190c1844');
}
function diamond(x, y, r, col) {
  poly(col, x - r, y, x, y - r, x + r, y, x, y + r);
}

const pen = '#100d12';
function line(col, w, ...pts) {
  g.beginPath();
  g.lineCap = 'round';
  g.lineJoin = 'round';
  for (let i = 0; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
  g.strokeStyle = col;
  g.lineWidth = w;
  g.stroke();
}
function paint(col, ...v) {
  poly(col, ...v);
  line(pen, 1.8, ...v, v[0], v[1]);
}
function oval(x, y, w, h, col, a = 0, l = 1.8) {
  g.beginPath();
  g.ellipse(x, y, w, h, a, 0, tau);
  g.fillStyle = col;
  g.fill();
  g.strokeStyle = pen;
  g.lineWidth = l;
  g.stroke();
}

function bloodSpray(o) {
  const direction = angle(p, o);
  const size = o.brute ? 1.35 : 1;
  const still = reducedMotion.matches;
  // Fixed scatter varies with position without consuming gameplay randomness.
  const seed = o.x * 0.31 + o.y * 0.17;
  for (let i = 0; i < (still ? 9 : 26); i++) {
    const scatter = Math.sin(seed + i * 2.4);
    const a = direction + scatter * (i % 3 ? 0.88 : Math.PI);
    const reach = size * (i < 5 ? i * 2 : 14 + (i * 37) % 54) * (still ? 0.52 : 1);
    const life = 2.6 + (i % 7) * 0.14;
    fx.push({
      blood: true, x: o.x, y: o.y, a, reach, life, t: life,
      radius: size * (i < 5 ? 5 + i : 1 + (i % 5) * 0.65),
      col: ['#520e20', '#951426', '#6c0b1b', '#ba2030'][i % 4]
    });
  }
}

function drawBlood(f) {
  const flight = reducedMotion.matches ? 1 : Math.min(1, (f.life - f.t) / 0.24);
  const d = f.reach * flight * (2 - flight);
  const r = f.radius;
  local(f.x + d * Math.cos(f.a), f.y + d * Math.sin(f.a), f.a, () => {
    g.globalAlpha *= Math.min(1, f.t) * (1 - 0.25 * flight);
    g.scale(1.25 + (1 - flight) * f.reach / 14, 1);
    dot(0, 0, r, f.col);
    dot(-r * 0.8, 0, r * 0.58, f.col);
    dot(r * 0.3, -r * 0.3, r * 0.27, '#ff706848');
  });
}

function impactDebris(o, wall = false) {
  // Scatter back from a wall or around each planted fist without using gameplay RNG.
  const angle = o.a || 0;
  const c = Math.cos(angle), s = Math.sin(angle);
  for (const side of [-1, 1]) {
    const reach = wall ? 15 : 66;
    const x = o.x + reach * c - side * 20 * s;
    const y = o.y + reach * s + side * 20 * c;
    const count = reducedMotion.matches ? 5 : 16;
    for (let i = 0; i < count; i++) {
      const dust = i % 2 === 0;
      const a = wall ? angle + Math.PI + side * (0.2 + (i * 0.73) % 1.35)
        : angle + side * (0.3 + i * 2.4);
      const speed = (dust ? 75 : 160) + (i * 47) % 120;
      const life = (dust ? 0.48 : 0.31) + (i % 5) * 0.04;
      const travel = reducedMotion.matches ? 0.3 : 1;
      fx.push({
        x, y, vx: Math.cos(a) * speed * travel, vy: Math.sin(a) * speed * travel,
        t: life, life, impact: dust ? 'dust' : 'chip', spin: side * (6 + i),
        size: dust ? 19 + i : 3 + i % 4,
      });
    }
  }
}

function drawImpactParticle(f) {
  const age = 1 - f.t / f.life;
  if (f.impact === 'dust') {
    g.save();
    g.globalAlpha = 0.78 * (1 - age) ** 1.6;
    glow(f.x, f.y, f.size * (1 + age * 1.9), '#e9cda4');
    g.restore();
    return;
  }
  const h = (reducedMotion.matches ? 4 : 20) * 4 * age * (1 - age);
  const r = f.size;
  local(f.x, f.y, 0, () => {
    g.globalAlpha = Math.min(1, f.t * 8);
    dot(2, 3, r, '#110b1599');
    g.translate(0, -h);
    g.rotate(f.spin * age);
    paint('#89624b', -r, -2, r, -3, r * 0.5, 3, -r * 0.7, 2);
    line('#ffda94', 1.5, -r, -2, r, -3);
  });
}

function drawBile() {
  for (const b of bile) local(b.x, b.y, b.a, () => {
    glow(0, 0, 32, '#acff39aa');
    poly('#97be2b', -33, 4, 0, -8, 1, 8, -18, 9, -10, 3);
    dot(-24, -6, 3, '#ccf955');
    dot(0, 0, 9, '#4c720e');
    dot(0, 0, 7, '#d5ff4d');
    dot(2, -2, 3, '#ffffce');
  });
}
// Three soft dips in the final 1.5 seconds, driven by the paused game clock.
function boostBrightness(left) {
  if (reducedMotion.matches || left > 1.5) return 1;
  return 0.66 + 0.34 * Math.cos(tau * 2 * left);
}

function drawBoosts() {
  const { haste, shield } = p.boosts;
  const still = reducedMotion.matches;
  if (haste) {
    g.save();
    g.globalAlpha *= boostBrightness(haste);
    glow(p.x, p.y, 38, '#ffb42288');
    if (!still) {
      for (let i = 0; i < p.trail.length; i++) {
        const a = p.trail[i], b = p.trail[i + 1] || p;
        const fade = Math.min(a.life / 0.28, haste * 4);
        local(a.x, a.y, angle(a, b), () => {
          g.globalAlpha *= fade;
          const length = dist(a, b);
          for (const y of [-12, 0, 12]) {
            line('#ff831c77', 8 * fade, 0, y, length, y);
            line('#ffe784', 3 * fade, 0, y, length, y);
          }
        });
      }
    }
    g.restore();
  }
  if (shield) local(p.x, p.y, 0, () => {
    g.globalAlpha *= boostBrightness(shield);
    const r = 34 + (still ? 0 : 1.4 * Math.sin(shield * 9));
    const glass = g.createRadialGradient(0, 0, 16, 0, 0, r + 12);
    glass.addColorStop(0, '#25bfff10');
    glass.addColorStop(0.57, '#309cfe55');
    glass.addColorStop(0.62, '#68efffb0');
    glass.addColorStop(1, '#27bfff00');
    dot(0, 0, r + 12, glass);
    for (let i = 0; i < 6; i++) {
      g.rotate(tau / 6);
      g.beginPath();
      g.arc(0, 0, r, 0.07, tau / 6 - 0.07);
      g.strokeStyle = '#b6faff';
      g.lineWidth = 1.6;
      g.stroke();
      diamond(r, 0, 3, loot.shield.color);
    }
  });
  if (p.healed) local(p.x, p.y - 45, 0, () => {
    g.globalAlpha *= Math.min(1, p.healed * 3);
    const y = still ? 0 : (p.healed - 1.2) * 13;
    glow(0, y, 18, '#f13636bb');
    line(loot.health.color, 4, -6, y, 6, y);
    line(loot.health.color, 4, 0, y - 6, 0, y + 6);
  });
}

function actor(o, enemy) {
  let t = performance.now() / 1000;
  let walk =
    enemy ||
    (pad.active && (pad.dx || pad.dy)) ||
    keys.KeyW ||
    keys.KeyA ||
    keys.KeyS ||
    keys.KeyD ||
    keys.ArrowLeft ||
    keys.ArrowUp ||
    keys.ArrowDown ||
    keys.ArrowRight;
  let step = walk ? Math.sin(t * (o.runner ? 17 : enemy ? 8 : 16) + o.x * 0.004) * 5 : 0;
  glow(o.x + 3, o.y + 7, o.king ? 69 : o.brute ? 52 : 35, '#010108ea');
  if (o.brute || o.king) {
    heavy(o);
    return;
  }
  const windup = o.spitter && o.windup ? 1 - o.windup / spitWindup : 0;
  const swell = Math.sin(Math.PI * windup * 0.78);
  if (o.windup) step = 0;
  const rolling = !enemy && p.roll.left > 0;
  local(o.x, o.y, rolling ? p.roll.angle : o.a || 0, () => {
    if (rolling) {
      const progress = 1 - p.roll.left / rollDuration;
      const tuck = Math.sin(Math.PI * progress);
      for (let s of [-1, 1]) {
        poly('#9ce4d5a0', -8, s * 13, -8 - 48 * tuck, s * 10, -12, s * 16);
        line('#f6d690', 2, -3, s * 19, -3 - 21 * tuck, s * 17);
      }
      g.rotate(progress * Math.PI * 2);
      g.scale(1 - tuck * 0.26, 1 - tuck * 0.13);
      step = 0;
    }
    let skin = enemy ? '#a3a289' : '#cc9d72',
      cloth = enemy ? (o.runner ? '#994120' : '#584e44') : '#344e50';
    if (o.spitter) {
      // Draw back, then snap forward just before the projectile leaves.
      g.translate(-5 * swell + 8 * windup ** 9, 0);
      g.scale(1 - 0.09 * swell, 1 + 0.13 * swell);
      skin = '#bec877';
      cloth = '#476224';
      glow(-5, 0, 43, '#a7ea4277');
    }
    if (o.runner) {
      glow(-6, 0, 35, '#f5501859');
      for (let i of [-1, 1]) poly('#d1472566', -8, i * 11, -50, i * 14, -11, i * 17);
    }
    for (let s of [-1, 1])
      local(step * s, 0, 0, () => {
        line(pen, 10, -3, s * 6, -16, s * 9);
        line('#382f30', 6, -6, s * 6, -15, s * 8);
        line('#75604c', 1, -18, s * 6, -13, s * 6);
      });
    paint(cloth, -19, -12, -4, -16, 8, -10, 11, 0, 6, 15, -15, 13, -12, 8, -19, 9, -15, 1, -21, -4);
    if (enemy) {
      for (let j = 0; j < 6; j++) line('#2d2824', 1, -17 + j * 2, -7, -16 + j * 2, 6);
      line('#ada581', 1.5, -13, -6, -11, 0, -13, 7);
    } else {
      line('#bf9a63', 2, -12, -12, -14, 10);
      line('#caa576', 2, -6, -9, -8, 12);
      line('#95c6bf', 1.4, -16, 9, -18, -9);
    }
    for (let s of [-1, 1]) {
      g.save();
      g.scale(1, s);
      if (enemy) {
        let r = 22 + step * s * (o.runner ? 1 : 0.68),
          h = 11 + step * s * 0.46;
        paint(skin, 1, 12, 11, 16, r, h - 3, r + 3, h + 1, 10, 20, 0, 17);
        line('#5c2926', 1, 9, 16, 14, 17, 17, h + 1);
        paint(cloth, -11, 12, -6, 19, 3, 20, 2, 17, 10, 19, 6, 13, 10, 11, 3, 7, -4, 9);
        line(o.runner ? '#ff9d45' : '#95907a', 1.3, -8, 14, -3, 18, 2, 18);
        for (let j = -1; j < 3; j++) {
          let x = r + 7 - Math.abs(j);
          line(pen, 2.7, r, h + j, x, h + 2 * j - 2, x + 2, h + j * 2);
          line('#d1be9d', 1, r, h + j, x, h + j * 2 - 2);
        }
      } else if (s < 0 || rolling || !p.weapons[p.slot].reloading) {
        paint('#263f45', -10, 10, -6, 17, 4, 18, 17, 8, 14, 3, 3, 9);
        line('#759ea1', 1.4, -5, 16, 2, 16, 12, 9);
        oval(14, 7, 5, 4, '#614335');
      }
      g.restore();
    }
    if (!enemy && !rolling && !near?.progress) {
      g.save();
      if (phase === 'fight' && p.boosts.power) {
        const alpha = Math.round(255 * boostBrightness(p.boosts.power));
        g.shadowColor = loot.power.color + alpha.toString(16).padStart(2, '0');
        g.shadowBlur = 9;
      }
      drawWeapon();
      g.restore();
    }
    local(0, 0, enemy ? step * 0.04 : 0, () => {
      if (enemy) {
        paint(
          o.flash > 0 ? cream : skin,
          -10,
          -6,
          -6,
          -10,
          3,
          -11,
          9,
          -7,
          8,
          -4,
          14,
          -3,
          14,
          4,
          9,
          5,
          6,
          10,
          -3,
          11,
          -10,
          6,
          -13,
          -1
        );
        poly('#51524a', -11, 1, -6, -7, -8, -1, -3, 5, 5, 9, -4, 9, -10, 6);
        paint('#561d20', -9, -6, -4, -10, 2, -7, -3, -5, 0, -2, -6, -3);
        for (let j = 0; j < 3; j++) line('#24171b', 1, -8, -5 + j * 3, -14 - j, -9 + j * 5);
        for (let s of [-1, 1]) {
          oval(5, s * 5, 4, 3, '#170f0e', s * 0.36, 0.6);
          glow(6, s * 5, 11, '#ff2e1388');
          line('#ff6436', 2, 4, s * 4, 7, s * 6);
          dot(6, s * 5, 1, '#ffe6b9');
        }
        if (o.spitter) {
          for (const side of [-1, 1]) {
            const size = 5 + 4 * swell;
            const y = side * (12 + 2 * swell);
            dot(-7, y, size + 2, '#203311');
            dot(-7, y, size, '#92bc34');
            dot(-9, y - side, 2 + swell, '#edff98');
          }
          const r = 5 + 6 * windup;
          if (windup) glow(12, 0, 28 * windup, '#dfff71bf');
          dot(12, 0, r + 2, '#2b160a');
          dot(12, 0, r, '#bafa38');
          line('#dcff86', 3, 13, 2, 19, 5, 22 + 6 * windup, 3);
          return;
        }
        poly('#361316', 9, -4, 14, -4, 16, 2, 10, 5, 8, 0);
        for (let j = -3; j <= 3; j += 2) line('#ddcba3', 1, 10, j, 12, j);
      } else {
        paint(
          '#761621',
          -9,
          -11,
          7,
          -10,
          9,
          -5,
          -1,
          0,
          7,
          10,
          -8,
          13,
          -19,
          16,
          -16,
          11,
          -27,
          9,
          -12,
          5
        );
        line('#d9573b', 2, -21, 10, -11, 8, 0, 9);
        oval(1, 0, 11, 10, '#cfab82');
        paint(
          '#362a27',
          -11,
          0,
          -9,
          -8,
          -3,
          -12,
          7,
          -10,
          11,
          -5,
          6,
          -6,
          8,
          -2,
          4,
          -3,
          7,
          6,
          4,
          10,
          -6,
          10,
          -12,
          5
        );
        for (let j = -2; j <= 2; j++) line('#87654a', 1.5, -8, j * 3, -2, j * 4 - 1, 3, j * 3);
        line('#edc989', 1.4, -8, -8, 0, -11, 6, -9);
        line('#1e1b1c', 2, 7, -6, 8, -2);
        line('#1e1b1c', 2, 8, 3, 7, 6);
        dot(14, -6, 2, cream);
        glow(16, -6, 14, '#fff4b790');
      }
    });
  });
}

function atmosphere() {
  let t = performance.now() / 1000;
  g.save();
  g.globalCompositeOperation = 'screen';
  for (let q of gates)
    if (!q.door && !q.done)
      local(q.x, q.y, q.a, () => {
        let a = g.createLinearGradient(0, 10, 0, 182);
        a.addColorStop(0, '#79bde454');
        a.addColorStop(1, '#467aa000');
        for (let j = -1; j <= 1; j++) {
          let u = j * 23;
          poly(a, u - 10, 13, u + 10, 13, u + 62 + j * 10, 184, u + 37 + j * 10, 184);
        }
        glow(0, 21, 115, '#4984b445');
      });
  for (let x of [108, 852])
    for (let y of [141, 493])
      glow(
        x * scale,
        y * scale,
        89 + Math.sin(t * 7 + x + y) * 8 + Math.sin(t * 18 + y) * 4,
        lamps[night] + '48'
      );
  for (let i = 0; i < 8; i++) {
    let x = ((i * 173 + Math.sin(t * 0.19 + i) * 41) % 790) + 81,
      y = 149 + (i % 4) * 110;
    local(x * scale, y * scale, 0.13, () => {
      g.scale(3.4, 1);
      glow(0, 0, 68, '#7194a116');
    });
  }
  for (let i = 0; i < 68; i++)
    dot(
      (94 + ((i * 179.3 + Math.sin(t + i) * 6) % 770)) * scale,
      (125 + ((i * 61 + t * 8) % 380)) * scale,
      0.55 + (i % 3) * 0.38,
      '#ffd9aa66'
    );
  glow(p.x, p.y, 107, '#dec89d28');
  local(p.x, p.y, p.a, () => {
    for (let k = 0; k < 6; k++) {
      let arc = 0.29 + k * 0.041;
      g.save();
      g.beginPath();
      g.moveTo(6, 0);
      g.arc(6, 0, 350, -arc, arc);
      g.closePath();
      g.clip();
      glow(76, 0, 282, '#ffe5ae14');
      g.restore();
    }
  });
  g.restore();
}
function impact(q) {
  if (!q.broken || q.age > 0.6) return;
  local(q.x, q.y, q.a, () => {
    g.save();
    g.globalAlpha = 1 - q.age / 0.6;
    glow(0, 15, 90, q.door ? '#d3864277' : '#b7dded88');
    for (let j = 0; j < 7; j++) {
      let u = j * 11 - 33;
      dot(u, 14 + q.age * 70, 6 + q.age * 20, '#b9b0a218');
    }
    g.restore();
  });
}
function peril() {
  if (p.hp > 2 && p.inv <= 0.65) return;
  let v = g.createRadialGradient(480, 314, 180, 480, 314, 510);
  v.addColorStop(0, '#63000000');
  v.addColorStop(1, '#910614');
  g.save();
  g.globalAlpha = Math.min(
    0.52,
    Math.max(0, p.inv - 0.65) * 1.6 +
      (p.hp <= 2 ? 0.26 + 0.07 * Math.sin(performance.now() * 0.006) : 0)
  );
  box(0, 65, 960, 483, v);
  g.restore();
}

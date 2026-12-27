function besiege(q, o) {
  q.attacker = o;
  q.wait = 1.05;
  o.x = q.x;
  o.y = q.y;
  o.a = angle(q, p);
}
function pound(q, dt) {
  q.shake = Math.max(0, q.shake - dt);
  if (!q.attacker || time <= 0) return;
  q.wait -= dt;
  if (q.wait > 0) return;
  let o = q.attacker,
    old = q.strength;
  q.wait += hitInterval;
  q.shake = 0.28;
  q.strength = Math.max(0, old - (o.brute ? 2 : 1));
  let snapped = (old > 3 && q.strength <= 3) || !q.strength;
  knock(q, o.brute, snapped);
  for (let i = 0; i < (snapped ? 17 : 7); i++) {
    let angle = q.a + 0.18 + rand() * 2.78,
      speed = 50 + rand() * (snapped ? 185 : 95),
      len = snapped && i < 3 ? 20 : 3 + rand() * 7;
    fx.push({
      x: q.x,
      y: q.y,
      vx: speed * Math.cos(angle),
      vy: speed * Math.sin(angle),
      t: snapped ? 0.52 : 0.31,
      len,
      spin: rand() * 20 - 10,
      col: i % 2 ? '#e5a052' : '#ffe3a6',
    });
  }
  if (!q.strength) {
    q.done = false;
    q.attacker = null;
    breach(q);
    z.push(o);
  }
}
function poundingHands(q) {
  let heavy = q.attacker.brute;
  let motion = Math.max(0, 1 - q.wait / 0.38) ** 2 + q.shake / 0.28;
  for (let side of [-1, 1])
    local(side * 19, -29 + motion * 16, side * 0.17, () => {
      if (heavy) g.scale(1.2, 1.2);
      let skin = heavy ? '#84aaa1' : '#b3c36d';
      oval(0, -3, 9, 10, heavy ? '#405977' : q.attacker.runner ? '#dd5525' : '#505936');
      oval(0, 4, 7, 8, skin);
      for (let j = -1; j <= 1; j++) {
        line(pen, 5, j * 4, 7, j * 4, 14 - Math.abs(j) * 2);
        line(skin, 2.5, j * 4, 7, j * 4, 13 - Math.abs(j) * 2);
      }
    });
}
function cracks(d) {
  if (!d) return;
  line('#ffe4a4', 2, -12, -5, -17, -1, -11, 1, -16, 5);
  line(pen, 2, -14, -6, -19, -1, -13, 1, -18, 6);
  line(pen, 1.4, -18, -1, -25, 1, -27, -1);
  if (d > 1) {
    line('#ffe5a5', 2, 20, -6, 14, -3, 19, 1, 11, 6);
    line(pen, 2.6, 18, -6, 12, -3, 17, 1, 9, 6);
    line(pen, 1.6, 17, 1, 23, -1, 27, 2);
    poly(pen, -8, -6, -2, -2, 5, -7);
  }
}
function condition(q) {
  box(-38, 18, 76, 9, ink);
  for (let i = 0; i < 6; i++)
    box(
      -35 + i * 12,
      20,
      10,
      5,
      i < q.strength ? (q.strength > 3 ? mint : q.strength > 1 ? gold : red) : '#483d40'
    );
}

function build(q, dt) {
  let before = q.progress;
  q.progress = Math.min(boardTime, before + dt);
  for (let i = 0; i < 2; i++) {
    let strike = (i + 0.8) * plankTime;
    if (before >= strike || q.progress < strike) continue;
    let side = i ? 1 : -1,
      a = q.a + side * 0.24;
    let x = q.x + side * 32 * Math.cos(a),
      y = q.y + side * 32 * Math.sin(a);
    play('timber', 0.18, i ? 1.58 : 1.36, stereo(q));
    play('shard', 0.047, 1.28, stereo(q));
    for (let j = 0; j < 9; j++) {
      let dir = q.a + rand() * Math.PI,
        v = 40 + rand() * 100;
      fx.push({
        x,
        y,
        vx: v * Math.cos(dir),
        vy: v * Math.sin(dir),
        t: 0.12 + rand() * 0.1,
        col: j % 2 ? gold : '#ffe5a1',
      });
    }
  }
  if (q.progress >= boardTime) {
    q.done = true;
    q.strength = boardStrength;
    kits--;
    near = null;
  }
}
function barricade(q) {
  for (let i = 0; i < 2; i++) {
    let wear = q.done ? Math.max(0, boardStrength - q.strength - (i === 1 ? 0 : 3)) : 0;
    if (wear >= 3) continue;
    let u = q.done ? 1 : Math.min(1, q.progress / plankTime - i);
    if (u <= 0) continue;
    let side = i ? 1 : -1,
      slide = Math.max(0, 1 - u / 0.58) ** 2;
    let kick = u > 0.8 ? Math.sin((u - 0.8) * Math.PI * 10) * (1 - u) * 14 : 0;
    local(side * 19 * slide, 32 * slide + kick, side * (0.24 + 0.48 * slide), () => {
      g.globalAlpha = 1 - slide;
      poly('#140e18aa', -42, -4, 40, -5, 42, 9, -40, 11);
      paint('#a9754b', -41, -6, 39, -7, 41, 5, -40, 7);
      line('#eac392', 2, -39, -4, 37, -5);
      line('#96542a', 1, -26, 2, -10, 1, 2, 3, 25, 1);
      cracks(wear);
      if (u >= 0.8) {
        for (let x of [-32, 32]) {
          oval(x, 0, 2.4, 2.4, '#aaa69b');
          dot(x - 0.6, -0.6, 1, cream);
        }
      }
      if (u > 0.4 && u < 1) {
        let lift = u < 0.8 ? 1 - ((u - 0.4) / 0.4) ** 3 : ((u - 0.8) / 0.2) ** 2;
        local(side * 32, 0, 0, () => {
          g.scale(side, 1);
          if (u >= 0.8 && u < 0.94) {
            for (let j = -2; j <= 2; j++) local(0, 0, j * 0.7, () => line(cream, 2, 9, 0, 16, 0));
          }
          local(-17, 24, 0.92 * lift, () => {
            g.globalAlpha = Math.min(1, (u - 0.4) * 8, (1 - u) * 9);
            line(pen, 8, 0, 0, 17, -22);
            line('#c2733c', 4, 0, 0, 17, -22);
            paint('#7d95a1', 8, -23, 12, -29, 26, -19, 22, -13);
            line(cream, 2, 12, -27, 24, -19);
          });
        });
      }
    });
  }
}

function breach(q) {
  if (q.done || q.broken) return;
  q.broken = true;
  q.age = 0;
  q.bits = Array.from({ length: q.door ? 15 : 23 }, (_, i) => ({
    x: rand() * 56 - 28,
    dx: rand() * 106 - 53,
    dy: 22 + rand() * 82,
    r: rand() * 6,
    spin: rand() * 14 - 7,
    size: rand() * 0.7 + 0.48,
  }));
  knock(q, true, q.door);
  if (!q.door) {
    play('crack', 0.15, 1.5, stereo(q));
    play('glass', 0.26, 1, stereo(q));
    for (let i = 0; i < 9; i++) play('shard', 0.056, 0.82 + dice() * 0.99, stereo(q), dice() * 0.36);
  }
}
function entrance(q, col) {
  let age = q.age,
    wood = q.door;
  local(q.x, q.y, q.a, () => {
    if (q.broken && age < 0.22) g.translate(Math.sin(age * 115) * 3, Math.cos(age * 86) * 2);
    paint('#523533', -43, -17, 41, -16, 44, 15, -42, 17);
    line('#cd995c', 2, -40, -14, 0, -13, 39, -14);
    paint('#151522', -37, -11, 36, -12, 37, 11, -37, 12);
    if (!q.broken) {
      if (wood) {
        paint('#78452e', -35, -10, 35, -11, 35, 10, -35, 11);
        for (let x of [-32, -5]) {
          paint('#78412d', x, -7, x + 22, -7, x + 22, 6, x, 7);
          line('#e3a158', 1.5, x + 2, 5, x + 19, 4);
        }
        oval(27, 1, 4, 4, gold);
        dot(26, 0, 1, cream);
      } else {
        for (let x of [-35, -11, 13]) {
          paint('#356074', x, -10, x + 22, -10, x + 22, 10, x, 10);
          poly('#88b1b9', x + 1, -8, x + 12, -8, x + 1, 5);
          line('#ddf9ee', 1.6, x + 17, -7, x + 5, 7);
        }
        line(pen, 3, -36, 1, 34, -1);
      }
    } else {
      for (let s of [-1, 1]) {
        g.save();
        g.scale(s, 1);
        paint(
          wood ? '#bb6f3f' : '#9bd3db',
          36,
          -11,
          wood ? 12 : 22,
          -11,
          30,
          -6,
          19,
          0,
          34,
          0,
          25,
          9,
          36,
          11
        );
        line(cream, 1.1, 34, -9, 26, -9, 32, -6);
        g.restore();
      }
      if (wood)
        local(
          -36,
          10,
          Math.min(1, age * 4) * 1.18 + 0.15 * Math.sin(age * 17) * Math.exp(-age * 2),
          () => {
            paint('#8e4b2a', 0, -8, 34, -8, 27, -4, 39, -2, 25, 2, 33, 7, 0, 8);
            line('#ffc279', 1.6, 3, -6, 23, -6);
            line(pen, 1, 5, 3, 20, 2, 16, 4);
          }
        );
    }
    if (q.done) {
      if (q.attacker) poundingHands(q);
      local(0, q.shake * 18 * Math.sin(q.shake * 69), q.shake * 0.21 * Math.cos(q.shake * 58), () =>
        barricade(q)
      );
      if (q.attacker) condition(q);
    }
    line(col, 3, -33, 15, 5, 14, 34, 15);
    if (q.broken) {
      let u = Math.min(1, age / 0.62),
        k = 1 - (1 - u) ** 2;
      if (age < 0.32) {
        g.save();
        g.globalAlpha = 1 - age / 0.32;
        for (let i = 0; i < 11; i++)
          local(0, 0, 0.15 + i * 0.28, () => {
            let r = 24 + age * 110;
            poly(wood ? gold : cream, r, -4, r + 22, 0, r, 3);
          });
        g.restore();
      }
      for (let [i, b] of q.bits.entries()) {
        if (u === 1 && i % 3) continue;
        local(b.x + b.dx * k, 6 + b.dy * k - 14 * Math.sin(u * Math.PI), b.r + b.spin * k, () => {
          g.scale(b.size, b.size);
          g.globalAlpha = i % 3 ? 1 - u * u : 0.86;
          if (wood) {
            paint('#d78c47', -12, -2, 7, -3, 15, 1, -8, 3);
            line('#ffe099', 1, -7, -1, 8, 0);
          } else {
            paint('#a5e3ed', -5, -4, 7, -2, -2, 5);
            line('#fff', 1, -3, -3, 3, -2);
          }
        });
      }
    }
  });
}
// Weathering and baked light use a separate seed so rendering never changes the wave.
function boardEntrances(dt) {
  near = gates.find((q) => !q.done && dist(p, q) < 76 && clear(p, q));
  for (let q of gates) {
    if (q === near && (keys.KeyE || (pad.active && pad.buttons[2])) && kits) build(q, dt);
    else q.progress = 0;
  }
}

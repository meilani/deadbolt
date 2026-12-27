// Start last, after all game systems and input handlers are loaded.
function reset() {
  night = 1;
  kills = 0;
  cash = 0;
  levels = items.map(() => 0);
  prepareNight(0);
}
function prepareNight(slot) {
  resetSound();
  boss = null;
  slamFx = 0;
  layout();
  earned = 0;
  hover = -1;
  limit = 5 + levels[3];
  batReach = 105 + 12 * levels[1];
  nightStartKills = kills;
  held = false;
  keys = {};
  p = {
    x: 480 * scale,
    y: 317 * scale,
    weapons: loadout.map((w, i) => {
      let cap = w.cap + [4, 0, 1][i] * levels[i];
      return { ...w, cap, delay: w.delay - [0.02, 0.055, 0][i] * levels[i], rounds: cap, wait: 0, reloading: false };
    }),
    slot,
    tap: 0,
    lock: 0,
    swing: 0,
    flash: 0,
    hp: 5,
    inv: 0,
    roll: { left: 0, guard: 0, cooldown: 0, angle: 0 },
    a: 0,
  };
  z = [];
  bullets = [];
  bile = [];
  fx = [];
  time = prepTime;
  kits = limit;
  spawn = 0.4;
  waveCount = 0;
  near = null;
  paused = false;
  phase = 'prep';
  for (let q of gates) {
    q.strength = 0;
    q.attacker = null;
    q.shake = 0;
    q.wait = 0;
    q.broken = false;
    q.age = 0;
    q.bits = [];
    q.done = false;
    q.progress = 0;
  }
}

function start() {
  if (phase === 'dawn') {
    night++;
    prepareNight(p.slot);
    beep(260, 0.3, 'triangle', 520);
    return;
  }
  initSound();
  reset();
  beep(260, 0.3, 'triangle', 520);
}

function step(dt) {
  for (let q of gates) if (q.broken) q.age += dt;
  if (boss?.arrival) boss.arrival = Math.max(0, boss.arrival - dt);
  slamFx = Math.max(0, slamFx - dt);
  time = Math.max(0, time - dt);
  p.inv -= dt;
  if (phase === 'prep') p.lock -= dt;
  movePlayer(dt);
  fx = fx.filter((f) => {
    f.x += dt * f.vx;
    f.y += dt * f.vy;
    return (f.t -= dt) > 0;
  });
  if (phase === 'prep') {
    boardEntrances(dt);
    if (time <= 0) {
      for (let q of gates) q.progress = 0;
      phase = 'fight';
      time = 30;
      near = null;
      pulse = 0;
      beep(320, 0.8, 'sawtooth', 55);
    }
    return;
  }
  if (time === 0 && night === nights.length && !boss) {
    // End the horde without awarding kills or resetting the player's loadout.
    z = [];
    bile = [];
    for (const q of gates) q.attacker = null;
    spawnEnemy(true);
  }
  if (time === 0 && !boss?.hp) {
    time = 0;
    pad.row = 0;
    phase = night === nights.length ? 'win' : 'dawn';
    resetSound();
    held = false;
    beep(330, 0.8, 'triangle', 990);
    return;
  }
  for (let q of gates) pound(q, dt);
  if (time > 0 && (spawn -= dt) <= 0) spawnEnemy();
  combat(dt);
  moveBullets(dt);
  moveZombies(dt);
  if (p.hp) moveBile(dt);
}

reset();
phase = 'intro';

let last = performance.now();
function tick(now) {
  pollController();
  let dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  while (dt > 0 && active() && !paused) {
    let d = Math.min(dt, 0.012);
    step(d);
    dt -= d;
  }
  draw();
  requestAnimationFrame(tick);
}
if (!window.deadboltLoadFailed) {
  draw();
  document.getElementById('loading').hidden = true;
  requestAnimationFrame(tick);
}

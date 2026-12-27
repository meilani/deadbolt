const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const fs = require('node:fs');
const http = require('node:http');
const root = path.resolve(__dirname, '..');
const disk = pathToFileURL(path.join(root, 'index.html')).href;
const files = new Map([['index.html', 'text/html']]);
for (const folder of ['js', 'css']) {
  for (const name of fs.readdirSync(path.join(root, folder))) {
    files.set(folder + '/' + name, folder === 'js' ? 'text/javascript' : 'text/css');
  }
}
let browser, server, hosted;
before(async () => {
  browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || undefined });
  server = http.createServer((req, res) => {
    const prefix = '/deadbolt/';
    const key = req.url.startsWith(prefix) ? req.url.slice(prefix.length) || 'index.html' : '';
    if (!files.has(key)) {
      res.writeHead(404);
      res.end();
      return;
    }
    res.writeHead(200, { 'Content-Type': files.get(key) + '; charset=utf-8' });
    fs.createReadStream(path.join(root, key)).pipe(res);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  hosted = 'http://127.0.0.1:' + server.address().port + '/deadbolt/';
});
after(async () => {
  await browser?.close();
  server?.close();
});

async function visit(url, exercise) {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('requestfailed', (r) => errors.push(r.url()));
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  try {
    await page.goto(url);
    assert.deepEqual(errors, []);
    assert.equal(await page.locator('#loading').isHidden(), true);
    assert.equal(await page.evaluate(() => phase), 'intro');
    assert.equal(await page.evaluate(() => getComputedStyle(document.body).display), 'grid');
    const assets = await page.evaluate(() =>
      Array.from(
        document.querySelectorAll('script[src],link[rel=stylesheet]'),
        (el) => el.getAttribute('src') || el.getAttribute('href'),
      ),
    );
    assert.deepEqual(assets.sort(), [...files.keys()].filter((f) => f !== 'index.html').sort());
    await exercise(page);
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}
for (const mode of ['disk', 'subdirectory', ...(process.env.PAGES_URL ? ['Pages'] : [])]) {
  test('loads assets, draws, starts, pauses and resumes on ' + mode, async () => {
    await visit(
      mode === 'disk' ? disk : mode === 'Pages' ? process.env.PAGES_URL : hosted,
      async (page) => {
        const title = await page.evaluate(() => c.toDataURL());
        await page.keyboard.press('Enter');
        assert.equal(await page.evaluate(() => phase), 'opening');
        await page.keyboard.press('Enter');
        await page.waitForFunction(() => phase === 'prep' && time < 15.99);
        assert.notEqual(await page.evaluate(() => c.toDataURL()), title);
        await page.keyboard.press('2');
        await page.keyboard.press('p');
        assert.equal(await page.evaluate(() => paused && p.slot === 1), true);
        await page.keyboard.press('o');
        await page.locator('#music').click();
        await page.locator('#sound').click();
        await page.locator('#preferences button[type=submit]').click();
        assert.equal(await page.evaluate(() => musicOff && muted && !!audio), true);
        await page.keyboard.press('p');
        assert.equal(await page.evaluate(() => paused), false);
      },
    );
  });
}
test('a missing script or stylesheet names the failed file', async () => {
  for (const resource of ['js/weapons.js', 'css/style.css']) {
    const page = await browser.newPage();
    try {
      await page.route('**/' + resource, (route) => route.abort());
      await page.goto(hosted);
      assert.equal(await page.locator('#loading').isVisible(), true);
      assert.ok((await page.locator('#loading').innerText()).includes(path.basename(resource)));
    } finally {
      await page.close();
    }
  }
});
// Scenarios run synchronously in the page, with no test hooks in the game.
function scenario(name, run) {
  test(name, () => visit(process.env.PAGES_URL || hosted, (page) => page.evaluate(run)));
}
scenario('boarding cancels cleanly and all 60 entrances are reachable', () => {
  reset();
  for (night = 1; night <= 5; night++) {
    prepareNight(0);
    draw();
    if (gates.length !== 6 + night * 2) throw Error('gate count');
    for (const q of gates) {
      kits = 5;
      time = 16;
      p.x = q.x - Math.sin(q.a) * 48;
      p.y = q.y + Math.cos(q.a) * 48;
      if (!clear(p, p, 16)) throw Error('blocked boarding spot');
      keys.KeyE = true;
      for (let i = 0; i < 50; i++) step(0.01);
      keys.KeyE = false;
      step(0.01);
      if (q.done || q.progress || kits !== 5) throw Error('cancel');
      keys.KeyE = true;
      for (let i = 0; i < 86; i++) step(0.01);
      if (!q.done || q.strength !== 6 || kits !== 4) throw Error('build');
    }
  }
});
scenario('walkers and Brutes enter once after six or three blows', () => {
  for (const brute of [false, true]) {
    reset();
    night = brute ? 2 : 1;
    prepareNight(0);
    phase = 'fight';
    time = 30;
    const q = gates[1];
    build(q, 1);
    waveCount = brute ? 8 : 2;
    spawnEnemy();
    const enemy = q.attacker;
    if (!enemy || enemy.brute !== brute) throw Error('wrong attacker');
    for (let i = 1; i <= (brute ? 3 : 6); i++) {
      if (z.length || q.broken || !q.done) throw Error('premature entry');
      pound(q, q.wait);
    }
    pound(q, 2);
    if (!q.broken || q.done || q.attacker || z.length !== 1 || z[0] !== enemy) throw Error('breach');
  }
});
scenario('navigation reaches every entrance and the center from each spawn', () => {
  reset();
  for (night = 1; night <= 5; night++) {
    prepareNight(0);
    const targets = gates.map((q) => ({ x: q.x - Math.sin(q.a) * 48, y: q.y + Math.cos(q.a) * 48 }));
    targets.push({ x: p.x, y: p.y });
    for (const target of targets) {
      Object.assign(p, target);
      const costs = routeCosts();
      for (const q of gates) {
        let o = q;
        for (let i = 0; i < 100 && !clear(o, p, 12); i++) {
          const next = chase(o, costs);
          if (next === o || !clear(o, next, 12)) throw Error('blocked path on night ' + night);
          o = next;
        }
        if (!clear(o, p, 12)) throw Error('route loop');
      }
    }
  }
});
scenario('weapon selection, melee arc, shotgun spread, pistol and reload', () => {
  reset();
  phase = 'fight';
  time = 30;
  spawn = 100;
  const advance = (n) => {
    for (let i = 0; i < n; i++) step(0.01);
  };
  selectWeapon(1);
  advance(14);
  z = [
    [48, 0],
    [44, 40],
    [-60, 0],
    [110, 0],
  ].map(([x, y]) => ({ x: p.x + x, y: p.y + y, hp: 2, speed: 0, flash: 0 }));
  held = true;
  advance(1);
  if (kills !== 2 || z.length !== 2) throw Error('bat arc');
  z = [];
  held = false;
  selectWeapon(2);
  advance(14);
  held = true;
  advance(1);
  if (bullets.length !== 9 || bullets[0].vy >= 0 || bullets[8].vy <= 0) throw Error('spread');
  advance(222);
  if (p.weapons[2].rounds !== 0) throw Error('shells');
  held = false;
  selectWeapon(0);
  advance(210);
  if (p.weapons[2].rounds !== 4) throw Error('background reload');
  held = true;
  advance(170);
  if (p.weapons[0].rounds !== 0) throw Error('pistol');
  held = false;
  advance(120);
  if (p.weapons[0].rounds !== 10) throw Error('reload');
});
scenario('shop, five nights, separate Warden duel, victory, loss and reset', () => {
  reset();
  for (let i = 1; i <= 5; i++) {
    if (night !== i || phase !== 'prep' || time !== 12 + 4 * i) throw Error('night ' + i);
    time = 0.005;
    step(0.01);
    if (phase !== 'fight' || time !== 30) throw Error('attack');
    for (let j = 0; j < 20; j++) damage({ x: 300, y: 300, hp: 2 }, 2);
    if (i === 5) {
      for (const remaining of [22.001, 8, 0.02]) {
        time = remaining;
        spawn = 0;
        step(0.01);
        if (boss || z.some(o => o.king)) throw Error('early Warden');
      }
      if (!z.length) throw Error('missing wave');
      gates[0].done = true;
      besiege(gates[0], { hp: 2 });
      const before = { cash, kills };
      p.hp = 3;
      p.weapons[0].rounds = 4;
      time = 0.001;
      step(0.01);
      if (phase !== 'reveal' || boss) throw Error('missing cinematic');
      onkeydown({ code: 'Enter' });
      if (phase !== 'fight' || time !== 0 || !boss?.king || boss.hp !== 54) throw Error('duel');
      const warden = boss;
      draw();
      for (let j = 0; j < 150; j++) step(0.01);
      if (boss !== warden || z.length !== 1 || z[0] !== boss || gates.some(q => q.attacker))
        throw Error('duel must stay one on one');
      if (cash !== before.cash || kills !== before.kills || p.hp !== 3 || p.weapons[0].rounds !== 4)
        throw Error('duel carryover');
      damage(boss, boss.hp);
      step(0.01);
      if (phase !== 'ending') throw Error('missing ending');
      onkeydown({ code: 'Enter' });
      if (phase !== 'win' || cash !== before.cash + 100 || kills !== before.kills + 1)
        throw Error('victory');
    } else {
      time = 0.005;
      step(0.01);
      if (phase !== 'dawn') throw Error('shop');
      draw();
      if (i === 1) {
        buy(0);
        if (levels[0] || cash !== 100) throw Error('overspend');
        buy(3);
      }
      start();
      if (phase !== 'journey') throw Error('missing journey');
      onkeydown({ code: 'Enter' });
      if (kits !== 6 || p.hp !== 5 || cash !== 100 * (i - 1)) throw Error('carry');
    }
  }
  reset();
  hurt(5);
  if (phase !== 'loss') throw Error('loss');
  reset();
  if (boss || cash || kills || levels.some(Boolean) || kits !== 5 || night !== 1)
    throw Error('restart');
});

scenario('roll escapes a corner, avoids a slam and has a cooldown', () => {
  reset();
  const press = code => onkeydown({ code });
  const advance = n => {
    for (let i = 0; i < n; i++) step(0.01);
  };
  press('ShiftLeft');
  if (p.roll.left) throw Error('roll during preparation');
  phase = 'fight';
  spawn = 100;
  paused = true;
  press('ShiftRight');
  if (p.roll.left) throw Error('roll while paused');
  paused = false;
  p.x = 100;
  p.y = 132;
  z = [115, 145, 180, 210].map(x => ({ x, y: 132, hp: 2, speed: 40, flash: 0 }));
  press('KeyD');
  press('ShiftRight');
  onkeyup({ code: 'KeyD' });
  held = true;
  advance(8);
  draw();
  slam({ x: p.x, y: p.y, charge: 0.01, cool: 0 }, 0.01);
  if (bullets.length || !slamFx) throw Error('attack or slam timing');
  held = false;
  advance(17);
  if (p.hp !== 5 || Math.abs(p.x - 265) > 0.01 || p.y !== 132) throw Error('corner escape');
  press('ShiftLeft');
  if (p.roll.left) throw Error('cooldown bypass');
  advance(11);
  hurt(1);
  if (p.hp !== 4) throw Error('protection lasted too long');
  z = [];
  advance(216);
  mouse = { x: 0, y: 132 };
  onkeydown({ code: 'ShiftLeft', repeat: true });
  if (p.roll.left) throw Error('repeat');
  press('ShiftLeft');
  advance(26);
  if (Math.abs(p.x - 100) > 0.01) throw Error('cursor roll after recharge');
  night = 2;
  prepareNight(0);
  phase = 'fight';
  p.x = 230 * scale;
  p.y = 180 * scale;
  press('ArrowRight');
  press('ShiftLeft');
  advance(26);
  if (p.x <= 230 * scale || p.x >= walls[0].l - 16) throw Error('partition collision');
});

scenario('roll upgrades change recharge across nights and reset on restart', () => {
  reset();
  phase = 'dawn';
  cash = 139;
  onkeydown({ code: 'Digit5' });
  if (cash !== 139 || levels[4]) throw Error('overspend');
  cash = 1000;
  const click = (x, y) => {
    const r = c.getBoundingClientRect();
    c.onmousedown({ button: 0, clientX: r.left + x * r.width / 960, clientY: r.top + y * r.height / 580 });
  };
  click(400, 410);
  if (phase !== 'dawn' || cash !== 860 || rollCooldown() !== 2.1) throw Error('first tier');
  draw();
  click(480, 522);
  if (phase !== 'journey') throw Error('shop departure');
  skipCutscene();
  if (night !== 2 || phase !== 'prep') throw Error('shop exit');
  phase = 'fight';
  dodge();
  if (p.roll.cooldown !== 2.1) throw Error('carry');
  phase = 'dawn';
  onkeydown({ code: 'Digit5' });
  if (rollCooldown() !== 1.7) throw Error('second tier');
  onkeydown({ code: 'Numpad5' });
  buy(4);
  draw();
  if (cash !== 400 || levels[4] !== 3) throw Error('price or cap');
  start();
  skipCutscene();
  phase = 'fight';
  dodge();
  for (let i = 0; i < 129; i++) movePlayer(0.01);
  dodge();
  if (p.roll.left) throw Error('early roll');
  movePlayer(0.02);
  dodge();
  if (p.roll.cooldown !== 1.3) throw Error('max tier');
  reset();
  if (rollCooldown() !== 2.5) throw Error('restart');
});

scenario('Warden reveal freezes combat, starts music once and ends in a solo duel', () => {
  initSound();
  reset();
  night = 5;
  prepareNight(0);
  phase = 'fight';
  time = 0.005;
  const oldBus = scoreBus;
  const notes = [];
  const original = play;
  play = (...args) => {
    if (args[5]) notes.push(args[0]);
    return original(...args);
  };
  step(0.01);
  if (!reveal || boss || scoreBus === oldBus || beat) throw Error('missing quiet opening');
  const bus = scoreBus;
  const frozen = JSON.stringify(p);
  const advance = n => { for (let i = 0; i < n; i++) step(0.01); };
  advance(300);
  onkeydown({ code: 'KeyP' });
  draw();
  if (!paused || !reveal) throw Error('skipped while paused');
  onkeydown({ code: 'Enter' });
  draw();
  if (boss || beat) throw Error('early breach');
  advance(25);
  draw();
  const first = boss;
  if (!first || z.length !== 1) throw Error('missing breach');
  advance(200);
  draw();
  if (beat < 1 || !notes.includes('organ') || !g.getTransform().isIdentity) throw Error('title');
  advance(174);
  if (!reveal || JSON.stringify(p) !== frozen || first.hp !== first.maxHp) throw Error('combat during reveal');
  step(0.011);
  if (reveal || phase !== 'fight' || boss !== first || z.length !== 1 || scoreBus !== bus)
    throw Error('duel transition');
  draw();
  openSettings();
  document.getElementById('music').click();
  preferences.requestSubmit();
  if (!musicOff || !scoreBus.gain) throw Error('music toggle');
});

scenario('Spitters warn, lock aim, respect cover and clear before the duel', () => {
  reset();
  for (night = 1; night <= 4; night++) {
    prepareNight(0);
    phase = 'fight';
    time = 30;
    for (let i = 0; i < 4; i++) spawnEnemy();
    if (z.some(o => o.spitter) !== (night === 4)) throw Error('first Spitter night');
  }
  night = 4;
  initSound();
  let warnings = 0;
  const originalPlay = play;
  play = (...args) => {
    if (args[0] === 'spitGurgle') warnings++;
    return originalPlay(...args);
  };
  const enemy = z.find(o => o.spitter);
  z = [enemy];
  Object.assign(enemy, { x: p.x - 210, y: p.y, cool: 0 });
  moveZombies(0.01);
  if (enemy.windup !== 0.85 || warnings !== 1 || bile.length) throw Error('warning');
  draw();
  p.y += 65;
  for (let i = 0; i < 80; i++) moveZombies(0.01);
  draw();
  if (bile.length || warnings !== 1) throw Error('early shot or repeated gurgle');
  for (let i = 0; i < 6; i++) moveZombies(0.01);
  if (bile.length !== 1 || bile[0].a !== 0) throw Error('tracking after warning');
  draw();
  const advance = () => { for (let i = 0; i < 130; i++) moveBile(0.01); };
  advance();
  if (p.hp !== 5) throw Error('sidestep');
  bile = [{ x: walls[0].l - 40, y: walls[0].t + 60, a: 0, life: 1 }];
  for (let i = 0; i < 20; i++) moveBile(0.01);
  if (bile.length) throw Error('shot crossed wall');
  const shot = () => ({ x: p.x - 40, y: p.y, a: 0, life: 1 });
  dodge();
  bile = [shot()];
  advance();
  if (p.hp !== 5) throw Error('roll protection');
  p.roll.guard = 0;
  bile = [shot()];
  advance();
  if (p.hp !== 4) throw Error('projectile damage');
  damage(enemy, 4);
  if (cash !== 20 || enemy.hp) throw Error('Spitter reward');
  night = 5;
  prepareNight(0);
  phase = 'fight';
  spawnEnemy();
  spawnEnemy();
  if (!z.some(o => o.spitter)) throw Error('missing Manor Spitter');
  bile = [shot()];
  time = 0.001;
  step(0.01);
  if (!reveal || bile.length) throw Error('leftover shot');
});

scenario('roll prompts distinguish prep, ready, active and recharging', () => {
  reset();
  const labels = [];
  const original = label;
  label = (...args) => { labels.push(args[0]); original(...args); };
  displayHud(true);
  phase = 'fight';
  displayHud(false);
  dodge();
  displayHud(false);
  movePlayer(0.25);
  displayHud(false);
  for (const text of ['COMBAT ONLY', 'READY', 'ROLLING', '2.3s'])
    if (!labels.some(value => String(value).includes(text))) throw Error(text);
  if (p.weapons[1].delay !== 0.64) throw Error('bat recovery');
});

for (const id of ['Xbox Wireless Controller', 'DualSense Wireless Controller']) {
  test(id + ' controls and disconnect', () =>
    visit(process.env.PAGES_URL || hosted, async page => {
      await page.bringToFront();
      await page.evaluate(id => {
        const device = {
          id, index: 1, mapping: 'standard', connected: true, axes: [0, 0, 0, 0],
          buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })),
        };
        Object.defineProperty(navigator, 'getGamepads', { value: () => [null, device] });
        function button(i, pressed) {
          device.buttons[i].pressed = pressed;
          pollController();
        }
        function tap(i) {
          button(i, true);
          button(i, false);
        }
        function advance(n) {
          for (let i = 0; i < n; i++) step(0.01);
        }
        device.axes[0] = 0.13;
        pollController();
        if (pad.active) throw Error('stick drift');
        device.axes[0] = 0;
        device.axes[1] = 0.9;
        pollController();
        pollController();
        if (menuRow !== 1) throw Error('stick focus repeated');
        device.axes[1] = 0;
        pollController();
        tap(0);
        if (!settings.open) throw Error('title options');
        tap(1);
        tap(12);
        button(0, true);
        pollController();
        if (phase !== 'opening') throw Error('held confirm skipped opening');
        button(0, false);
        tap(0);
        if (phase !== 'prep' || pad.confirm !== (id.startsWith('Xbox') ? 'A' : '×'))
          throw Error('controller start');
        p.x = gates[0].x;
        p.y = 140;
        button(2, true);
        advance(200);
        button(2, false);
        if (!gates[0].done) throw Error('boarding');
        phase = 'fight';
        spawn = 100;
        device.axes = [0.6, 0, 0, 1];
        pollController();
        advance(10);
        if (Math.abs(p.x - gates[0].x - 10.4) > 0.01 || p.a !== Math.PI / 2) throw Error('sticks');
        button(7, true);
        advance(1);
        button(7, false);
        if (bullets[0]?.vy !== 680) throw Error('manual fire');
        tap(2);
        if (!p.weapons[0].reloading) throw Error('controller reload');
        tap(1);
        if (!p.roll.left || p.roll.angle !== 0) throw Error('roll');
        device.axes = [0, 0, 0, 0];
        button(5, true);
        pollController();
        button(5, false);
        if (p.slot !== 1) throw Error('shoulder repeat');
        advance(30);
        button(6, true);
        advance(1);
        button(6, false);
        if (!p.swing) throw Error('auto bat');
        tap(4);
        tap(9);
        if (!paused || p.slot !== 0) throw Error('pause');
        tap(13);
        tap(0);
        if (!settings.open || !paused) throw Error('paused options');
        tap(1);
        tap(12);
        tap(0);
        if (!confirmingQuit || !paused) throw Error('confirm quit');
        tap(1);
        if (confirmingQuit || !paused) throw Error('cancel quit');
        tap(0);
        if (paused) throw Error('resume');
        time = 0;
        advance(1);
        cash = 200;
        tap(12);
        draw();
        button(0, true);
        pollController();
        button(0, false);
        if (cash !== 60 || levels[4] !== 1) throw Error('shop selection');
        tap(13);
        if (hover !== items.length) throw Error('next night focus');
        tap(0);
        if (phase !== 'journey') throw Error('controller departure');
        if (id.startsWith('Xbox')) advance(610);
        tap(0);
        if (phase !== 'prep' || night !== 2) throw Error('next night');
        night = 5;
        prepareNight(2);
        phase = 'fight';
        time = 0;
        advance(1);
        if (id.startsWith('Xbox')) advance(410);
        tap(0);
        if (reveal || phase !== 'fight' || !boss || z.length !== 1 || p.slot !== 2)
          throw Error('skip cinematic');
        damage(boss, boss.hp);
        advance(1);
        if (phase !== 'ending') throw Error('missing controller ending');
        if (id.startsWith('Xbox')) advance(240);
        tap(0);
        if (lastToll || phase !== 'win') throw Error('skip ending');
        tap(0);
        if (phase !== 'prep' || night !== 1 || endingTime) throw Error('restart after ending');
        hurt(5);
        tap(3);
        tap(15);
        if (selectedMode !== 'Hard') throw Error('controller difficulty');
        tap(13);
        tap(15);
        if (!settings.open || countInput.value !== '4') throw Error('controller settings');
        tap(0);
        tap(9);
        if (settings.open || continueLimit !== Infinity) throw Error('controller save');
        tap(3);
        tap(13);
        tap(13);
        tap(14);
        tap(13);
        tap(2);
        tap(13);
        tap(15);
        tap(0);
        if (musicVolume !== 95 || musicOff || !muted || effectsVolume !== 100) throw Error('pad audio');
        tap(0);
        if (phase !== 'prep' || continuesLeft !== 2) throw Error('controller continue');
        hurt(5);
        tap(2);
        if (phase !== 'prep' || continuesLeft !== Infinity) throw Error('controller new run');
        device.connected = false;
        pollController();
        if (!paused || pad.active || !controls.textContent.includes('WASD')) throw Error('disconnect');
        onkeydown({ code: 'KeyP' });
        if (paused) throw Error('keyboard fallback');
      }, id);
    }));
}

scenario('manual reload, automatic empty cue and background refills', () => {
  reset();
  phase = 'fight';
  spawn = 100;
  const advance = n => { for (let i = 0; i < n; i++) step(0.01); };
  const pressR = () => onkeydown({ code: 'KeyR' });
  const [gun, bat, shotgun] = p.weapons;
  const messages = [];
  const original = label;
  const panels = new Set();
  label = (...args) => {
    const [text, x, y] = args;
    if (String(text).includes('RELOADING')) {
      if (y < 548) throw Error('reload text outside weapon bar');
      panels.add(Math.floor((x - 8) / 316));
    }
    messages.push(text);
    original(...args);
  };
  pressR();
  if (gun.reloading) throw Error('full gun');
  held = true;
  advance(1);
  held = false;
  draw();
  if (!messages.includes('R  RELOAD')) throw Error('reload button');
  paused = true;
  pressR();
  paused = false;
  if (gun.reloading) throw Error('paused reload');
  pressR();
  held = true;
  advance(50);
  draw();
  const remaining = gun.wait;
  pressR();
  if (!gun.reloading || gun.wait !== remaining || gun.rounds !== gun.cap - 1 ||
      !messages.includes('RELOADING') || messages.includes('EMPTY • RELOADING'))
    throw Error('partial refill or interruption');
  held = false;
  advance(66);
  if (gun.reloading || gun.rounds !== gun.cap) throw Error('pistol refill');
  gun.rounds = 1;
  held = true;
  advance(1);
  held = false;
  draw();
  if (!gun.reloading || !messages.includes('EMPTY • RELOADING')) throw Error('automatic cue');
  selectWeapon(2);
  shotgun.rounds = 2;
  const r = c.getBoundingClientRect();
  c.onmousedown({ button: 0, clientX: r.left + r.width * 832 / 960, clientY: r.top + r.height * 564 / 580 });
  if (!shotgun.reloading || held) throw Error('click reload');
  panels.clear();
  advance(58);
  draw();
  if (!panels.has(0) || !panels.has(2)) throw Error('missing gun panel reload');
  advance(122);
  draw();
  selectWeapon(1);
  pressR();
  advance(30);
  if (bat.reloading || shotgun.rounds !== shotgun.cap || gun.rounds !== gun.cap)
    throw Error('stowed guns or bat');
});

scenario('Warden signals each slam twice before dealing damage', () => {
  initSound();
  reset();
  phase = 'fight';
  const cues = [];
  const original = play;
  play = (...args) => {
    if (args[0].startsWith('slam')) cues.push(args[0]);
    return original(...args);
  };
  night = 5;
  prepareNight(0);
  phase = 'fight';
  time = 0;
  const labels = [];
  const originalLabel = label;
  label = (...args) => { labels.push(String(args[0])); originalLabel(...args); };
  const o = { king: true, x: p.x - 100, y: p.y, charge: 0, cool: 0, hp: 54, maxHp: 54 };
  boss = o;
  z = [o];
  slam(o, 0.01);
  if (o.charge !== 0.95 || cues.join() !== 'slamGrowl') throw Error('windup');
  for (let i = 0; i < 60; i++) slam(o, 0.01);
  draw();
  if (cues.length !== 1) throw Error('early clank');
  for (let i = 0; i < 6; i++) slam(o, 0.01);
  draw();
  if (cues.join() !== 'slamGrowl,slamClank' || p.hp !== 5) throw Error('roll cue');
  for (let i = 0; i < 28; i++) slam(o, 0.01);
  if (p.hp !== 5 || slamFx || fx.some(f => f.impact)) throw Error('early impact');
  const image = g.drawImage;
  let offset;
  g.drawImage = function (...args) {
    offset ??= this.getTransform().f;
    return image.apply(this, args);
  };
  slam(o, 0.011);
  draw();
  if (labels.some(s => /slam/i.test(s)) || !labels.some(s => s.includes('THE WARDEN   54 / 54')))
    throw Error('unexpected slam text or missing boss health');
  if (p.hp !== 3 || cues.length !== 2 || !slamFx) throw Error('impact');
  if (!fx.some(f => f.impact === 'dust') || !fx.some(f => f.impact === 'chip'))
    throw Error('missing impact particles');
  if (offset !== (reducedMotion.matches ? 0 : 4) || !g.getTransform().isIdentity)
    throw Error('impact camera');
  for (let i = 0; i < 70; i++) step(0.01);
  offset = undefined;
  draw();
  if (offset || slamFx || fx.some(f => f.impact)) throw Error('impact did not settle');
  o.cool = 0;
  slam(o, 0.01);
  if (cues[2] !== 'slamGrowl') throw Error('next slam');
});

scenario('final shot silences the bell before sunrise and preserves results', () => {
  initSound();
  reset();
  night = 5;
  prepareNight(0);
  phase = 'fight';
  time = 0;
  step(0.01);
  finishReveal();
  boss.hp = 1;
  boss.x = p.x + 90;
  boss.y = p.y;
  boss.charge = 0.01;
  bullets.push({ x: boss.x, y: boss.y, vx: 0, vy: 0, life: 1 });
  step(0.01);
  if (phase !== 'ending' || z.length || p.hp !== 5 || cash !== 100) throw Error('fatal shot');
  onkeydown({ code: 'KeyP' });
  draw();
  if (!paused || phase !== 'ending') throw Error('paused ending');
  onkeydown({ code: 'Enter' });
  const sounds = [];
  const originalPlay = play;
  play = (...args) => {
    sounds.push(args[0]);
    return originalPlay(...args);
  };
  for (let i = 0; i < 699; i++) {
    step(0.01);
    if (i % 100 === 0) draw();
    if (i === 240 && !lastToll) throw Error('missing final bell');
    if (i >= 290 && lastToll) throw Error('bell still ringing');
  }
  if (sounds.slice(-3).join() !== 'bell,crack,slamClank') throw Error('bell sequence');
  if (phase !== 'ending' || !g.getTransform().isIdentity) throw Error('ending duration');
  step(0.011);
  draw();
  if (phase !== 'win' || kills !== 1 || cash !== 100 || earned !== 100 || p.hp !== 5)
    throw Error('ending results');
  onkeydown({ code: 'Enter' });
  if (phase !== 'prep' || endingTime || boss || kills || cash) throw Error('new run');
});

scenario('roadside and cabin scenes freeze prep until the intro ends', () => {
  start();
  if (!inCutscene() || phase !== 'opening') throw Error('missing opening');
  for (let i = 0; i < 1449; i++) {
    step(0.01);
    if (i % 100 === 0) draw();
  }
  if (time !== 16 || phase !== 'opening' || kits !== 5) throw Error('prep countdown started early');
  onkeydown({ code: 'KeyP' });
  draw();
  if (!paused || phase !== 'opening') throw Error('paused skip');
  onkeydown({ code: 'Enter' });
  step(0.011);
  if (phase !== 'prep' || night !== 1 || time !== 16 || z.length) throw Error('cabin start');
  step(0.01);
  if (time >= 16) throw Error('timer stalled');
  hurt(5);
  start();
  if (phase !== 'prep' || time !== 16) throw Error('retry');
});

scenario('all four journeys preserve purchases and start with full prep time', () => {
  reset();
  const clues = ['RESPONSIVE   23:01', 'TRIAL 07   /   SELF', 'PULSE SOURCE', 'ORDER   /   01'];
  const shown = new Set();
  const drawText = serif;
  serif = (...args) => { shown.add(args[0]); drawText(...args); };
  for (let i = 1; i <= 4; i++) {
    phase = 'dawn';
    time = 0;
    cash = 1000;
    p.slot = 2;
    buy(3);
    const balance = cash;
    onkeydown({ code: 'Enter' });
    if (night !== i || phase !== 'journey') throw Error('journey order');
    for (let j = 0; j < 999; j++) {
      step(0.01);
      if ([160, 410, 520, 740].includes(j)) draw();
    }
    if (!journeys[i - 1].every(line => shown.has(line))) throw Error('missing story caption');
    if (!shown.has(clues[i - 1])) throw Error('missing interior clue ' + i);
    shown.clear();
    if (phase !== 'journey' || time || !g.getTransform().isIdentity) throw Error('early prep');
    onkeydown({ code: 'KeyP' });
    draw();
    if (!paused || phase !== 'journey') throw Error('paused skip');
    onkeydown({ code: 'Enter' });
    step(0.011);
    if (night !== i + 1 || phase !== 'prep' || time !== 16 + 4 * i || kits !== 5 + i ||
        p.slot !== 2 || cash !== balance) throw Error('journey carryover');
  }
});

scenario('one louder bell at the end of each boarding countdown', () => {
  reset();
  initSound();
  musicOff = true;
  const tolls = [];
  const original = play;
  play = (...args) => {
    if (args[0] === 'bell' && !args[5]) tolls.push(args[1]);
    return original(...args);
  };
  for (let i = 1; i <= 5; i++) {
    night = i;
    prepareNight(0);
    time = 0.015;
    step(0.01);
    if (tolls.length !== i - 1) throw Error('early toll');
    step(0.01);
    if (time !== 30 || phase !== 'fight' || tolls.length !== i) throw Error('missing toll');
    step(0.01);
    if (tolls.length !== i || (i > 1 && tolls[i - 1] <= tolls[i - 2])) throw Error('bell progression');
  }
});

scenario('Warden heartbeat drives runes and zombie blood dries away', () => {
  reset();
  phase = 'fight';
  time = 20;
  spawn = 10;
  const sounds = [];
  const original = play;
  play = name => sounds.push(name);
  const o = { king: true, hp: 54, x: p.x, y: p.y, heartbeat: 0.79 };
  for (const dt of [0.02, 0.18]) {
    advanceHeartbeat(o, dt);
    if (runePulse(o.heartbeat) < 0.9) throw Error('missed pulse');
    heavy(o);
  }
  play = original;
  if (sounds.join() !== 'heart,heart') throw Error('heartbeat');
  damage({ x: p.x + 40, y: p.y, hp: 1 }, 1);
  if (!fx.length || !fx.every(f => f.blood)) throw Error('missing blood');
  for (let i = 0; i < 40; i++) step(0.01);
  if (!fx.length) throw Error('missing stain');
  fx.forEach(drawBlood);
  for (let i = 0; i < 330; i++) step(0.01);
  if (fx.length) throw Error('stains did not fade');
});

scenario('pickup collection, combined attacks, protection and expiry', () => {
  reset();
  phase = 'fight';
  dropPickup({ ...p, king: true }, 0);
  dropPickup(p, 0.12);
  if (pickups.length) throw Error('invalid drop');
  dropPickup(p, 0);
  updatePickups(0.01);
  if (pickups.length !== 1 || p.hp !== 5) throw Error('wasted health');
  p.hp = 3;
  for (const roll of [0.04, 0.07, 0.1]) dropPickup(p, roll);
  drawPickups();
  updatePickups(0.01);
  boostHud();
  hurt(2);
  if (p.hp !== 4 || pickups.length || p.inv) throw Error('healing or protection');
  held = true;
  combat(0.01);
  if (bullets[0].damage !== 2 || p.weapons[0].wait !== 0.12) throw Error('gun boost');
  p.slot = 1;
  p.lock = 0;
  z = [{ x: p.x + 24, y: p.y, hp: 8 }];
  p.a = 0;
  combat(0.01);
  if (z[0].hp !== 4 || p.weapons[1].wait >= 0.45) throw Error('bat boost');
  updatePickups(3.1);
  hurt(1);
  if (p.hp !== 3) throw Error('shield lasted too long');
  dropPickup(p, 0.1);
  updatePickups(0.01);
  if (p.boosts.power !== 8) throw Error('refresh');
  dropPickup({ x: p.x + 100, y: p.y }, 0);
  updatePickups(10.1);
  if (pickups.length || Object.values(p.boosts).some(Boolean)) throw Error('expiry');
  dropPickup(p, 0.04);
  prepareNight(0);
  if (pickups.length) throw Error('carried over loot');
});

scenario('boost effects follow movement, settle and clear between nights', () => {
  reset();
  phase = 'fight';
  p.boosts = { haste: 8, shield: 3, power: 8 };
  p.healed = 1;
  keys.KeyD = true;
  for (let i = 0; i < 15; i++) movePlayer(0.01);
  if (!p.trail.length || p.trail.some(point => point.x >= p.x)) throw Error('motion trail');
  const blur = g.shadowBlur, alpha = g.globalAlpha;
  drawBoosts();
  actor(p, false);
  if (g.shadowBlur !== blur || g.globalAlpha !== alpha) throw Error('leaked effect');
  keys.KeyD = false;
  for (let i = 0; i < 30; i++) movePlayer(0.01);
  if (p.trail.length) throw Error('stationary trail');
  keys.KeyD = true;
  dodge();
  movePlayer(0.01);
  drawBoosts();
  actor(p, false);
  if (!p.trail.length) throw Error('missing roll trail');
  prepareNight(0);
  if (p.trail.length || p.healed || Object.values(p.boosts).some(Boolean)) throw Error('stale visuals');
});

scenario('pickups play distinct cues and only expiring boosts flicker', () => {
  reset();
  initSound();
  phase = 'fight';
  p.hp = 4;
  const heard = [];
  const original = play;
  play = (...args) => {
    const source = original(...args);
    if (source) heard.push(source.buffer);
    return source;
  };
  for (const roll of [0, 0.04, 0.07, 0.1]) dropPickup(p, roll);
  updatePickups(0.01);
  if (new Set(heard).size !== 4) throw Error('missing pickup cue');
  for (const [i, type] of Object.keys(loot).entries()) {
    const samples = heard[i].getChannelData(0);
    if (heard[i] !== bank['pickup-' + type] || !samples.every(Number.isFinite) ||
        !samples.some(v => Math.abs(v) > 0.5)) throw Error(type);
  }
  muted = true;
  dropPickup(p, 0.04);
  updatePickups(0.01);
  muted = false;
  paused = true;
  play('pickup-power', 0.2);
  paused = false;
  play = original;
  if (heard.length !== 4) throw Error('mute or pause');
  if (boostBrightness(1.75) !== 1 || boostBrightness(1.25) > 0.4 ||
      boostBrightness(1) !== 1 || boostBrightness(0.25) > 0.4) throw Error('warning timing');
  for (const type in p.boosts) p.boosts[type] = 0.25;
  drawBoosts();
  actor(p, false);
  if (g.globalAlpha !== 1) throw Error('flicker leaked');
});

scenario('continues restore the boarding checkpoint and run out across nights', () => {
  reset();
  if (continuesLeft !== 3) throw Error('default continues');
  night = 4;
  cash = 42;
  kills = 87;
  levels[3] = 2;
  prepareNight(2);
  for (let left = 2; left >= 0; left--) {
    phase = 'fight';
    cash += 100;
    kills += 5;
    kits = 0;
    p.slot = 1;
    if (night === 5) spawnEnemy(gates[0]);
    hurt(5);
    draw();
    start();
    if (phase !== 'prep' || time !== prepTime || boss || z.length || p.hp !== 5 ||
        continuesLeft !== left || cash !== 42 || kills !== 87 || kits !== 7 ||
        earned || p.slot !== 2 || gates.some(q => q.broken)) throw Error('checkpoint');
    if (left === 2) {
      if (night !== 4) throw Error('wrong night');
      night = 5;
      prepareNight(2);
    } else if (night !== 5) throw Error('wrong final night');
  }
  hurt(5);
  draw();
  start();
  if (night !== 1 || cash || kills || continuesLeft !== 3 || levels.some(Boolean)) throw Error('new run');
});

test('options persist, apply on new runs and support unlimited and zero', () =>
  visit(process.env.PAGES_URL || hosted, async page => {
    await page.keyboard.press('o');
    const field = page.locator('#continue-count');
    assert.equal(await field.inputValue(), '3');
    await field.fill('17');
    await page.locator('#more').click();
    await page.locator('#preferences button[type=submit]').click();
    await page.reload();
    assert.equal(await page.evaluate(() => continueLimit), 18);
    await page.keyboard.press('o');
    await page.locator('#unlimited').check();
    await page.locator('#preferences button[type=submit]').click();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');
    await page.evaluate(() => {
      if (phase !== 'prep' || continuesLeft !== Infinity) throw Error('unlimited');
      for (let i = 0; i < 8; i++) { hurt(5); start(); }
      if (continuesLeft !== Infinity) throw Error('spent unlimited');
    });
    await page.keyboard.press('p');
    await page.keyboard.press('o');
    await page.locator('#unlimited').uncheck();
    await field.fill('0');
    await page.locator('#preferences button[type=submit]').click();
    await page.evaluate(() => {
      if (!paused || continuesLeft !== Infinity) throw Error('changed active run');
      paused = false;
      night = 3;
      hurt(5);
    });
    await page.keyboard.press('n');
    assert.equal(await page.evaluate(() => night === 1 && continuesLeft === 0), true);
    await page.evaluate(() => { night = 2; hurt(5); });
    await page.keyboard.press('Enter');
    assert.equal(await page.evaluate(() => night === 1 && continuesLeft === 0), true);
  }));

test('music and effects save independently, survive reload and respect cancel', () =>
  visit(process.env.PAGES_URL || hosted, async page => {
    const save = page.locator('#preferences button[type=submit]');
    const canvas = await page.locator('canvas').boundingBox();
    await page.mouse.click(canvas.x + canvas.width / 2, canvas.y + canvas.height * 491 / 580);
    assert.equal(await page.evaluate(() => phase === 'intro' && settings.open), true);
    await page.locator('#music-volume').fill('40');
    await page.locator('#sound-volume').fill('65');
    await page.locator('#sound').click();
    await save.click();
    await page.reload();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');
    await page.evaluate(() => {
      if (effectsVolume !== 65 || musicVolume !== 40 || !muted || musicOff) throw Error('saved mix');
      if (play('heel', 0.1) || !play('bow', 0.1, 1, 0, 0, true)) throw Error('effects mute');
      resetSound();
      if (Math.abs(scoreBus.gain.value - 0.336) > 0.001 || effectsBus.gain.value) throw Error('gain reset');
    });
    await page.keyboard.press('p');
    await page.keyboard.press('o');
    await page.locator('#music').click();
    await page.locator('#sound').click();
    await save.click();
    await page.keyboard.press('p');
    await page.waitForFunction(() => scoreBus.gain.value < 0.001 && Math.abs(effectsBus.gain.value - 0.65) < 0.001);
    await page.evaluate(() => {
      if (!play('heel', 0.1) || play('bow', 0.1, 1, 0, 0, true)) throw Error('music mute');
    });
    await page.keyboard.press('p');
    await page.keyboard.press('o');
    await page.locator('#sound-volume').fill('0');
    await page.locator('#cancel-settings').click();
    assert.equal(await page.evaluate(() => effectsVolume), 65);
  }));

scenario('options preview follows the slider without changing gameplay or saved levels', () => {
  reset();
  openSettings();
  if (preview) throw Error('preview on open');
  const [music, effects] = channels;
  function adjust(channel, value) {
    channel.slider.value = value;
    channel.slider.oninput();
  }
  adjust(music, 50);
  const first = preview;
  if (!paused || !first.music || Math.abs(first.bus.gain.value - 0.3192) > 0.001)
    throw Error('music level');
  adjust(music, 25);
  if (first !== preview || preview.sources.size !== 3) throw Error('stacked notes');
  adjust(effects, 80);
  if (preview.music || Math.abs(preview.bus.gain.value - 0.608) > 0.001) throw Error('effects level');
  effects.toggle.click();
  adjust(effects, 40);
  if (preview) throw Error('muted preview');
  effects.toggle.click();
  if (!preview) throw Error('unmute');
  adjust(effects, 0);
  if (preview) throw Error('silent slider');
  adjust(music, 35);
  closeSettings();
  if (preview || musicVolume !== 100 || effectsVolume !== 100 || !paused || beat)
    throw Error('cancel disturbed mix or gameplay');
  openSettings();
  adjust(effects, 60);
  preferences.requestSubmit();
  if (preview || effectsVolume !== 60 || !paused) throw Error('save preview');
});

test('pause menu preserves the run until a deliberate quit', () =>
  visit(process.env.PAGES_URL || hosted, async page => {
    const canvas = await page.locator('canvas').boundingBox();
    const click = y => page.mouse.click(canvas.x + canvas.width / 2, canvas.y + canvas.height * y / 580);
    await page.keyboard.press('Enter');
    await page.keyboard.press('p');
    await page.keyboard.press('o');
    assert.equal(await page.locator('#settings').isVisible(), true);
    await page.locator('#cancel-settings').click();
    assert.equal(await page.evaluate(() => paused && phase === 'opening'), true);
    await click(261);
    await page.keyboard.press('Enter');
    await page.evaluate(() => {
      night = 4;
      cash = 88;
      levels[2] = 1;
      prepareNight(2);
      phase = 'fight';
    });
    await page.keyboard.press('p');
    const remaining = await page.evaluate(() => time);
    await click(317);
    await page.locator('#music-volume').fill('42');
    await page.locator('#preferences button[type=submit]').click();
    await click(373);
    await click(373);
    assert.equal(await page.evaluate(() => confirmingQuit && paused && cash === 88), true);
    await page.keyboard.press('Escape');
    assert.equal(await page.evaluate(() => time), remaining);
    await page.keyboard.press('q');
    await click(324);
    assert.equal(await page.evaluate(() => phase === 'intro' && !paused && !cash &&
      !levels[2] && night === 1 && musicVolume === 42 && !preview), true);
    await click(440);
    assert.equal(await page.evaluate(() => phase), 'opening');
  }));

scenario('the Warden gains speed and recovers sooner at half health', () => {
  reset();
  night = 5;
  prepareNight(0);
  phase = 'fight';
  time = 0;
  spawnEnemy(gates[0]);
  if (boss.hp !== 54 || boss.maxHp !== 54) throw Error('Warden health');
  for (const [hp, speed, cooldown] of [[28, 118, 2.8], [27, 138, 2.5]]) {
    Object.assign(boss, { hp, x: p.x - 80, y: p.y, cool: 1, charge: 0 });
    const x = boss.x;
    moveZombies(0.01);
    if (Math.abs(boss.x - x - speed * 0.01) > 0.001) throw Error('chase speed');
    boss.cool = 0;
    slam(boss, 0.01);
    if (boss.charge !== 0.95) throw Error('warning changed');
    slam(boss, 0.95);
    if (boss.cool !== cooldown || !slam(boss, 0.54)) throw Error('slam recovery');
    if (slam(boss, 0.02) !== (hp > 27)) throw Error('chase restart');
  }
});

scenario('Warden roars once on crossing half health and accelerates the rune clock', () => {
  initSound();
  reset();
  night = 5;
  prepareNight(0);
  phase = 'fight';
  spawnEnemy(gates[0]);
  const original = play, cues = [];
  play = (...args) => { cues.push(args[0]); return original(...args); };
  damage(boss, 26);
  advanceHeartbeat(boss, 0.2);
  if (cues.length || boss.heartbeat !== 0.2) throw Error('early rage');
  damage(boss, 1);
  damage(boss, 2);
  advanceHeartbeat(boss, 0.2);
  if (cues.join() !== 'wardenRoar' || boss.heartbeat !== 0.5 || !boss.flare) throw Error('rage transition');
  if (!bank.wardenRoar.getChannelData(0).some(v => Math.abs(v) > 0.5)) throw Error('silent roar');
  draw();
  advanceHeartbeat(boss, 0.41);
  if (boss.flare || cues.join() !== 'wardenRoar,heart,heart') throw Error('rage pulse');
  damage({ ...boss, hp: 28 }, 30);
  if (cues.length !== 3) throw Error('roar on lethal hit');
  play = original;
});

scenario('enraged charge warns, commits to a lane, hits once and respects rolls and cover', () => {
  initSound();
  reset();
  night = 5;
  prepareNight(0);
  phase = 'fight';
  time = 0;
  spawnEnemy(gates[0]);
  const original = play, sounds = [];
  play = (...args) => { sounds.push(args[0]); return original(...args); };
  const x = p.x - 250, y = p.y;
  Object.assign(boss, { x, y, hp: 28 });
  if (wardenRush(boss, 0.01)) throw Error('early charge');
  boss.hp = 27;
  boss.cool = 1;
  if (wardenRush(boss, 0.01)) throw Error('overlap');
  function launch() {
    Object.assign(boss, { x, y, cool: 0, rushCooldown: 0 });
    sounds.length = 0;
    moveZombies(0.01);
    if (sounds.join() !== 'coilRise' || !boss.rush) throw Error('windup');
    for (let i = 0; i < 57; i++) moveZombies(0.01);
    draw();
    if (sounds.join() !== 'coilRise,coilSnap' || boss.x !== x) throw Error('warning');
  }
  function finish() {
    for (let i = 0; i < 68; i++) moveZombies(0.01);
    if (boss.rush || !boss.rushCooldown || (!boss.stun && boss.cool <= 1.95)) throw Error('recovery');
  }
  launch();
  p.y += 100;
  finish();
  if (boss.y !== y || boss.x <= p.x || p.hp !== 5) throw Error('homing');
  p.y = y;
  launch();
  keys.KeyS = true;
  dodge();
  keys.KeyS = false;
  for (let i = 0; i < 68; i++) {
    movePlayer(0.01);
    moveZombies(0.01);
  }
  if (p.hp !== 5 || p.y < y + 100 || boss.rush) throw Error('sideways roll failed');
  p.y = y;
  launch();
  finish();
  if (p.hp !== 3) throw Error('charge damage');
  launch();
  walls.push({ l: x + 100, r: x + 120, t: y - 80, b: y + 80 });
  finish();
  if (boss.x >= x + 100) throw Error('crossed wall');
  if (boss.stun <= 0 || sounds.filter(s => s === 'wallCrash').length !== 1)
    throw Error('missing crash');
  if (!fx.some(f => f.impact === 'chip') || !fx.some(f => f.impact === 'dust'))
    throw Error('missing debris');
  const stopped = boss.x;
  while (boss.stun > 0) moveZombies(0.01);
  if (boss.x !== stopped || boss.charge) throw Error('moved during stun');
  boss.cool = boss.rushCooldown = 0;
  if (wardenRush(boss, 0.01)) throw Error('targeted through wall');
  play = original;
});

scenario('a perimeter crash shakes briefly and leaves the Warden vulnerable for 1.5 seconds', () => {
  reset();
  night = 5;
  prepareNight(0);
  phase = 'fight';
  time = 0;
  spawnEnemy(gates[0]);
  Object.assign(boss, { x: 874 * scale, y: 312 * scale, hp: 24, a: 0,
    rush: { windup: 0, remaining: 65 } });
  const original = g.drawImage;
  let offset;
  g.drawImage = function (...args) {
    offset ??= this.getTransform().f;
    return original.apply(this, args);
  };
  step(0.01);
  draw();
  if (boss.stun !== 1.5 || boss.rush || offset !== (reducedMotion.matches ? 0 : 4))
    throw Error('crash impact');
  damage(boss, 2);
  const x = boss.x;
  for (let i = 0; i < 149; i++) step(0.01);
  offset = undefined;
  draw();
  if (boss.x !== x || boss.hp !== 21 || !boss.stun || offset || fx.some(f => f.impact))
    throw Error('stun or debris timing');
  for (let i = 0; i < 4; i++) step(0.01);
  if (boss.stun || boss.x >= x || boss.rush) throw Error('failed to resume pursuit');
});

scenario('only a wall stun boosts damage and warns before recovery', () => {
  reset();
  const o = { king: true, hp: 24, maxHp: 54, cool: 2.7, x: p.x, y: p.y };
  damage(o, 1);
  if (o.hp !== 23) throw Error('bonus during normal recovery');
  o.stun = 1.5;
  damage(o, 1);
  if (o.hp !== 21.5 || wardenRunePower(o) !== 0.45) throw Error('stunned hit');
  o.stun = 0.45;
  const dip = wardenRunePower(o);
  o.stun = 0.3;
  if (dip >= wardenRunePower(o)) throw Error('missing warning');
  o.stun = 0.01;
  damage(o, 4);
  if (o.hp !== 15.5) throw Error('boosted hit during warning');
  wardenRush(o, 0.02);
  damage(o, 1);
  if (o.hp !== 14.5 || wardenRunePower(o) !== runePulse(0)) throw Error('bonus after recovery');
  damage({ hp: 2, stun: 1, x: p.x, y: p.y }, 1);
  if (kills) throw Error('unexpected kill');
});

scenario('coil restart sounds once at the rune warning and respects effects mute', () => {
  reset();
  initSound();
  night = 5;
  prepareNight(0);
  phase = 'fight';
  spawnEnemy(gates[0]);
  Object.assign(boss, { hp: 20, stun: 0.615 });
  const original = play;
  let calls = 0;
  play = (...args) => {
    if (args[0] === 'coilRestart') calls++;
    return original(...args);
  };
  wardenRush(boss, 0.01);
  if (calls) throw Error('early power-up');
  wardenRush(boss, 0.01);
  if (boss.restartCue?.buffer !== bank.coilRestart || !boss.restartCue ||
      Math.abs(bank.coilRestart.duration - stunWarning) > 0.001) throw Error('missing restart');
  for (let i = 0; i < 60; i++) wardenRush(boss, 0.01);
  if (calls !== 1) throw Error('repeated restart');
  muted = true;
  boss.stun = 0.61;
  wardenRush(boss, 0.012);
  if (boss.restartCue || calls !== 2) throw Error('muted restart');
  play = original;
});

scenario('restart sparks build on both coils only during the recovery warning', () => {
  reset();
  const o = { king: true, hp: 18, maxHp: 54, x: p.x, y: p.y, a: 0 };
  const original = restartSparks;
  const sides = [];
  restartSparks = (...args) => { sides.push(args[2]); original(...args); };
  const count = stun => {
    sides.length = 0;
    let sparks = 0;
    const drawDot = dot;
    dot = (...args) => {
      if (args[3] === '#fffcee') sparks++;
      drawDot(...args);
    };
    heavy({ ...o, stun });
    dot = drawDot;
    return sparks;
  };
  if (count(0.61) || sides.length) throw Error('early sparks');
  const first = count(0.59);
  if (!first || sides.join() !== '-1,1') throw Error('missing coil');
  if (count(0.04) <= first) throw Error('missing final burst');
  if (count(0) || sides.length) throw Error('late sparks');
  heavy({ ...o, stun: 0.2, fallen: true });
  if (sides.length) throw Error('sparks after defeat');
  restartSparks = original;
});

scenario('all difficulties tune boarding, waves and the duel across five nights', () => {
  if (runMode !== 'Normal') throw Error('default difficulty');
  for (const [mode, prep, boards, speed, rate, hp] of [
    ['Easy', 20, 6, 0.9, 0.85, 44], ['Normal', 16, 5, 1, 1, 54], ['Hard', 12, 4, 1.1, 1.15, 64]
  ]) {
    preferredMode = mode;
    reset();
    phase = 'dawn';
    levels[3] = 1;
    const labels = [], original = label;
    label = text => labels.push(text);
    shop();
    label = original;
    if (!labels.some(text => String(text).includes((boards + 1) + ' boards   •   ' + (prep + 4) + 's prep')))
      throw Error('shop preview');
    levels[3] = 0;
    for (night = 1; night <= 5; night++) {
      prepareNight(0);
      if (time !== prep + (night - 1) * 4 || kits !== boards) throw Error(mode + ' prep');
      phase = 'fight';
      time = 30;
      spawnEnemy();
      if (Math.abs(spawn - 1.02 / (nights[night - 1].rate * rate)) > 0.001) throw Error('wave rate');
    }
    night = 5;
    waveCount = 4;
    spawnEnemy();
    if (z[1].speed !== 310 * speed) throw Error('runner speed');
    spawnEnemy(gates[0]);
    if (boss.hp !== hp || boss.speed !== 118 || enraged(boss)) throw Error('boss');
    damage(boss, hp / 2);
    if (!enraged(boss)) throw Error('rage threshold');
  }
});

test('difficulty saves for new runs and leaves continues unchanged', () =>
  visit(process.env.PAGES_URL || hosted, async page => {
    const save = page.locator('#preferences button[type=submit]');
    const choose = mode => page.locator('.mode-buttons button[value="' + mode + '"]').click();
    const titleMode = () => page.evaluate(() => {
      const original = g.fillText;
      let mode;
      g.fillText = function (text, x, y) {
        if (text.startsWith('DIFFICULTY') && y > titleButtons.options + titleButtons.height) mode = text;
        original.call(this, text, x, y);
      };
      try { draw(); } finally { g.fillText = original; }
      return mode;
    });
    assert.equal(await titleMode(), 'DIFFICULTY  •  NORMAL');
    await page.keyboard.press('o');
    await choose('Hard');
    await page.keyboard.press('Escape');
    assert.equal(await titleMode(), 'DIFFICULTY  •  NORMAL');
    await page.keyboard.press('o');
    await choose('Easy');
    await save.click();
    assert.equal(await titleMode(), 'DIFFICULTY  •  EASY');
    await page.reload();
    assert.equal(await titleMode(), 'DIFFICULTY  •  EASY');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');
    assert.equal(await page.evaluate(() => runMode === 'Easy' && prepTime === 20), true);
    await page.keyboard.press('p');
    await page.keyboard.press('o');
    await choose('Hard');
    await save.click();
    await page.keyboard.press('p');
    await page.evaluate(() => { hurt(5); start(); });
    assert.equal(await page.evaluate(() => runMode === 'Easy' && kits === 6), true);
    await page.evaluate(() => { hurt(5); start(true); });
    assert.equal(await page.evaluate(() => runMode === 'Hard' && kits === 4 && prepTime === 12), true);
    await page.keyboard.press('p');
    await page.keyboard.press('o');
    await choose('Normal');
    await page.keyboard.press('Escape');
    assert.equal(await page.evaluate(() => preferredMode), 'Hard');
  }));

scenario('title shows the configured continues beside the difficulty, independent of retries spent', () => {
  const original = g.fillText;
  const labels = new Map();
  g.fillText = function (text, x, y) {
    labels.set(text, { x, y });
    original.call(this, text, x, y);
  };
  try {
    continuesLeft = 1;
    for (const limit of [3, 0, Infinity, Number.MAX_SAFE_INTEGER]) {
      continueLimit = limit;
      labels.clear();
      draw();
      const mode = labels.get('DIFFICULTY  •  NORMAL');
      const count = labels.get('CONTINUES  •  ' + (limit === Infinity ? 'UNLIMITED' : limit));
      if (!count || count.y !== mode.y || count.x <= mode.x) throw Error('title continues');
    }
  } finally { g.fillText = original; }
});

test('arrows and Enter navigate title, settings, pause, shop and defeat without a mouse', () =>
  visit(process.env.PAGES_URL || hosted, async page => {
    const press = async (...keys) => {
      for (const key of keys) await page.keyboard.press(key);
    };
    await press('ArrowDown', 'Enter', 'ArrowRight', 'ArrowDown', 'ArrowRight');
    assert.equal(await page.evaluate(() => settings.open && selectedMode === 'Hard' &&
      countInput.value === '4' && document.activeElement === countInput), true);
    await press('Enter', 'ArrowDown', 'ArrowLeft', 'ArrowDown', 'Enter', 'ArrowDown', 'ArrowRight', 'Enter');
    assert.equal(await page.evaluate(() => !settings.open && musicVolume === 95 && muted &&
      continueLimit === Infinity && preferredMode === 'Hard'), true);
    await press('ArrowUp', 'Enter', 'Enter', 'p', 'ArrowDown', 'Enter');
    assert.equal(await page.evaluate(() => paused && settings.open), true);
    await press('ArrowLeft', 'ArrowUp', 'ArrowUp', 'Enter');
    assert.equal(await page.evaluate(() => paused && !settings.open && preferredMode === 'Hard'), true);
    await press('ArrowUp', 'Enter', 'Enter');
    assert.equal(await page.evaluate(() => paused && !confirmingQuit), true);
    await press('Enter');
    await page.evaluate(() => { cash = 180; phase = 'fight'; time = 0; step(0.01); });
    await press('ArrowDown', 'Enter');
    assert.equal(await page.evaluate(() => cash === 60 && levels[0] === 1), true);
    await press('ArrowUp', 'Enter', 'Enter');
    assert.equal(await page.evaluate(() => night === 2 && phase === 'prep'), true);
    await page.evaluate(() => hurt(5));
    await press('ArrowRight', 'Enter');
    assert.equal(await page.evaluate(() => night === 1 && phase === 'prep'), true);
  }));

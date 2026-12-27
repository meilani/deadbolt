const bronze = '#98714b',
  bone = '#e3d6b4',
  blood = '#9b2228';
function trimFrame(x, y, w, h, accent = bronze) {
  box(x, y, w, h, '#0a0a0ef7');
  g.lineWidth = 1;
  g.strokeStyle = accent;
  g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  g.strokeStyle = '#554336';
  g.strokeRect(x + 5.5, y + 5.5, w - 11, h - 11);
  for (let i of [-1, 1])
    for (let j of [-1, 1])
      local(x + (i < 0 ? w : 0), y + (j < 0 ? h : 0), 0, () => {
        g.scale(i, j);
        poly(accent, 2, 2, 44, 2, 18, 5, 9, 9, 5, 18, 2, 44);
        line(accent, 1, 6, 26, 13, 18, 13, 13, 18, 13, 26, 6);
        diamond(6, 6, 4, '#dfc28c');
        diamond(6, 6, 2, blood);
        diamond(14, 14, 2, accent);
      });
}
function serif(text, x, y, size, col = bone, space = 1) {
  g.save();
  g.fillStyle = col;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = 'bold ' + size + 'px Georgia,serif';
  g.letterSpacing = space + 'px';
  g.fillText(text, x + space / 2, y);
  g.restore();
}
function rule(x, y, width) {
  for (let s of [-1, 1])
    local(x, y, 0, () => {
      g.scale(s, 1);
      poly(bronze, 8, 0, 31, -1, width, 0, 31, 1);
      diamond(19, 0, 2, gold);
    });
  diamond(x, y, 5, bronze);
  diamond(x, y, 3, '#801820');
}
const menuStatus = document.getElementById('menu-status');
function focusFrame(x, y, w, h, action) {
  g.save();
  g.strokeStyle = '#ffdf94';
  g.lineWidth = 2;
  g.strokeRect(x - 3, y - 3, w + 6, h + 6);
  for (const side of [-1, 1]) {
    const edge = side < 0 ? x : x + w;
    const mid = y + h / 2;
    poly('#ffdf94', edge + side * 8, mid, edge + side * 16, mid - 6, edge + side * 16, mid + 6);
  }
  g.restore();
  if (!settings.open && menuStatus.textContent !== action) menuStatus.textContent = action;
}
function gothicButton(x, y, w, h, title) {
  let a = g.createLinearGradient(0, y, 0, y + h);
  a.addColorStop(0, '#8d3132');
  a.addColorStop(0.45, '#641b22');
  a.addColorStop(1, '#370e18');
  box(x, y, w, h, a);
  g.strokeStyle = '#bc9560';
  g.lineWidth = 1;
  g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  for (let j of [x + 12, x + w - 12]) diamond(j, y + h / 2, 3, gold);
  serif(title, x + w / 2, y + h / 2 + 1, 15, cream, 2);
}
function candle(x, y, t) {
  box(x - 4, y, 8, 21, '#ab8859');
  box(x - 3, y, 3, 20, '#d4b677');
  line('#ead295', 2, x + 3, y, x + 3, y + 9);
  let wind = Math.sin(3 * t + x) * 1.4;
  glow(x, y - 6, 40 + wind * 3, '#f2752088');
  poly('#ffab41', x - 4, y - 5, x + wind, y - 17, x + 3, y - 6, x, y);
  oval(x, y - 5, 1.5, 4, '#fff9bf', 0, 0.1);
}
function crest(x, y) {
  local(x, y, 0, () => {
    glow(0, 0, 105, '#8e101caa');
    dot(0, 0, 44, '#b03b33');
    g.save();
    g.beginPath();
    g.arc(0, 0, 44, 0, tau);
    g.clip();
    for (let i = 0; i < 32; i++)
      box(-50 + Math.sin(i * 13) * 32, -44 + i * 3, 53 + (i % 14), 1 + (i % 3), '#4b0f1a39');
    for (let j of [-1, 1])
      for (let u = 0; u < 6; u++) {
        let x = j * (18 + u * 6);
        poly(ink, x - 9, 37, x, 7 + Math.sin(u) * 9, x + 10, 37);
      }
    box(-45, 29, 90, 20, ink);
    for (let [j, h, w] of [
      [-26, 3, 7],
      [-15, -5, 10],
      [1, -21, 12],
      [13, -8, 6],
      [23, 0, 9],
    ]) {
      box(j - w / 2, h, w, 42 - h, ink);
      poly(ink, j - w * 0.72, h, j, h - w * 1.8, j + w * 0.72, h);
      for (let i = 0; i < 3; i++) box(j - 1, h + 3 + i * 7, 2, 4, '#d17c42');
    }
    g.restore();
    for (let s of [-1, 1])
      local(0, 0, 0, () => {
        g.scale(s, 1);
        for (let i = 0; i < 4; i++) {
          let u = 43 + i * 12,
            v = 14 - i * 7;
          poly('#181318', u, 32, u - 16, 26, u + 3, v, u + 46, v - 9, u + 17, v + 6, u + 13, 19);
          line(bronze, 1, u - 8, 24, u + 3, v, u + 46, v - 9);
        }
        for (let i = 0; i < 3; i++) {
          let a = 48 + i * 27,
            b = -16 - (i % 2) * 16;
          poly(
            '#090a0e',
            a - 9,
            b - 4,
            a - 2,
            b - 2,
            a,
            b,
            a + 4,
            b - 4,
            a + 10,
            b - 6,
            a + 4,
            b,
            a,
            b + 4,
            a - 5,
            b
          );
        }
      });
  });
}
const titleButtons = { x: 338, begin: 419, options: 470, width: 284, height: 42 };
function titleHit(x, y) {
  const b = titleButtons;
  if (x < b.x || x > b.x + b.width) return null;
  if (y >= b.begin && y <= b.begin + b.height) return 'begin';
  if (y >= b.options && y <= b.options + b.height) return 'options';
  return null;
}

function titleScreen() {
  let t = performance.now() * 0.001;
  box(0, 0, 960, 580, '#02050894');
  trimFrame(194, 30, 572, 537);
  crest(480, 119);
  serif('D E A D B O L T', 480, 212, 49, cream, 1);
  serif('LAST LIGHT', 480, 250, 15, '#de9f65', 6);
  rule(480, 277, 182);
  label('Survive five nights and defeat the Warden.', 480, 308, 19, cream);
  label(pad.active ? 'Left stick to move. Hold ' + pad.board + ' to barricade.' : 'Move with WASD. Hold E to barricade doors and windows.', 480, 346, 16, bone);
  label(pad.active ? 'Right stick to aim. Right trigger fires, left auto-attacks.' : 'Aim and click to attack, or hold Space for auto-aim.', 480, 371, 16, bone);
  label(pad.active ? 'Press ' + pad.roll + ' to roll in combat.' : 'Roll unlocks in combat. Press Shift when READY.', 480, 396, 16, bone);
  const b = titleButtons;
  gothicButton(b.x, b.begin, b.width, b.height, 'BEGIN');
  gothicButton(b.x, b.options, b.width, b.height, 'OPTIONS');
  const modeColor = preferredMode === 'Easy' ? mint : preferredMode === 'Hard' ? '#ff8879' : gold;
  const retries = continueLimit === Infinity ? 'UNLIMITED' : String(continueLimit);
  serif('DIFFICULTY  •  ' + preferredMode.toUpperCase(), 356, 531, 14, modeColor, 1);
  line(bronze, 1, 480, 524, 480, 538);
  serif('CONTINUES  •  ' + retries, 604, 531, retries.length > 10 ? 12 : 14, gold, 1);
  focusFrame(b.x, menuRow ? b.options : b.begin, b.width, b.height, menuRow ? 'Options' : 'Begin');
  label(pad.active ? 'D-pad / stick   Move     ' + pad.confirm + '   Select' : '↑ ↓   Move     Enter   Select', 480, 551, 12, bone);
  for (let j of [-1, 1]) {
    let u = 480 + 239 * j;
    for (let i = -1; i <= 1; i++) {
      let y = i ? 463 : 444;
      candle(u + i * 13, y, t);
      box(u + i * 13 - 5, y + 19, 10, 6, bronze);
    }
    line(bronze, 2, u - 13, 487, u, 493, u + 13, 487);
    diamond(u, 495, 5, gold);
  }
}
function pickupIcon(type, x, y, size) {
  const { color } = loot[type];
  local(x, y, 0, () => {
    g.scale(size, size);
    diamond(0, 0, 19, pen);
    diamond(0, 0, 17, color);
    diamond(0, 0, 15, ink);
    if (type === 'health') {
      box(-8, -3, 16, 6, color);
      box(-3, -8, 6, 16, color);
    } else if (type === 'haste') {
      for (const i of [-6, 1]) line(color, 3, i, -6, i + 5, 0, i, 6);
    } else if (type === 'shield') {
      poly(color, -7, -6, 0, -9, 7, -6, 6, 3, 0, 10, -6, 3);
      line(ink, 2, 0, -5, 0, 5);
    } else {
      poly(color, -5, 2, 4, -9, 9, -9, 9, -4, -2, 5);
      line(color, 3, -8, -1, 1, 8);
      line(color, 3, -4, 4, -8, 8);
    }
  });
}

function drawPickups() {
  for (const item of pickups) {
    local(item.x, item.y, 0, () => {
      g.globalAlpha *= Math.min(1, item.life);
      glow(0, 0, 40, loot[item.type].color + '99');
      const bob = reducedMotion.matches ? 0 : 2 * Math.sin(item.life * 4);
      pickupIcon(item.type, 0, bob, 1.15);
      box(-14, 25, 28, 3, ink);
      box(-14, 25, 2.8 * item.life, 3, loot[item.type].color);
    });
  }
}

function boostHud() {
  let y = 80;
  for (const type in loot) {
    const left = type === 'health' ? p.healed : p.boosts[type];
    if (!left) continue;
    const { color, name, duration } = loot[type];
    box(10, y - 12, 159, 24, '#100d16ec');
    pickupIcon(type, 23, y, 0.63);
    label(name, 40, y, 12, color, 'left');
    if (duration) {
      label(Math.ceil(left) + 's', 160, y, 12, cream, 'right');
      box(10, y + 10, 159 * left / duration, 2, color);
    }
    y += 27;
  }
}

function displayHud(prep) {
  box(0, 0, 960, 65, ink);
  for (let i of [178, 351, 609, 778]) {
    line('#513c2e', 1, i, 9, i, 53);
    diamond(i, 31, 4, bronze);
    diamond(i, 31, 2, ink);
  }
  serif('VITALITY', 89, 18, 12, bone, 2);
  for (let i = 0; i < 5; i++) {
    let x = 32 + i * 24;
    poly('#553839', x, 34, x + 21, 34, x + 17, 48, x - 4, 48);
    if (i < p.hp) {
      poly('#a52731', x + 1, 35, x + 19, 35, x + 16, 47, x - 2, 47);
      line('#f77258', 1, x + 2, 36, x + 17, 36);
    }
  }
  serif(estates[night - 1], 265, prep ? 12 : 16, 12, gold, 1);
  if (phase === 'fight') {
    const remaining = p.roll.cooldown;
    const status = paused ? 'PAUSED' : p.roll.left ? 'ROLLING' : remaining
      ? (Math.ceil(remaining * 10) / 10).toFixed(1) + 's' : 'READY';
    const color = remaining || paused ? gold : mint;
    box(194, 27, 142, 23, remaining || paused ? '#38241a' : '#17382e');
    label((pad.active ? pad.roll : 'SHIFT') + ' ROLL  •  ' + status, 265, 39, 12, color);
    box(194, 52, 142, 3, bronze);
    box(194, 52, 142 * (1 - remaining / rollCooldown()), 3, color);
  } else if (prep) {
    label('BOARDS   ' + kits + ' / ' + limit, 265, 31, 15, cream);
    label('ROLL • COMBAT ONLY', 265, 50, 12, gold);
  }
  let stage = prep
    ? kits
      ? 'BARRICADE'
      : 'GET READY'
    : phase === 'fight'
      ? time === 0
        ? 'KILL WARDEN'
        : 'SURVIVE'
      : phase === 'loss'
        ? 'OVERRUN'
        : 'CLEAR';
  serif(
    'NIGHT ' + night + ' / ' + nights.length + '   •   ' + stage,
    480,
    15,
    13,
    prep ? gold : red,
    1
  );
  if (boss && phase === 'fight') serif('FINAL DUEL', 480, 42, 21, cream, 2);
  else serif('00:' + String(Math.ceil(time)).padStart(2, '0'), 480, 42, 29, cream, 2);
  let attacked = gates.filter((q) => q.attacker).length;
  serif('ENTRANCES', 693, 17, 12, bone, 1);
  label(
    gates.filter((q) => !q.done).length + ' OPEN' + (attacked ? ' / ' + attacked + ' ATTACKED' : ''),
    693,
    42,
    attacked ? 13 : 16,
    attacked ? red : cream
  );
  serif('KILLS   ' + kills, 866, 18, 13, bone, 1);
  label('$' + cash, 866, 42, 19, mint);
  box(0, 61, 960, 2, '#462c28');
  box(0, 61, (960 * time) / (prep ? prepTime : 30), 2, prep ? gold : red);
}
function weaponBar() {
  box(0, 548, 960, 32, ink);
  for (let [i, w] of p.weapons.entries()) {
    let x = 8 + 316 * i,
      selected = i === p.slot,
      col = selected ? gold : '#ada79c';
    box(x, 550, 312, 28, selected ? '#2e211b' : '#111116');
    box(x, 549, 312, 1, selected ? gold : '#52423b');
    diamond(x + 18, 564, 11, selected ? gold : '#48413c');
    label(String(i + 1), x + 18, 564, 13, selected ? ink : cream);
    label(w.name + (levels[i] ? ' +' + levels[i] : ''), x + 38, 564, 14, col, 'left');
    if (w.reloading) {
      const empty = !w.rounds && w.reload - w.wait < 0.42;
      const color = empty ? '#ff967b' : gold;
      const seconds = (Math.ceil(w.wait * 10) / 10).toFixed(1);
      label(empty ? 'EMPTY • RELOADING' : 'RELOADING', x + 260, 562, 12, color, 'right');
      label(seconds + 's', x + 302, 562, 13, cream, 'right');
      box(x + 6, 574, 300, 4, '#594236');
      box(x + 6, 574, 300 * (1 - w.wait / w.reload), 4, color);
      continue;
    }
    if (selected && w.cap && w.rounds < w.cap) {
      box(x + 145, 554, 94, 20, '#513823');
      label((pad.active ? pad.board : 'R') + '  RELOAD', x + 192, 564, 12, gold);
    }
    let status = w.cap
      ? w.rounds + ' / ' + w.cap
      : p.swing > 0
        ? 'SWINGING'
        : w.wait
          ? 'RECOVER'
          : 'SPACE';
    label(status, x + 300, 564, 14, selected ? cream : '#aba399', 'right');
    if (w.wait) box(x, 576, 312 * (1 - w.wait / (w.interval || w.delay)), 2, mint);
  }
}

function bossBar() {
  if (night !== 5 || phase !== 'fight') return;
  let live = boss && boss.hp > 0;
  const status = live && stunnedWarden(boss) ? 'STUNNED +' + stunBonus * 100 + '%' : live && enraged(boss) ? 'ENRAGED' : '';
  box(321, 67, 318, 30, '#11121bec');
  label(
    !boss
      ? 'THE WARDEN ARRIVES IN ' + Math.ceil(time) + 's'
      : live
        ? 'THE WARDEN' + (status ? '  •  ' + status : '') + '   ' + boss.hp + ' / ' + boss.maxHp
        : 'WARDEN DEFEATED',
    480,
    79,
    14,
    status === 'ENRAGED' ? '#ff8278' : live ? gold : cream
  );
  if (live) box(327, 90, (306 * boss.hp) / boss.maxHp, 5, red);
}

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
// Keep the confirmation away from the original Quit button on double-click.
function pauseTop() {
  return confirmingQuit ? 246 : 239;
}
function pauseHit(x, y) {
  const dy = y - pauseTop();
  if (x < 307 || x > 653 || dy < 0 || dy % 56 >= 44) return -1;
  const index = Math.floor(dy / 56);
  return index < (confirmingQuit ? 2 : 3) ? index : -1;
}

function pauseMenu() {
  box(0, 0, 960, 580, '#040911ab');
  trimFrame(221, 115, 518, 350, gold);
  serif(confirmingQuit ? 'QUIT TO MAIN MENU?' : 'PAUSED', 480, 165, 30, cream, 3);
  const status = runMode + '   •   Night ' + night + ' of 5   •   ' + estates[night - 1];
  label(confirmingQuit ? 'Your current run will be lost.' : status, 480, 205, 16, gold);
  if (confirmingQuit) label('Your saved options will stay the same.', 480, 375, 15, bone);
  const actions = confirmingQuit ? ['GO BACK', 'QUIT TO MAIN MENU'] : ['RESUME', 'OPTIONS', 'QUIT TO MAIN MENU'];
  const shortcuts = confirmingQuit ? ['ESC', ''] : ['P', 'O', 'Q'];
  actions.forEach((action, i) => {
    const y = pauseTop() + i * 56;
    const text = pad.active || !shortcuts[i] ? action : shortcuts[i] + '  /  ' + action;
    if (pauseRow === i) gothicButton(307, y, 346, 44, text);
    else {
      panel(309, y + 2, 342, 40, '#211a21', bronze);
      serif(text, 480, y + 23, 15, cream, 2);
    }
  });
  focusFrame(307, pauseTop() + pauseRow * 56, 346, 44, actions[pauseRow]);
  if (pad.active) label('↑ ↓   Select     ' + pad.confirm + '   Choose     ' + pad.roll + '   Back', 480, 427, 14, gold);
  else label('↑ ↓   Move     Enter   Select     Esc   Back', 480, 427, 14, bone);
}

function draw() {
  if (!paused && active() && menuStatus.textContent) menuStatus.textContent = '';
  if (phase === 'opening' || phase === 'journey') {
    if (phase === 'journey') drawJourney();
    else drawOpening();
    if (paused) pauseMenu();
    else skipPrompt();
    return;
  }
  g.save();
  if (phase === 'ending') endingCamera();
  if (reveal) revealCamera();
  const crashAge = crashStun - (boss?.stun || 0);
  if (phase === 'fight' && (slamFx > 0.08 || crashAge < 0.24) && !reducedMotion.matches) {
    const t = crashAge < 0.24 ? crashAge : 0.32 - slamFx;
    const strength = (1 - t / 0.24) ** 2;
    box(0, 0, 960, 580, ink);
    g.translate(2 * strength * Math.sin(98 * t), 4 * strength * Math.cos(78 * t));
  }
  g.drawImage(haunt(night), 0, 0);
  g.scale(1 / scale, 1 / scale);
  atmosphere();
  partitions();
  let prep = phase === 'prep' || phase === 'intro';
  for (let q of gates) {
    let col = q.done ? (q.attacker ? (q.strength <= 3 ? red : gold) : mint) : prep ? gold : red;
    glow(q.x, q.y, 60, col + '55');
    entrance(q, col);
    if (q === near && kits) {
      let x = Math.max(150, Math.min(810 * scale, q.x)),
        y = q.y < 300 * scale ? q.y + 116 : q.y - 116;
      box(x - 75, y - 15, 150, 32, ink);
      label(
        q.progress ? 'BOARDING  ' + (q.progress < plankTime ? '1' : '2') + ' / 2' : 'HOLD ' + (pad.active ? pad.board : 'E') + ' • BOARD',
        x,
        y,
        15,
        gold
      );
      box(x - 75, y + 14, (150 * q.progress) / boardTime, 4, mint);
    }
  }
  for (let f of fx) {
    if (f.blood) drawBlood(f);
    else if (f.impact) drawImpactParticle(f);
    else if (f.len)
      local(f.x, f.y, f.spin * f.t, () => {
        g.globalAlpha = Math.min(1, f.t * 6);
        paint(f.col, -f.len, -2, f.len, -1, f.len * 0.3, 3, -f.len * 0.6, 2);
      });
    else box(f.x, f.y, 4, 4, f.col);
  }
  if (phase === 'fight') drawPickups();
  drawBile();
  if (phase === 'ending') fallingWarden();
  if (reveal) revealActors();
  else for (let o of z) actor(o, true);
  if (phase === 'fight') drawBoosts();
  if (p.roll.left > 0 || p.inv <= 0 || Math.floor(p.inv * 12) % 2) actor(p, false);
  if (near && near.progress) local(near.x, near.y, near.a, () => barricade(near));
  for (let b of bullets)
    local(b.x, b.y, Math.atan2(b.vy, b.vx), () => {
      box(-17, -1, 17, 3, '#ffc23b99');
      dot(0, 0, 3, '#fffbd7');
      glow(0, 0, 14, '#ffa912aa');
    });
  for (let q of gates) impact(q);
  g.restore();
  if (inCutscene()) {
    if (reveal) revealOverlay();
    else endingOverlay();
    if (paused) pauseMenu();
    else skipPrompt();
    return;
  } else peril();
  if (phase !== 'intro') displayHud(prep);
  if (phase === 'intro') {
    titleScreen();
    return;
  }
  if (active()) weaponBar();
  bossBar();
  if (phase === 'fight') {
    // Keep the timers clear of the player in the upper-left corner.
    const offset = p.x < 215 * scale && p.y < 225 * scale ? 781 : 0;
    local(offset, 0, 0, boostHud);
  }
  if (phase === 'dawn') {
    shop();
    return;
  }
  if (paused) return pauseMenu();
  if (!active()) {
    const win = phase === 'win';
    let accent = win ? mint : phase === 'loss' ? red : gold;
    box(0, 0, 960, 580, '#040e1670');
    trimFrame(190, 140, 580, 303, accent);
    let title = win ? 'YOU SURVIVED' : 'OVERRUN';
    serif(title, 480, 193, 36, win ? mint : cream, 3);
    for (let i = 1; i <= nights.length; i++) {
      let x = 480 + (i - 3) * 48,
        done = i < night || (i === night && win);
      if (i < 5) line('#564b49', 2, x, 236, x + 48, 236);
      oval(x, 236, 14, 14, done ? mint : i === night ? accent : '#343440');
      label(String(i), x, 236, 15, done || i === night ? ink : '#ccc1ad');
    }
    let summary = kills + ' total kills   •   ' + (kills - nightStartKills) + ' this night';
    label(summary, 480, 277, 17, accent);
    label(win ? 'All five nights cleared. The sun is up.' :
      'Night ' + night + '   •   ' + Math.floor(30 - time) + ' of 30 seconds survived', 480, 311, 16);
    if (phase === 'loss') {
      const remaining = continuesLeft === Infinity ? 'Unlimited continues' :
        continuesLeft + (continuesLeft === 1 ? ' continue left' : ' continues left');
      label(continuesLeft ? remaining + '   •   Retry from boarding' : 'No continues left', 480, 340, 15, gold);
      if (continuesLeft) {
        gothicButton(226, 371, 252, 44, 'CONTINUE');
        gothicButton(492, 371, 242, 44, 'NEW RUN');
        focusFrame(menuRow ? 492 : 226, 371, menuRow ? 242 : 252, 44, menuRow ? 'New run' : 'Continue');
        label('← →   Move     ' + (pad.active ? pad.confirm : 'Enter') + '   Select', 480, 431, 12, bone);
        return;
      }
    }
    gothicButton(327, 371, 306, 44, (pad.active ? pad.confirm : 'ENTER') + '  /  NEW RUN');
    focusFrame(327, 371, 306, 44, 'New run');
  }
}

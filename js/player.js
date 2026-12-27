const rollDuration = 0.24;
function rollCooldown(tier = levels[4]) {
  return (25 - 4 * tier) / 10;
}

function movement() {
  if (pad.active) return { dx: pad.dx, dy: pad.dy };
  return {
    dx: Number(!!(keys.KeyD || keys.ArrowRight)) - Number(!!(keys.KeyA || keys.ArrowLeft)),
    dy: Number(!!(keys.KeyS || keys.ArrowDown)) - Number(!!(keys.KeyW || keys.ArrowUp)),
  };
}

function aimAngle() {
  return pad.active ? pad.aim : angle(p, { x: mouse.x * scale, y: mouse.y * scale });
}

function dodge() {
  if (phase !== 'fight' || paused || p.roll.cooldown > 0) return;
  const { dx, dy } = movement();
  p.roll.angle = dx || dy ? Math.atan2(dy, dx) : aimAngle();
  p.roll.left = rollDuration;
  p.roll.cooldown = rollCooldown();
  p.roll.guard = rollDuration + 0.1;
  p.swing = p.tap = p.flash = 0;
  play('scrape', 0.16, 1.5);
}

function hurt(amount) {
  if (p.boosts.shield || p.inv > 0 || p.roll.guard > 0) return;
  p.inv = 1;
  beep(85, 0.36, 'square', 32);
  p.hp = Math.max(0, p.hp - amount);
  if (!p.hp) {
    phase = 'loss';
    resetSound();
  }
}

onkeydown = (e) => {
  if (settings.open || (e.target?.tagName === 'BUTTON' && ['Enter', 'Space'].includes(e.code))) return;
  if (phase === 'loss' && e.code === 'KeyN' && !e.repeat) return start(true);
  useKeyboard();
  if (paused) {
    if (e.repeat) return;
    if (e.code === 'KeyP' || e.code === 'Escape') pauseChoice(0);
    else if (confirmingQuit) {
      if (e.code === 'Enter') pauseChoice(1);
    } else if (e.code === 'KeyO') pauseChoice(1);
    else if (e.code === 'KeyQ') pauseChoice(2);
    return;
  }
  if (phase === 'intro' && e.code === 'KeyO' && !e.repeat) return openSettings();
  keys[e.code] = true;
  if (e.code === 'Space') e.preventDefault();
  if (e.repeat) return;
  if (inCutscene() && e.code !== 'KeyP') {
    if (e.code === 'Enter') skipCutscene();
    return;
  }
  if (e.code === 'KeyR') reloadGun();
  if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') dodge();
  if (phase === 'dawn' && /^(Digit|Numpad)[1-5]$/.test(e.code)) {
    buy(+e.code.slice(-1) - 1);
    return;
  }
  if (e.code === 'Space' && phase === 'fight' && !paused && p.slot === 1) p.tap = 0.18;
  if (/^(Digit|Numpad)[123]$/.test(e.code)) selectWeapon(+e.code.slice(-1) - 1);
  if (e.code === 'Enter' && !active()) start();
  else if (e.code === 'KeyP' && active()) {
    paused = true;
    held = false;
    p.tap = 0;
    mix();
  }
};
onkeyup = (e) => (keys[e.code] = false);
onblur = () => {
  p.tap = 0;
  keys = {};
  held = false;
  if (active()) paused = true;
  mix();
};
c.onmousemove = (e) => {
  useKeyboard();
  let r = c.getBoundingClientRect();
  mouse = { x: ((e.clientX - r.left) * 960) / r.width, y: ((e.clientY - r.top) * 580) / r.height };
  hover = shopHit(mouse.x, mouse.y);
  if (paused) pauseRow = pauseHit(mouse.x, mouse.y);
};
c.onmousedown = (e) => {
  if (e.button) return;
  c.onmousemove(e);
  if (phase === 'intro') {
    const action = titleHit(mouse.x, mouse.y);
    if (action === 'options') openSettings();
    else if (action === 'begin') start();
    return;
  }
  if (paused) {
    if (pauseRow >= 0) pauseChoice(pauseRow);
    return;
  }
  if (inCutscene()) return;
  if (phase === 'fight' && !paused && mouse.y >= 548) {
    if (Math.floor((mouse.x - 8) / 316) === p.slot) reloadGun();
    return;
  }
  if (phase === 'dawn' && hover !== items.length) {
    if (hover >= 0) buy(hover);
    return;
  }
  if (phase === 'loss' && continuesLeft > 0) {
    if (mouse.y < 371 || mouse.y > 415) return;
    if (mouse.x >= 226 && mouse.x <= 478) start();
    else if (mouse.x >= 492 && mouse.x <= 734) start(true);
    return;
  }
  if (!active()) start();
  else held = true;
};
onmouseup = () => (held = false);
function movePlayer(dt) {
  const roll = p.roll;
  roll.guard = Math.max(0, roll.guard - dt);
  roll.cooldown = Math.max(0, roll.cooldown - dt);
  let { dx, dy } = movement();
  let speed = (208 * dt) / Math.max(1, Math.hypot(dx, dy));
  const rolling = roll.left > 0;
  if (rolling) {
    // Ease out over 165 world units, using the same wall checks as walking.
    const before = roll.left / rollDuration;
    roll.left = Math.max(0, roll.left - dt);
    speed = 165 * (before ** 2 - (roll.left / rollDuration) ** 2);
    dx = Math.cos(roll.angle);
    dy = Math.sin(roll.angle);
  }
  let lastX = p.x,
    lastY = p.y;
  let nx = Math.min(860 * scale, Math.max(100 * scale, p.x + dx * speed)),
    ny = Math.min(501 * scale, Math.max(132 * scale, p.y + dy * speed));
  if (clear(p, { x: nx, y: p.y }, 16)) p.x = nx;
  if (clear(p, { x: p.x, y: ny }, 16)) p.y = ny;
  // Sample actual movement after wall checks. Simulation time freezes trails on pause.
  const trail = p.trail;
  if (!p.boosts.haste || reducedMotion.matches) trail.length = 0;
  else {
    for (const point of trail) point.life -= dt;
    while (trail.length && trail[0].life <= 0) trail.shift();
    if ((lastX !== p.x || lastY !== p.y) &&
        (!trail.length || dist(p, trail[trail.length - 1]) >= 5)) {
      trail.push({ x: lastX, y: lastY, life: 0.28 });
    }
  }
  soundStep(dt, rolling ? 0 : Math.hypot(p.x - lastX, p.y - lastY));
  p.a = aimAngle();
}

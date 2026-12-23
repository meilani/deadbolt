function hurt(amount) {
  if (p.inv > 0) return;
  p.inv = 1;
  beep(85, 0.36, 'square', 32);
  p.hp = Math.max(0, p.hp - amount);
  if (!p.hp) {
    phase = 'loss';
    resetSound();
  }
}

onkeydown = (e) => {
  keys[e.code] = true;
  if (e.code === 'Space') e.preventDefault();
  if (e.repeat) return;
  if (phase === 'dawn' && /^(Digit|Numpad)[1-4]$/.test(e.code)) {
    buy(+e.code.slice(-1) - 1);
    return;
  }
  if (e.code === 'Space' && phase === 'fight' && !paused && p.slot === 1) p.tap = 0.18;
  if (/^(Digit|Numpad)[123]$/.test(e.code)) selectWeapon(+e.code.slice(-1) - 1);
  if (e.code === 'Enter' && !active()) start();
  else if (e.code === 'KeyP' && active()) {
    paused = !paused;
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
  let r = c.getBoundingClientRect();
  mouse = { x: ((e.clientX - r.left) * 960) / r.width, y: ((e.clientY - r.top) * 580) / r.height };
  hover = shopHit(mouse.x, mouse.y);
};
c.onmousedown = (e) => {
  if (e.button) return;
  c.onmousemove(e);
  if (phase === 'dawn' && hover !== 4) {
    if (hover >= 0) buy(hover);
    return;
  }
  if (!active()) start();
  else if (paused) {
    paused = false;
    mix();
  } else held = true;
};
onmouseup = () => (held = false);
function movePlayer(dt) {
  let dx = +(keys.KeyD || keys.ArrowRight || 0) - (keys.KeyA || keys.ArrowLeft || 0),
    dy = +(keys.KeyS || keys.ArrowDown || 0) - (keys.KeyW || keys.ArrowUp || 0),
    speed = (208 * dt) / (Math.hypot(dx, dy) || 1);
  let lastX = p.x,
    lastY = p.y;
  let nx = Math.min(860 * scale, Math.max(100 * scale, p.x + dx * speed)),
    ny = Math.min(501 * scale, Math.max(132 * scale, p.y + dy * speed));
  if (clear(p, { x: nx, y: p.y }, 16)) p.x = nx;
  if (clear(p, { x: p.x, y: ny }, 16)) p.y = ny;
  soundStep(dt, Math.hypot(p.x - lastX, p.y - lastY));
  p.a = angle(p, { x: mouse.x * scale, y: mouse.y * scale });
}

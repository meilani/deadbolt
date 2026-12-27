// The reveal runs on simulation time so pausing stops the entire sequence.
const revealDuration = 7;
const breachTime = 3.2;
const titleTime = 4.7;
let reveal = null;

function beginReveal() {
  phase = 'reveal';
  resetSound();
  const open = gates.filter(q => !q.done);
  const gate = open.reduce((a, b) => dist(a, p) > dist(b, p) ? a : b);
  reveal = { t: 0, gate, fallen: z };
  z = [];
  bullets = [];
  bile = [];
  fx = [];
  held = false;
  p.tap = 0;
  for (const q of gates) q.attacker = null;
}

function finishReveal() {
  if (!reveal || paused) return;
  if (!boss) spawnEnemy(reveal.gate);
  reveal.gate.age = revealDuration - breachTime;
  reveal = null;
  phase = 'fight';
  if (audio && !beat) score();
}

function advanceReveal(dt) {
  const before = reveal.t;
  reveal.t += dt;
  const t = reveal.t;
  const crossed = at => before < at && t >= at;
  const gate = reveal.gate;
  for (const q of gates) if (q.broken) q.age += dt;
  for (const at of [0.85, 1.64, 2.39]) {
    if (!crossed(at)) continue;
    play('heel', 0.18 + at * 0.08, 0.53, stereo(gate));
    play('timber', 0.08 + at * 0.06, 0.46, stereo(gate));
  }
  if (crossed(breachTime)) {
    spawnEnemy(gate);
    play('blast', 0.35, 0.48, stereo(gate), 0, false, 0.8);
  }
  if (crossed(3.85)) {
    groan(boss);
    play('slamGrowl', 0.32, 0.78, stereo(boss));
  }
  if (t >= titleTime && audio) {
    pulse -= dt;
    if (pulse <= 0) score();
  }
  if (t >= revealDuration) finishReveal();
}

function easeReveal(t) {
  const f = Math.max(0, Math.min(1, t));
  return f * f * (3 - 2 * f);
}

function revealCamera() {
  const { t, gate } = reveal;
  box(0, 0, 960, 580, ink);
  if (reducedMotion.matches) return;
  const focus = easeReveal((t - 0.8) / 2.5) * easeReveal((revealDuration - t) / 1.35);
  const zoom = 1 + 2.25 * focus;
  let shake = 0;
  for (const at of [0.85, 1.64, 2.39, breachTime]) {
    const age = t - at;
    if (age >= 0) shake += (at === breachTime ? 9 : at) * Math.exp(-age * 6) * Math.cos(age * 71);
  }
  // Interpolate the entrance in screen space so zoom never overshoots a side wall.
  const x = gate.x / scale, y = gate.y / scale;
  g.translate(x + (480 - x) * focus + shake * 0.45, y + (260 - y) * focus + shake);
  g.scale(zoom, zoom);
  g.translate(-x, -y);
}

function revealActors() {
  const { t, gate, fallen } = reveal;
  if (t < 1) fallen.forEach((o, i) => {
    const f = easeReveal((t - (i % 5) * 0.055) / 0.75);
    local(o.x, o.y, o.a, () => {
      g.globalAlpha = 1 - f;
      g.scale(1 + f * 0.3, 1 - f * 0.8);
      actor({ ...o, x: 0, y: 0, a: 0, windup: 0 }, true);
    });
  });
  if (!boss) return;
  const enter = easeReveal((t - breachTime) / 0.68);
  const roar = easeReveal((t - 3.85) / 0.52) * easeReveal((5.5 - t) / 0.7);
  const offset = reducedMotion.matches ? 0 : 90 * (1 - enter);
  local(gate.x + Math.sin(gate.a) * offset, gate.y - Math.cos(gate.a) * offset, boss.a, () => {
    g.globalAlpha = enter;
    g.scale(1 + roar * 0.09, 1 + roar * 0.12);
    // Pose a display copy. The live boss has no pending attack.
    heavy({ ...boss, x: 0, y: 0, a: 0, charge: roar ? slamWindup - roar * 0.63 : 0 });
    if (roar) for (const side of [-1, 1]) {
      glow(11, side * 13, 23 * roar, '#ff3015');
      dot(11, side * 13, 4 * roar, '#fff2b7');
    }
  });
}

function revealOverlay() {
  const { t } = reveal;
  const fade = easeReveal(t / 0.5) * easeReveal((revealDuration - t) / 0.8);
  g.save();
  const shade = g.createRadialGradient(480, 270, 115, 480, 270, 480);
  shade.addColorStop(0, 'transparent');
  shade.addColorStop(1, '#030209');
  g.globalAlpha = fade;
  if (!reducedMotion.matches && t < breachTime) {
    const flicker = 0.18 + 0.1 * Math.sin(t * 12) + 0.06 * Math.sin(t * 21);
    g.globalAlpha *= flicker;
    box(0, 0, 960, 580, ink);
    g.globalAlpha = fade;
  }
  box(0, 0, 960, 580, shade);
  box(0, 0, 960, 54, ink);
  box(0, 526, 960, 54, ink);
  const title = easeReveal((t - titleTime) / 0.44) * easeReveal((6.35 - t) / 0.55);
  if (title) {
    g.globalAlpha = title;
    const veil = g.createLinearGradient(0, 340, 0, 513);
    veil.addColorStop(0, 'transparent');
    veil.addColorStop(0.6, '#09060bfa');
    veil.addColorStop(1, '#09060b');
    box(0, 340, 960, 186, veil);
    rule(480, 407, 204);
    serif('THE WARDEN', 480, 451, 50, cream, 7);
    serif('FINAL DUEL', 480, 498, 14, gold, 5);
  }
  g.restore();
}

function skipPrompt() {
  label(paused ? 'PAUSED' : (pad.active ? pad.confirm : 'ENTER') + '  /  SKIP', 928, 553, 15, cream, 'right');
}

const endingDuration = 7;
const bellBreak = 2.85;
let lastToll = null;

function silenceBell() {
  lastToll?.stop();
  lastToll = null;
}
let endingTime = 0;

function inCutscene() {
  return phase === 'journey' || phase === 'opening' || phase === 'reveal' || phase === 'ending';
}

function skipCutscene() {
  if (paused) return;
  if (phase === 'journey') finishJourney();
  else if (phase === 'opening') finishOpening();
  else if (phase === 'ending') finishEnding();
  else if (reveal) finishReveal();
}

function beginEnding() {
  phase = 'ending';
  endingTime = 0;
  resetSound();
  held = false;
  z = [];
  bullets = [];
  fx = [];
  slamFx = 0;
  boss.charge = 0;
  play('moan2', 0.23, 0.83, stereo(boss));
}

function finishEnding() {
  silenceBell();
  phase = 'win';
  resetSound();
}

function advanceEnding(dt) {
  const before = endingTime;
  endingTime += dt;
  const crossed = at => before < at && endingTime >= at;
  if (crossed(0.85)) play('timber', 0.28, 0.48, stereo(boss));
  if (crossed(1.15)) play('slamClank', 0.18, 0.88, stereo(boss));
  if (crossed(2.1)) lastToll = play('bell', 0.21, 0.57, 0, 0, false, 0);
  if (crossed(bellBreak)) {
    silenceBell();
    play('crack', 0.23, 0.78, 0, 0, false, 0);
    play('slamClank', 0.18, 1.25, 0, 0, false, 0);
  }
  if (endingTime >= endingDuration) finishEnding();
}

function endingCamera() {
  box(0, 0, 960, 580, ink);
  if (reducedMotion.matches) return;
  const focus = easeReveal(endingTime / 1.35) * easeReveal((endingDuration - endingTime) / 1.2);
  const x = boss.x / scale, y = boss.y / scale;
  g.translate(x + (480 - x) * focus, y + (290 - y) * focus);
  g.scale(1 + focus * 1.5, 1 + focus * 1.5);
  g.translate(-x, -y);
}

function fallingWarden() {
  const t = endingTime;
  if (t > 3.3) return;
  const fall = easeReveal(t / 0.85);
  const travel = reducedMotion.matches ? 0 : easeReveal((t - 0.18) / 1.18);
  const lift = 4 * travel * (1 - travel);
  local(boss.x, boss.y, boss.a || 0, () => {
    g.globalAlpha = 1 - easeReveal((t - 1.1) / 2);
    local(-12 * fall, 0, -0.55 * fall, () => {
      g.scale(1 + 0.14 * fall, 1 - 0.28 * fall);
      heavy({ ...boss, x: 0, y: 0, a: 0, fallen: true, flash: 0 });
    });
    local(-78 * travel, 49 * travel - 40 * lift, travel * 4.3, () => {
      g.scale(2.18 + lift, 2.18 + lift);
      wardenCrown();
    });
  });
}

function bellTower(t) {
  const age = t - bellBreak;
  const split = easeReveal(age / 0.32);
  const swing = reducedMotion.matches ? 0 : Math.sin((t - 2.1) * 4.2) *
    (age < 0 ? 0.22 : 0.22 * Math.exp(-age * 6));
  const sky = g.createLinearGradient(0, 54, 0, 526);
  sky.addColorStop(0, '#111321');
  sky.addColorStop(1, '#a24d39');
  box(0, 54, 960, 472, sky);
  glow(480, 336, 310, '#f78a49a0');
  for (const side of [-1, 1]) local(480, 0, 0, () => {
    g.scale(side, 1);
    for (let i = 0; i < 23; i++) {
      const x = i * 22, y = 470 - x * 0.23 + Math.sin(i * 7) * 32;
      poly('#261a26', x - 30, 526, x, y, x + 30, 526);
    }
    poly(ink, 0, 54, 490, 54, 490, 526, 232, 526, 232, 246, 188, 157, 120, 109, 0, 84);
    line('#875445', 5, 0, 84, 120, 109, 188, 157, 232, 246, 232, 526);
    for (let y = 260; y < 520; y += 38) {
      box(239, y, 43, 34, '#32252a');
      line('#56403d', 2, 240, y + 2, 279, y + 2);
    }
    line('#52363a', 14, 226, 291, 94, 90);
    line('#9b6748', 2, 219, 291, 89, 90);
  });
  panel(215, 82, 530, 32, '#372329', '#886245');
  local(480, 109, swing, () => {
    oval(0, 21, 20, 30, '#95653b');
    oval(0, 20, 10, 19, ink);
    const brass = g.createLinearGradient(-150, 0, 150, 0);
    ['#412331', '#ab6538', '#efba6c', '#8a462b', '#512431', '#d79a55']
      .forEach((color, i) => brass.addColorStop(i / 5, color));
    g.beginPath();
    g.moveTo(-151, 264);
    g.bezierCurveTo(-42, 187, -146, 42, 0, 39);
    g.bezierCurveTo(146, 42, 42, 187, 151, 264);
    g.closePath();
    g.fillStyle = brass;
    g.fill();
    g.strokeStyle = pen;
    g.lineWidth = 5;
    g.stroke();
    for (const [y, w] of [[88, 73], [99, 77], [207, 104], [220, 110], [257, 142]]) {
      line('#572b24', 6, -w, y, 0, y + 7, w, y);
      line('#ffda8c', 2, -w, y - 3, 0, y + 4, w, y - 3);
    }
    local(0, 173, Math.PI / 2, () => { g.scale(2.6, 2.6); wardenCrown(); });
    const power = 1 - split;
    for (let i = -2; i <= 2; i++)
      bindingRune(i * 31, 189, 0.72, power);
    oval(0, 265, 152, 20, '#301923');
    line('#ffc87e', 3, -145, 270, -98, 278, 0, 284, 98, 278, 145, 270);
    local(0, 259, -swing * 1.8, () => {
      line(pen, 17, 0, 0, 0, 40);
      oval(0, 46, 21, 22, brass);
    });
    if (age >= 0) {
      g.save();
      g.beginPath();
      g.rect(-150, 285 - 238 * split, 300, 240);
      g.clip();
      poly(ink, 41, 284, 12, 215, 33, 195, -4, 137, 14, 115, -3, 55,
        22, 116, 8, 137, 51, 197, 30, 218, 72, 283);
      line('#ffd084', 2, 41, 280, 12, 215, 33, 195, -4, 137, 14, 115, -3, 55);
      line(ink, 4, 32, 195, 58, 170, 55, 146, 77, 121);
      line(ink, 3, 19, 225, -23, 208, -45, 216, -67, 196);
      g.restore();
      if (!reducedMotion.matches && age < 0.58)
        for (let i = 0; i < 13; i++)
          diamond(51 + (i - 6) * age * 32, 265 + age * (810 * age - 12 * i), 2 + i % 4, gold);
    }
  });
  if (age > 0.32) {
    box(304, 460, 352, 44, '#090a0fcc');
    serif('THE BELL FELL SILENT', 480, 482, 20, cream, 3);
  }
}

function endingOverlay() {
  const t = endingTime;
  const light = easeReveal((t - 4.15) / 1.65);
  const fade = easeReveal((endingDuration - t) / 0.75);
  g.save();
  g.globalAlpha = fade * easeReveal(t / 0.5);
  box(0, 0, 960, 54, ink);
  box(0, 526, 960, 54, ink);
  if (t >= 1.45 && t < 4.55) {
    g.globalAlpha = easeReveal((t - 1.45) / 0.48);
    bellTower(t);
  }
  g.globalAlpha = fade * easeReveal((t - 4) / 0.55);
  const sky = g.createLinearGradient(0, 54, 0, 420);
  sky.addColorStop(0, '#111627');
  sky.addColorStop(0.54, '#70434b');
  sky.addColorStop(0.84, '#f39758');
  sky.addColorStop(1, '#ffdf9f');
  box(0, 54, 960, 472, sky);
  const sun = reducedMotion.matches ? 281 : 403 - 122 * light;
  glow(480, sun, 233, '#ffc465');
  dot(480, sun, 61, '#ffe9b8');
  for (let i = 0; i < 17; i++) {
    const x = (i * 397 + (reducedMotion.matches ? 0 : t * 4)) % 1100 - 85;
    const y = 142 + (i * 83) % 183;
    poly('#ffd5a528', x - 112, y, x + 26, y - 4, x + 104, y, x, y + 2);
  }
  // Layered ridges and uneven pine silhouettes frame the sunrise.
  for (let layer = 0; layer < 3; layer++) {
    const color = ['#643842', '#342434', '#100f1a'][layer];
    for (let i = -1; i < 83; i++) {
      const x = i * 12;
      const edge = Math.abs(x - 480) / 480;
      const y = 375 + 54 * layer - edge * 119 + Math.sin(i / 6 + layer) * 17;
      const noise = Math.sin(i * 73 + layer * 133) * 4231;
      const h = (14 + (noise - Math.floor(noise)) * 48) * (0.42 + layer * edge);
      const trunk = x + 5 + 4 * Math.sin(i * 131 + layer);
      box(x, y, 13, 526 - y, color);
      box(trunk - 1, y - h * 0.72, 2, h * 0.82, color);
      for (let j = 0; j < 4; j++) {
        const w = 1 + h * (0.08 + j * 0.05);
        const top = y - h + j * h * 0.2;
        poly(color, trunk - w, top + h * 0.46, trunk, top, trunk + w, top + h * 0.42);
      }
    }
  }
  g.globalAlpha *= easeReveal((t - 4.62) / 0.52);
  serif('F I R S T   L I G H T', 480, 116, 36, cream, 2);
  rule(480, 151, 175);
  serif('THE DEAD WERE FREE AT LAST', 480, 181, 15, cream, 2);
  g.restore();
}

// A roadside prologue. Only this clock advances until the cabin door closes.
const cabinCut = 7.86;
const openingDuration = 14.5;
let openingTime = 0;

function beginOpening() {
  phase = 'opening';
  openingTime = 0;
  play('wind', 0.13, 0.58, 0, 0, true);
  play('scrape', 0.23, 0.55, -0.6);
}

function finishOpening() {
  resetSound();
  phase = 'prep';
  beep(260, 0.3, 'triangle', 520);
}

function advanceOpening(dt) {
  const before = openingTime;
  openingTime += dt;
  const crossed = at => before < at && openingTime >= at;
  for (let i = 0; i < 17; i++) {
    if (crossed(1.55 + i * 0.37)) play('heel', 0.13, i % 2 ? 0.9 : 1, i / 16 - 0.5);
  }
  if (crossed(3.7)) play('moan0', 0.17, 0.84, -0.7);
  if (crossed(cabinCut)) play('timber', 0.32, 0.78);
  for (let i = 0; i < 8; i++) {
    if (crossed(cabinCut + 0.45 + i * 0.49))
      play('heel', 0.045 + i * 0.022, i % 2 ? 0.66 : 0.74, -0.8 + i * 0.2);
  }
  if (crossed(9.6)) play('moan1', 0.14, 0.81, -0.58);
  if (crossed(11.42) || crossed(11.74)) play('timber', 0.19, 0.67);
  if (crossed(13.1)) play('pane', 0.18, 0.85, 0.65);
  if (openingTime >= openingDuration) finishOpening();
}

function roadsideFigure(x, y, t, enemy) {
  const step = Math.sin(t * (enemy ? 5 : 8.5));
  const coat = enemy ? '#211a24' : '#305559';
  local(x, y, enemy ? 0.21 : 0.1, () => {
    g.scale(enemy ? 0.86 : 1, enemy ? 0.86 : 1);
    g.translate(0, -2 * Math.abs(step));
    for (const side of [-1, 1]) {
      const stride = side * step * 11;
      line('#0b0d14', 7, 0, -22, 4 + stride / 2, -12, stride, 0, stride + 4, 0);
      line('#5b504a', 1, 1, -20, 5 + stride / 2, -12, stride + 2, -2);
    }
    paint(coat, -8, -41, 6, -42, 10, -20, -10, -18);
    dot(1, -48, 8, pen);
    dot(5, -48, 5, enemy ? '#776f5d' : '#b98d64');
    poly('#19151b', -7, -45, -7, -54, 1, -58, 11, -53, 5, -50, 1, -43);
    if (enemy) {
      dot(8, -49, 1.5, red);
      line('#57413b', 5, 1, -38, 13, -41, 24, -37 + step * 4);
    } else {
      line('#a02e2b', 5, -5, -42, 6, -42);
      poly('#8e2929', -4, -43, -25, -39 + step * 3, -7, -38);
      line('#172529', 7, -3, -36, 4, -28, 15, -33);
      line('#a9794d', 2, -5, -37, 2, -27, 15, -31);
      box(13, -37, 10, 5, pen);
      poly('#ffe9a52e', 23, -36, 163, -44, 163, 14, 23, -32);
      glow(23, -34, 17, '#ffd982');
    }
  });
}

function drawRoadside(t) {
  const motion = reducedMotion.matches ? 0 : t;
  const walk = easeReveal((t - 1.3) / 6.55);
  const sky = g.createLinearGradient(0, 40, 0, 395);
  sky.addColorStop(0, '#0a0d21');
  sky.addColorStop(0.67, '#496177');
  sky.addColorStop(1, '#ad7460');
  box(0, 0, 960, 580, sky);
  glow(347, 149, 152, '#c3dfec85');
  dot(347, 149, 46, '#d6dfce');
  for (let i = 0; i < 14; i++) {
    const x = (i * 277 + 6 * motion) % 1200 - 100, y = 94 + i * 11;
    poly('#24304b77', x - 160, y, x + 20, y - 9, x + 168, y, x - 31, y + 3);
  }
  for (let layer = 0; layer < 3; layer++) {
    const col = ['#354357', '#202c3b', '#101721'][layer];
    for (let i = 0; i < 55; i++) {
      const x = i * 19 + 9 * Math.sin(i * 39 + layer);
      const y = 319 + layer * 29;
      const height = 75 + 44 * Math.sin(i * 53 + layer * 67) + 0.00065 * (x - 400) ** 2;
      box(x - 3, y - height, 6, height + 25, col);
      for (let j = 0; j < 6; j++) {
        const w = height * (0.066 + j * 0.029);
        const top = y - height + j * height * 0.13;
        poly(col, x - w, top + height * 0.34, x, top - 6, x + w, top + height * 0.32);
      }
    }
  }
  box(0, 366, 960, 180, '#0b101b');
  poly('#302c32', 0, 394, 740, 348, 797, 356, 105, 474, 0, 465);
  for (let i = 0; i < 100; i++) {
    const x = (i * 127) % 720, y = 408 - x * 0.073 + 19 * Math.sin(i * 9);
    line('#85767252', 1, x, y, x + 23, y - 2);
  }
  // Cabin and the light spilling through its open door.
  box(627, 246, 254, 110, '#382429');
  for (let y = 248; y < 356; y += 9) line('#191620', 3, 628, y, 880, y + 1);
  box(815, 166, 26, 67, '#211924');
  paint('#151722', 599, 255, 703, 159, 834, 177, 902, 257);
  paint('#492d29', 612, 253, 703, 169, 792, 253);
  for (let y = 186; y < 251; y += 10) line('#281b22', 3, 704 - (y - 171), y, 702 + y - 171, y);
  line('#aa8565', 4, 606, 254, 703, 162, 801, 253);
  for (const x of [657, 755, 831]) {
    glow(x, 293, 60, '#ef7b2666');
    panel(x - 15, 272, 31, 41, '#ffa74d', '#ffd48d');
    line('#43282a', 4, x, 272, x, 313);
    line('#43282a', 3, x - 15, 289, x + 15, 289);
  }
  const open = 1 - easeReveal((t - 7.67) / 0.19);
  box(685, 276, 39, 81, '#1c151d');
  box(688, 279, 33 * open, 76, '#ffd88a');
  if (open) poly('#ffb24b52', 688, 355, 721, 355, 622, 392, 514, 390);
  dot(715, 321, 2, gold);
  for (let i = 0; i < 3; i++) {
    const x = -80 + t * 61 - i * 86;
    roadsideFigure(x, 398 - x * 0.044 + i * 8, motion + i, true);
  }
  // The stranded pickup, with a leaking radiator and fading headlight.
  paint('#572f32', 42, 354, 127, 350, 147, 309, 193, 309, 221, 352, 270, 355, 280, 393, 38, 393);
  paint('#1a2630', 145, 349, 153, 316, 189, 316, 210, 349);
  line('#80534a', 3, 171, 314, 171, 349);
  line('#ce8d6c', 2, 40, 355, 130, 352, 149, 310, 193, 310, 222, 353, 269, 356);
  line('#251825', 2, 135, 355, 136, 387, 199, 387, 197, 352);
  line('#b28d70', 2, 144, 361, 155, 361);
  line('#a26449', 2, 44, 364, 124, 364);
  box(39, 360, 7, 14, '#c54937');
  box(262, 365, 11, 6, '#eac798');
  box(253, 384, 31, 6, '#736364');
  for (const x of [87, 232]) {
    dot(x, 393, 22, '#080910');
    dot(x, 393, 13, '#494149');
    dot(x, 393, 8, '#181820');
  }
  for (let i = 0; i < 7; i++) {
    const u = (motion * 0.28 + i / 7) % 1;
    glow(253 - u * 29, 351 - u * 76, 16 + 28 * u, '#a5acb233');
  }
  glow(270, 367, 8 + 60 * (1 - easeReveal(t / 2)), '#ffc076');
  if (t < 7.79) roadsideFigure(307 + 397 * walk, 402 - 47 * walk, motion, false);
  for (let i = 0; i < 150; i++) {
    const y = (i * 97 + motion * 378) % 540;
    const x = (i * 353 - motion * 86 + 960) % 960;
    line('#b9d9f52b', 1, x, y, x - 3, y + 13);
  }
  box(0, 0, 960, 54, ink);
}

function cabinWindow(x, age, side) {
  local(x, 204, 0, () => {
    panel(-104, -90, 208, 180, '#382129', '#895940');
    const sky = g.createLinearGradient(0, -80, 0, 80);
    sky.addColorStop(0, '#23314d');
    sky.addColorStop(1, '#91adc0');
    box(-92, -78, 184, 156, sky);
    g.save();
    g.beginPath();
    g.rect(-92, -78, 184, 156);
    g.clip();
    for (let i = 0; i < 10; i++) {
      const u = i * 22 - 100;
      poly('#16202d', u - 32, 80, u, -29 + 40 * Math.sin(i * 17), u + 32, 80);
    }
    const approach = easeReveal((age - (side < 0 ? 0.25 : 2.3)) / 3.8);
    local(side * (118 - 130 * approach), 84 - approach * 99, side * 0.12, () => {
      g.scale(0.6 + approach, 0.6 + approach);
      dot(0, -5, 17, '#0d1220');
      poly('#0d1220', -36, 78, -31, 21, -8, 10, 7, 8, 32, 18, 46, 78);
      if (side > 0 && age > 5.24) {
        const y = -18 - 10 * easeReveal((age - 5.24) / 0.35);
        line(ink, 11, 24, 33, 39, y);
        dot(39, y, 9, ink);
        for (let j = -2; j <= 2; j++) line(ink, 3, 39 + j * 3, y, 39 + j * 6, y - 22 + j * j * 3);
      }
    });
    for (let i = 0; i < 28; i++) {
      const y = (i * 17 + (reducedMotion.matches ? 0 : age * 120)) % 180 - 90;
      line('#d3edff55', 1, i * 7 - 96, y, i * 7 - 99, y + 15);
    }
    g.restore();
    for (const u of [-32, 32]) panel(u - 3, -79, 6, 158, '#281d23', '#66504a');
    panel(-93, -4, 186, 8, '#211920', '#675047');
    panel(-115, 88, 230, 13, '#482c24', '#976942');
  });
}

function drawCabinInterior(age) {
  box(0, 0, 960, 580, ink);
  for (let y = 54; y < 394; y += 29) {
    panel(0, y, 960, 26, '#36232a', '#553736');
    for (let i = 0; i < 8; i++) {
      const x = (y * 47 + i * 138) % 960;
      line('#201820', 2, x, y + 8, x + 51, y + 6, x + 87, y + 10);
    }
  }
  box(0, 385, 960, 54, '#1c151b');
  for (let i = -6; i <= 6; i++) line(ink, 3, 480 + i * 80, 385, 480 + i * 128, 440);
  for (const side of [-1, 1]) {
    const x = 480 + side * 304;
    cabinWindow(x, age, side);
    poly('#8dcaff1c', x - 95, 305, x + 95, 305, x + 105 - side * 150, 438, x - 125 - side * 150, 438);
  }
  const shake = reducedMotion.matches ? 0 : [3.56, 3.88].reduce((v, at) =>
    age < at ? v : v + 4 * Math.exp(-10 * (age - at)) * Math.sin(57 * (age - at)), 0);
  panel(365, 75, 230, 318, '#100e16', '#86543a');
  local(480 + shake, 95, 0, () => {
    for (let i = -3; i < 3; i++) {
      panel(i * 32, 0, 30, 289, i % 2 ? '#472826' : '#542f25', '#835038');
      line('#301b21', 2, i * 32 + 8, 5, i * 32 + 14, 90, i * 32 + 8, 197);
    }
    for (const y of [24, 246]) panel(-99, y, 198, 22, '#2d2225', '#946042');
    for (const y of [35, 257]) for (let x of [-87, -68, 68, 87]) dot(x, y, 3, ink);
    panel(52, 128, 56, 16, '#272129', '#978678');
    box(45 + 19 * easeReveal(age / 0.36), 132, 44, 7, '#bc9672');
    oval(72, 171, 10, 11, '#bd8650');
    line(gold, 6, 72, 171, 43, 173 + shake);
  });
  // Spare lumber, nails and a claw hammer in a pool of lamplight.
  for (let i = 0; i < 5; i++) local(670 + 26 * i, 407, -0.33 + i * 0.12, () => {
    const h = 125 + i % 3 * 23;
    paint('#925032', -16, 0, -17, -h, 15, -h + 4, 17, 0);
    line('#d09257', 2, -12, -h + 3, -12, -12);
    line('#593027', 2, 6, -h + 15, 2, -69, 9, -33);
    dot(0, -h + 13, 3, ink);
  });
  local(631, 409, -1.15, () => {
    panel(-5, -83, 10, 90, '#b26b39', '#e4a866');
    paint('#8b8a85', -22, -88, 12, -88, 28, -75, 8, -78, -22, -74);
  });
  for (let i = 0; i < 6; i++) line('#bca083', 2, 659 + i * 11, 416, 669 + i * 10, 419 + i % 3 * 4);
  panel(282, 360, 82, 11, '#59382c', '#9b6140');
  for (let x of [291, 348]) box(x, 372, 9, 62, '#291c21');
  panel(309, 317, 26, 41, '#fe9e39', '#ffc979');
  box(303, 310, 38, 9, ink);
  oval(322, 341, 5, 13, '#fff6b9');
  glow(322, 341, reducedMotion.matches ? 178 : 178 + 7 * Math.sin(age * 10), '#ffab4699');
  glow(691, 386, 75 + 184 * easeReveal((age - 3.25) / 1.3), '#ffb25666');
  box(0, 0, 960, 54, ink);
}

function drawOpening() {
  const t = openingTime;
  if (t < cabinCut) drawRoadside(t);
  else drawCabinInterior(t - cabinCut);
  box(0, 438, 960, 142, ink);
  const captions = [
    'My truck died three miles short of the evacuation point.',
    'I ran for the only light in the woods.',
    'I slid the bolt. The footsteps outside kept coming.',
    'Five boards. I counted the doors and windows again.',
  ];
  const index = t < 3.5 ? 0 : t < cabinCut ? 1 : t < 11.15 ? 2 : 3;
  serif(captions[index], 480, 481, 21, cream, 0.5);
  rule(480, 517, 160);
  g.save();
  g.globalAlpha = 1 - easeReveal(t / 0.48) * easeReveal((openingDuration - t) / 0.48);
  box(0, 0, 960, 580, ink);
  g.restore();
}

// Keep the completed night and purchases intact until the next map loads.
const journeyDuration = 10;
const interiorCut = 3.8;
let journeyTime = 0;
const journeys = [
  ['The cabin radio crackled. “Evacuation moved to the clinic.”',
   'The Warden wired his electric chair to a circle of runes.',
   'The men he executed stood up and saluted.'],
  ['His last experiment was hidden in the conservatory.',
   'He wanted immortality. He strapped himself into the chair.',
   'He rose a voiceless giant. The corpses marched to his pulse.'],
  ['I found his laboratory at the end of the tunnel.',
   '“Why settle for a prison when I could command a city?”',
   'He carved the runes into a bell tuned to his heartbeat.'],
  ['I followed the tolling to the manor.',
   'His orders were still pinned beneath the portrait.',
   '“Empty the morgues. Bring me the living.”'],
];

function beginJourney() {
  phase = 'journey';
  journeyTime = 0;
  held = false;
  play('wind', 0.1, 0.87, 0, 0, true);
}

function finishJourney() {
  night++;
  prepareNight(p.slot);
  beep(260, 0.3, 'triangle', 520);
}

function advanceJourney(dt) {
  const before = journeyTime;
  journeyTime += dt;
  const crossed = at => before < at && journeyTime >= at;
  if (crossed(interiorCut)) play('timber', 0.13, 0.81);
  if (crossed(5.1)) play('scrape', 0.12, night === 2 ? 0.8 : 1.38, 0.3);
  if (night >= 3) {
    for (const at of [5.6, 6.6, 7.6, 8.6]) {
      if (crossed(at)) play('heart', 0.17, 0.94);
      if (crossed(at + 0.18)) play('heart', 0.11, 1.18);
    }
  }
  if (crossed(6.6)) play('bell', 0.065 + night * 0.025, 0.57, 0.3, 0, true);
  if (crossed(0.65) && night === 1) play('scrape', 0.12, 0.64, -0.3);
  if (crossed(1.3) && night === 3) play('slamClank', 0.13, 0.64, 0.5);
  for (let i = 0; i < 10; i++)
    if (crossed(0.32 + i * 0.35)) play('heel', 0.085, i % 2 ? 1 : 0.86, i / 14 - 0.5);
  if (journeyTime >= journeyDuration) finishJourney();
}

function journeyBuilding(t, lit) {
  const roof = '#151321', wall = '#31252c';
  if (night === 1) {
    panel(455, 206, 400, 154, '#32343c', '#838180');
    panel(580, 132, 128, 228, '#4a4246', '#8d7d74');
    for (const x of [474, 730])
      for (let i = 0; i < 3; i++) {
        const left = x + i * 37;
        panel(left, 233, 23, 66, i === 1 ? '#7f765d' : roof, '#797681');
        line(roof, 4, left, 263, left + 23, 263);
      }
    glow(644, 182, 77, '#ef372d66');
    box(636, 153, 16, 56, '#e15b49');
    box(616, 173, 56, 16, '#e15b49');
    serif('CLINIC', 644, 238, 17, cream, 3);
    line(roof, 4, 801, 206, 801, 100);
    for (let y of [111, 123, 135]) line(roof, 3, 782, y, 820, y);
    dot(801, 100, 3, red);
  } else if (night === 2) {
    paint('#385157', 414, 360, 414, 260, 556, 176, 740, 176, 876, 260, 876, 360);
    glow(645, 289, 174, '#96ca9188');
    for (let i = 0; i < 27; i++) {
      const x = 420 + i * 17;
      const h = 35 + 30 * Math.sin(i * 33);
      line('#172a2a', 3, x, 358, x + 4, 350 - h);
      for (let side of [-1, 1]) oval(x + side * 8, 350 - h, 16, 5, '#243932', -side * 0.6);
    }
    for (let x = 415; x < 876; x += 33) {
      line(roof, 4, x, 360, x, 260, 556 + (x - 415) * 0.4, 176);
      line('#9fb4b399', 2, x + 6, 262, x + 6, 323);
    }
    line(roof, 7, 414, 260, 876, 260);
    paint('#4a6865', 572, 260, 644, 166, 716, 260);
    line(roof, 4, 644, 172, 644, 260);
    diamond(644, 230, 12, gold);
  } else if (night === 3) {
    for (let x of [522, 780, 828]) {
      paint(wall, x - 20, 252, x - 12, 116, x + 12, 116, x + 20, 252);
      box(x - 17, 112, 34, 9, roof);
      for (let j = 0; j < 8; j++) {
        const u = (j / 8 + t * 0.22) % 1;
        glow(x - u * 60, 114 - u * 82, 26 + u * 37, '#35212a99');
      }
    }
    for (let x of [423, 572, 721]) {
      paint(wall, x, 360, x, 243, x + 149, 188, x + 149, 360);
      line('#be7044', 3, x, 244, x + 149, 189);
      for (let j = 0; j < 6; j++) box(x + 12 + j * 22, 251, 15, 22, '#d57432');
    }
    glow(644, 333, 141, '#ff641d99');
    for (let i = 0; i < 38; i++) {
      const u = (i * 0.37 + t * 0.41) % 1;
      dot(640 + Math.sin(i * 23) * 98 - 49 * u, 355 - u * 194, 1.8 - u, gold);
    }
  } else {
    panel(450, 231, 390, 129, wall, '#675461');
    for (const x of [506, 782, 644]) {
      const y = x === 644 ? 150 : 214;
      panel(x - 44, y, 88, 360 - y, '#231d29', '#726066');
      paint(roof, x - 59, y, x, y - 90, x + 59, y);
      line('#997960', 2, x - 59, y, x, y - 90);
      if (x === 644) {
        box(x - 30, y + 9, 60, 73, '#0b0d15');
        local(x, y + 14, 0.42 * Math.sin((t - 3.45) * 4), () => {
          line(gold, 3, 0, 0, 0, 14);
          dot(0, 50, 5, gold);
          paint('#a36b38', -22, 46, -14, 35, -11, 15, 0, 8, 11, 15, 14, 35, 22, 46);
          line('#ffdb87', 2, -15, 42, 16, 42);
        });
      } else for (const dx of [-18, 12]) panel(x + dx, y + 21, 10, 47, lit, '#a17f60');
    }
    local(644, 254, Math.PI / 2, wardenCrown);
  }
  const doorY = night === 3 ? 285 : 270;
  panel(612, doorY, 64, 360 - doorY, '#130f19', '#876650');
  box(642, doorY + 4, 4, 355 - doorY, lit);
  box(614, 355, 60, 4, lit);
  glow(644, 351, 72, lit + '55');
}

function journeyExterior(t) {
  const motion = reducedMotion.matches ? 0 : t;
  const sky = g.createLinearGradient(0, 54, 0, 363);
  sky.addColorStop(0, '#090d1e');
  sky.addColorStop(1, ['#9c6964', '#688f84', '#d36435', '#893447'][night - 1]);
  box(0, 0, 960, 580, ink);
  box(0, 54, 960, 315, sky);
  const moonX = [272, 164, 353, 235][night - 1];
  const moonY = [151, 122, 197, 137][night - 1];
  glow(moonX, moonY, 135, '#ffe1b55c');
  dot(moonX, moonY, 46, '#edd8b4');
  for (let i = 0; i < 15; i++) {
    const x = (i * 379 + motion * 12) % 1200 - 100;
    const y = 85 + i * 12;
    poly('#251c3377', x - 145, y, x + 29, y - 6, x + 168, y + 3);
  }
  for (let i = 0; i < 68; i++) {
    const x = i * 15, h = 90 + 47 * Math.cos(i * 37) + Math.abs(x - 480) * 0.23;
    for (let j = 0; j < 4; j++) {
      const y = 363 - h + j * h * 0.21;
      poly('#141522', x, y, x - 15 - j * 6, y + h * 0.47, x + 15 + j * 6, y + h * 0.47);
    }
  }
  box(0, 354, 960, 112, '#0e101b');
  const lit = ['#ffb55e', '#c2df9c', '#ff9b3a', '#ff6551'][night - 1];
  journeyBuilding(motion, lit);
  poly('#423337', 613, 360, 676, 360, 512, 442, 0, 442, 0, 423);
  for (let i = 0; i < 60; i++) {
    const x = i * 10, y = 430 - x * 0.1 + Math.sin(i * 17) * (14 - x / 47);
    line('#b091744d', 2, x, y, x + 24, y - 3);
  }
  const f = reducedMotion.matches ? 0.52 : easeReveal(t / interiorCut);
  roadsideFigure(76 + f * 568, 427 - f * 67, motion, false);
  box(0, 0, 960, 54, ink);
  journeyForeground(motion);
}

function drawJourney() {
  const t = journeyTime;
  if (t < interiorCut) journeyExterior(t);
  else journeyInterior(t - interiorCut);
  box(0, 0, 960, 54, ink);
  box(0, 440, 960, 140, ink);
  serif('NIGHT ' + (night + 1) + '   /   ' + estates[night], 480, 29, 16, gold, 3);
  rule(480, 529, 154);
  g.save();
  g.globalAlpha = easeReveal(Math.abs(t - interiorCut) / 0.2);
  const [approach, clue, discovery] = journeys[night - 1];
  if (t < interiorCut) serif(approach, 480, 483, 20, cream, 0.3);
  else {
    serif(clue, 480, 467, 20, cream, 0.3);
    // Save the answer for the toll and the portrait opening its eyes.
    const delay = night === 4 ? 2.8 : 1.25;
    g.globalAlpha *= easeReveal((t - interiorCut - delay) / 0.36);
    serif(discovery, 480, 501, 20, gold, 0.3);
  }
  g.restore();
  g.save();
  g.globalAlpha = 1 - easeReveal(t / 0.36) * easeReveal((journeyDuration - t) / 0.4);
  box(0, 0, 960, 580, ink);
  g.restore();
}

function journeyForeground(t) {
  if (night === 1) {
    local(791, 393, 0.06, () => {
      paint('#777476', -95, -10, -89, -46, -58, -51, -32, -96, 3, -96, 3, -122, 160, -122, 160, -10);
      paint('#152032', -46, -52, -26, -89, -3, -89, -3, -52);
      box(-87, -38, 246, 10, '#7e2928');
      box(56, -108, 15, 56, '#8d2c2a');
      box(36, -88, 55, 15, '#8d2c2a');
      for (const x of [-51, 107]) {
        dot(x, -7, 22, ink);
        dot(x, -7, 13, '#47424a');
        dot(x, -7, 8, '#211e28');
      }
      box(-27, -105, 28, 9, '#b63634');
      glow(-16, -101, 42 + 17 * Math.sin(t * 4), '#fa37257d');
    });
  } else if (night === 2) {
    for (let i = 0; i < 26; i++) {
      const x = i % 2 ? i * 7 : 960 - i * 9;
      const y = 415 - 64 * Math.cos(i * 27);
      line('#111c20', 5, x, 441, x + 13, y);
      oval(x + 12, y, 29, 9, '#162828', i * 1.4 + Math.sin(t * 2 + i) * 0.08);
      line('#485640', 1, x, 439, x + 11, y + 4);
    }
  } else if (night === 3) {
    for (const y of [314, 369]) {
      line('#170f16', 30, 972, y, 746, y, 720, y + 32, 720, 446);
      line('#693832', 19, 972, y - 2, 746, y - 2, 718, y + 30, 718, 446);
      line('#bd7045', 3, 972, y - 9, 741, y - 9, 711, y + 29, 711, 446);
      for (let x = 766; x < 960; x += 60) panel(x, y - 18, 9, 34, '#39232b', '#976343');
    }
    local(827, 339, 0.3, () => {
      oval(0, 0, 29, 29, '#391f26');
      oval(0, 0, 22, 22, '#130f1a');
      for (let i = 0; i < 6; i++) line('#a7472b', 4, 0, 0, 25 * Math.cos(i * tau / 6), 25 * Math.sin(i * tau / 6));
      dot(0, 0, 7, gold);
    });
  } else {
    for (const side of [-1, 1]) local(side < 0 ? 185 : 742, 440, 0, () => {
      g.scale(side, 1);
      for (let x = 22; x < 230; x += 20) {
        const top = -160 + 0.29 * x;
        line(ink, 6, x, top, x, 0);
        diamond(x, top, 7, ink);
      }
      for (const y of [-125, -56]) line(ink, 8, 0, y, 230, y + 66);
      panel(-20, -178, 40, 178, '#211b24', '#583c3d');
      panel(-28, -188, 56, 14, '#31232b', '#a47453');
      local(0, -183, Math.PI / 2, wardenCrown);
    });
  }
}

// The same shoulder-level camera connects the four discoveries.
function journeyInterior(age) {
  const motion = reducedMotion.matches ? 0 : age;
  const search = reducedMotion.matches ? 1 : easeReveal(age / 1.55);
  const revealClue = easeReveal((age - 1.25) / 0.85);
  box(0, 0, 960, 580, ink);
  if (night === 1) clinicWard(motion);
  if (night === 2) {
    hiddenPassage(reducedMotion.matches ? 1 : revealClue);
    experimentLog(revealClue);
  }
  if (night === 3) castingLedger(revealClue, age);
  if (night === 4) manorPortrait(age);

  const aimX = 401 + 213 * search + 5 * Math.sin(motion * 2);
  const aimY = 366 - 124 * search + 4 * Math.cos(motion * 3);
  const shade = g.createRadialGradient(aimX, aimY, 102, aimX, aimY, 355);
  shade.addColorStop(0, '#ffe6aa0b');
  shade.addColorStop(0.38, '#100f2028');
  shade.addColorStop(1, '#070816d9');
  box(0, 54, 960, 386, shade);
  const shoulder = reducedMotion.matches ? 0 : (search - 1) * 65;
  local(shoulder, 0, 0, () => {
    // Coat, scarf and flashlight seen from behind the survivor.
    paint('#162631', 13, 449, 48, 347, 121, 307, 221, 302, 284, 339, 321, 450);
    line('#446569', 4, 31, 418, 58, 353, 115, 324);
    line('#426064', 3, 241, 333, 267, 348, 257, 398, 202, 411);
    line('#0f1924', 3, 140, 347, 173, 361, 224, 352);
    line('#8e6c46', 19, 89, 330, 180, 447);
    line('#d3a060', 2, 81, 337, 168, 449);
    paint('#986347', 143, 224, 214, 201, 237, 229, 251, 253, 240, 258, 237, 283, 215, 293, 215, 318, 140, 321);
    paint('#17151f', 113, 290, 119, 263, 107, 237, 118, 201, 106, 203, 151, 174, 184, 179, 202, 169, 250, 202, 229, 222, 211, 225, 207, 260, 187, 247, 170, 280, 135, 304);
    poly('#51352f', 210, 248, 219, 235, 236, 231, 231, 246, 217, 250);
    line('#251923', 4, 214, 233, 233, 236);
    line(ink, 3, 222, 241, 234, 240);
    dot(231, 240, 1.7, '#ffd994');
    line('#492a27', 2, 226, 270, 238, 269);
    poly('#563c36', 211, 271, 225, 281, 237, 278, 236, 285, 216, 295, 196, 290);
    oval(194, 259, 8, 11, '#84513c', -0.3);
    line('#d49160', 2, 190, 253, 195, 251, 199, 257);
    for (let j = 0; j < 4; j++) line('#3b2b30', 2, 125 + j * 11, 218, 155 + j * 9, 194, 187 + j * 5, 201);
    line('#976958', 2, 151, 181, 189, 186, 201, 176, 244, 202);
    line('#ffce83', 2, 235, 227, 251, 253, 241, 257);
    paint('#762130', 87, 315, 133, 285, 199, 306, 228, 294, 244, 323, 182, 343, 124, 326, 68, 384);
    line('#de5944', 3, 109, 305, 181, 326, 227, 304);
    const a = Math.atan2(aimY - 322, aimX - shoulder - 322);
    local(322, 322, a, () => {
      poly('#ffedb216', 34, -12, 340, -143, 358, 120, 34, 12);
      paint('#31464b', -117, 61, -53, 72, -22, -4, 4, 6, -19, 106, -80, 136);
      panel(-39, -9, 74, 18, '#27212a', '#bb996b');
      paint('#393842', 10, -8, 26, -17, 43, -17, 43, 17, 26, 17, 10, 8);
      line('#fff8be', 5, 43, -13, 43, 13);
      glow(45, 0, 47, '#ffd481cc');
      for (let i = 0; i < 4; i++) oval(-26 + i * 8, 4 - i, 6, 13, '#ab7650', -0.25);
    });
  });
}

function clinicWard(t) {
  for (let x = 0; x < 960; x += 60)
    for (let y = 54; y < 440; y += 42) panel(x, y, 58, 40, '#39494a', '#64726c');
  for (const x of [324, 846]) {
    panel(x, 112, 91, 320, '#29373d', '#82908b');
    for (let i = 0; i < 5; i++) box(x + 16, 133 + i * 9, 58, 4, ink);
    panel(x + 14, 240, 12, 53, '#586262', '#a7a594');
  }
  local(615, 244, -0.046 + 0.013 * Math.sin(t * 3), () => {
    panel(-149, -143, 298, 292, '#58372d', '#a67c51');
    panel(-132, -127, 264, 258, '#d4bc8c', '#ffdfad');
    panel(-43, -145, 86, 32, '#51494a', '#99928b');
    box(-105, -98, 12, 36, '#8f2929');
    box(-117, -86, 36, 12, '#8f2929');
    serif('PRISON CLINIC', 19, -90, 17, '#422122');
    serif('TRIAL   /   06', 19, -63, 13, '#633f35', 2);
    for (let y = -37; y <= 119; y += 26) line('#ac966d', 1, -117, y, 118, y);
    serif('EXECUTED   23:00', 0, -13, 18, '#422122');
    serif('RESPONSIVE   23:01', 0, 14, 17, '#7b2420');
    line('#683428', 2, -99, 44, -48, 44, -37, 37, -30, 48, -22, 27, -14, 56, -6, 44, 99, 44);
    bindingRune(78, 44, 0.8, 0);
    serif('CONSERVATORY', -20, 82, 16, '#7b2420', 0.5);
    line('#872622', 4, 62, 82, 105, 82, 92, 72);
    line('#872622', 4, 105, 82, 94, 93);
    for (let i = 0; i < 9; i++) dot(-112 + i * 6, 85 + 26 * Math.sin(i * 27), 2 + i % 4, '#86211b99');
  });
}

function hiddenPassage(open) {
  box(0, 54, 960, 386, '#375757');
  for (let x = 0; x < 960; x += 80) panel(x, 54, 7, 386, '#172827', '#667971');
  panel(433, 88, 362, 355, '#4a3b32', '#92775b');
  panel(459, 124, 310, 317, '#110f17', '#6e5650');
  for (let i = 0; i < 6; i++) panel(535 - i * 15, 330 + i * 19, 160 + i * 30, 15, '#392d27', '#82634e');
  panel(471, 162, 286, 134, '#262f2b', '#cbab67');
  local(614, 203, Math.PI / 2, wardenCrown);
  serif('FOUNDRY', 614, 231, 27, gold, 3);
  serif('WARDEN ONLY', 614, 268, 15, cream, 2);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const x = 614 + side * (21 + i * 48 + open * 135);
      line('#152820', 5, x, 54, x + 16, 260, x - 7, 437);
      for (let j = 0; j < 9; j++) {
        const bend = Math.sin(i * 43 + j * 23 + side);
        const y = 74 + j * 43 + bend * 14, dx = j % 2 ? 1 : -1;
        oval(x + dx * 14, y, 31 + bend * 7, 10 + bend * 3, j % 3 ? '#244632' : '#3b5737', dx * 0.7 + bend * 0.26);
        line('#698147', 1, x - dx * 6, y - 16, x + dx * 34, y + 16);
      }
    }
  }
}

// The same binding mark connects the prison trials, the bell and its maker.
function bindingRune(x, y, size, power, rage = false) {
  local(x, y, 0, () => {
    g.scale(size, size);
    if (power > 0) glow(0, 0, 24 * power, rage ? '#ff002aff' : '#ff5611db');
    for (const side of [-1, 1]) {
      const shape = [0, -14, side * 10, 1, 0, 9, 0, -6, side * 12, -12];
      line('#391424', 5, ...shape);
      if (power > 0.15) line(rage ? '#ff243a' : '#ffe48a', rage ? 1.6 + 1.6 * power : 2 * power, ...shape);
    }
    line('#391424', 3, 0, 8, 0, 15);
  });
}

function experimentLog(open) {
  local(612, 351, -0.045, () => {
    g.globalAlpha = open;
    paint('#d6be8f', -160, -47, 153, -45, 148, 37, 125, 43, -155, 40);
    bindingRune(-118, -3, 1.8, 0);
    serif('TRIAL 07   /   SELF', 20, -22, 16, '#472420', 1);
    serif('“Death is a door.', 20, 0, 16, '#472420');
    serif('I intend to keep the key.”', 20, 20, 16, '#472420');
  });
}

function runePulse(age) {
  if (reducedMotion.matches) return 1;
  const cycle = (age + 0.2) % 1;
  return 0.36 + 0.64 * Math.max(0, 1 - Math.min(cycle, Math.abs(cycle - 0.18)) / 0.16);
}

function castingLedger(f, age) {
  for (let y = 54; y < 440; y += 47) panel(0, y, 960, 44, '#532c27', '#9a5940');
  local(608, 246, -0.055, () => {
    panel(-240, -146, 480, 300, '#452121', '#be8e54');
    for (const x of [-221, 3]) {
      panel(x, -132, 218, 264, '#d1af78', '#f5d695');
      for (let y = -70; y < 125; y += 23) line('#a68a61', 1, x + 9, y, x + 209, y);
    }
    serif('RESONANCE', -110, -96, 17, '#552520', 1);
    local(-111, -50, 0, () => {
      paint('#987044', -62, 112, -42, 84, -31, 18, -14, 6, 14, 6, 31, 18, 42, 84, 62, 112);
      line('#482a25', 3, -56, 102, 56, 102);
      local(0, 77, Math.PI / 2, wardenCrown);
    });
    for (const y of [82, 105]) {
      line('#782921', 2, -201, y, -171, y, -164, y - 5, -157, y + 3, -151, y - 13,
        -144, y + 9, -138, y, -101, y, -94, y - 5, -87, y + 3, -81, y - 13, -74, y + 9, -68, y, -22, y);
    }
    for (let i = -1; i <= 1; i++) bindingRune(-111 + i * 24, 40, 0.55, f * runePulse(age));
    serif('BELL DESIGN', 111, -96, 19, '#552520', 2);
    serif('PULSE SOURCE', 111, -46, 13, '#70452f');
    serif('Prison Warden', 111, -21, 19, '#371d19');
    serif('DESTINATION', 111, 24, 13, '#70452f');
    serif('THE MANOR', 111, 48, 20, '#6d1e18');
    line('#8b2c1e', 3, 46, 60, 46 + 137 * f, 60);
    dot(179, 100, 21, '#8c2a22');
    bindingRune(179, 100, 0.9, 0);
  });
}

function manorPortrait(age) {
  box(0, 54, 960, 386, '#401925');
  for (let x = 0; x < 960; x += 48) {
    line('#261420', 4, x, 54, x, 440);
    for (let y = 64; y < 440; y += 58) diamond(x + 24, y, 9, '#58242b');
  }
  panel(463, 69, 303, 356, '#684128', gold);
  panel(477, 81, 275, 332, '#1a121e', '#bd8546');
  for (const x of [480, 749]) for (const y of [86, 407]) diamond(x, y, 11, gold);
  local(614, 239, 0, () => {
    glow(0, -26, 134, '#962f26aa');
    paint('#581a25', -123, 145, -114, 74, -51, 39, 51, 39, 114, 74, 123, 145);
    for (const side of [-1, 1]) {
      line(gold, 6, 0, 134, side * 95, 70);
      for (let i = 0; i < 4; i++) dot(side * (37 + 11 * i), 82 - i * 8, 4, gold);
    }
    paint('#6c5852', -61, -61, -48, 29, -20, 73, 20, 73, 48, 29, 61, -61);
    local(0, -26, Math.PI / 2, () => { g.scale(4, 4); wardenCrown(); });
    paint('#251923', -45, 14, -17, 9, 0, 23, 17, 9, 45, 14, 21, 52, -21, 52);
    for (let x = -18; x <= 18; x += 9) line('#ae8460', 2, x, 22, x, 44);
    const eyes = easeReveal((age - 2.8) / 0.32);
    bindingRune(0, 99, 1.08, eyes * runePulse(age));
    for (const x of [-24, 24]) {
      line(ink, 10, x - 13, -20, x + 13, -20);
      if (eyes) {
        glow(x, -20, 37 * eyes, '#ff3412');
        dot(x, -20, 5 * eyes, '#ffde76');
      }
    }
    box(-86, 126, 172, 25, '#211321');
    serif('THE WARDEN', 0, 139, 15, gold, 2);
    local(0, 172, -0.048, () => {
      paint('#d0af73', -94, -15, 93, -16, 90, 16, -92, 15);
      serif('ORDER   /   01', 0, 1, 14, '#4e2020', 2);
      dot(-80, -6, 4, '#8f291e');
    });
  });
}

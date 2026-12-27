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
  if (audio && !muted && !beat) score();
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
  if (t >= titleTime && audio && !muted) {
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
let endingTime = 0;

function inCutscene() {
  return phase === 'opening' || phase === 'reveal' || phase === 'ending';
}

function skipCutscene() {
  if (paused) return;
  if (phase === 'opening') finishOpening();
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
  phase = 'win';
  resetSound();
  beep(330, 0.8, 'triangle', 990);
}

function advanceEnding(dt) {
  const before = endingTime;
  endingTime += dt;
  const crossed = at => before < at && endingTime >= at;
  if (crossed(0.85)) play('timber', 0.28, 0.48, stereo(boss));
  if (crossed(1.15)) play('slamClank', 0.18, 0.88, stereo(boss));
  if (crossed(1.65)) play('wind', 0.12, 1, 0, 0, true);
  if (crossed(3.45)) play('bell', 0.1, 1, 0, 0, true);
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

function endingOverlay() {
  const t = endingTime;
  const light = easeReveal((t - 2.1) / 2.5);
  const fade = easeReveal((endingDuration - t) / 0.75);
  g.save();
  g.globalAlpha = fade * easeReveal(t / 0.5);
  box(0, 0, 960, 54, ink);
  box(0, 526, 960, 54, ink);
  g.globalAlpha = fade * easeReveal((t - 1.5) / 1.25);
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
  g.globalAlpha *= easeReveal((t - 3.4) / 0.9);
  serif('F I R S T   L I G H T', 480, 116, 36, cream, 2);
  rule(480, 151, 175);
  serif('THE WARDEN HAS FALLEN', 480, 181, 15, cream, 3);
  g.restore();
}

// A roadside prologue. Only this clock advances until the cabin door closes.
const openingDuration = 10.5;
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
  if (crossed(7.86)) play('timber', 0.32, 0.78, 0.55);
  if (crossed(9.16) || crossed(9.48)) play('timber', 0.22, 0.69, 0.55);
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

function drawOpening() {
  const t = openingTime;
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
  if (!open) {
    const knock = reducedMotion.matches ? 0 : [9.16, 9.48].reduce((v, at) =>
      t < at ? v : v + 4 * Math.exp(-12 * (t - at)) * Math.sin(52 * (t - at)), 0);
    line('#b69063', 3, 715, 321, 703, 321 + knock);
  }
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
  box(0, 438, 960, 142, ink);
  const captions = [
    'My truck died three miles short of the evacuation point.',
    'I ran for the only light in the woods.',
    'I locked the door. Something tried the handle.',
  ];
  const index = t < 3.5 ? 0 : t < 7.85 ? 1 : 2;
  serif(captions[index], 480, 481, 21, cream, 0.5);
  rule(480, 517, 160);
  g.save();
  g.globalAlpha = 1 - easeReveal(t / 0.48) * easeReveal((openingDuration - t) / 0.48);
  box(0, 0, 960, 580, ink);
  g.restore();
}

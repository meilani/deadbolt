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
  return phase === 'reveal' || phase === 'ending';
}

function skipCutscene() {
  if (paused) return;
  if (phase === 'ending') finishEnding();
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

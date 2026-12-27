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
  label(paused ? 'PAUSED' : (pad.active ? pad.confirm : 'ENTER') + '  /  SKIP', 928, 553, 15, cream, 'right');
}

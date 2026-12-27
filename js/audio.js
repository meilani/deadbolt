let audio,
  muted = false,
  musicOff = false,
  master,
  limiter,
  effectsBus,
  scoreBus,
  room,
  bank = {},
  beat = 0,
  pulse = 0,
  outside = 0,
  shuffle = 0,
  walked = 0,
  foot = 0,
  heart = 0,
  alertWait = 0;
// Independent random stream for sound design.
let soundSeed = 92835;
function dice() {
  return (soundSeed = (Math.imul(1664525, soundSeed) + 1013904223) >>> 0) / 4294967296;
}
const audioKey = 'deadbolt.mix';
let musicVolume = 100, effectsVolume = 100;
try {
  const saved = JSON.parse(localStorage.getItem(audioKey));
  if (saved) {
    const valid = n => Number.isInteger(n) && n >= 0 && n <= 100;
    if (valid(saved.musicVolume)) musicVolume = saved.musicVolume;
    if (valid(saved.effectsVolume)) effectsVolume = saved.effectsVolume;
    musicOff = saved.musicOff === true;
    muted = saved.muted === true;
  }
} catch { /* Use the original mix when storage is unavailable. */ }

const musicGain = () => musicOff ? 0 : 0.84 * (musicVolume / 100);
const effectsGain = () => muted ? 0 : effectsVolume / 100;
function mix() {
  if (!audio) return;
  master.gain.setTargetAtTime(paused || document.hidden ? 0 : 0.76, audio.currentTime, 0.012);
  effectsBus.gain.setTargetAtTime(effectsGain(), audio.currentTime, 0.012);
  scoreBus.gain.setTargetAtTime(musicGain(), audio.currentTime, 0.025);
}
function makeSounds() {
  const sr = 22050,
    s = Math.sin;
  function sample(id, d, fn) {
    let b = audio.createBuffer(1, Math.ceil(d * sr), sr),
      arr = b.getChannelData(0),
      peak = 0.001,
      a = 0,
      bass = 0;
    for (let j = 0; j < arr.length; j++) {
      let t = j / sr,
        n = dice() * 2 - 1;
      a += 0.29 * (n - a);
      bass += 0.053 * (a - bass);
      let v = fn(t, t / d, n, a, bass, j) * Math.min(1, j / 20, (arr.length - j - 1) / 180);
      peak = Math.max(peak, Math.abs(v));
      arr[j] = v;
    }
    for (let j = 0; j < arr.length; j++) arr[j] /= peak;
    bank[id] = b;
  }
  const decay = (t, k) => Math.exp(-t * k);
  sample(
    'heel',
    0.26,
    (t, u, n, a, b) =>
      decay(t, 29) * (s(tau * t * (132 - 129 * t)) * 0.7 + b * 3) +
      decay(Math.abs(t - 0.062), 48) * a * 0.58
  );
  sample(
    'scrape',
    0.46,
    (t, u, n, a, b) => b * decay(t, 11) * 3 + (n - a) * 0.26 * Math.sin(u * Math.PI) ** 2 * decay(t, 6)
  );
  sample(
    'timber',
    0.68,
    (t, u, n, a, b) =>
      decay(t, 10) * (s(584 * t) + s(969 * t) * 0.58 + s(1489 * t) * 0.37 + b * 2) +
      a * decay(t, 37) * 1.5
  );
  sample(
    'pane',
    0.53,
    (t, u, n, a) =>
      decay(t, 18) * (s(1470 * t) + s(2314 * t) * 0.6 + a) +
      (0.42 * s(5152 * t) + 0.34 * s(9232 * t) + 0.21 * s(11694 * t)) *
        decay(t, 10) *
        (1 + 0.34 * s(157 * t))
  );
  sample(
    'crack',
    0.43,
    (t, u, n, a, b) =>
      a *
        (decay(t, 30) + 0.65 * decay(Math.abs(t - 0.069), 53) + 0.35 * decay(Math.abs(t - 0.17), 67)) +
      b * 3 * decay(t, 8)
  );
  sample(
    'glass',
    0.75,
    (t, u, n, a) =>
      ((n - a) * 0.5 + s(17488 * t) * 0.13 + s(10720 * t) * 0.18) *
      (0.5 + 0.28 * s(186 * t) + 0.17 * s(317 * t)) *
      decay(t, 5)
  );
  sample(
    'shard',
    0.55,
    (t, u, n, a) =>
      decay(t, 11) * (s(11201 * t) + 0.56 * s(17031 * t) + 0.35 * s(24357 * t) + n * decay(t, 30))
  );
  sample(
    'blast',
    0.62,
    (t, u, n, a, b) => decay(t, 11) * (b * 6 + a * 1.2 + n * decay(t, 80) + s(440 * t) * 0.5)
  );
  // A rough throat sound followed by a short, bright armor strike.
  sample('slamGrowl', 0.63, (t, u, n, a, b) => {
    const voice = tau * (72 * t + 68 * t * t) + 0.35 * s(96 * t);
    const rasp = s(voice) + 0.7 * s(voice * 2) + 0.55 * s(voice * 4) + 0.7 * a;
    return Math.min(1, t * 55, (1 - u) * 6) * (0.62 + u * 0.38) *
      (Math.tanh(rasp * 1.5) * (0.8 + 0.2 * s(137 * t)) + b);
  });
  sample('slamClank', 0.26, (t, u, n) =>
    decay(t, 14) * (s(3920 * t) + 0.6 * s(6511 * t) + 0.45 * s(11207 * t) + n * decay(t, 80))
  );
  // A rising coil whine and a separate electrical snap cue the sideways dodge.
  sample('coilRise', 0.8, (t, u, n, a) => {
    const phase = tau * (128 * t + 280 * t * t) + 0.45 * s(113 * t);
    return Math.min(1, t * 30, (1 - u) * 6) * (0.35 + u) *
      (s(phase) + 0.43 * s(2.02 * phase) + 0.55 * a);
  });
  sample('coilSnap', 0.22, (t, u, n, a) =>
    decay(t, 21) * (n - a + s(tau * (1160 * t - 2200 * t * t))) +
    0.55 * decay(Math.abs(t - 0.07), 55) * n
  );
  // Two sputtering surges follow the gold flashes as the coils regain power.
  sample('coilRestart', stunWarning, (t, u, n, a, b) => {
    const phase = tau * (76 * t + 175 * t * u) + 0.24 * s(96 * t);
    const surge = 0.5 + 0.5 * Math.cos(tau * 2 * u);
    const spark = decay(t, 42) + decay(Math.abs(u - 0.5), 24);
    const buzz = Math.tanh(1.6 * s(phase) + 0.6 * s(2.03 * phase) + 0.4 * b);
    return Math.min(1, t * 90, (1 - u) * 14) *
      ((0.22 + 0.56 * surge) * buzz + 0.26 * u * s(phase * 3) + spark * (n - a));
  });
  // A low body impact, splitting timber and a short shower of clattering fragments.
  sample('wallCrash', 0.92, (t, u, n, a, b) => {
    const thud = s(tau * (49 * t + 3 * (1 - decay(t, 55))));
    const split = decay(t, 32) + 0.72 * decay(Math.abs(t - 0.055), 64);
    const rubble = (0.5 + 0.5 * s(109 * t + 4 * s(47 * t))) ** 4;
    return decay(t, 7) * (thud + 4 * b) + split * (n + 1.4 * a) +
      decay(t, 4) * rubble * (2.2 * a + 0.38 * s(tau * 723 * t));
  });
  // A low rasp with short rising bubbles as the throat fills.
  sample('spitGurgle', 0.76, (t, u, n, a, b) => {
    const throat = tau * (94 * t + 47 * t * t) + 0.8 * s(81 * t);
    let wet = (0.55 + 0.35 * s(48 * t)) * (s(throat) + 0.65 * s(3 * throat) + a + b);
    for (const start of [0.025, 0.16, 0.33, 0.47, 0.56, 0.63]) {
      const d = t - start;
      if (d > 0 && d < 0.12)
        wet += 1.5 * s(tau * ((210 + start * 230) * d + 1450 * d * d)) * decay(d, 31);
    }
    return Math.min(1, t * 42, (1 - u) * 7) * wet;
  });
  // Pickup cues have distinct envelopes so they read through combat noise.
  sample('pickup-health', 0.45, (t, u, n, a, b) => {
    const drop = t - 0.105;
    return decay(t, 22) * (s(tau * t * (355 + 810 * t)) + b) +
      (drop > 0 ? 0.8 * decay(drop, 12) * s(tau * drop * (695 + 240 * drop)) : 0);
  });
  sample('pickup-haste', 0.31, (t, u, n, a) =>
    s(Math.PI * u) ** 2 * (a + 0.24 * s(tau * t * (220 + 1570 * t))) +
    0.45 * decay(Math.abs(t - 0.19), 43) * (n - a)
  );
  sample('pickup-shield', 0.68, (t, u, n) =>
    decay(t, 90) * n + decay(t, 6) *
    (s(tau * 548 * t) + 0.6 * s(tau * 553 * t) + 0.35 * s(tau * 1430 * t))
  );
  sample('pickup-power', 0.4, (t, u, n, a, b) =>
    decay(t, 11) * Math.tanh(2 * s(tau * (83 * t + 5 * (1 - decay(t, 32)))) + b * 4) +
    decay(t, 38) * a
  );
  sample('heart', 0.35, (t, u, n, a, b) => decay(t, 16) * (s(402 * t) + 0.33 * s(611 * t) + b));
  sample(
    'wind',
    5.5,
    (t, u, n, a, b) => Math.sin(u * Math.PI) ** 2 * (b + 0.05 * a + 0.02 * s(940 * t + 3 * s(3 * t)))
  );
  sample(
    'bell',
    4,
    (t, u) =>
      decay(t, 1.22) *
      (s(1643.8 * t) +
        0.4 * s(1651 * t) +
        0.24 * s(3331 * t) +
        decay(t, 3) * (0.31 * s(4641 * t) + 0.22 * s(7021 * t)))
  );
  sample('bow', 5.8, (t, u, n, a, b) => {
    let phase = tau * 65.406 * t + 0.12 * s(28 * t) + 0.3 * s(3 * t);
    return (
      Math.sin(Math.PI * u) ** 1.3 *
      (s(phase) +
        0.7 * s(phase * 1.008) +
        0.35 * s(phase * 2) +
        0.24 * s(phase * 3.01) +
        0.14 * s(phase * 5) +
        0.06 * a)
    );
  });
  // Short pipe-organ chords and a falling drum pitch for the Warden's march.
  sample('organ', 0.86, (t, u) => {
    const a = tau * 130.813 * t;
    return (1 - decay(t, 65)) * (1 - u ** 3) ** 2 *
      (s(a) + 0.52 * s(2 * a) + 0.29 * s(3.006 * a) + 0.16 * s(4 * a));
  });
  sample('drum', 0.95, (t, u, n, a, b) =>
    decay(t, 5) * (s(tau * 52 * t + 15 * (1 - decay(t, 34))) + 0.8 * b + decay(t, 28) * a)
  );
  // Irregular glottal pulses passed through moving vowel resonances.
  for (let m = 0; m < 4; m++) {
    const roar = m === 3;
    let phase = 0,
      prev = 0,
      rough = 0,
      res = [0, 0, 0],
      last = [0, 0, 0],
      co = [0, 0, 0];
    sample(roar ? 'wardenRoar' : 'moan' + m, [2.45, 1.96, 2.86, 1.24][m], (t, u, n, a, b, j) => {
      // The roar opens abruptly, then falls into a rough low register.
      const open = roar ? (1 - decay(t, 32)) * (1 - u ** 3) : s(Math.PI * u);
      const pitch = roar ? 48 + open * (79 - 62 * u) + 6 * s(48 * t)
        : [69, 88, 56][m] + open * (17 + 7 * m) - u * 24 + 3 * s(29 * t) + 2 * s(16 * t);
      phase += pitch / sr;
      if (phase >= 1) {
        phase--;
        rough = dice() * 0.9 + 0.46;
      }
      let voice = phase < 0.48 ? s(phase * 6.545) ** 2 * rough : 0;
      let excitation = (voice - prev) * 17 + a * 0.28 + n * 0.044;
      prev = voice;
      let v = 0;
      for (let h = 0; h < 3; h++) {
        let r = [0.986, 0.978, 0.963][h];
        if (j % 32 === 0)
          co[h] =
            2 *
            r *
            Math.cos(
              (tau * [290 + open * 205 + m * 36, 760 + open * 315 + m * 41, 2060 + 110 * s(t * 3)][h]) /
                sr
            );
        let y = excitation + co[h] * res[h] - r * r * last[h];
        last[h] = res[h];
        res[h] = y;
        v += y * [0.008, 0.006, 0.004][h];
      }
      if (roar) return open * (0.85 + 0.15 * s(74 * t)) *
        Math.tanh(v * 3.6 + b * 2.1 + 0.52 * s(tau * phase));
      return (
        open ** 0.7 *
        (0.69 + 0.21 * s(13 * t) + 0.17 * s(35 * t) + 0.08 * s(63 * t)) *
        Math.tanh(v * 2.6 + b * 1.1)
      );
    });
  }
}
function initSound() {
  if (!window.AudioContext) return;
  if (!audio) {
    audio = new AudioContext();
    master = audio.createGain();
    scoreBus = audio.createGain();
    limiter = audio.createDynamicsCompressor();
    limiter.threshold.value = -14;
    limiter.ratio.value = 5;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.2;
    master.connect(limiter).connect(audio.destination);
    room = audio.createConvolver();
    let impulse = audio.createBuffer(2, Math.floor(audio.sampleRate * 1.35), audio.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      let a = impulse.getChannelData(ch);
      for (let i = 600; i < a.length; i++) a[i] = (dice() * 2 - 1) * (1 - i / a.length) ** 4;
    }
    room.buffer = impulse;
    master.gain.value = paused || document.hidden ? 0 : 0.76;
    effectsBus = audio.createGain();
    effectsBus.gain.value = effectsGain();
    effectsBus.connect(master);
    scoreBus.gain.value = musicGain();
    scoreBus.connect(master);
    room.connect(effectsBus);
    makeSounds();
  }
  if (audio.state === 'suspended') audio.resume();
  mix();
}
// Preview the existing samples through the limiter without unpausing the game
// or advancing the score. A drag adjusts one gain instead of stacking sounds.
let preview = null;
function stopPreview() {
  if (!preview) return;
  const { bus, sources, timer } = preview;
  preview = null;
  clearTimeout(timer);
  bus.gain.setTargetAtTime(0, audio.currentTime, 0.006);
  for (const source of sources) source.stop(audio.currentTime + 0.04);
}
function previewVolume(music, percent) {
  if (!percent || document.hidden || !settings.open) return stopPreview();
  if (!audio || audio.state === 'suspended') initSound();
  if (!audio) return;
  const gain = 0.76 * (music ? 0.84 : 1) * percent / 100;
  const now = audio.currentTime;
  if (preview && preview.music !== music) stopPreview();
  if (!preview) {
    const bus = audio.createGain();
    bus.gain.value = gain;
    bus.connect(limiter);
    preview = { music, bus, sources: new Set(), next: now };
  }
  const current = preview;
  current.bus.gain.setTargetAtTime(gain, now, 0.012);
  function sample(id, volume, rate = 1, delay = 0) {
    const source = audio.createBufferSource();
    const level = audio.createGain();
    source.buffer = bank[id];
    source.playbackRate.value = rate;
    level.gain.value = volume;
    source.connect(level).connect(current.bus);
    current.sources.add(source);
    source.onended = () => current.sources.delete(source);
    source.start(now + delay);
  }
  if (now >= current.next) {
    if (music) {
      sample('bow', 0.115);
      sample('bell', 0.076);
      sample('bell', 0.076, 2 ** (3 / 12), 0.76);
    } else {
      sample('timber', 0.24);
      sample('heel', 0.13, 0.9, 0.24);
    }
    current.next = now + (music ? 2.3 : 0.48);
  }
  clearTimeout(current.timer);
  current.timer = setTimeout(stopPreview, music ? 2200 : 700);
}
window.addEventListener('blur', stopPreview);

function stereo(o) {
  return o ? Math.max(-0.9, Math.min(0.9, (o.x - p.x) / (380 * scale))) : 0;
}
function play(id, volume, rate = 1, pan = 0, delay = 0, music = false, wet = 0.24) {
  if (!audio || paused || !(music ? musicGain() : effectsGain())) return;
  let src = audio.createBufferSource(),
    v = audio.createGain(),
    pos = audio.createStereoPanner();
  src.buffer = bank[id];
  src.playbackRate.value = rate;
  v.gain.value = volume;
  pos.pan.value = pan;
  src
    .connect(v)
    .connect(pos)
    .connect(music ? scoreBus : effectsBus);
  if (wet && !music) {
    let send = audio.createGain();
    send.gain.value = wet;
    pos.connect(send).connect(room);
  }
  src.start(audio.currentTime + delay);
  return src;
}
function beep(f, d, type = 'triangle', end = f) {
  if (!audio || !effectsGain() || paused) return;
  let o = audio.createOscillator(),
    v = audio.createGain(),
    t = audio.currentTime;
  o.type = type;
  o.frequency.value = f;
  o.frequency.exponentialRampToValueAtTime(end, t + d);
  v.gain.value = type === 'triangle' ? 0.057 : 0.03;
  v.gain.exponentialRampToValueAtTime(0.0005, t + d);
  o.connect(v).connect(effectsBus);
  o.start();
  o.stop(t + d);
}
function groan(o, outsideWall = false) {
  if (!audio) return;
  let deep = o.brute || o.king;
  let id = deep ? 2 : Math.floor(dice() * 3);
  play(
    'moan' + id,
    o.king ? 0.25 : outsideWall ? 0.132 : 0.155,
    deep ? 0.78 : 0.86 + dice() * 0.27,
    stereo(o),
    0,
    false,
    outsideWall ? 0.85 : 0.36
  );
}
function knock(q, heavy = false, snap = false, vol = 1) {
  let pan = stereo(q),
    rate = (heavy ? 0.69 : 1) * (0.9 + 0.16 * dice());
  play(q.door ? 'timber' : 'pane', vol * 0.24, rate, pan);
  play('timber', vol * (q.door ? 0.12 : 0.08), rate * 0.69, pan, 0.024);
  if (!q.door) play('pane', vol * 0.075, rate * 1.21, pan, 0.09);
  if (snap) play('crack', 0.29, 1.06, pan, 0.03);
}
function wardenScore() {
  // Eight bars of eighth notes, with a descending bass and a higher answering phrase.
  const i = beat++ % 64;
  const bar = Math.floor(i / 8);
  const step = i % 8;
  const root = [0, 0, -4, -5, 0, -2, -4, -5][bar];
  const tune = n => 2 ** (n / 12);
  if (!step) {
    play('bow', 0.11, tune(root), -0.2, 0, true);
    play('bell', 0.095, tune(root - 12), 0.28, 0, true);
  }
  if ([0, 3, 4, 6].includes(step))
    play('drum', step % 4 ? 0.09 : 0.19, step % 4 ? 1.4 : 1, 0, 0, true);
  const note = (bar % 2 ? [12, 11, 7, null, 8, 7, 3, 1] : [0, null, 7, 3, 0, null, 7, 12])[step];
  if (note !== null) play('organ', 0.085, tune(root + note), -0.18, 0, true);
  if (bar >= 4 && step % 2 === 0)
    play('organ', 0.05, tune(root + [19, 15, 14, 12][step / 2]), 0.32, 0, true);
  pulse += 0.25;
}
function score() {
  if (boss?.hp) return wardenScore();
  let fight = phase === 'fight';
  let i = beat++ % 32,
    root = [0, -2, -5, -1][Math.floor(i / 8)],
    tune = (x) => 2 ** (x / 12);
  if (i % 4 === 0) {
    play('bow', 0.115, tune(root), -0.24, 0, true);
    play('bow', 0.052, tune(root + (i % 8 ? 7 : 12)), 0.38, 0.18, true);
    play('wind', 0.052, 0.9 + dice() * 0.16, dice() - 0.5, 0, true);
  }
  let note = { 0: 12, 3: 11, 5: 7, 8: 3, 12: 7, 14: 8, 17: 11, 19: 6, 23: 3, 24: 2, 27: 1, 30: 0 }[i];
  if (note !== undefined) play('bell', 0.076, tune(note), 0.46 * sinePan(i), 0, true);
  if (fight) {
    play('heart', 0.084, tune(root), 0, 0, true);
    if (i % 2 === 0) play('heart', 0.06, 1.27, 0, 0.19, true);
    if (i % 4 === 2) play('bow', 0.048, tune(root + 19), -0.5, 0, true);
  }
  pulse += fight ? 0.76 : 1.08;
}
function sinePan(i) {
  return Math.sin(i * 3.81);
}
function soundStep(dt, moved) {
  if (!audio || paused) return;
  pulse -= dt;
  outside -= dt;
  shuffle -= dt;
  heart -= dt;
  alertWait -= dt;
  if (pulse <= 0) score();
  walked += moved;
  if (walked >= 54) {
    walked %= 54;
    foot ^= 1;
    let pan = foot ? 0.13 : -0.13;
    play('heel', 0.13, (foot ? 1 : 0.9) * [0, 1, 1.28, 0.87, 1.13, 0.94][night], pan);
    play('scrape', 0.038, 1 + dice() * 0.25, pan, 0.018);
    if (night === 4) play('pane', 0.029, 0.58, pan, 0.03);
  }
  if (outside <= 0) {
    let q = gates[Math.floor(dice() * gates.length)];
    groan(q, true);
    if (phase === 'prep') knock(q, false, false, 0.34);
    outside = 3.8 + dice() * 3.9;
  }
  if (shuffle <= 0 && z.length) {
    let o = z.reduce((x, y) => (dist(x, p) < dist(y, p) ? x : y));
    let loud = Math.max(0.018, 1 - dist(o, p) / 490);
    play('scrape', 0.065 * loud, 0.58 + dice() * 0.31, stereo(o));
    play('heel', 0.09 * loud, o.king || o.brute ? 0.58 : 0.81, stereo(o), 0.12);
    if (alertWait <= 0 && dist(o, p) < 270) {
      groan(o);
      alertWait = 4 + dice() * 3;
    }
    shuffle = o.runner ? 0.32 : 0.63 + dice() * 0.25;
  }
  if (p.hp <= 2 && heart <= 0) {
    play('heart', 0.17, 1.04);
    play('heart', 0.12, 1.25, 0, 0.17);
    heart = p.hp === 1 ? 0.59 : 0.79;
  }
}
function resetSound() {
  boss?.restartCue?.stop();
  beat = 0;
  pulse = 0;
  outside = 1.25;
  shuffle = 0.4;
  walked = 0;
  heart = 0;
  alertWait = 2;
  if (audio) {
    let old = scoreBus;
    old.gain.setTargetAtTime(0, audio.currentTime, 0.025);
    scoreBus = audio.createGain();
    scoreBus.gain.value = musicGain();
    scoreBus.connect(master);
  }
}
document.addEventListener?.('visibilitychange', () => {
  if (document.hidden) stopPreview();
  if (document.hidden && active()) {
    paused = true;
    keys = {};
    held = false;
  }
  mix();
});

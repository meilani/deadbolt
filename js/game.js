// Start last, after all game systems and input handlers are loaded.
const settings = document.getElementById('settings');
const preferences = document.getElementById('preferences');
const countInput = document.getElementById('continue-count');
const unlimited = document.getElementById('unlimited');
const fewer = document.getElementById('fewer');
const more = document.getElementById('more');
const modeKey = 'deadbolt.difficulty';
const modeButtons = Array.from(document.querySelectorAll('.mode-buttons button'));
let selectedMode;
function selectMode(mode) {
  selectedMode = mode;
  for (const button of modeButtons) button.setAttribute('aria-pressed', String(button.value === mode));
  const { boards } = difficulties[mode];
  const pace = { Easy: 'Slower, smaller waves', Normal: 'Standard waves', Hard: 'Faster, larger waves' };
  document.getElementById('mode-info').textContent =
    'Night 1 · ' + boardingSeconds(1, mode) + 's · ' + boards + ' boards · ' + pace[mode];
}
for (const button of modeButtons) button.onclick = () => selectMode(button.value);
const continueKey = 'deadbolt.continues';
let continueLimit = 3, continuesLeft, nightCash, nightSlot;
try {
  const savedMode = localStorage.getItem(modeKey);
  if (Object.hasOwn(difficulties, savedMode)) preferredMode = savedMode;
  const saved = localStorage.getItem(continueKey);
  if (saved === 'unlimited') continueLimit = Infinity;
  else if (saved && Number.isSafeInteger(+saved) && +saved >= 0) continueLimit = +saved;
} catch { /* Storage can be disabled for local files. */ }

function syncContinueControls() {
  countInput.disabled = fewer.disabled = more.disabled = unlimited.checked;
}
const channels = ['music', 'sound'].map(id => {
  const toggle = document.getElementById(id);
  const slider = document.getElementById(id + '-volume');
  const output = toggle.parentElement.querySelector('output');
  const enable = on => {
    toggle.setAttribute('aria-pressed', String(on));
    toggle.textContent = on ? 'ON' : 'OFF';
  };
  const audition = () => {
    const on = toggle.getAttribute('aria-pressed') === 'true';
    previewVolume(id === 'music', on ? slider.valueAsNumber : 0);
  };
  toggle.onclick = () => {
    enable(toggle.getAttribute('aria-pressed') !== 'true');
    audition();
  };
  slider.oninput = () => {
    output.value = slider.value + '%';
    if (settings.open) audition();
  };
  return { toggle, slider, enable };
});
const settingRows = document.querySelectorAll('#difficulty-row, #retry-row, .mix-row');
let settingRow = 0;
function selectSetting(index) {
  settingRow = index;
  document.getElementById('pad-settings').hidden = !pad.active;
  settingRows.forEach((row, i) => row.classList.toggle('pad-selected', pad.active && i === index));
  if (pad.active) settingRows[index].scrollIntoView({ block: 'nearest' });
}
let pauseRow = 0, confirmingQuit = false;
function pauseChoice(row) {
  if (!paused || settings.open) return;
  const confirm = confirmingQuit;
  pauseRow = 0;
  confirmingQuit = false;
  keys = {};
  held = false;
  if (confirm) {
    if (row === 1) {
      silenceBell();
      reset();
      phase = 'intro';
    }
    return;
  }
  if (row === 1) return openSettings();
  if (row === 2) {
    confirmingQuit = true;
    return;
  }
  paused = false;
  mix();
}

function openSettings() {
  pauseRow = 0;
  confirmingQuit = false;
  if (active()) {
    paused = true;
    mix();
  }
  keys = {};
  held = false;
  selectMode(preferredMode);
  unlimited.checked = continueLimit === Infinity;
  countInput.value = unlimited.checked ? 3 : continueLimit;
  syncContinueControls();
  channels.forEach(({ slider, enable }, i) => {
    slider.value = i ? effectsVolume : musicVolume;
    slider.oninput();
    enable(i ? !muted : !musicOff);
  });
  settings.showModal();
  selectSetting(0);
}
document.getElementById('cancel-settings').onclick = () => closeSettings();
unlimited.onchange = syncContinueControls;
fewer.onclick = () => countInput.stepDown();
more.onclick = () => countInput.stepUp();
preferences.onsubmit = event => {
  event.preventDefault();
  preferredMode = selectedMode;
  continueLimit = unlimited.checked ? Infinity : countInput.valueAsNumber;
  [musicVolume, effectsVolume] = channels.map(c => c.slider.valueAsNumber);
  [musicOff, muted] = channels.map(c => c.toggle.getAttribute('aria-pressed') === 'false');
  mix();
  try {
    localStorage.setItem(modeKey, preferredMode);
    localStorage.setItem(audioKey, JSON.stringify({ musicVolume, effectsVolume, musicOff, muted }));
    localStorage.setItem(continueKey, unlimited.checked ? 'unlimited' : String(continueLimit));
  } catch { /* Still apply the preference for this session. */ }
  closeSettings();
};
function closeSettings() {
  stopPreview();
  settings.close();
  c.focus({ preventScroll: true });
}
settings.oncancel = event => {
  event.preventDefault();
  closeSettings();
};

function reset() {
  runMode = preferredMode;
  continuesLeft = continueLimit;
  night = 1;
  kills = 0;
  cash = 0;
  levels = items.map(() => 0);
  prepareNight(0);
}
function prepareNight(slot) {
  resetSound();
  boss = null;
  reveal = null;
  endingTime = 0;
  slamFx = 0;
  layout();
  earned = 0;
  hover = -1;
  limit = boardSupply(gates.length);
  batReach = 105 + 12 * levels[1];
  nightStartKills = kills;
  nightCash = cash;
  nightSlot = slot;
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
    boosts: { haste: 0, shield: 0, power: 0 },
    healed: 0,
    trail: [],
    inv: 0,
    roll: { left: 0, guard: 0, cooldown: 0, angle: 0 },
    a: 0,
  };
  z = [];
  bullets = [];
  bile = [];
  fx = [];
  pickups = [];
  time = prepTime;
  kits = limit;
  spawn = 0.4;
  waveCount = 0;
  near = null;
  paused = false;
  pauseRow = 0;
  confirmingQuit = false;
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

function start(newRun = false) {
  if (phase === 'loss' && !newRun && continuesLeft > 0) {
    if (continuesLeft !== Infinity) continuesLeft--;
    kills = nightStartKills;
    cash = nightCash;
    prepareNight(nightSlot);
    beep(330, 0.3, 'triangle', 520);
    return;
  }
  if (phase === 'dawn') {
    beginJourney();
    return;
  }
  const opening = phase === 'intro';
  initSound();
  reset();
  if (opening) beginOpening();
  else beep(260, 0.3, 'triangle', 520);
}

function step(dt) {
  if (boss?.hp && (phase === 'fight' || reveal)) advanceHeartbeat(boss, dt);
  if (phase === 'journey') return advanceJourney(dt);
  if (phase === 'opening') return advanceOpening(dt);
  if (phase === 'ending') return advanceEnding(dt);
  if (reveal) return advanceReveal(dt);
  for (let q of gates) if (q.broken) q.age += dt;
  slamFx = Math.max(0, slamFx - dt);
  time = Math.max(0, time - dt);
  p.inv -= dt;
  if (phase === 'prep') p.lock -= dt;
  movePlayer(dt);
  fx = fx.filter((f) => {
    if (f.blood) return (f.t -= dt) > 0;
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
      // Give the Warden's call a beat of its own before combat music enters.
      pulse = 0.7;
      play('bell', 0.11 + 0.055 * (night - 1), 0.57, 0, 0, false, 0.45);
    }
    return;
  }
  if (time === 0 && night === nights.length && !boss) {
    return beginReveal();
  }
  if (time === 0 && !boss?.hp) {
    time = 0;
    pad.row = 0;
    if (night === nights.length) return beginEnding();
    phase = 'dawn';
    resetSound();
    held = false;
    beep(330, 0.8, 'triangle', 990);
    return;
  }
  for (let q of gates) pound(q, dt);
  if (time > 0 && (spawn -= dt) <= 0) spawnEnemy();
  updatePickups(dt);
  combat(dt);
  moveBullets(dt);
  if (boss && !boss.hp) return beginEnding();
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

// Standard Gamepad API layout. Keep physical inputs separate from keyboard state.
const pad = {
  active: false, index: null, buttons: [], dx: 0, dy: 0, aim: 0, stick: 0,
  confirm: '', roll: '', board: '', pause: '',
};
const controls = document.querySelector('footer');
const keyboardHelp = controls.innerHTML;

// Browsers may require a page gesture before audio started from a gamepad can play.
function resumePadAudio() {
  if (audio?.state === 'suspended') audio.resume();
}
window.addEventListener('pointerdown', resumePadAudio);
window.addEventListener('keydown', resumePadAudio);

function useKeyboard() {
  if (!pad.active) return;
  pad.active = false;
  if (settings.open) showSettingFocus(settingRow);
  controls.innerHTML = keyboardHelp;
}

function showPad(device) {
  const ps = /playstation|dualshock|dualsense|054c|wireless controller/i.test(device.id)
    && !/xbox/i.test(device.id);
  const xbox = /xbox|xinput/i.test(device.id);
  const key = (a, b) => ps ? b : xbox ? a : a + '/' + b;
  pad.confirm = key('A', '×');
  pad.roll = key('B', '○');
  pad.board = key('X', '□');
  pad.pause = key('Menu', 'Options');
  pad.active = true;
  if (settings.open) showSettingFocus(settingRow);
  pad.aim = p.a;

  const bindings = [
    ['L stick', 'Move'], ['R stick', 'Aim'], [pad.board, 'Board / Reload'],
    [key('RT', 'R2'), 'Attack'], [key('LT', 'L2'), 'Auto'],
    [key('LB RB', 'L1 R1'), 'Weapons'], [pad.roll, 'Roll'], [pad.pause, 'Pause'],
  ];
  controls.innerHTML = bindings.map(([key, action]) =>
    '<span><kbd>' + key + '</kbd> ' + action + '</span>').join('');
}

// Share selection and activation across the keyboard, D-pad and left stick.
let menuRow = 0;
function navigateMenu(direction) {
  const wrap = (row, count) => (row + direction + count) % count;
  if (settings.open) selectSetting(wrap(settingRow, settingRows.length));
  else if (paused) pauseRow = wrap(pauseRow, confirmingQuit ? 2 : 3);
  else if (phase === 'dawn') hover = wrap(hover, items.length + 1);
  else if (phase === 'intro' || (phase === 'loss' && continuesLeft)) menuRow = wrap(menuRow, 2);
}
function confirmMenu() {
  if (settings.open) {
    adjustSetting(0);
  } else if (paused) pauseChoice(pauseRow);
  else if (phase === 'intro' && menuRow === 1) openSettings();
  else if (phase === 'dawn' && hover >= 0 && hover < items.length) buy(hover);
  else start(phase === 'loss' && menuRow === 1);
}

function pollController() {
  if (!navigator.getGamepads || document.hidden || !document.hasFocus()) return;
  let devices;
  try {
    devices = Array.from(navigator.getGamepads());
  } catch {
    // Embedded pages can block access to gamepads.
    return;
  }
  const device = devices.find(d => d?.mapping === 'standard' && d.connected !== false);
  if (pad.index !== null && pad.index !== device?.index) {
    if (pad.active && active()) {
      paused = true;
      mix();
    }
    useKeyboard();
    pad.buttons = [];
    pad.stick = 0;
    pad.dx = pad.dy = 0;
    pad.index = null;
  }
  if (!device) return;
  pad.index = device.index;
  const previous = pad.buttons;
  pad.buttons = device.buttons.map(b => b.pressed || b.value > 0.35);
  const pressed = i => pad.buttons[i] && !previous[i];
  const [x = 0, y = 0, rx = 0, ry = 0] = device.axes;
  const radius = Math.hypot(x, y);
  const speed = Math.min(1, Math.max(0, (radius - 0.2) / 0.8));
  pad.dx = speed * x / (radius || 1);
  pad.dy = speed * y / (radius || 1);
  const aiming = Math.hypot(rx, ry) > 0.24;
  if (!pad.active && (speed || aiming || pad.buttons.some((_, i) => pressed(i)))) showPad(device);
  if (!pad.active) return;
  if (aiming) pad.aim = Math.atan2(ry, rx);
  else if (speed && !pad.buttons[7]) pad.aim = Math.atan2(y, x);

  // One step per stick deflection, with a neutral zone before the next step.
  const stick = radius < 0.35 ? 0 : pad.stick || (radius < 0.65 ? 0 :
    Math.abs(x) > Math.abs(y) ? (x < 0 ? 14 : 15) : (y < 0 ? 12 : 13));
  const direction = [12, 13, 14, 15].find(i => pressed(i) || (stick === i && !pad.stick));
  pad.stick = stick;
  if (settings.open || paused || !active()) {
    if (direction) {
      const delta = direction === 12 || direction === 14 ? -1 : 1;
      if (settings.open && direction >= 14) adjustSetting(delta);
      else navigateMenu(delta);
    } else if (settings.open) {
      if (pressed(1)) closeSettings();
      else if (pressed(0)) confirmMenu();
      else if (pressed(2) && settingRow < 4) adjustSetting(0);
      else if (pressed(9)) preferences.requestSubmit();
    } else if (paused && (pressed(9) || pressed(1))) pauseChoice(0);
    else if (pressed(3) && !confirmingQuit && (paused || phase === 'intro' || phase === 'loss')) openSettings();
    else if (phase === 'loss' && pressed(2)) start(true);
    else if (pressed(9)) start();
    else if (pressed(0)) confirmMenu();
  } else if (pressed(9)) {
    paused = true;
    held = false;
    p.tap = 0;
    mix();
  } else if (inCutscene()) {
    if (pressed(0)) skipCutscene();
  } else if (!paused) {
    if (pressed(4)) selectWeapon((p.slot + 2) % 3);
    if (pressed(5)) selectWeapon((p.slot + 1) % 3);
    if (pressed(1)) dodge();
    if (pressed(2)) reloadGun();
  }
}

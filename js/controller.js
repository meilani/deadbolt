// Standard Gamepad API layout. Keep physical inputs separate from keyboard state.
const pad = {
  active: false, index: null, buttons: [], dx: 0, dy: 0, aim: 0, row: 0,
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
  pad.aim = p.a;
  pad.row = 0;
  const bindings = [
    ['L stick', 'Move'], ['R stick', 'Aim'], [pad.board, 'Board / Reload'],
    [key('RT', 'R2'), 'Attack'], [key('LT', 'L2'), 'Auto'],
    [key('LB RB', 'L1 R1'), 'Weapons'], [pad.roll, 'Roll'], [pad.pause, 'Pause'],
  ];
  controls.innerHTML = bindings.map(([key, action]) =>
    '<span><kbd>' + key + '</kbd> ' + action + '</span>').join('');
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

  if (settings.open) {
    if (pressed(1)) closeSettings();
    else if (pressed(0)) preferences.requestSubmit();
    else if (pressed(12) || pressed(13)) {
      const rows = settingRows.length;
      selectSetting((settingRow + rows + (pressed(12) ? -1 : 1)) % rows);
    } else if (settingRow === 0) {
      if (pressed(14) || pressed(15) || pressed(2)) {
        const index = modeButtons.findIndex(b => b.value === selectedMode);
        modeButtons[(index + modeButtons.length + (pressed(14) ? -1 : 1)) % modeButtons.length].click();
      }
    } else if (settingRow === 1) {
      if (pressed(2)) unlimited.click();
      else if (pressed(14) || pressed(15)) (pressed(14) ? fewer : more).click();
    } else {
      const channel = channels[settingRow - 2];
      if (pressed(2)) channel.toggle.click();
      else if (pressed(14) || pressed(15)) {
        channel.slider.valueAsNumber += pressed(14) ? -5 : 5;
        channel.slider.oninput();
      }
    }
    return;
  }
  if (paused) {
    const rows = confirmingQuit ? 2 : 3;
    if (pauseRow < 0) pauseRow = 0;
    if (pressed(9) || pressed(1)) pauseChoice(0);
    else if (pressed(3) && !confirmingQuit) pauseChoice(1);
    else if (pressed(12)) pauseRow = (pauseRow + rows - 1) % rows;
    else if (pressed(13)) pauseRow = (pauseRow + 1) % rows;
    else if (pressed(0)) pauseChoice(pauseRow);
    return;
  }
  if ((phase === 'intro' || phase === 'loss') && pressed(3)) return openSettings();
  if (phase === 'dawn') {
    if (pressed(12)) pad.row = (pad.row + items.length - 1) % items.length;
    if (pressed(13)) pad.row = (pad.row + 1) % items.length;
    hover = pad.row;
    if (pressed(9)) start();
    else if (pressed(0)) buy(pad.row);
  } else if (!active()) {
    if (phase === 'loss' && pressed(2)) start(true);
    else if (pressed(0) || pressed(9)) start();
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

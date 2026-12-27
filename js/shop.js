const items = ['Pistol', 'Baseball bat', 'Shotgun', 'Board supply', 'Dodge roll'];
const effects = [
  '+4 rounds and faster shots',
  '+12 reach and faster swings',
  '+1 shell and 2 more pellets',
  '+1 board every night',
  null,
];
function price(i) {
  return [120, 150, 160, 100, 140][i] + levels[i] * 60;
}
function buy(i) {
  if (phase !== 'dawn' || i < 0 || i >= items.length || levels[i] >= (i === 3 ? 4 : 3) || cash < price(i)) {
    beep(96, 0.1);
    return;
  }
  cash -= price(i);
  levels[i]++;
  beep(550, 0.18, 'triangle', 960);
}
const shopTop = 150;
function shopHit(x, y) {
  if (x >= 318 && x <= 642 && y >= 500 && y <= 544) return items.length;
  if (x < 170 || x > 790) return -1;
  let i = Math.floor((y - shopTop) / 59);
  return i >= 0 && i < items.length && y - shopTop - i * 59 < 52 ? i : -1;
}
function shop() {
  box(0, 0, 960, 580, '#050e17bb');
  trimFrame(141, 17, 678, 548);
  rule(480, 108, 201);
  serif('NIGHT ' + night + '   /   SUPPLY SHOP', 389, 58, 22, cream, 2);
  label('$' + cash, 784, 56, 27, mint, 'right');
  label(
    kills - nightStartKills + ' kills    +$' + earned + ' earned    •    Upgrades last this run',
    480,
    91,
    16,
    mint
  );
  label(pad.active ? 'D-pad / stick   Move     ' + pad.confirm + '   Select' : '↑ ↓   Move     Enter   Select     1–5   Buy', 480, 126, 15, cream);
  for (let i = 0; i < items.length; i++) {
    let y = shopTop + i * 59,
      max = levels[i] === (i === 3 ? 4 : 3),
      ok = !max && cash >= price(i);
    box(170, y, 620, 52, hover === i ? '#47252a' : '#1e1a1b');
    box(170, y, 4, 52, ok ? gold : '#536168');
    if (hover === i) focusFrame(170, y, 620, 52, items[i] + (max ? ' max' : ' $' + price(i)));
    label('' + (i + 1), 194, y + 26, 19, gold);
    label(items[i], 220, y + 19, 17, cream, 'left');
    for (let j = 0; j < (i === 3 ? 4 : 3); j++)
      box(221 + j * 20, y + 35, 16, 5, j < levels[i] ? mint : '#54626c');
    const effect = effects[i] ?? (max
      ? rollCooldown() + 's cooldown'
      : rollCooldown() + 's to ' + rollCooldown(levels[i] + 1) + 's cooldown');
    label(effect, 380, y + 26, 15, '#c7d6d2', 'left');
    box(681, y + 8, 94, 36, ok ? gold : '#32292a');
    label(max ? 'MAX' : '$' + price(i), 728, y + 26, 17, ok ? ink : max ? mint : '#bcc5c6');
  }
  label(
    estates[night] +
      '   •   ' +
      (8 + 2 * night) +
      ' entrances   •   ' +
      boardSupply(8 + 2 * night) +
      ' boards   •   ' +
      boardingSeconds(night + 1) +
      's prep',
    480,
    463,
    16,
    gold
  );
  label(
    [
      '',
      'Blue Brutes take 8 hits. Health and ammo refill.',
      'Orange runners are fast. Keep moving!',
      'Spitters swell and gurgle. Sidestep or roll!',
      'At zero, face the Warden. Roll when his fists flash gold.',
    ][night],
    480,
    485,
    14,
    cream
  );

  gothicButton(318, 500, 324, 44, 'TO NIGHT ' + (night + 1));
  if (hover === items.length) focusFrame(318, 500, 324, 44, 'To night ' + (night + 1));
}

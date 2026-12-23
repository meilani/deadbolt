const items = ['Pistol', 'Baseball bat', 'Shotgun', 'Board supply'];
const effects = [
  '+4 rounds and faster shots',
  '+12 reach and faster swings',
  '+1 shell and 2 more pellets',
  '+1 board every night',
];
function price(i) {
  return [120, 150, 160, 100][i] + levels[i] * 60;
}
function buy(i) {
  if (phase !== 'dawn' || i < 0 || i > 3 || levels[i] >= (i === 3 ? 4 : 3) || cash < price(i)) {
    beep(96, 0.1);
    return;
  }
  cash -= price(i);
  levels[i]++;
  beep(550, 0.18, 'triangle', 960);
}
function shopHit(x, y) {
  if (x >= 318 && x <= 642 && y >= 471 && y <= 515) return 4;
  if (x < 170 || x > 790) return -1;
  let i = Math.floor((y - 179) / 59);
  return i >= 0 && i < 4 && y - 179 - i * 59 < 52 ? i : -1;
}
function shop() {
  box(0, 0, 960, 580, '#050e17bb');
  trimFrame(141, 46, 678, 490);
  rule(480, 137, 201);
  serif('NIGHT ' + night + '   /   SUPPLY SHOP', 389, 87, 22, cream, 2);
  label('$' + cash, 784, 85, 27, mint, 'right');
  label(
    kills - nightStartKills + ' kills    +$' + earned + ' earned    •    Upgrades last this run',
    480,
    120,
    16,
    mint
  );
  label('Click a row or press 1–4 to buy', 480, 155, 15, cream);
  for (let i = 0; i < 4; i++) {
    let y = 179 + i * 59,
      max = levels[i] === (i === 3 ? 4 : 3),
      ok = !max && cash >= price(i);
    box(170, y, 620, 52, hover === i ? '#47252a' : '#1e1a1b');
    box(170, y, 4, 52, ok ? gold : '#536168');
    label('' + (i + 1), 194, y + 26, 19, gold);
    label(items[i], 220, y + 19, 17, cream, 'left');
    for (let j = 0; j < (i === 3 ? 4 : 3); j++)
      box(221 + j * 20, y + 35, 16, 5, j < levels[i] ? mint : '#54626c');
    label(effects[i], 380, y + 26, 15, '#c7d6d2', 'left');
    box(681, y + 8, 94, 36, ok ? gold : '#32292a');
    label(max ? 'MAX' : '$' + price(i), 728, y + 26, 17, ok ? ink : max ? mint : '#bcc5c6');
  }
  label(
    estates[night] +
      '   •   ' +
      (8 + 2 * night) +
      ' entrances   •   ' +
      (5 + levels[3]) +
      ' boards   •   ' +
      (16 + 4 * night) +
      's prep',
    480,
    434,
    16,
    gold
  );
  label(
    [
      '',
      'Blue Brutes take 8 hits. Health and ammo refill.',
      'Orange runners are fast. Keep moving!',
      'Expect more Brutes and runners.',
      'Kill the Warden AND survive. Dodge the red slam ring.',
    ][night],
    480,
    456,
    14,
    cream
  );

  gothicButton(318, 471, 324, 44, 'ENTER  /  PREP NIGHT ' + (night + 1));
}

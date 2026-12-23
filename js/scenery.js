// Paint the cabin once.
box(0, 0, 960, 580, '#11262a');
for (let i = 0; i < 4000; i++)
  box(rand() * 960, rand() * 580, 2 + rand() * 6, 3, rand() < 0.5 ? '#1a3635' : '#0b1f24');
for (let x of [480])
  for (let y of [64, 539]) for (let i = 0; i < 4; i++) box(x - 37, y + i * 12, 74, 10, '#394344');
box(57, 92, 846, 466, '#080e13');
box(64, 95, 832, 445, '#976443');
box(68, 99, 824, 437, '#38272a');
for (let i = 0; i < 20; i++)
  for (let j = 0; j < 9; j++) {
    let x = 85 + j * 110 - (i % 2) * 55,
      y = 117 + i * 20,
      l = Math.max(x, 85),
      w = Math.min(x + 109, 875) - l;
    if (w <= 0) continue;
    box(l, y, w, 19, ['#714737', '#694234', '#784c38', '#684036'][Math.floor(rand() * 4)]);
    for (let k = 0; k < 7; k++) box(l + rand() * w * 0.7, y + rand() * 17, w * 0.25, 1, '#36182733');
  }
for (let [x, y, w, h] of [
  [314, 208, 332, 218],
  [120, 231, 115, 172],
  [725, 231, 115, 172],
]) {
  box(x, y, w, h, '#46282a');
  box(x + 4, y + 4, w - 8, h - 8, '#b77a51');
  box(x + 7, y + 7, w - 14, h - 14, '#803b32');
  box(x + 16, y + 16, w - 32, h - 32, '#572d30');
  for (let i = 11; i < w - 8; i += 12) for (let j of [11, h - 12]) box(x + i, y + j, 4, 3, '#e4a967');
  local(x + w / 2, y + h / 2, 0.785, () => {
    for (let r of [34, 30, 16, 12]) box(-r, -r, 2 * r, 2 * r, r % 4 ? '#ae6543' : '#71352f');
  });
}
for (let x of [108, 852])
  for (let y of [141, 493]) {
    glow(x, y, 154, '#ffad3977');
    box(x - 15, y - 13, 30, 33, '#281d20');
    box(x - 13, y - 13, 26, 26, '#a8693e');
    dot(x, y, 10, '#fa973a');
    dot(x, y, 6, '#fff9ad');
    glow(x, y, 48, '#ffcc5377');
  }
for (let x of [345, 615])
  for (let y of [128, 506]) {
    box(x - 38, y - 10, 76, 25, '#301e21');
    for (let i = 0; i < 14; i++)
      box(x - 35 + i * 5, y - 8, 4, 16 - (i % 4), ['#a4513e', '#796640', '#427172'][i % 3]);
    box(x - 37, y + 8, 74, 4, '#b67846');
  }

// Evergreen branches around the porch
for (let i = 0; i < 140; i++) {
  let x = rand() * 960,
    y = 70 + rand() * 510;
  if ((x > 57 && x < 903 && y > 87 && y < 547) || Math.abs(x - 480) < 80 || Math.abs(y - 317) < 60)
    continue;
  local(x, y, rand() * 6, () => {
    for (let k = 0; k < 12; k++)
      local(0, 0, k * 0.524, () => {
        let h = 18 + rand() * 32;
        poly('#09191e', -9, 0, 0, h, 10, 0);
        poly(k % 2 ? '#214343' : '#163337', -7, 0, 0, h - 5, 3, 0);
        poly('#38605a', -3, 6, 0, h - 8, 0, 6);
      });
  });
}
for (let [x, y, a, n] of [
  [65, 105, 0, 830],
  [65, 530, 0, 830],
  [74, 105, 1.571, 425],
  [886, 105, 1.571, 425],
])
  local(x, y, a, () => {
    for (let j = 0; j < n; j += 55) {
      let w = Math.min(55, n - j);
      panel(j, -11, w - 2, 21, '#472f2a', '#ab7651');
      box(j + 2, -6, w - 6, 3, '#78513e');
      box(j + 6, 3, w * 0.55, 1, '#986848');
      dot(j + 6, 0, 2, ink);
    }
  });
for (let i = 0; i < 45; i++) {
  let shade = 'rgba(17,10,23,' + (0.047 - i * 0.001) + ')';
  for (let y of [117 + i, 516 - i]) box(85, y, 790, 1, '#15131f22');
  g.strokeStyle = shade;
  g.lineWidth = 2;
  g.strokeRect(85 + i, 117 + i, 790 - 2 * i, 400 - 2 * i);
}
// Woven wool
for (let [cx, w, h] of [
  [480, 332, 218],
  [177, 114, 172],
  [782, 114, 172],
])
  local(cx, 317, 0, () => {
    for (let s of [-1, 1]) {
      for (let i = -w / 2 + 4; i < w / 2; i += 4)
        box(i, (s * h) / 2 - (s < 0 ? 6 : 0), 2, 6, '#deb88288');
      for (let i = -w / 2 + 31; i < w / 2 - 19; i += 18) diamond(i, s * (h / 2 - 22), 4, '#da9158');
      for (let i = -h / 2 + 23; i < h / 2 - 15; i += 16) diamond(s * (w / 2 - 22), i, 4, '#e6a765');
    }
    for (let j of cx === 480 ? [-88, 0, 88] : [0])
      local(j, 0, 0, () => {
        let r = cx === 480 && !j ? 62 : 29;
        for (let [n, col] of [
          [1, '#cc874f'],
          [0.94, '#492934'],
          [0.81, '#a24d39'],
          [0.65, '#d19559'],
          [0.57, '#294144'],
          [0.37, '#b76c41'],
          [0.21, '#402b35'],
        ])
          diamond(0, 0, r * n, col);
        for (let i = 0; i < 4; i++)
          local(0, 0, (i * tau) / 4, () => {
            diamond(0, r * 0.68, 4, '#512e30');
            diamond(0, r * 0.45, 3, '#f6bb69');
          });
      });
    for (let i = 0; i < (w * h) / 13; i++)
      box(rand() * w - w / 2, rand() * h - h / 2, 2, 1, rand() < 0.5 ? '#f7cd8121' : '#10091a29');
  });
// Low wall benches, shelves and a radio desk
for (let [x, y, a] of [
  [345, 137, 0],
  [615, 497, Math.PI],
])
  local(x, y, a, () => {
    panel(-60, -17, 120, 37, '#324346', '#738d80');
    for (let j = -1; j <= 1; j++) {
      panel(33 * j - 15, -7, 31, 25, '#496560', '#81947a');
      dot(j * 33, 5, 2, '#243836');
    }
    for (let s of [-1, 1]) panel(s * 53 - 5, -14, 10, 34, '#38504c', '#82917b');
    local(32, 4, 0.26, () => {
      panel(-10, -11, 20, 21, '#ae5536', '#efac68');
      diamond(0, 0, 6, '#f5bd71');
    });
  });
for (let [x, y] of [
  [345, 497],
  [615, 137],
])
  local(x, y, 0, () => {
    panel(-52, -16, 104, 33, '#855033', '#cd8b4e');
    for (let i = 0; i < 12; i++) box(-48 + rand() * 70, rand() * 28 - 14, 20, 1, '#43241688');
    local(-29, 0, -0.24, () => {
      box(-12, -11, 24, 23, '#d7b178');
      for (let i = -7; i < 10; i += 4) box(-9, i, 10 + rand() * 8, 1, '#856751');
    });
    panel(7, -12, 34, 24, '#243339', '#738483');
    box(10, -9, 27, 7, '#9ac37c');
    for (let j = 0; j < 6; j++) box(11 + j * 3, 1, 1, 7, ink);
    dot(33, 5, 4, '#a6ada0');
    dot(33, 5, 2, ink);
    dot(-4, 6, 7, cream);
    dot(-4, 6, 5, '#45251f');
  });
for (let x of [110, 850])
  for (let y of [206, 428]) {
    dot(x + 3, y + 6, 19, '#1c111980');
    dot(x, y, 16, '#ad6343');
    dot(x, y, 13, '#382321');
    for (let j = 0; j < 11; j++)
      local(x, y, j * 2.4, () => {
        let h = 15 + rand() * 17;
        poly('#1c3a30', 0, 0, -7, -12, 1, -h, 6, -14);
        poly(j % 2 ? '#67834a' : '#466c46', 0, 0, -5, -14, 1, -h);
      });
  }
box(84, 117, 792, 400, '#08102345');
for (let x of [108, 852])
  for (let y of [141, 493]) {
    glow(x, y, 190, '#ff932f99');
    panel(x - 13, y - 13, 26, 26, '#63381f', '#da8d46');
    dot(x, y, 12, ink);
    dot(x, y, 9, '#ffa534');
    dot(x, y, 6, '#fff8c5');
    glow(x, y, 60, '#ffbd4088');
  }

// Pencil hatching, dry brush grain and irregular ink edges on the static layer.
function paper(skipWood = false) {
  for (let i = 0; i < 420; i++) {
    let x = 90 + rand() * 760,
      y = 125 + rand() * 380;
    for (let n = 0; n < 3 + rand() * 5; n++)
      line('#29182948', 0.8, x + n * 3, y, x + n * 3 + 5 + rand() * 4, y - 6 - rand() * 5);
  }
  if (!skipWood)
    for (let j = 0; j < 20; j++) {
      let y = 117 + 20 * j;
      line('#211522cc', 1.3, 85, y, 216, y + 1, 410, y - 0.6, 690, y + 0.5, 875, y);
      for (let i = 0; i < 6; i++) {
        let x = 94 + rand() * 730,
          h = y + 4 + rand() * 11;
        line('#ffc58355', 0.9, x, h, x + 12, h - 1, x + 24, h, x + 43, h - 0.4);
        if (i === 1) {
          oval(x + 9, h + 1, 6, 1.6, '#814629', 0, 0.9);
          dot(x + 9, h + 1, 1, pen);
        }
      }
    }
  let im = g.getImageData(0, 0, 960, 580),
    d = im.data,
    src = d.slice(),
    sin = Math.sin;
  for (let y = 1; y < 579; y++)
    for (let x = 1; x < 959; x++) {
      let i = 4 * (x + y * 960),
        u = x + 0.84 * sin(y * 0.074 + x * 0.026) + 0.4 * sin(y * 0.39 + x * 0.031),
        v = y + 1.2 * sin(x * 0.056 + y * 0.04) + 0.46 * sin(x * 0.31 + y * 0.11);
      let a = Math.max(0, Math.min(958, Math.floor(u))),
        b = Math.max(0, Math.min(578, Math.floor(v))),
        j = 4 * (a + 960 * b);
      let grain = (rand() + rand() - 1) * 21 + 4 * sin(x * 0.07 + y * 0.08),
        edge = Math.max(Math.abs(src[j] - src[j + 4]), Math.abs(src[j + 1] - src[j + 3841]));
      let f = Math.max(0, Math.min(1, u - a)),
        h = Math.max(0, Math.min(1, v - b));
      for (let k = 0; k < 3; k++, j++) {
        let c =
          (src[j] * (1 - f) + src[j + 4] * f) * (1 - h) +
          (src[j + 3840] * (1 - f) + src[j + 3844] * f) * h;
        d[i + k] = edge > 41 ? [37, 25, 32][k] + grain * 0.4 : c * 1.12 + grain + [11, 9, 5][k];
      }
    }
  g.putImageData(im, 0, 0);
}
paper();

let bg = document.createElement('canvas');
bg.width = 960;
bg.height = 580;
bg.getContext('2d').drawImage(c, 0, 0);
// Each location is painted once, then cached as a single background.
const scenes = [null, bg],
  lamps = ['', '#ffae43', '#7affea', '#d2ff71', '#ff7227', '#ffbd5d'];
function scenery(n) {
  if (scenes[n]) return scenes[n];
  const clinic = n === 2,
    garden = n === 3,
    mill = n === 4,
    manor = n === 5;
  const trim = ['', '', '#689a9b', '#7c9359', '#af6934', '#ac8042'][n],
    light = lamps[n];
  box(0, 0, 960, 580, clinic ? '#102430' : garden ? '#0a211f' : mill ? '#271c22' : '#201931');
  for (let i = 0; i < 900; i++) dot(rand() * 960, rand() * 580, rand() * 3, light + '20');
  function leaves(x, y, r) {
    local(x, y, rand() * 6, () => {
      for (let i = 0; i < 11; i++)
        local(0, 0, i * 2.4, () => {
          let l = r * (0.48 + rand() * 0.55);
          paint(i % 2 ? '#3d6947' : '#255446', 0, 0, -l * 0.22, -l * 0.52, 2, -l, l * 0.21, -l * 0.4);
          line('#94a54e', 1, 0, 0, 1, -l * 0.82);
        });
    });
  }
  for (let x of [33, 927])
    for (let y = 72; y < 566; y += 64) {
      if (garden) leaves(x, y, 55);
      else if (mill) {
        panel(x - 17, y, 34, 60, '#713b25', '#d48038');
        box(x - 18, y + 25, 36, 9, pen);
        glow(x, y, 47, '#ff5e2266');
      } else if (clinic) {
        panel(x - 13, y, 26, 58, '#243946', '#3c5960');
        box(x - 6, y + 8, 12, 34, '#6ddccc6a');
      } else {
        diamond(x, y, 28, '#413349');
        diamond(x, y, 22, '#251932');
        diamond(x, y, 7, trim);
      }
    }
  panel(68, 99, 824, 436, '#34262b', trim);
  g.save();
  g.beginPath();
  g.rect(85, 117, 790, 400);
  g.clip();
  if (clinic) {
    for (let i = 0; i < 25; i++)
      for (let j = 0; j < 13; j++) {
        let x = 85 + i * 32,
          y = 117 + j * 32;
        box(x, y, 31, 31, (i + j) % 2 ? '#486367' : '#5d7674');
        line('#b5dcce50', 1, x, y + 30, x, y, x + 30, y);
        if (rand() < 0.1) line('#263845', 1, x, y + 12, x + 13, y + 20, x + 19, y + 14, x + 31, y + 22);
      }
    for (let y of [217, 416]) {
      box(86, y, 790, 6, '#20484e');
      box(86, y + 2, 790, 1, '#93d6bd');
    }
    for (let x of [185, 530, 786]) {
      oval(x, 317, 53, 53, '#27565c', 0, 3);
      oval(x, 317, 46, 46, '#b5bc9b', 0, 2);
      box(x - 31, 305, 62, 24, '#963e37');
      box(x - 12, 286, 24, 62, '#963e37');
    }
    for (let x of [150, 375, 610, 796])
      for (let y of [143, 489])
        local(x, y, y > 300 ? Math.PI : 0, () => {
          panel(-41, -20, 82, 40, '#849594', '#c1d6c6');
          panel(-34, -16, 68, 31, '#416779', '#769d9c');
          oval(-23, 0, 10, 14, '#d0d1ab');
          line('#213744', 2, -9, -14, -8, 14);
          for (let j = -7; j < 8; j += 6) line('#a1b7b5', 1, 15, j, 31, j + 2);
          panel(42, -14, 24, 28, '#293e40', '#83aca1');
          line('#a0fa90', 1, 44, 1, 49, 1, 51, -7, 56, 7, 59, 1, 64, 1);
        });
    for (let x of [164, 712])
      for (let i = 0; i < 40; i++) dot(x + rand() * 56, 380 + rand() * 25, rand() * 4, '#63253288');
  }
  if (garden) {
    box(84, 115, 800, 410, '#243e35');
    for (let j = 0; j < 14; j++)
      for (let i = 0; i < 17; i++) {
        let x = 85 + i * 51 - (j % 2) * 25,
          y = 117 + j * 31;
        box(x, y, 49, 29, rand() < 0.5 ? '#52624a' : '#4a5a45');
        line('#a8ad6844', 1, x, y + 25, x, y, x + 45, y);
        if (rand() < 0.4) dot(x + 8, y + 5, 5, '#324f33');
      }
    for (let x of [180, 480, 770])
      local(x, 317, 0, () => {
        let r = x === 480 ? 103 : 63;
        oval(0, 0, r, r, '#758966');
        oval(0, 0, r - 6, r - 6, '#284c43');
        for (let i = 0; i < 12; i++)
          local(0, 0, (i * tau) / 12, () => {
            paint('#58815a', 0, 0, -13, -r * 0.55, 0, -r * 0.91, 13, -r * 0.55);
            line('#beac59', 1, 0, 0, 0, -r * 0.83);
          });
        diamond(0, 0, 23, '#dbb856');
        diamond(0, 0, 16, '#26413a');
      });
    for (let x of [154, 384, 570, 792])
      for (let y of [135, 499]) {
        panel(x - 49, y - 15, 98, 30, '#513628', '#b17840');
        for (let i = -36; i <= 36; i += 18) {
          leaves(x + i, y, 22 + rand() * 17);
          if (rand() > 0.35) dot(x + i, y, 4, '#e59051');
        }
      }
    for (let j = 0; j < 10; j++)
      poly('#bee99b13', 100 + j * 95, 117, 127 + j * 95, 117, 284 + j * 95, 520, 250 + j * 95, 520);
    for (let i = 0; i < 240; i++)
      oval(rand() * 790 + 85, rand() * 400 + 117, 4, 2, '#859442', rand() * 6, 0.5);
  }
  if (mill) {
    for (let x = 85; x < 875; x += 66)
      for (let y = 117; y < 517; y += 67) {
        panel(x, y, 64, 65, rand() < 0.5 ? '#434047' : '#534845', '#796359');
        for (let u of [6, 57]) for (let v of [6, 58]) dot(x + u, y + v, 2, pen);
        for (let h = 14; h < 56; h += 8) line('#231e2655', 2, x + 15, y + h, x + 47, y + h);
      }
    for (let x of [220, 476, 726]) {
      box(x - 18, 117, 36, 400, '#1b1720');
      for (let y = 117; y < 520; y += 10) box(x - 15, y, 30, 4, '#8f5036');
      for (let u of [-21, 16]) {
        box(x + u, 117, 6, 400, '#c38438');
        for (let y = 117; y < 520; y += 18) line(pen, 5, x + u, y, x + u + 5, y + 7);
      }
    }
    for (let x of [153, 810])
      for (let y of [175, 456])
        local(x, y, 0, () => {
          for (let i = 0; i < 12; i++)
            local(0, 0, (i * tau) / 12, () => panel(-6, -47, 12, 14, '#70462f', '#c88b48'));
          oval(0, 0, 38, 38, '#56332b');
          oval(0, 0, 30, 30, '#ec672a');
          for (let i = -20; i <= 20; i += 10) line(pen, 5, i, -24, i, 24);
          glow(0, 0, 102, '#ff692599');
        });
    for (let x of [415, 555])
      for (let y of [135, 500]) {
        panel(x - 39, y - 14, 78, 28, '#332835', '#986646');
        for (let i = -28; i < 36; i += 9) box(x + i, y - 9, 5, 18, '#ff8737');
        glow(x, y, 58, '#ff712399');
      }
  }
  if (manor) {
    for (let y = 90; y < 550; y += 38)
      for (let x = 60; x < 920; x += 38) {
        let pale = ((x - 60) / 38 + (y - 90) / 38) % 2 === 0;
        box(x, y, 37, 37, pale ? '#756070' : '#342b40');
        line('#d2bcc32b', 1, x, y + 26, x + 11, y + 20, x + 14, y + 11, x + 36, y + 6);
      }
    for (let [x, y, w, h] of [
      [386, 116, 188, 403],
      [86, 284, 789, 66],
      [116, 135, 127, 88],
      [717, 410, 127, 88],
    ]) {
      box(x, y, w, h, '#3e142a');
      box(x + 3, y + 3, w - 6, h - 6, '#bc8644');
      box(x + 6, y + 6, w - 12, h - 12, '#752338');
      for (let i = 12; i < w - 7; i += 16)
        for (let j of [10, h - 10]) diamond(x + i, y + j, 3, '#d6a455');
    }
    local(480, 317, 0, () => {
      for (let r of [77, 73, 65, 61]) oval(0, 0, r, r, r % 4 === 1 ? '#be8a44' : '#572336');
      for (let i = 0; i < 8; i++)
        local(0, 0, (i * tau) / 8, () => {
          paint('#c79147', 0, -59, -10, -27, 0, -12, 10, -27);
          diamond(0, -32, 6, '#68213a');
        });
      oval(0, 0, 20, 20, '#372338');
      diamond(0, 0, 14, gold);
    });
    for (let x of [154, 790])
      for (let y of [139, 492]) {
        panel(x - 60, y - 17, 120, 34, '#46252b', '#e1ae59');
        for (let j = 0; j < 18; j++) {
          let h = 14 + rand() * 11,
            u = x - 54 + j * 6;
          box(u, y + 12 - h, 5, h, ['#8a3a36', '#3a6260', '#a97437'][j % 3]);
          box(u, y + 5, 5, 2, '#dbb668');
        }
      }
    for (let x of [340, 625])
      for (let y of [184, 454]) {
        oval(x, y, 18, 13, '#392431');
        for (let i = -1; i <= 1; i++) {
          box(x + i * 11 - 3, y - 9, 6, 17, '#ddc28b');
          dot(x + i * 11, y - 10, 4, '#ffe6a4');
        }
        glow(x, y, 88, '#ffb93d88');
      }
  }
  box(85, 117, 790, 400, '#0c0b1d30');
  g.restore();
  for (let [x, y, a, n] of [
    [64, 105, 0, 832],
    [64, 530, 0, 832],
    [74, 105, Math.PI / 2, 425],
    [886, 105, Math.PI / 2, 425],
  ])
    local(x, y, a, () => {
      for (let j = 0; j < n; j += 52) {
        let w = Math.min(52, n - j);
        panel(j, -10, w - 2, 20, pen, trim);
        box(j + 3, -6, w - 6, 11, trim);
        dot(j + 7, 0, 2, pen);
      }
    });
  for (let x of [108, 852])
    for (let y of [141, 493]) {
      glow(x, y, 125, light + '56');
      oval(x, y, 10, 10, trim);
      dot(x, y, 6, light);
      dot(x, y, 3, cream);
    }
  paper(true);
  let layer = document.createElement('canvas');
  layer.width = 960;
  layer.height = 580;
  layer.getContext('2d').drawImage(c, 0, 0);
  return (scenes[n] = layer);
}

const haunted = [];
function haunt(n) {
  if (haunted[n]) return haunted[n];
  g.drawImage(scenery(n), 0, 0);
  let seed = n * 30107,
    noise = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  g.save();
  g.beginPath();
  g.rect(85, 117, 790, 400);
  g.clip();
  for (let [x, y, a] of [
    [87, 118, 0],
    [873, 118, Math.PI / 2],
    [873, 516, Math.PI],
    [87, 516, -Math.PI / 2],
  ])
    local(x, y, a, () => {
      for (let k = 0; k < 8; k++)
        local(0, 0, k * 0.22, () => line('#d6dddc60', 0.75, 0, 0, 60 + noise() * 54, 0));
      for (let d = 22; d <= 78; d += 14)
        for (let j = 0; j < 7; j++)
          local(0, 0, j * 0.22, () =>
            line('#e4eae04b', 0.75, d, 0, d - 4, d * 0.1, d * 0.976, d * 0.218)
          );
    });
  for (let j = 0; j < 60; j++) {
    let x = 90 + noise() * 780,
      y = 120 + noise() * 385;
    for (let k = 0; k < 16; k++) dot(x + noise() * 37, y + noise() * 11, noise() * 3, '#0c081767');
  }
  for (let [x, y, a] of [
    [240, 119, 0.34],
    [876, 317, 1.1],
    [482, 513, 3.6],
    [83, 319, -1.13],
  ])
    local(x, y, a, () => {
      let r = 8 + noise() * 10;
      for (let i = 0; i < 92; i++) {
        let d = noise() ** 3 * 76;
        dot((noise() - 0.5) * (r + d * 0.5), d, noise() ** 3 * 5 + 0.6, '#610d16c9');
      }
      for (let i = 0; i < 6; i++) {
        let s = i % 2 ? 1 : -1;
        local(8 * s + Math.sin(i) * 4, 30 + i * 19, s * 0.19, () => {
          g.globalAlpha = 0.76 - i * 0.083;
          for (let k = 0; k < 4; k++) line('#690f15', 2, -4, 4 - k * 2, 4, 4 - k * 2);
          box(-3, -10, 7, 5, '#550b14');
        });
      }
    });
  for (let [x, y] of [
    [625, 187],
    [319, 403],
    [762, 461],
    [178, 210],
  ]) {
    for (let j = 0; j < 3; j++) {
      let u = x + 7 * j,
        v = y + j * 3,
        h = 25 + noise() * 23;
      poly('#170c0d', u, v, u - 6, v + 19, u - 19, v + h, u - 10, v + 18);
      line('#ceb69366', 0.7, u - 9, v + 17, u - 18, v + h);
    }
  }
  if (n === 5 || n === 1) {
    local(480, 317, 0, () => {
      let r = n === 5 ? 74 : 69;
      for (let d of [r, r + 3, r + 12]) {
        g.beginPath();
        g.arc(0, 0, d, 0, tau);
        g.strokeStyle = '#d0a6708a';
        g.lineWidth = 1;
        g.stroke();
      }
      for (let i = 0; i < 32; i++)
        local(0, 0, (i * tau) / 32, () => {
          line('#c9a46d88', 1, 0, r + 5, 0, r + 10);
          if (!(i % 4)) diamond(0, r + 7, 4, '#bc8c5a');
        });
    });
  }
  g.restore();
  let frame = g.getImageData(0, 0, 960, 580),
    px = frame.data;
  for (let y = 0; y < 580; y++)
    for (let x = 0; x < 960; x++) {
      let i = (x + y * 960) * 4,
        r = px[i],
        v = px[i + 1],
        b = px[i + 2],
        l = r * 0.28 + v * 0.55 + b * 0.17;
      let edge = Math.min(x - 84, 876 - x, y - 116, 517 - y);
      let falloff = 0.55 + 0.45 * Math.min(1, Math.max(0, edge) / 65);
      if (edge < 0) falloff = edge < -24 ? 0.34 : 0.68;
      let mottle =
        Math.sin(x * 0.038 + y * 0.054) +
        Math.sin(x * 0.021 - y * 0.013) +
        Math.sin(y * 0.078 - x * 0.01);
      let k = falloff * (0.89 + 0.048 * mottle),
        grain = (noise() - 0.5) * 10;
      let deep = Math.max(0, 1 - l / 125),
        s = n === 4 ? 0.79 : 0.64;
      px[i] = Math.max(0, ((r - l) * s + l - 17) * k + grain + 4);
      px[i + 1] = Math.max(0, ((v - l) * s + l - 14) * k + grain + 7 + deep * 2);
      px[i + 2] = Math.max(0, ((b - l) * s + l - 12) * k + grain + 10 + deep * 6);
    }
  g.putImageData(frame, 0, 0);
  g.save();
  g.globalCompositeOperation = 'screen';
  for (let x of [108, 852])
    for (let y of [141, 493]) {
      glow(x, y, 142, lamps[n] + '60');
      glow(x, y, 43, lamps[n] + '99');
      dot(x, y, 5, '#fff5cc');
    }
  if (n === 5) for (let x of [340, 625]) for (let y of [184, 454]) glow(x, y, 108, '#ff923362');
  if (n === 4) for (let x of [153, 810]) for (let y of [175, 456]) glow(x, y, 110, '#ff58004e');
  g.restore();
  let layer = document.createElement('canvas');
  layer.width = 960;
  layer.height = 580;
  layer.getContext('2d').drawImage(c, 0, 0);
  return (haunted[n] = layer);
}

function layout() {
  scale = 1 + (night - 1) * 0.15;
  prepTime = boardingSeconds(night);
  let raw = baseGates.map((q) => [q.x, q.y, q.door]);
  if (night >= 2) raw.push([74, 197], [886, 437]);
  if (night >= 3) raw.push([74, 437], [886, 197]);
  if (night >= 4) raw.push([355, 105], [605, 530]);
  if (night >= 5) raw.push([605, 105], [355, 530]);
  gates = raw.map(([x, y, door]) => ({
    x: x * scale,
    y: y * scale,
    door,
    a: y === 530 ? Math.PI : x === 74 ? -Math.PI / 2 : x === 886 ? Math.PI / 2 : 0,
  }));
  walls = [];
  function wall(x, y, w, h) {
    walls.push({ l: x * scale, t: y * scale, r: (x + w) * scale, b: (y + h) * scale });
  }
  if (night >= 2) {
    wall(287, 117, 16, 141);
    wall(287, 358, 16, 159);
  }
  if (night >= 3) {
    wall(657, 117, 16, 160);
    wall(657, 377, 16, 140);
  }
  if (night >= 4) {
    wall(303, 235, 106, 16);
    wall(551, 383, 106, 16);
    wall(85, 255, 97, 16);
    wall(778, 365, 97, 16);
  }
  if (night >= 5) {
    wall(415, 117, 16, 71);
    wall(529, 446, 16, 71);
    wall(85, 365, 98, 16);
    wall(777, 255, 98, 16);
    wall(370, 383, 62, 16);
    wall(528, 235, 62, 16);
  }
  // Visibility graph for the corners of each partition.
  nodes = [];
  for (let w of walls)
    for (let x of [w.l - 15, w.r + 15])
      for (let y of [w.t - 15, w.b + 15]) {
        let v = { x, y };
        if (x > 96 * scale && x < 864 * scale && y > 127 * scale && y < 507 * scale && clear(v, v, 12))
          nodes.push(v);
      }
  paths = nodes.map((a) =>
    nodes.map((b) => (clear(a, b, 12) ? Math.hypot(a.x - b.x, a.y - b.y) : Infinity))
  );
  for (let k = 0; k < nodes.length; k++)
    for (let row of paths)
      for (let j = 0; j < nodes.length; j++) row[j] = Math.min(row[j], row[k] + paths[k][j]);
}
function clear(a, b, pad = 0) {
  let dx = b.x - a.x,
    dy = b.y - a.y;
  for (let w of walls) {
    let l = w.l - pad,
      r = w.r + pad,
      t = w.t - pad,
      h = w.b + pad;
    if ((a.x < l && b.x < l) || (a.x > r && b.x > r) || (a.y < t && b.y < t) || (a.y > h && b.y > h))
      continue;
    let x1 = dx ? (l - a.x) / dx : -Infinity,
      x2 = dx ? (r - a.x) / dx : Infinity;
    let y1 = dy ? (t - a.y) / dy : -Infinity,
      y2 = dy ? (h - a.y) / dy : Infinity;
    if (
      Math.max(0, Math.min(x1, x2), Math.min(y1, y2)) <= Math.min(1, Math.max(x1, x2), Math.max(y1, y2))
    )
      return false;
  }
  return true;
}
function routeCosts() {
  let last = nodes.map((v) => (clear(v, p, 12) ? dist(v, p) : Infinity));
  return paths.map((row) => row.reduce((best, d, j) => Math.min(best, d + last[j]), Infinity));
}
function chase(o, costs) {
  if (clear(o, p, 12)) return p;
  let best = Infinity,
    goal = o;
  nodes.forEach((v, i) => {
    let d = dist(o, v),
      cost = d + costs[i];
    if (d > 0.01 && cost < best && clear(o, v, 12)) {
      goal = v;
      best = cost;
    }
  });
  return goal;
}
function partitions() {
  for (let w of walls) {
    let x = w.l,
      y = w.t,
      a = w.r - x,
      b = w.b - y;
    box(x - 3, y + 3, a + 6, b + 5, '#160f1c77');
    panel(
      x,
      y,
      a,
      b,
      ['', '#442c26', '#233c41', '#263929', '#462a20', '#422532'][night],
      ['', '#956638', '#669c97', '#78875b', '#b8723b', '#b08856'][night]
    );
    let vert = b > a;
    for (let i = 5; i < Math.max(a, b) - 2; i += 32) {
      let u = x + (vert ? 4 : i),
        v = y + (vert ? i : 4);
      line('#2a1922', 2, u, v, u + (vert ? a - 6 : 0), v + (vert ? 0 : b - 6));
      dot(u + 3, v + 3, 1.7, '#ebb674');
    }
  }
}

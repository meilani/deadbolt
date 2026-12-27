// Classic scripts share this state. Load order is declared in index.html.
const c = document.querySelector('canvas'),
  g = c.getContext('2d'),
  tau = Math.PI * 2,
  rand = Math.random,
  cream = '#f1e7cf',
  gold = '#e1b879',
  red = '#ff6551',
  mint = '#99d2bb',
  ink = '#090a0f';

const baseGates = [
  [240, 105],
  [480, 105, 1],
  [720, 105],
  [886, 317],
  [720, 530],
  [480, 530, 1],
  [240, 530],
  [74, 317],
].map(([x, y, door]) => ({ x, y, door, a: y === 317 ? Math.PI / 2 : 0 }));

const difficulties = {
  Easy:   { prep: 4,  boards: 6, rate: 0.85, speed: 0.9, wardenHp: 44 },
  Normal: { prep: 0,  boards: 5, rate: 1,    speed: 1,   wardenHp: 54 },
  Hard:   { prep: -4, boards: 4, rate: 1.15, speed: 1.1, wardenHp: 64 },
};
let preferredMode = 'Normal', runMode = 'Normal';
function boardingSeconds(number, mode = runMode) {
  return 16 + 4 * (number - 1) + difficulties[mode].prep;
}
function boardSupply(entrances) {
  // Keep at least one route open for the horde.
  return Math.min(entrances - 1, difficulties[runMode].boards + levels[3]);
}
const nights = [
  { rate: 1, speed: 1 },
  { rate: 1.16, speed: 1.08 },
  { rate: 1.34, speed: 1.16 },
  { rate: 1.55, speed: 1.24 },
  { rate: 1.8, speed: 1.32 },
];
const estates = ['THE CABIN', 'THE CLINIC', 'CONSERVATORY', 'THE FOUNDRY', 'THE MANOR'];
let scale,
  prepTime,
  limit,
  walls,
  nodes,
  paths,
  cash,
  levels,
  earned,
  hover = -1,
  gates;

let night, nightStartKills, waveCount;
let p,
  z,
  bullets,
  bile,
  fx,
  phase,
  time,
  kits,
  kills,
  spawn,
  near,
  paused,
  mouse = { x: 700, y: 320 },
  keys = {},
  held = false;
const loadout = [
  { name: 'PISTOL', cap: 10, delay: 0.18, reload: 1.15 },
  { name: 'BASEBALL BAT', cap: 0, delay: 0.64 },
  { name: 'SHOTGUN', cap: 4, delay: 0.72, reload: 2.05 },
];

let boss = null,
  slamFx = 0;

const slamRadius = 150;

const boardStrength = 6,
  hitInterval = 1.45;

const boardTime = 0.85,
  plankTime = boardTime / 2;

const active = () => phase === 'prep' || phase === 'fight' || inCutscene(),
  dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
  angle = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);

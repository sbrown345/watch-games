const WEST = -68, SOUTH = -24, WIDTH = 33, HEIGHT = 43, TILE = 4;
const HILL_COL = 3, HILL_ROW = 3, HILL_WIDTH = 25, HILL_HEIGHT = 39, STEP = 0.25, SEA = -0.27;
const FIND_RADIUS = 6, FOLLOW = 5.5, NEAR = 0.65, NEAR_SPRITE = 1.4, CULL = 0.61, PAN_SIDE = 160;
const FIRST_ROW = 12, LAST_ROW = -1, ROWS_A_TICK = 2, COLUMNS = 15, TICKS = 7, TICK_MS = 50, IDLE_ROW = -2;
const SAND = 0xc2a47e, STONE = 0xb58e68, DARK_STONE = 0x8a6858;

const SHEET = [780, 700];
const PALE = "#e8edf6", DIM = "#8f9db8", DARK = "#0b1622", GOLD = "#ffd36b", FOUND = "#7fe3a1", CAMERA = "#8fd0ff", CARD = "#13212f";
const TICK_COLOURS = ["#6e5bd6", "#4b7fe0", "#35a6c9", "#3fbf8e", "#9cc653", "#ecc04b", "#f08a4b"];

const css = (rgb) => `#${rgb.toString(16).padStart(6, "0")}`;
const eachChannel = (rgb, change) => [16, 8, 0].reduce((all, shift, i) => all | Math.trunc(change((rgb >> shift) & 255, i)) << shift, 0);
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
const wrap = (n, size) => ((n % size) + size) % size;

function text(ctx, px, words, x, y, colour = PALE, align = "left", size = 12) {
  ctx.font = `${size * px}px sans-serif`;
  ctx.textAlign = align;
  ctx.lineJoin = "round";
  ctx.lineWidth = 3 * px;
  ctx.strokeStyle = DARK;
  ctx.strokeText(words, x, y);
  ctx.fillStyle = colour;
  ctx.fillText(words, x, y);
}

function number(ctx, px, n, x, y) {
  ctx.font = `bold ${11 * px}px sans-serif`;
  ctx.textAlign = "center";
  ctx.fillStyle = DARK;
  ctx.fillText(n, x, y + 4 * px);
}

function background(ctx) {
  ctx.fillStyle = DARK;
  ctx.fillRect(0, 0, ...SHEET);
}

function line(ctx, colour, width, points) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
}

function dot(ctx, x, y, r, colour) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.fillStyle = colour;
  ctx.fill();
}

// ---- The island ----

const readIsland = (view, module) => {
  const { TILES, HILLS, SUN_SHADE } = module("IslandData");
  return { TILES, HILLS, SUN_SHADE, land: view.mLand };
};

const cell = ({ TILES }, col, row) => (col < 0 || row < 0 || col >= WIDTH || row >= HEIGHT ? 0 : TILES[row * WIDTH + col]);

function hillShape({ HILLS }, col, row) {
  const x = col - HILL_COL, z = row - HILL_ROW;
  return x < 0 || x >= HILL_WIDTH || z < 0 || z >= HILL_HEIGHT ? 0 : HILLS[z * HILL_WIDTH + x];
}

const cornersOf = (shape) => [0, 6, 12, 18].map((shift) => ((shape >> shift) & 63) * STEP);
const colOf = (x) => Math.floor((x - WEST) / TILE), rowOf = (z) => Math.floor((z - SOUTH) / TILE);
const atCauseway = (x, z) => x >= 18.65 && x <= 23.35 && z >= 70 && z <= 96;

function elevation(island, x, z) {
  if (atCauseway(x, z)) return 0.15;
  const col = colOf(x), row = rowOf(z), packed = cell(island, col, row), shape = hillShape(island, col, row);
  if (!packed) return SEA;
  if (!shape) return (packed >> 2) * STEP;
  const u = (x - WEST) / TILE - col, v = (z - SOUTH) / TILE - row, [a, b, c, d] = cornersOf(shape);
  return u >= v ? a + (b - a) * u + (c - b) * v : a + (c - d) * u + (d - a) * v;
}

function groundColour({ land, SUN_SHADE }, col, row, packed) {
  const material = packed & 3, shade = material === 2 ? 0xc5b598 : material === 3 ? (row % 2 ? 0xb99a73 : SAND) : land[(col + row * 3) % 4];
  const shadow = SUN_SHADE[row * WIDTH + col];
  return eachChannel(shade, (value, i) => value - shadow * [6, 5, 2][i]);
}

// ---- What stands on it, from sceneryShadows() and landmarks() ----

const box = (...args) => ["box", ...args], wall = (...args) => ["wall", ...args], sprite = (...args) => ["sprite", ...args], paving = (...args) => ["paving", ...args];
const upright = (...args) => ["upright", ...args], tree = (...args) => ["tree", ...args];
const times = (n, make) => Array.from({ length: n }, (_, i) => make(i)).flat();
const strip = (x, y, w, colour) => times(9, (i) => (i < 8 ? [paving(x, y, 70 + i * 2, w, 2, colour)] : [paving(x, y, 86, w, 1, colour)]));

const SCENERY = [
  {
    name: "Pools", from: -Infinity, to: 34,
    shadows: [upright(-13.8, 0.03, 28, 0.38, 1.7, 1.7), upright(-11.4, null, 29.3, 1.65, 0.17, 0.19), tree(-8.4, 31, 3.55, 0.85)],
    things: [
      box(-15.5, 0.03, 28, 3.4, 0.38, 2.5, STONE, 0xd3bc94, DARK_STONE), box(-15.2, 0.4, 28.2, 2.8, 0.04, 2.1, 0x3e8b91, 0x68a9a4, 0x397784),
      sprite("mNausicaa", -11.4, null, 29.3, 1.8), sprite("mOlive", -8.4, null, 31, 4),
    ],
  },
  {
    name: "River mouth", from: -Infinity, to: 19,
    shadows: [tree(-12, 11, 3.85, 0.97), tree(-10.1, 9.7, 3.6, 0.86)],
    things: [
      sprite("mOlive", -12, null, 11, 4.2), sprite("mOlive", -10.1, null, 9.7, 3.9), sprite("mRock", -14.7, null, 7.4, 1), sprite("mRock", -18.3, null, 4, 0.67),
      sprite("mReeds", -19.5, 0, 5.1, 1.15), sprite("mReeds", -18.8, 0, 3, 0.9), sprite("mRock", -13.9, null, 1.8, 0.69),
    ],
  },
  {
    name: "Grove", from: 21, to: 75,
    shadows: [tree(4, 57, 4.1, 0.38), tree(-5, 56, 4.4, 0.43), tree(-7, 54, 4.5, 0.42), tree(2, 54, 4.2, 0.42), upright(-0.9, null, 53, 1.9, 0.54, 0.62)],
    things: [
      sprite("mPoplar", 4, null, 57, 4.4), sprite("mPoplar", -5, null, 56, 4.7), sprite("mPoplar", -7, null, 54, 4.8), sprite("mPoplar", 2, null, 54, 4.5),
      sprite("mWell", -0.9, null, 53, 2.2), sprite("mRock", -4, null, 51, 0.7),
    ],
  },
  {
    name: "Causeway", from: 53, to: 98, shadows: [],
    ground: [
      ...strip(17.94, -0.25, 0.63, 0x6a9a94), ...strip(23.47, -0.25, 0.65, 0x6a9a94), ...strip(18.57, 0.18, 4.9, 0xc5aa88),
      ...times(8, (row) => {
        const z = 70.45 + row * 2.04;
        return [...(row % 2 ? [] : [paving(18.84, 0.19, z, 4.28, 1.5, 0xcab08c)]), paving(18.84, 0.2, z, 4.28, 0.055, 0xa99276), paving(row % 2 ? 21.6 : 20.36, 0.2, z, 0.044, 1.98, 0xbaa182)];
      }),
      ...strip(18.57, 0.31, 0.28, 0xe2cda5), ...strip(23.18, 0.31, 0.29, 0xe2cda5),
    ],
    things: [],
  },
  {
    name: "Paving", from: 79, to: 108, shadows: [],
    ground: times(4, (row) => times(6, (col) => [
      paving(16.04 + col * 2, col === 2 || col === 3 ? 0.27 : 0.02, 88.04 + row * 2, 1.92, 1.92, (row + col * 2) % 3 === 0 ? 0xb6a18a : (row + col) % 2 === 0 ? 0xc1ad93 : 0xc9b79e),
    ])),
    things: [],
  },
  {
    name: "Market", from: 64, to: 108,
    shadows: [upright(26.35, 0, 93.4, 4.6, 2.15, 2.18)],
    things: [
      ...times(2, (i) => {
        const x = 13.9 + i * 3.55, z = 92 + i * 2, y = 2.6 + i * 0.72;
        return [box(x, 0, z, 2.45, y, 2.2, 0xc8a884, 0xd9ba93, 0xa78167), box(x - 0.1, y, z - 0.1, 2.65, 0.28, 2.4, 0xa8644d, 0xbe8060, 0x834e46)];
      }),
      box(24.05, 0.02, 91.7, 4.9, 0.33, 3.95, 0xb89e80, 0xd4b995, 0x927560), box(24.7, 0.35, 93.25, 3.6, 3.15, 2.2, 0xb49372, 0xd7b896, 0x977361),
      ...times(3, (col) => [box(24.58 + col * 1.78, 0.35, 92.07, 0.3, 3.15, 0.36, 0xe1cbaa, 0xefd8b3, 0xb19780)]),
      box(24.18, 3.5, 91.88, 4.6, 0.32, 3.73, 0xcfac83, 0xe0bb8c, 0x9e7d65), box(24.12, 3.82, 91.82, 4.72, 0.22, 3.79, 0x9e594a, 0xba745a, 0x7e493d),
      ["roof"],
    ],
  },
  {
    name: "Harbours", from: 53, to: 98,
    shadows: [
      upright(15.45, 0, 87, 3.1, 3.85, 3.85), upright(26.55, 0, 87, 3.1, 3.85, 3.85), upright(21.6, 0.18, 79.8, 1.58, 0.16, 0.2),
      upright(16.75, 0.1, 75.2, 1.06, 1.41, 1.27), upright(26.15, SEA, 83.2, 1.75, 0.55, 0.4), upright(13, SEA, 78, 1.7, 0.56, 0.39),
    ],
    things: [
      ...[11.6, 22.7].map((x) => box(x, 0, 87, 7.7, 3.1, 0.8, STONE, 0xd5b58a, DARK_STONE)), box(19.29, 2.75, 86.95, 3.42, 0.35, 1.18, 0x765545, 0xaa8562, 0x665244),
      ...[18.95, 22.62].map((x) => box(x, 0, 86.55, 0.44, 2.75, 1.64, 0xc7aa84, 0xdfc097, 0x967760)), wall(19.18, 3.09, 86.93, 3.65, 0.11, 0xd4b48f),
      ...times(3, (i) => [11.6, 23.08].map((x) => wall(x, (i + 1) * 0.67, 86.98, 7.32, 0.045, 0x9f8065))),
      ...times(10, (j) => (j === 4 || j === 5 ? [] : [wall(11.6 + j * 1.98, 3.09, 87, 0.79, 0.45, 0xd1ab7a)])), ...[11.6, 22.7].map((x) => wall(x, 2.3, 86.98, 7.7, 0.09, 0xc6a379)),
      sprite("mBoat", 26.15, -0.28, 83.2, 2.75), sprite("mBoat", 13, -0.28, 78, 2.65), sprite("mRigging", 23.9, 0.02, 77.5, 1.45), sprite("mShip", 16.7, 0.1, 75.2, 2.25), sprite("mAthena", 21.6, 0.18, 79.8, 1.75),
    ],
  },
  {
    name: "Palace", from: 87, to: Infinity,
    shadows: [upright(21, 5.5, 118, 4.1, 6.6, 6.6), upright(18.25, 5.5, 115.4, 1.35, 0.3, 0.34), upright(23.7, 5.5, 115.5, 1.35, 0.3, 0.34)],
    things: [
      box(14.4, 5.5, 118, 13.2, 3.9, 4.2, 0xa07857, 0xcca77c, 0x785947), wall(19.3, 5.5, 117.96, 3.4, 2.88, 0xe2b066), wall(20.94, 5.5, 117.94, 0.13, 2.88, 0x84583d),
      ...[19.64, 22.06].map((x) => wall(x, 6.92, 117.93, 0.28, 0.27, 0xf0d29b)), ...times(4, (i) => [box(14.9 + i * 3.85, 5.5, 117.1, 0.8, 4.35, 0.68, 0xdbc097, 0xe4cba5, 0xb69a78)]),
      box(14, 9.4, 116.95, 14, 0.56, 1, 0x315f8c, 0x7a9cae, 0x294b70), wall(14, 9.57, 116.92, 14, 0.06, 0xbbc7c0), wall(14, 9.31, 116.92, 14, 0.085, 0xd5ae72),
      sprite("mGoldDog", 18.25, 5.5, 115.4, 1.76), sprite("mSilverDog", 23.7, 5.5, 115.5, 1.76), wall(14, 9.86, 116.92, 14, 0.14, 0xe4cba5),
    ],
  },
];

const drawnFrom = ({ from, to }, playerZ) => Math.trunc(playerZ) >= from && Math.trunc(playerZ) < to;

// ---- Two ways to look at it: the watch's camera, and one far above the island ----

const watchEye = ({ x, y, z, sin, cos }, size) => {
  const half = size / 2, horizon = size * 0.37, focus = size * 0.82;
  return {
    x, y, z, near: NEAR,
    turn(px, py, pz) {
      const dx = px - x, dz = pz - z;
      return [dx * cos - dz * sin, py - y, dx * sin + dz * cos];
    },
    put: ([side, up, depth]) => [half + side * focus / depth, horizon - up * focus / depth],
    tall: (span, depth) => (depth < NEAR_SPRITE ? 0 : span * focus / depth),
    haze(colour, depth) {
      const amount = Math.min(62, Math.trunc((depth - 23) * 1.85));
      return depth <= 23 ? colour : eachChannel(colour, (value, i) => (value * (100 - amount) + [158, 181, 174][i] * amount) / 100);
    },
  };
};

const birdsEye = ({ x, z, yaw, pitch, lift, scale, left, top }) => {
  const sin = Math.sin(yaw), cos = Math.cos(yaw), far = 1e5;
  return {
    x: x - sin * far, y: far, z: z - cos * far, near: -Infinity,
    turn: (px, py, pz) => [(px - x) * cos - (pz - z) * sin, py, (px - x) * sin + (pz - z) * cos],
    put: ([side, up, depth]) => [left + side * scale, top - (depth * Math.sin(pitch) + up * lift * Math.cos(pitch)) * scale],
    tall: (span) => span * lift * Math.cos(pitch) * scale,
    haze: (colour) => colour,
  };
};

const at = (eye, x, y, z) => eye.put(eye.turn(x, y, z));

function clipped(points, near) {
  const kept = [];
  points.forEach((to, i) => {
    const from = points.at(i - 1);
    if (from[2] >= near !== to[2] >= near) {
      const t = (near - from[2]) / (to[2] - from[2]);
      kept.push(from.map((value, axis) => (axis === 2 ? near : value + t * (to[axis] - value))));
    }
    if (to[2] >= near) kept.push(to);
  });
  return kept;
}

function face(ctx, eye, colour, corners, needsAll = false) {
  let points = corners.map((corner) => eye.turn(...corner));
  if (points.some(([, , depth]) => depth < eye.near)) {
    if (needsAll) return false;
    points = clipped(points, eye.near);
  }
  if (points.length < 3) return false;
  ctx.beginPath();
  for (const point of points) ctx.lineTo(...eye.put(point));
  ctx.closePath();
  ctx.fillStyle = ctx.strokeStyle = css(colour);
  ctx.fill();
  ctx.stroke();
  return true;
}

// tile(): the top, then the two sides that face the camera. Returns how many polygons it took.
function drawTile(ctx, eye, island, col, row, shade) {
  const packed = cell(island, col, row), shape = hillShape(island, col, row), flat = (packed >> 2) * STEP;
  const [h0, h1, h2, h3] = shape ? cornersOf(shape) : [flat, flat, flat, flat];
  const x = WEST + col * TILE, z = SOUTH + row * TILE, right = x + TILE, back = z + TILE, [, , depth] = eye.turn(x + 2, 0, z + 2);
  const paint = (colour, corners) => face(ctx, eye, eye.haze(shade(colour), depth), corners);
  const lower = (c, r, corner) => {
    const other = hillShape(island, c, r), next = cell(island, c, r);
    return other ? cornersOf(other)[corner] : next ? (next >> 2) * STEP : SEA;
  };
  const a = [x, h0, z], b = [right, h1, z], c = [right, h2, back], d = [x, h3, back];
  let polygons = 0;
  if (eye.y > Math.min(h0, h1, h2, h3)) {
    const colour = groundColour(island, col, row, packed);
    for (const corners of h0 + h2 === h1 + h3 ? [[a, b, c, d]] : [[a, b, c], [a, c, d]]) polygons += paint(colour, corners);
  }
  const side = (colour, [p, lowP], [q, lowQ]) => {
    if (p[1] > lowP || q[1] > lowQ) polygons += paint(colour, [p, q, [q[0], lowQ, q[2]], [p[0], lowP, p[2]]]);
  };
  if (eye.z < z) side(0x9a8b73, [a, lower(col, row - 1, 3)], [b, lower(col, row - 1, 2)]);
  else if (eye.z > back) side(0x9a8b73, [d, lower(col, row + 1, 0)], [c, lower(col, row + 1, 1)]);
  if (eye.x < x) side(0x897d68, [a, lower(col - 1, row, 1)], [d, lower(col - 1, row, 2)]);
  else if (eye.x > right) side(0x897d68, [b, lower(col + 1, row, 0)], [c, lower(col + 1, row, 3)]);
  return polygons;
}

const slab = (x0, z0, x1, z1, low, high) => [[x0, low, z0], [x1, low, z1], [x1, high, z1], [x0, high, z0]];
const flat = (x, y, z, w, d) => [[x, y, z], [x + w, y, z], [x + w, y, z + d], [x, y, z + d]];

function drawWall(ctx, eye, x, y, z, w, h, colour) {
  face(ctx, eye, eye.haze(colour, eye.turn(x + w / 2, y, z)[2]), slab(x, z, x + w, z, y, y + h), true);
}

function drawThing(ctx, eye, island, sprites, [kind, ...args]) {
  if (kind === "paving") {
    const [x, y, z, w, d, colour] = args;
    face(ctx, eye, colour, flat(x, y, z, w, d));
  } else if (kind === "wall") drawWall(ctx, eye, ...args);
  else if (kind === "box") {
    const [x, y, z, w, h, d, front, top, side] = args, roof = y + h, depth = eye.turn(x + w / 2, y, z + d / 2)[2], edge = eye.x < x + w / 2 ? x : x + w;
    drawWall(ctx, eye, x, y, eye.z < z + d / 2 ? z : z + d, w, h, front);
    face(ctx, eye, eye.haze(side, depth), slab(edge, z, edge, z + d, y, roof), true);
    if (eye.y > roof) face(ctx, eye, eye.haze(top, depth), flat(x, roof, z, w, d), true);
  } else if (kind === "sprite") {
    const [name, x, y, z, span] = args;
    drawSprite(ctx, eye, sprites[name], x, y ?? elevation(island, x, z), z, span);
  } else {
    const ridge = 26.48, front = 91.82, back = 95.61, west = eye.x < ridge, eave = west ? 24.12 : 28.84, gable = eye.z < (front + back) / 2 ? front : back;
    face(ctx, eye, west ? 0x945744 : 0xb16a52, [[eave, 4.04, front], [eave, 4.04, back], [ridge, 4.82, back], [ridge, 4.82, front]]);
    face(ctx, eye, 0xbc785f, [[24.12, 4.04, gable], [28.84, 4.04, gable], [ridge, 4.82, gable]]);
  }
}

function drawSprite(ctx, eye, image, x, y, z, span) {
  const spot = eye.turn(x, y, z), high = eye.tall(span, spot[2]);
  if (!high) return;
  const wide = high * image.width / image.height, [left, foot] = eye.put(spot);
  ctx.drawImage(image, left - wide / 2, foot - high * 0.97, wide, high);
}

const SPRITES = ["mOlive", "mPoplar", "mBoat", "mSilverDog", "mGoldDog", "mShip", "mRigging", "mAthena", "mRock", "mReeds", "mWell", "mNausicaa"];
const readSprites = (view) => Object.fromEntries(SPRITES.map((name) => [name, view[name]]));

// shadowVertex(): where the low sun drops a point of an object.
function inShade(island, [x, y, z]) {
  let reach = Math.max(0, y - elevation(island, x, z));
  reach = Math.max(0, y - elevation(island, x + reach * 2.4, z + reach * 0.92));
  const sx = x + reach * 2.4, sz = z + reach * 0.92;
  return [sx, elevation(island, sx, sz) + 0.012, sz];
}

function shadowColour(island, x, z) {
  const packed = cell(island, colOf(x), rowOf(z));
  return atCauseway(x, z) ? 0x947e66 : !packed ? 0x266a79 : packed % 4 === 1 ? 0x596b45 : 0x95836a;
}

function drawShadow(ctx, eye, island, [kind, ...args]) {
  const cast = (x, z, corners) => face(ctx, eye, shadowColour(island, x, z), corners.map((corner) => inShade(island, corner)), true);
  if (kind === "tree") {
    const [x, z, height, crown] = args, floor = elevation(island, x, z), low = floor + height * 0.53, high = floor + height * 0.93;
    return drawShadow(ctx, eye, island, upright(x, floor, z, height * 0.82, 0.095, 0.105)) +
      cast(x + height * 0.6, z + height * 0.31, [[x - crown * 0.43, low, z + crown * 0.79], [x + crown * 0.43, low, z - crown * 0.79], [x + crown * 0.28, high, z - crown * 0.54], [x - crown * 0.28, high, z + crown * 0.54]]);
  }
  const [x, base, z, height, foot, crown] = args, floor = base ?? elevation(island, x, z), [dx, dz] = foot < 1 ? [0.467, -0.884] : [1, 0];
  return +cast(x + height * 0.38, z + height * 0.21, [[x - foot * dx, floor, z - foot * dz], [x + foot * dx, floor, z + foot * dz], [x + crown * dx, floor + height, z + crown * dz], [x - crown * dx, floor + height, z - crown * dz]]);
}

// ---- The camera of a picture ----

const heldCamera = ({ mHeldX, mHeldY, mHeldZ, mHeldSin, mHeldCos }) => ({ x: mHeldX, y: mHeldY, z: mHeldZ, sin: mHeldSin, cos: mHeldCos });
const buildCamera = ({ mCamX, mCamY, mCamZ, mSin, mCos }) => ({ x: mCamX, y: mCamY, z: mCamZ, sin: mSin, cos: mCos });
const standsAt = ({ x, z, sin, cos }) => [x + sin * FOLLOW, z + cos * FOLLOW];

// renderSlice(): 14 rows of 15 squares, the farthest first, and tile()'s own test for the ones in view.
function squares(island, { x, z, sin, cos }) {
  const all = [], radius = 2 * (Math.abs(sin) + Math.abs(cos)), alongZ = Math.abs(cos) >= Math.abs(sin);
  for (let ahead = FIRST_ROW; ahead >= LAST_ROW; ahead--) {
    for (let offset = COLUMNS - 1; offset >= 0; offset--) {
      const across = offset % 2 ? -(offset + 1) / 2 : offset / 2, forward = (alongZ ? cos : sin) < 0 ? -ahead : ahead;
      const col = colOf(x) + (alongZ ? across : forward), row = rowOf(z) + (alongZ ? forward : across);
      const dx = WEST + col * TILE + 2 - x, dz = SOUTH + row * TILE + 2 - z, depth = dx * sin + dz * cos, side = dx * cos - dz * sin;
      const seen = depth + radius >= NEAR && Math.abs(side) - radius <= (depth + radius) * CULL;
      all.push({ col, row, ahead, tick: Math.floor((FIRST_ROW - ahead) / ROWS_A_TICK), land: cell(island, col, row) !== 0, seen });
    }
  }
  return all;
}

// ---- Island ----

const LOOK = { x: -2, z: 58, yaw: 0, pitch: 0.95, lift: 1.7, scale: 5.15, left: 279, top: 368 };
const LIST = 560;

const countFound = (found) => [0, 1, 2, 3, 4, 5].filter((s) => (found >> s) & 1).length;

function drawIsland(ctx, { view, module }, px) {
  background(ctx);
  const island = readIsland(view, module), sprites = readSprites(view), eye = birdsEye(LOOK), held = heldCamera(view), [, heldZ] = standsAt(held);
  const { mPlayerX: x, mPlayerZ: z, mHeading: heading, mFound: found, mReady: ready } = view, { ROUTE_X, ROUTE_Z, STOPS, LABELS, TALES } = module("IslandData");
  const sunlit = (col, row) => {
    const shape = hillShape(island, col, row), [h0, h1, h2, h3] = cornersOf(shape);
    return shape ? 1 + (h1 + h2 - h0 - h3 + (h2 + h3 - h0 - h1) * 0.4) * 0.05 + h0 * 0.012 : 1;
  };
  const drawn = new Set(ready ? squares(island, held).filter((s) => s.land && s.seen).map(({ col, row }) => row * WIDTH + col) : []);
  const spot = (sx, sz) => at(eye, sx, elevation(island, sx, sz), sz);

  ctx.fillStyle = "#17404f";
  ctx.fillRect(0, 0, LIST - 20, SHEET[1]);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, LIST - 20, SHEET[1]);
  ctx.clip();
  ctx.lineWidth = 0.4;
  const bright = (light) => (colour) => eachChannel(colour, (value) => Math.min(255, value * 1.1 * light)), dull = (light) => (colour) => eachChannel(colour, (value, i) => value * 0.5 * light + [8, 22, 30][i]);
  let land = 0;
  for (let row = HEIGHT - 1; row >= 0; row--) for (let col = 0; col < WIDTH; col++) {
    if (!cell(island, col, row)) continue;
    land++;
    drawTile(ctx, eye, island, col, row, (drawn.has(row * WIDTH + col) ? bright : dull)(sunlit(col, row)));
  }
  const groups = SCENERY.map((group) => ({ ...group, on: ready && drawnFrom(group, heldZ) }));
  for (const { on, ground = [] } of groups) {
    ctx.globalAlpha = on ? 1 : 0.4;
    for (const thing of ground) drawThing(ctx, eye, island, sprites, thing);
  }
  for (const { on, shadows } of groups) if (on) for (const shadow of shadows) drawShadow(ctx, eye, island, shadow);
  for (const { on, things } of groups.toReversed()) {
    ctx.globalAlpha = on ? 1 : 0.4;
    for (const thing of things) drawThing(ctx, eye, island, sprites, thing);
  }
  ctx.globalAlpha = 1;
  ROUTE_X.forEach((rx, i) => dot(ctx, ...spot(rx, ROUTE_Z[i]), 1.3, "#ffffffa0"));
  STOPS.forEach((stop, s) => {
    const cx = ROUTE_X[stop], cz = ROUTE_Z[stop], colour = (found >> s) & 1 ? FOUND : GOLD;
    line(ctx, colour, 1.6 * px, times(25, (i) => [spot(cx + FIND_RADIUS * Math.cos(i * Math.PI / 12), cz + FIND_RADIUS * Math.sin(i * Math.PI / 12))]));
  });
  if (ready) drawCamera(ctx, px, eye, island, held);
  if (view.mWalking) {
    const to = spot(view.mDestinationX, view.mDestinationZ);
    line(ctx, PALE, 1.5 * px, [spot(x, z), to]);
    dot(ctx, ...to, 3 * px, PALE);
  }
  const hero = view.mHero[wrap(Math.floor((heading - LOOK.yaw) / (Math.PI / 4) + 0.5), 8)], [hx, hy] = spot(x, z), high = 34;
  dot(ctx, hx, hy, 5, "#ffffff70");
  ctx.drawImage(hero, hx - high * hero.width / hero.height / 2, hy - high * 0.97, high * hero.width / hero.height, high);
  STOPS.forEach((stop, s) => {
    const [cx, cy] = spot(ROUTE_X[stop] + FIND_RADIUS, ROUTE_Z[stop]);
    text(ctx, px, `${s + 1} ${LABELS[s]}`, cx + 6 * px, cy + 4 * px, (found >> s) & 1 ? FOUND : GOLD, "left", 13);
  });
  ctx.restore();

  text(ctx, px, `${countFound(found)} of ${STOPS.length} places found`, LIST, 32, PALE, "left", 17);
  STOPS.forEach((stop, s) => {
    const y = 64 + s * 62, have = (found >> s) & 1, away = Math.hypot(ROUTE_X[stop] - x, ROUTE_Z[stop] - z);
    text(ctx, px, `${s + 1} ${LABELS[s]}`, LIST, y, have ? FOUND : GOLD, "left", 13);
    if (have) [0, 1].forEach((i) => text(ctx, px, TALES[s * 2 + i], LIST, y + 17 + i * 15, DIM));
    else text(ctx, px, `${Math.round(away)} m away, found at ${FIND_RADIUS} m`, LIST, y + 17, DIM);
  });
  const notes = 464;
  text(ctx, px, "What the watch draws", LIST, notes, PALE, "left", 15);
  if (!ready) return text(ctx, px, "Nothing yet", LIST, notes + 22, DIM);
  text(ctx, px, `${drawn.size} of ${land} squares: the bright ones`, LIST, notes + 22, DIM);
  text(ctx, px, "Scenery, by how far north you are:", LIST, notes + 46, DIM);
  const shown = groups.filter(({ things }) => things.length);
  shown.sort((a, b) => a.to - b.to).forEach(({ name, on }, i) => {
    const row = notes + 66 + i * 18;
    dot(ctx, LIST + 5, row - 4, 4 * px, on ? PALE : "#3a4a5c");
    text(ctx, px, name, LIST + 16, row, on ? PALE : DIM);
  });
  dot(ctx, LIST + 5, notes + 192, 4 * px, CAMERA);
  text(ctx, px, "The camera, and what it can see", LIST + 16, notes + 196, DIM);
}

function drawCamera(ctx, px, eye, island, held) {
  const { x, y, z, sin, cos } = held, top = at(eye, x, y, z), reach = FIRST_ROW * TILE, half = reach * 0.5 / 0.82;
  const corner = (side) => [x + sin * reach + cos * side, z + cos * reach - sin * side];
  const edges = [-half, half].map((side) => at(eye, corner(side)[0], 0, corner(side)[1]));
  ctx.beginPath();
  for (const point of [top, ...edges]) ctx.lineTo(...point);
  ctx.closePath();
  ctx.fillStyle = `${CAMERA}1c`;
  ctx.fill();
  line(ctx, CAMERA, 1.3 * px, [edges[0], top, edges[1]]);
  line(ctx, CAMERA, px, [top, at(eye, x, elevation(island, x, z), z)]);
  dot(ctx, ...top, 4.5 * px, CAMERA);
}

// ---- Picture ----

const BUFFER = 233, CELL = 182, GAP = 12, PLAN = 600;
const scratch = document.createElement("canvas");

function drawHero(ctx, view, island, held) {
  const { mPlayerX: x, mPlayerZ: z, mHeading: heading } = view, eye = watchEye(held, BUFFER), y = elevation(island, x, z), [, , depth] = eye.turn(x, y, z);
  if (depth < 0.7) return;
  const nose = [[-0.065, 0, 0.12], [0.065, 0, -0.12], [0.135, 1.06, -0.255], [0.078, 1.62, -0.147], [-0.078, 1.62, 0.147], [-0.135, 1.06, 0.255]];
  face(ctx, eye, shadowColour(island, x + 0.64, z + 0.34), nose.map(([dx, dy, dz]) => inShade(island, [x + dx, y + dy, z + dz])), true);
  const image = view.mHero[wrap(Math.floor((heading - Math.atan2(held.sin, held.cos)) / 0.785398 + 0.5), 8)], [left, foot] = at(eye, x, y, z);
  const high = Math.min(BUFFER * 0.22, BUFFER * 0.82 * 1.9 / depth), wide = high * image.width / image.height;
  ctx.drawImage(image, left - wide / 2, foot - high * 0.97, wide, high);
}

function buildSteps(view, island, camera, onStep) {
  scratch.width = scratch.height = BUFFER;
  const ctx = scratch.getContext("2d"), eye = watchEye(camera, BUFFER), sprites = readSprites(view), [, playerZ] = standsAt(camera), groups = SCENERY.filter((group) => drawnFrom(group, playerZ));
  const seen = squares(island, camera).filter((s) => s.land && s.seen), same = (colour) => colour;
  const ground = (list) => list.reduce((sum, { col, row }) => sum + drawTile(ctx, eye, island, col, row, same), 0);
  ctx.lineWidth = 0.5;
  ctx.drawImage(view.mSky, 0, 0, BUFFER, BUFFER);
  for (const [x, z, span] of [[-34, 64, 9.5], [19, 118, 7.5], [-3, 83, 10]]) drawSprite(ctx, eye, view.mRidge, x, -0.2, z, span);
  onStep("Sky and hills", "4 flat pictures");
  const far = ground(seen.filter(({ ahead }) => ahead > 4));
  onStep("Far ground", plural(far, "polygon"));
  const near = ground(seen.filter(({ ahead }) => ahead <= 4));
  onStep("Near ground", plural(near, "polygon"));
  for (const { ground: paved = [] } of groups) for (const thing of paved) drawThing(ctx, eye, island, sprites, thing);
  const cast = groups.flatMap(({ shadows }) => shadows).reduce((sum, shadow) => sum + drawShadow(ctx, eye, island, shadow), 0);
  onStep("Sun shadows", plural(cast, "shadow"));
  for (const { things } of groups) for (const thing of things) drawThing(ctx, eye, island, sprites, thing);
  onStep("Places and trees", groups.map(({ name }) => name).filter((name) => name !== "Causeway" && name !== "Paving").join(", ").toLowerCase() || "none here");
  drawHero(ctx, view, island, camera);
  onStep("The hero", "every frame");
}

function drawRound(ctx, px, image, x, y, colour = "#ffffff50") {
  const r = CELL / 2;
  ctx.save();
  ctx.beginPath();
  ctx.arc(x + r, y + r, r, 0, 2 * Math.PI);
  ctx.clip();
  ctx.drawImage(image, x, y, CELL, CELL);
  ctx.restore();
  ctx.beginPath();
  ctx.arc(x + r, y + r, r, 0, 2 * Math.PI);
  ctx.strokeStyle = colour;
  ctx.lineWidth = 1.5 * px;
  ctx.stroke();
}

function drawPlan(ctx, px, island, camera, x, y) {
  const side = 11.4, all = squares(island, camera), alongZ = Math.abs(camera.cos) >= Math.abs(camera.sin), flip = alongZ ? camera.cos >= 0 : camera.sin < 0;
  text(ctx, px, "The ground, from above", x, y - 12, PALE, "left", 14);
  all.forEach(({ ahead, tick, land, seen }, i) => {
    const offset = COLUMNS - 1 - i % COLUMNS, across = offset % 2 ? -(offset + 1) / 2 : offset / 2, left = x + ((flip ? across : -across) + 7) * side, top = y + (FIRST_ROW - ahead) * side;
    ctx.fillStyle = !land ? "#17404f" : seen ? TICK_COLOURS[tick] : "#33414f";
    ctx.fillRect(left, top, side - 1, side - 1);
  });
  const { x: cx, z: cz, sin, cos } = camera, ahead = (dx, dz) => (alongZ ? dz * Math.sign(cos) : dx * Math.sign(sin)), right = (dx, dz) => (alongZ ? dx * Math.sign(cos) : -dz * Math.sign(sin));
  const place = (wx, wz) => {
    const ox = WEST + colOf(cx) * TILE + 2, oz = SOUTH + rowOf(cz) * TILE + 2;
    return [x + (7.5 + right(wx - ox, wz - oz) / TILE) * side, y + (FIRST_ROW + 0.5 - ahead(wx - ox, wz - oz) / TILE) * side];
  };
  const from = place(cx, cz), reach = 46, half = reach * 0.5 / 0.82;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, COLUMNS * side, 14 * side);
  ctx.clip();
  line(ctx, "#ffffffd0", 1.3 * px, [-half, half].flatMap((s, i) => {
    const edge = place(cx + sin * reach + cos * s, cz + cos * reach - sin * s);
    return i ? [from, edge] : [edge, from];
  }));
  ctx.restore();
  dot(ctx, ...from, 4 * px, "#fff");
  const foot = y + 14 * side + 20;
  TICK_COLOURS.forEach((colour, i) => {
    ctx.fillStyle = colour;
    ctx.fillRect(x + i * 24, foot - 10, 22, 14);
    number(ctx, px, i + 1, x + i * 24 + 11, foot - 3);
  });
  text(ctx, px, `${TICKS} turns, ${TICK_MS} ms apart,`, x, foot + 24, DIM);
  text(ctx, px, "two rows in each, far rows first", x, foot + 40, DIM);
  ctx.fillStyle = "#33414f";
  ctx.fillRect(x, foot + 52, 11, 11);
  text(ctx, px, "out of view, skipped", x + 17, foot + 62, DIM);
}

function drawPicture(ctx, { view, module }, px) {
  background(ctx);
  const island = readIsland(view, module), building = view.mRenderRow > IDLE_ROW && view.mPanSector < 0, camera = building ? buildCamera(view) : heldCamera(view);
  text(ctx, px, "One picture, built from back to front", 14, 28, PALE, "left", 17);
  let step = 0;
  buildSteps(view, island, camera, (name, says) => {
    const x = 14 + (step % 3) * (CELL + GAP), y = 46 + Math.floor(step / 3) * (CELL + 48);
    drawRound(ctx, px, scratch, x, y);
    text(ctx, px, `${++step} ${name}`, x + CELL / 2, y + CELL + 16, PALE, "center", 13);
    text(ctx, px, says, x + CELL / 2, y + CELL + 32, DIM, "center");
  });
  drawPlan(ctx, px, island, camera, PLAN, 64);

  const { mBuffers: buffers, mFront: front, mRebuilds: rebuilds, mPlayerX, mPlayerZ, mHeading } = view, y = 512, [hx, hz] = standsAt(heldCamera(view));
  ctx.fillStyle = CARD;
  ctx.fillRect(0, y - 8, SHEET[0], SHEET[1] - y + 8);
  if (view.mReady) drawRound(ctx, px, buffers[front], 14, y, GOLD);
  drawRound(ctx, px, buffers[1 - front], 14 + CELL + GAP, y);
  const words = 2 * (CELL + GAP) + 26, moved = Math.hypot(mPlayerX - hx, mPlayerZ - hz), turned = Math.abs(mHeading - Math.atan2(camera.sin, camera.cos)) > 0.01;
  const say = (i, line, colour = PALE, size = 12) => text(ctx, px, line, words, y + 22 + i * 19, colour, "left", size);
  say(0, "The watch keeps two pictures", PALE, 15);
  say(1, "Left: the one on screen, without the hero.", GOLD);
  say(2, building ? "Right: the next one, being drawn now." : "Right: the spare. The next one is drawn on it,", DIM);
  if (!building) say(3, "out of sight, and then the two swap.", DIM);
  say(5, `Picture ${rebuilds + building}`);
  say(6, building ? "The hero waits until it is ready." : moved > 1 || turned ? `The hero has moved ${moved.toFixed(1)} m since. Only the hero` : "Until you press START again, only the hero");
  if (!building) say(7, "is drawn again, over the same picture.");
}

// ---- Panorama ----

const PLANET = { x: 290, y: 272, r: 172 }, STRIP = { x: 14, y: 508, scale: 752 / (4 * PAN_SIDE) };
const SLICE = 2, ACROSS = 4 * PAN_SIDE;
const turnOf = (column) => (column - PAN_SIDE / 2) / PAN_SIDE * Math.PI / 2;

function drawPlanet(ctx, panels, done) {
  const { x, y, r } = PLANET, wide = 2 * Math.PI * r / ACROSS * SLICE + 0.6;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turnOf(SLICE / 2));
  for (let column = 0; column < done * PAN_SIDE; column += SLICE) {
    ctx.drawImage(panels[Math.floor(column / PAN_SIDE)], column % PAN_SIDE, 0, SLICE, PAN_SIDE, -wide / 2, -r, wide, r);
    ctx.rotate(turnOf(SLICE) - turnOf(0));
  }
  ctx.restore();
}

function drawPanorama(ctx, { view, module }, px) {
  background(ctx);
  text(ctx, px, "All the way round", 14, 28, PALE, "left", 17);
  const { mPanels: panels, mPanSector: sector, mPanReady: ready, mPanYaw: yaw, mPanX: panX } = view, { x, y, r } = PLANET, building = sector >= 0;
  if (!panels) {
    text(ctx, px, "Press UP on the watch to draw a panorama.", SHEET[0] / 2, 320, GOLD, "center", 17);
    text(ctx, px, "It draws the island four times, a quarter turn each, and joins them up.", SHEET[0] / 2, 348, DIM, "center", 13);
    return;
  }
  const done = building ? sector : 4, rim = (turn, out) => [x + out * Math.sin(turn), y - out * Math.cos(turn)];
  dot(ctx, x, y, r, CARD);
  drawPlanet(ctx, panels, done);
  const hero = view.mHero[0], high = 56;
  dot(ctx, x, y, 24, "#7a6a50");
  ctx.drawImage(hero, x - high * hero.width / hero.height / 2, y - high * 0.8, high * hero.width / hero.height, high);

  const left = 610;
  if (ready) {
    const from = turnOf(panX), to = turnOf(panX + PAN_SIDE);
    ctx.beginPath();
    ctx.arc(x, y, r + 2, to - Math.PI / 2, from + 1.5 * Math.PI);
    ctx.arc(x, y, 26, from + 1.5 * Math.PI, to - Math.PI / 2, true);
    ctx.fillStyle = "#0b162290";
    ctx.fill();
    line(ctx, GOLD, 2 * px, [rim(from, 26), rim(from, r + 6)]);
    line(ctx, GOLD, 2 * px, [rim(to, 26), rim(to, r + 6)]);
  }
  if (ready || building) {
    const { STOPS, ROUTE_X, ROUTE_Z, LABELS } = module("IslandData"), { mCamX, mCamZ, mPlayerX, mPlayerZ, mFound: found } = view;
    text(ctx, px, "Which way to go", left, 60, PALE, "left", 15);
    const badges = [];
    STOPS.forEach((stop, s) => {
      const wx = ROUTE_X[stop], wz = ROUTE_Z[stop], turn = Math.atan2(wx - mCamX, wz - mCamZ) - yaw, colour = (found >> s) & 1 ? FOUND : GOLD;
      let out = r + 16;
      while (badges.some(([ox, oy]) => Math.hypot(ox - rim(turn, out)[0], oy - rim(turn, out)[1]) < 21)) out += 3;
      const [bx, by] = rim(turn, out);
      badges.push([bx, by]);
      dot(ctx, bx, by, 9 * px, colour);
      number(ctx, px, s + 1, bx, by);
      dot(ctx, left + 8, 84 + s * 24, 8 * px, colour);
      number(ctx, px, s + 1, left + 8, 84 + s * 24);
      text(ctx, px, `${LABELS[s]}, ${Math.round(Math.hypot(wx - mPlayerX, wz - mPlayerZ))} m`, left + 24, 88 + s * 24, PALE);
    });
    text(ctx, px, "Green: found", left, 240, DIM);
  }
  text(ctx, px, "The ground at your feet is the", left, 300, DIM);
  text(ctx, px, "middle, and the sky is the rim.", left, 316, DIM);
  if (ready) {
    text(ctx, px, "The bright quarter is on the", left, 344, GOLD);
    text(ctx, px, "watch now. Drag to turn it.", left, 360, GOLD);
  } else if (!building) text(ctx, px, "This is the last one you drew.", left, 344, DIM);

  const { x: sx, y: sy, scale } = STRIP, side = PAN_SIDE * scale;
  text(ctx, px, building ? `Drawing picture ${sector + 1} of 4` : "The same four pictures, unrolled. Each covers a quarter turn", sx, sy - 10, PALE, "left", 13);
  panels.forEach((panel, i) => {
    if (i < done) ctx.drawImage(panel, sx + i * side, sy, side, side);
    ctx.strokeStyle = "#ffffff40";
    ctx.lineWidth = px;
    ctx.strokeRect(sx + i * side, sy, side, side);
  });
  if (!ready) return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(sx - 2, sy - 3, 4 * side + 4, side);
  ctx.clip();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2.5 * px;
  const start = wrap(panX, ACROSS) * scale;
  for (const wrapped of [start, start - 4 * side]) ctx.strokeRect(sx + wrapped, sy, side, side);
  ctx.restore();
}

export default [
  { name: "Island", size: () => SHEET, draw: drawIsland },
  { name: "Picture", size: () => SHEET, draw: drawPicture },
  { name: "Panorama", size: () => SHEET, draw: drawPanorama },
];

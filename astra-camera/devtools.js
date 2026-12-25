// The scene is seen from the front left, with every length in the court's own units. UNIT is a unit's size in the tab.
const UNIT = 30, WIDTH = 1000, HEIGHT = 720, ORIGIN = [385, 545];
const TURN = 50 * Math.PI / 180, TILT = 24 * Math.PI / 180;
const ACROSS = [Math.cos(TURN) * UNIT, Math.sin(TURN) * Math.sin(TILT) * UNIT];
const AWAY = [Math.sin(TURN) * UNIT, -Math.cos(TURN) * Math.sin(TILT) * UNIT];
const UP = -Math.cos(TILT) * UNIT;

// From Cathedral.sheet, gate and ground: every picture was taken from here, through a lens of 480 pixels.
const EYE_H = 4.1, EYE_D = 11.5, LENS = 480, MIDDLE = 384, HORIZON = 310.95652;
const WATCH_LENS = 410, ROSE_H = 2.35;
const FIRST_EDGE = 64, BAND_MARGIN = 2, FIRST_BAND = 12, BANDS = 26;
const FLAT = 12, SCOUT = 38, HERO_SIZE = 2.1;
const CAMERA_X = [-3.2, 3.2], CAMERA_H = [2.95, 5.75], CAMERA_D = [9.95, 13.05], WALK = [3.15, 4.25];

const HERO = "The explorer";
// `badge` is where a layer's number goes, as [x, height].
const LAYERS = [
  { name: "Sky and far shore", badge: [-10, 10], depth: 13.4, art: [[0, -32, 8]] },
  { name: "Floor, in 26 strips", badge: [-3, 0], depth: -6 },
  { name: "Far posts", badge: [2, 1.9], depth: 5.1, art: [[4, 338, 366]] },
  { name: "Rear towers", badge: [2.3, 6.3], depth: 1.62, art: [[5, 278, 244]] },
  { name: "Side gates", badge: [7.5, 3.8], depth: 0, art: [[2, 0, 340], [3, 464, 340]] },
  { name: "Rose window", badge: [0, 5.7], depth: 0, art: [[6, 255, 161]] },
  { name: "Candles", badge: [0.1, 0.7], depth: 0, art: [[7, 275, 427]] },
  { name: "Front towers", badge: [-1.9, 6], depth: -1.62, art: [[8, 267, 242]] },
  { name: "Near posts", badge: [-1.3, 1.5], depth: -5.1, art: [[9, 274, 540]] },
];

const at = (x, y, h = 0) => [ORIGIN[0] + x * ACROSS[0] + y * AWAY[0], ORIGIN[1] + x * ACROSS[1] + y * AWAY[1] + h * UP];

function path(ctx, points, close) {
  ctx.beginPath();
  for (const p of points) ctx.lineTo(...at(...p));
  if (close) ctx.closePath();
}

function card(ctx, picture, x, y, h, wide, tall, clip = [0, 0, picture.width, picture.height]) {
  const [left, top] = at(x, y, h), sx = wide / picture.width, sy = tall / picture.height;
  ctx.save();
  ctx.transform(ACROSS[0] * sx, ACROSS[1] * sx, 0, -UP * sy, left, top);
  ctx.drawImage(picture, ...clip, ...clip);
  ctx.restore();
}

function sheet(ctx, picture, depth, u, v) {
  const unit = (EYE_D + depth) / LENS, back = depth > 10;
  const clip = back ? [205, 170, 424, 213] : undefined;
  card(ctx, picture, (u - MIDDLE) * unit, depth, EYE_H - (v - HORIZON) * unit, picture.width * unit, picture.height * unit, clip);
}

function floor(ctx, art) {
  const far = (edge) => EYE_H * LENS / edge;
  for (let i = 0, edge = FIRST_EDGE; i < BANDS; i++) {
    const strip = art[i === 0 ? 1 : FIRST_BAND + i], tall = strip.height - 2 * BAND_MARGIN, next = edge + tall;
    const unit = (far(edge) + far(next)) / 2 / LENS, [left, top] = at(-strip.width / 2 * unit, far(edge) - EYE_D);
    const deep = (far(next) - far(edge)) / tall;
    ctx.save();
    ctx.transform(ACROSS[0] * unit, ACROSS[1] * unit, AWAY[0] * deep, AWAY[1] * deep, left, top);
    ctx.drawImage(strip, 0, BAND_MARGIN, strip.width, tall, 0, 0, strip.width, tall);
    ctx.restore();
    edge = next;
  }
}

function seen(ctx, wide, { x, h, d, ox, oy }) {
  const edge = (u, away) => [x + (u - ox) * away / WATCH_LENS, away - d];
  const near = WATCH_LENS * h / (wide - oy), far = d + LAYERS[0].depth;
  path(ctx, [edge(0, near), edge(0, far), edge(wide, far), edge(wide, near)], true);
  ctx.fillStyle = "#ffcf7526";
  ctx.strokeStyle = "#ffcf75b0";
  ctx.fill();
  ctx.stroke();
}

function ring(ctx, radius, from = 0, to = 2 * Math.PI) {
  const points = [];
  for (let i = 0; i <= 48; i++) {
    const a = from + (to - from) * i / 48, r = Array.isArray(radius) ? radius[0] + (radius[1] - radius[0]) * i / 48 : radius;
    points.push([r * Math.sin(a), -r * Math.cos(a)]);
  }
  path(ctx, points);
  ctx.stroke();
}

function route(ctx, { angle, target, radius, goal, walking }) {
  ctx.strokeStyle = "#7ee08a60";
  for (const r of WALK) ring(ctx, r);
  if (!walking) return;
  ctx.strokeStyle = "#7ee08a";
  ctx.lineWidth = 4;
  ring(ctx, [radius, goal], angle, target);
  ctx.lineWidth = 1.5;
}

function explorer(ctx, art, { px, py, x, h, d, bearing, walking, last }) {
  const yaw = Math.atan2(x - px, d + py), low = (h - 0.84) * 2.24 > d + py;
  const pose = (Math.trunc(32.5 + (bearing - yaw) * 1.2732395) & 7) + (low ? 8 : 0), step = walking ? Math.trunc(last / 102) % 4 : 0;
  card(ctx, art[SCOUT + pose * 4 + step], px - HERO_SIZE / 2, py, HERO_SIZE * 0.9, HERO_SIZE, HERO_SIZE);
}

function camera(ctx, { x, h, d }) {
  ctx.strokeStyle = "#ffcf7550";
  for (const y of CAMERA_D) path(ctx, [[CAMERA_X[0], -y, CAMERA_H[0]], [CAMERA_X[1], -y, CAMERA_H[0]], [CAMERA_X[1], -y, CAMERA_H[1]], [CAMERA_X[0], -y, CAMERA_H[1]]], true), ctx.stroke();
  for (const cx of CAMERA_X) for (const ch of CAMERA_H) path(ctx, CAMERA_D.map((y) => [cx, -y, ch])), ctx.stroke();
  ctx.setLineDash([6, 5]);
  ctx.strokeStyle = "#ffcf75";
  path(ctx, [[x, -d, h], [0, 0, ROSE_H]]);
  ctx.stroke();
  ctx.setLineDash([2, 4]);
  path(ctx, [[x, -d, h], [x, -d, 0]]);
  ctx.stroke();
  ctx.setLineDash([]);
  const [cx, cy] = at(x, -d, h);
  ctx.fillStyle = "#ffcf75";
  ctx.fillRect(cx - 15, cy - 9, 22, 18);
  ctx.beginPath();
  ctx.moveTo(cx + 5, cy);
  ctx.lineTo(cx + 16, cy - 9);
  ctx.lineTo(cx + 16, cy + 6);
  ctx.fill();
}

function number(ctx, n, x, y, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(x, y, 9, 0, 2 * Math.PI);
  ctx.fill();
  ctx.fillStyle = "#101428";
  ctx.font = "600 13px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(n, x, y + 4);
}

function key(ctx, order) {
  ctx.textAlign = "left";
  ctx.font = "600 18px sans-serif";
  ctx.fillStyle = "#fff";
  ctx.fillText("Drawn from back to front", 12, 26);
  order.forEach(({ name }, i) => {
    const y = 50 + i * 23, colour = name === HERO ? "#7ee08a" : "#a8c7fa";
    number(ctx, i + 1, 21, y, colour);
    ctx.textAlign = "left";
    ctx.font = "16px sans-serif";
    ctx.fillStyle = name === HERO ? colour : "#d5def2";
    ctx.fillText(name, 38, y + 6);
  });
  ctx.fillStyle = "#ffcf75";
  ctx.fillText("The camera stays in the gold box and keeps the rose window in the middle.", 12, HEIGHT - 14);
}

export default [{
  name: "Stage",
  size: ({ view }) => (view.ready ? [WIDTH, HEIGHT] : null),
  draw(ctx, { view }) {
    const { art, py } = view, order = [...LAYERS];
    order.splice(py > 1.62 ? 3 : py > 0 ? 4 : py > -1.62 ? 7 : 8, 0, { name: HERO });
    ctx.imageSmoothingEnabled = true;
    ctx.lineWidth = 1.5;
    for (const { name, depth, art: pictures } of order) {
      if (name === HERO) explorer(ctx, art, view);
      else if (pictures) for (const [i, u, v] of pictures) sheet(ctx, art[i], depth, u, v);
      else {
        floor(ctx, art);
        seen(ctx, art[FLAT].width, view);
        route(ctx, view);
      }
    }
    camera(ctx, view);
    order.forEach(({ badge, depth }, i) => {
      if (badge) number(ctx, i + 1, ...at(badge[0], depth, badge[1]), "#a8c7fa");
    });
    key(ctx, order);
  },
}];

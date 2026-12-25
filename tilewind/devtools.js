// The level's shape is from art/world.py, in metres with north up. The app holds only finished pictures of it.
const EXTENT = 60, YAWS = 36;
const CAMERA_BACK = 3.6, VIEW = 240, FOCAL = 165;
const WALK_STEP = 0.4, FLY_STEP = 1.15;
const LANE_WIDTH = 1.3;
const RIVER = [[6, 28], [5.4, 21], [1.5, 13.8], [-6, 10.6], [-16, 9], [-28, 3], [-40, -3], [-56, -8]];
const STREAM = [[12, 52], [10, 45], [7.2, 39], [6, 31]];
const POOL = [6, 26.5, 4.2];
const PEAK = [-20.5, 36.5];
const NODES = [[0, -16], [21, -3], [-6, 2.5], [-6, 18.5], [-19.5, 32.5], [-2.5, 41], [16, 37]];
const WALKS = [[0, 1, 80, 30], [0, 2, -30, 0], [1, 2, -50, -100], [2, 3, 0, 0], [3, 4, -30, -50], [4, 5, 50, 90], [5, 6, 90, 110]];
const CAVE_WALKS = [4, 5];
const FLIGHTS = [
  [6, 0, 200, -50, [[12.5, 27.5], [5.5, 21.5], [0.5, 14], [-8, 11], [-19, 8.2], [-32, 1.5], [-44.2, -7], [-47.6, -14], [-48.5, -21], [-41, -33], [-24, -39], [-6, -40], [9, -34], [10, -25]]],
  [0, 6, 40, -70, [[5, -11.5], [13, -8], [23, -4], [31, 6], [32, 19], [31.2, 29], [28.4, 33.8], [22.6, 35.2]]],
  [1, 5, -10, 0, [[19.6, 4], [16, 11], [9.5, 17], [6.2, 23], [4.5, 28], [0.5, 33], [-2.3, 37]]],
];

const [EDGE_FIRST, EDGE_COUNT] = [4, 5];
const [STAR_EDGE, STAR_AT, STAR_LANE] = [0, 1, 4];
const LANE_UNITS = 100;
const NOWHERE = -1;
const TILE = 12, ROWS = 20;
const SCREEN = 466, PIXEL = 2;

const toward = (degrees) => [Math.sin(degrees * Math.PI / 180), Math.cos(degrees * Math.PI / 180)];
const mix = (a, b, u) => a + (b - a) * u;
const smoothstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function hermite([a, b, leave, arrive]) {
  const p = NODES[a], q = NODES[b], reach = Math.hypot(q[0] - p[0], q[1] - p[1]) * 1.05, m = toward(leave), n = toward(arrive);
  return Array.from({ length: 200 }, (_, i) => {
    const t = i / 199, t2 = t * t, t3 = t2 * t;
    return [0, 1].map((k) => (2 * t3 - 3 * t2 + 1) * p[k] + (t3 - 2 * t2 + t) * m[k] * reach + (3 * t2 - 2 * t3) * q[k] + (t3 - t2) * n[k] * reach);
  });
}

function catmull(points) {
  const first = points[0], last = points.at(-1), line = [];
  const p = [first.map((v, k) => 2 * v - points[1][k]), ...points, last.map((v, k) => 2 * v - points.at(-2)[k])];
  for (let i = 1; i < p.length - 2; i++) for (let j = 0; j < 20; j++) {
    const t = j / 20, [a, b, c, d] = p.slice(i - 1, i + 3);
    line.push([0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t ** 2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)));
  }
  return [...line, last];
}

function flight([a, b, leave, arrive, via]) {
  const [ax, ay] = NODES[a], [bx, by] = NODES[b], [lx, ly] = toward(leave), [rx, ry] = toward(arrive);
  return catmull([[ax, ay], [ax + lx * 2.2, ay + ly * 2.2], ...via, [bx - rx * 3, by - ry * 3], [bx, by]]);
}

function measured(line) {
  const along = [0];
  for (let i = 1; i < line.length; i++) along.push(along[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  return { line, along };
}

// Flights start and land slowly, so their pictures are closer together there.
function flownParts({ along }) {
  const length = along.at(-1), at = [0];
  while (at.at(-1) < length) at.push(at.at(-1) + 0.32 + (FLY_STEP - 0.32) * smoothstep(0, 9, Math.min(at.at(-1), length - at.at(-1))));
  return at.map((s) => s / at.at(-1));
}

const WALK_LINES = WALKS.map((w) => measured(hermite(w)));
const FLIGHT_LINES = FLIGHTS.map((f) => measured(flight(f))).map((l) => ({ ...l, first: placeAt(l, 0).heading, last: placeAt(l, 1).heading }));
const FLIGHT_PARTS = FLIGHT_LINES.map(flownParts);
const RIVER_LINE = catmull(RIVER), STREAM_LINE = catmull(STREAM);
const COAST = Array.from({ length: 181 }, (_, i) => {
  const a = i * Math.PI / 90, y = Math.sin(a) * 47, r = 47 + 2.6 * Math.sin(3 * a + 1) + 1.7 * Math.sin(7 * a) + 0.8 * Math.sin(13 * a + 2) + 6.5 * smoothstep(8, 28, y);
  return [r * Math.cos(a), r * Math.sin(a) / 0.96];
});
const CLIFF = Array.from({ length: 121 }, (_, i) => [i - EXTENT, 30.5 + 1.2 * Math.sin((i - EXTENT) * 0.33 + 0.6) + 0.6 * Math.sin((i - EXTENT) * 0.9)]);

function placeAt({ line, along }, part) {
  const s = part * along.at(-1);
  let i = along.findIndex((v) => v >= s);
  if (i < 1) i = i < 0 ? along.length - 1 : 1;
  const u = (s - along[i - 1]) / (along[i] - along[i - 1]), [a, b] = [line[i - 1], line[i]];
  return { x: mix(a[0], b[0], u), y: mix(a[1], b[1], u), heading: Math.atan2(b[0] - a[0], b[1] - a[1]) * 180 / Math.PI };
}

const turnFrom = (from, to) => ((to - from) % 360 + 540) % 360 - 180;

function placeOnEdge(edges, e, k) {
  const steps = edges[e][EDGE_COUNT] + 1, walks = 2 * WALKS.length;
  if (e >= walks) {
    const parts = FLIGHT_PARTS[e - walks], line = FLIGHT_LINES[e - walks], [, , leave, arrive] = FLIGHTS[e - walks], t = (k + 1) / steps, i = Math.round(t * (parts.length - 1));
    const at = placeAt(line, parts[i]), before = placeAt(line, parts[Math.max(0, i - 1)]), after = placeAt(line, parts[Math.min(parts.length - 1, i + 1)]);
    const heading = Math.atan2(after.x - before.x, after.y - before.y) * 180 / Math.PI;
    return { ...at, heading: heading + (1 - smoothstep(0, 0.06, t)) * turnFrom(line.first, leave) + smoothstep(0.94, 1, t) * turnFrom(line.last, arrive) };
  }
  const back = e % 2 === 1, at = placeAt(WALK_LINES[e >> 1], back ? 1 - (k + 1) / steps : (k + 1) / steps);
  return { ...at, heading: at.heading + (back ? 180 : 0) };
}

function placeOf(edges, picture) {
  const node = Math.floor(picture / YAWS);
  if (node < NODES.length) return { x: NODES[node][0], y: NODES[node][1], heading: picture % YAWS * 360 / YAWS };
  const e = edges.findIndex((edge) => picture >= edge[EDGE_FIRST] && picture < edge[EDGE_FIRST] + edge[EDGE_COUNT]);
  return placeOnEdge(edges, e, picture - edges[e][EDGE_FIRST]);
}

function between(a, b, u) {
  return { x: mix(a.x, b.x, u), y: mix(a.y, b.y, u), heading: a.heading + turnFrom(a.heading, b.heading) * u };
}

function sideways({ x, y, heading }, metres) {
  const [dx, dy] = toward(heading);
  return [x + dy * metres, y - dx * metres];
}

function trace(ctx, points) {
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, -y);
}

function dot(ctx, x, y, r, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(x, -y, r, 0, 2 * Math.PI);
  ctx.fill();
}

function drawLand(ctx) {
  ctx.fillStyle = "#0d2436";
  ctx.fillRect(-EXTENT, -EXTENT, 2 * EXTENT, 2 * EXTENT);
  ctx.save();
  trace(ctx, COAST);
  ctx.fillStyle = "#24402b";
  ctx.fill();
  ctx.clip();
  trace(ctx, [...CLIFF, [EXTENT, 80], [-EXTENT, 80]]);
  ctx.fillStyle = "#35543a";
  ctx.fill();
  dot(ctx, ...PEAK, 11, "#4a5650");
  dot(ctx, ...PEAK, 6, "#5c6863");
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.strokeStyle = "#25597c";
  ctx.lineWidth = 6;
  trace(ctx, RIVER_LINE);
  ctx.stroke();
  ctx.lineWidth = 2.4;
  trace(ctx, STREAM_LINE);
  ctx.stroke();
  dot(ctx, ...POOL, "#25597c");
  ctx.restore();
}

const WALK_COLOUR = "#e0bd7d", CAVE_COLOUR = "#c79bf0", FLIGHT_COLOUR = "#7fc8f5", STAR_COLOUR = "#ffe45c", PIP_COLOUR = "#ff7a59";

function drawPictures(ctx, edges) {
  for (let e = 0; e < edges.length; e += e < 2 * WALKS.length ? 2 : 1) {
    const flies = e >= 2 * WALKS.length, colour = flies ? FLIGHT_COLOUR : CAVE_WALKS.includes(e >> 1) ? CAVE_COLOUR : WALK_COLOUR;
    for (let k = 0; k < edges[e][EDGE_COUNT]; k++) {
      const { x, y } = placeOnEdge(edges, e, k);
      dot(ctx, x, y, flies ? 0.17 : 0.16, colour);
    }
  }
  for (const [x, y] of NODES) for (let yaw = 0; yaw < YAWS; yaw++) {
    const [dx, dy] = toward(yaw * 360 / YAWS);
    dot(ctx, x + dx * 1.6, y + dy * 1.6, 0.13, "#fff");
  }
}

function drawStars(ctx, edges, stars, taken) {
  stars.forEach((star, i) => {
    const [x, y] = sideways(placeOnEdge(edges, star[STAR_EDGE], star[STAR_AT]), star[STAR_LANE] / LANE_UNITS * LANE_WIDTH);
    if (!taken[i]) dot(ctx, x, y, 0.62, STAR_COLOUR);
  });
}

function drawCamera(ctx, { x, y, heading }, lane, px) {
  const [dx, dy] = toward(heading), cx = x - dx * CAMERA_BACK, cy = y - dy * CAMERA_BACK;
  const far = 16, half = far * (SCREEN / 2 / PIXEL) / FOCAL;
  trace(ctx, [[cx, cy], [cx + dx * far - dy * half, cy + dy * far + dx * half], [cx + dx * far + dy * half, cy + dy * far - dx * half]]);
  ctx.closePath();
  ctx.fillStyle = "#ffffff40";
  ctx.fill();
  ctx.lineWidth = 1.5 * px;
  ctx.strokeStyle = "#fff";
  ctx.stroke();
  dot(ctx, cx, cy, 0.8, "#fff");
  const [pipX, pipY] = sideways({ x, y, heading }, lane * LANE_WIDTH);
  dot(ctx, pipX, pipY, 1.1, "#fff");
  dot(ctx, pipX, pipY, 0.8, PIP_COLOUR);
}

function write(ctx, text, x, y, px, { colour = "#fff", align = "left", size = 12 } = {}) {
  ctx.font = `${size * px}px sans-serif`;
  ctx.textAlign = align;
  ctx.lineJoin = "round";
  ctx.lineWidth = 3 * px;
  ctx.strokeStyle = "#0b1410";
  ctx.strokeText(text, x, y);
  ctx.fillStyle = colour;
  ctx.fillText(text, x, y);
}

function drawKey(ctx, px, stars) {
  const x = 12 * px - EXTENT;
  [[WALK_COLOUR, "Path"], [CAVE_COLOUR, "Cave"], [FLIGHT_COLOUR, "Flight"], [STAR_COLOUR, `Star, ${stars} left`], [PIP_COLOUR, "Pip"], ["#fff", "Camera"]].forEach(([colour, name], i) => {
    const y = 58 * px - EXTENT + i * 17 * px;
    dot(ctx, x + 4 * px, 4 * px - y, 4 * px, colour);
    write(ctx, name, x + 14 * px, y, px);
  });
}

const valley = {
  name: "Valley",
  size: ({ view }) => (view.trip ? [2 * EXTENT, 2 * EXTENT] : null),
  draw(ctx, { view, module }, px) {
    const { trip } = view, { EDGES: edges, STARS: stars, NODE_NAMES: names } = module("globals");
    const { here, next, mPart: part, jar: { taken } } = trip, at = placeOf(edges, here);
    ctx.translate(EXTENT, EXTENT);
    drawLand(ctx);
    drawPictures(ctx, edges);
    drawStars(ctx, edges, stars, taken);
    drawCamera(ctx, next === NOWHERE ? at : between(at, placeOf(edges, next), part), trip.mLane, px);
    NODES.forEach(([x, y], i) => write(ctx, names[i], x, -y + 3 + 10 * px, px, { align: "center" }));
    const last = edges.at(-1), all = last[EDGE_FIRST] + last[EDGE_COUNT];
    write(ctx, `Picture ${here + 1} of ${all}`, 12 * px - EXTENT, 20 * px - EXTENT, px, { size: 15 });
    write(ctx, "Each small dot is a finished picture. The app only flips through them.", 12 * px - EXTENT, 38 * px - EXTENT, px);
    drawKey(ctx, px, taken.filter((got) => !got).length);
  },
};

const LAYERS_WIDE = 700, LAYERS_TALL = 640;
const PANEL = 206, SMALL = 104;

function onDark(ctx, x, y, side, colour = "#05080a") {
  ctx.fillStyle = colour;
  ctx.fillRect(x, y, side, side);
}

function inked(ink, colour) {
  const tinted = new OffscreenCanvas(ink.width, ink.height), ctx = tinted.getContext("2d");
  ctx.drawImage(ink, 0, 0);
  ctx.globalCompositeOperation = "source-in";
  ctx.fillStyle = `#${colour.toString(16).padStart(6, "0")}`;
  ctx.fillRect(0, 0, ink.width, ink.height);
  return tinted;
}

function drawGrid(ctx, x, y, side, px) {
  ctx.strokeStyle = "#00000030";
  ctx.lineWidth = px;
  ctx.beginPath();
  for (let i = 1; i < ROWS; i++) {
    const at = i * side * TILE / VIEW;
    ctx.moveTo(x + at, y);
    ctx.lineTo(x + at, y + side);
    ctx.moveTo(x, y + at);
    ctx.lineTo(x + side, y + at);
  }
  ctx.stroke();
}

function dayPicture(tables) {
  const day = new OffscreenCanvas(tables.length, tables[0].length), ctx = day.getContext("2d"), image = ctx.createImageData(day.width, day.height);
  tables.forEach((colours, hour) => colours.forEach((c, material) => image.data.set([c >> 16 & 255, c >> 8 & 255, c & 255, 255], 4 * (material * day.width + hour))));
  ctx.putImageData(image, 0, 0);
  return day;
}

const layers = {
  name: "How it is drawn",
  size: ({ view }) => (view.trip ? [LAYERS_WIDE, LAYERS_TALL] : null),
  draw(ctx, { view }, px) {
    const { trip } = view, { stage, daylight, here, next } = trip, canvases = stage.mCanvases;
    ctx.fillStyle = "#11191a";
    ctx.fillRect(0, 0, LAYERS_WIDE, LAYERS_TALL);
    const now = canvases.find((c) => c.picture === here), { colour, ink } = now, tinted = inked(ink, daylight.ink);
    const [left, middle, right] = [0, 247, 494], top = 24;

    ctx.drawImage(colour, left, top, PANEL, PANEL);
    onDark(ctx, middle, top, PANEL, "#f4ebd8");
    ctx.drawImage(tinted, middle, top, PANEL, PANEL);
    drawGrid(ctx, middle, top, PANEL, px);
    ctx.drawImage(colour, right, top, PANEL, PANEL);
    ctx.drawImage(tinted, right, top, PANEL, PANEL);
    write(ctx, `Colour, ${colour.width} × ${colour.height}`, left, 16, px);
    write(ctx, `Ink, ${ink.width} × ${ink.height}, in letters`, middle, 16, px);
    write(ctx, "Both: what you see", right, 16, px);
    write(ctx, "+", 226, 134, px, { align: "center", size: 24 });
    write(ctx, "=", 473, 134, px, { align: "center", size: 24 });

    const queue = [now, canvases.find((c) => c.picture === next && c !== now)].filter(Boolean);
    const inTurn = [...queue, ...canvases.filter((c) => !queue.includes(c))], y = 280;
    write(ctx, "The next pictures are written a few lines at a time. False colours are material numbers, still without a palette.", 0, y - 12, px);
    inTurn.forEach((c, i) => {
      const x = i * 247, name = c === now ? "On screen" : c.picture === next ? "Next" : c.row < ROWS ? "Being written" : "In memory";
      onDark(ctx, x, y, SMALL);
      if (c.picture !== NOWHERE) {
        ctx.drawImage(c.colour, x, y, SMALL, SMALL);
        ctx.drawImage(inked(c.ink, daylight.ink), x, y, SMALL, SMALL);
      }
      write(ctx, name, x + SMALL + 8, y + 18, px);
      if (c.picture !== NOWHERE) write(ctx, `Picture ${c.picture + 1}`, x + SMALL + 8, y + 36, px, { colour: "#a9b8b2" });
      write(ctx, `${c.row} of ${ROWS} lines`, x + SMALL + 8, y + 54, px, { colour: c.row < ROWS ? "#ffd24a" : "#8fd18a" });
    });

    const tables = daylight.mTables, dayY = 442, dayTall = LAYERS_TALL - dayY - 4, x = (Math.floor(daylight.hour) + 0.5) * LAYERS_WIDE / tables.length;
    write(ctx, "A day is 64 palettes. A column holds every material's colour at one time. Swipe up on the watch to skip ahead.", 0, dayY - 14, px);
    ctx.drawImage(dayPicture(tables), 0, dayY, LAYERS_WIDE, dayTall);
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 2 * px;
    ctx.strokeRect(x - LAYERS_WIDE / tables.length / 2, dayY, LAYERS_WIDE / tables.length, dayTall);
  },
};

export default [valley, layers];

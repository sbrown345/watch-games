const SIDE = 13, WIDE = 27, PANEL = 14, GRAIN = 5, REACH = 6;
const EXIT = 3, DOOR = 10;
const KINDS = ["listener", "watcher"], TINTS = ["#8fd0ff", "#ff7a5c"];
const MOODS = ["resting", "roaming", "going to a noise", "chasing", "searching", "LUNGING", "staring: the first time", "leaving with your light"];
const ITEMS = ["#f0a040", "#ffe14d", "#e8dcc0"], CANDLE = [1, 0.45, 0.15];
const BESIDE = [SIDE, 1, -SIDE, -1];
const SAMPLES = 240;
const past = { oil: [], ms: [], floor: null, last: 0 };

const falloff = (d) => (1 / (1 + (d / 1.9) ** 2)) * Math.min(1, Math.max(0, (REACH - d) / 2));

function label(ctx, px, text, x, y, colour = "#d8cdb4", align = "left", size = 12) {
  ctx.fillStyle = colour;
  ctx.font = `${size * px}px sans-serif`;
  ctx.textAlign = align;
  ctx.fillText(text, x, y);
}

function line(ctx, colour, width, points) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.stroke();
}

function dot(ctx, colour, x, y, r) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.fill();
}

// Whether nothing solid stands between two places, as Level.clear.
function clear({ level, doors }, x, y, toX, toY) {
  const many = Math.floor((Math.abs(toX - x) + Math.abs(toY - y)) / 0.2) + 1, dx = (toX - x) / many, dy = (toY - y) / many;
  for (let i = 1; i < many; i++) {
    const cell = level.cells[Math.floor(y + dy * i) * SIDE + Math.floor(x + dx * i)];
    if (cell === 0 || cell === EXIT || (cell >= DOOR && !doors[cell - DOOR].gate && doors[cell - DOOR].open < 0.5)) return false;
  }
  return true;
}

// The map has north up, and the page's y runs down.
const up = (y) => SIDE - y;

function drawLight(ctx, { walls, light, world }) {
  const { level } = world, one = 1 / GRAIN, lamps = [CANDLE, light.grate.map((v) => v / 240)];
  for (let j = 0; j < SIDE * GRAIN; j++) {
    for (let i = 0; i < SIDE * GRAIN; i++) {
      const x = (i + 0.5) * one, y = (j + 0.5) * one;
      const cell = level.cells[Math.floor(y) * SIDE + Math.floor(x)];
      if (cell === 0 || cell === EXIT) continue;
      const colour = [24, 21, 20], d = Math.hypot(x - walls.x, y - walls.y);
      if (d < REACH * light.spread && clear(world, walls.x, walls.y, x, y)) {
        const much = falloff(d / light.spread);
        [light.red, light.green, light.blue].forEach((v, k) => { colour[k] += v * much * 0.8; });
      }
      for (const [kind, lx, ly] of level.lamps) {
        const gap = Math.hypot(x - lx - 0.5, y - ly - 0.5);
        if (gap < 3 && clear(world, lx + 0.5, ly + 0.5, x, y)) lamps[kind].forEach((v, k) => { colour[k] += (v * 150) / (0.7 + gap * gap) * (1 - gap / 3); });
      }
      ctx.fillStyle = `rgb(${colour.map((v) => Math.min(255, v)).join(" ")})`;
      ctx.fillRect(i * one, up((j + 1) * one), one * 1.04, one * 1.04);
    }
  }
}

// The walls of this frame, far ones blue and near ones yellow, numbered in the order they were drawn.
function drawWalls(ctx, px, { walls, world: { level } }) {
  const many = Math.min(walls.faces, walls.shown.length);
  for (let i = 0; i < many; i++) {
    const f = walls.shown[i], side = level.sides[f], part = many > 1 ? i / (many - 1) : 1;
    const [ax, ay] = [[1, 0], [-1, 0], [0, -1], [0, 1]][side], x = level.xs[f], y = level.ys[f];
    const colour = `hsl(${215 - 170 * part} 90% ${55 + 10 * part}%)`;
    line(ctx, colour, 4 * px, [[x, up(y)], [x + ax, up(y + ay)]]);
    const [ox, oy] = [[0, 0.22], [0, -0.22], [0.22, 0], [-0.22, 0]][side];
    label(ctx, px, String(i + 1), x + ax / 2 + ox, up(y + ay / 2 + oy) + 4 * px, colour, "center", 10);
  }
}

function drawPlayer(ctx, px, { walls, light }) {
  const { x, y, sin, cos } = walls;
  for (const [far, dash] of [[REACH * light.spread, []], [1.9 * light.spread, [6 * px, 5 * px]]]) {
    ctx.setLineDash(dash);
    ctx.strokeStyle = "#f0a040";
    ctx.lineWidth = 1.5 * px;
    ctx.beginPath();
    ctx.arc(x, up(y), far, 0, 2 * Math.PI);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  for (const s of [-1, 1]) line(ctx, "#ffffff70", 1.5 * px, [[x, up(y)], [x + (sin + s * cos) * 4, up(y + (cos - s * sin) * 4)]]);
  dot(ctx, "#fff", x, up(y), 6 * px);
  dot(ctx, "#ffb84d", x + cos * light.aside + sin * 0.15, up(y - sin * light.aside + cos * 0.15), 3.5 * px);
}

function drawDoors(ctx, px, { doors, items, level, hasKey }) {
  for (const { x, y, across, gate, open } of doors) {
    const a = (open * Math.PI) / 2, s = Math.sin(a), c = Math.cos(a), foot = across ? [x, y + 0.5] : [x + 0.5, y];
    line(ctx, gate ? (hasKey ? "#9fe0a0" : "#ff5050") : "#b07840", 4 * px, [[foot[0], up(foot[1])], [foot[0] + (across ? c : s), up(foot[1] + (across ? s : c))]]);
  }
  for (const { x, y } of level.stands) {
    dot(ctx, "#5c5348", x + 0.5, up(y + 0.5), 0.3);
    ctx.strokeStyle = "#a89a80";
    ctx.lineWidth = px;
    ctx.stroke();
  }
  for (const { kind, x, y } of items) dot(ctx, ITEMS[kind], x + 0.5, up(y + 0.5), 5 * px);
  level.cells.forEach((cell, i) => { if (cell === EXIT) label(ctx, px, "stairs", (i % SIDE) + 0.5, up(Math.floor(i / SIDE) + 0.4), "#9fc8ff", "center", 11); });
}

// How far each sound carried: a diamond, as the enemies count squares and not the straight line.
function drawNoises(ctx, px, { noises }) {
  for (const { x, y, reach, age } of noises) {
    const r = reach * Math.min(1, age / 500), fade = Math.max(0, 1 - age / 1600);
    line(ctx, `rgb(120 230 255 / ${fade})`, 2 * px, [[x, up(y + r)], [x + r, up(y)], [x, up(y - r)], [x - r, up(y)], [x, up(y + r)]]);
  }
}

const place = (cell) => [(cell % SIDE) + 0.5, up(Math.floor(cell / SIDE) + 0.5)];

function drawEnemy(ctx, px, e) {
  const colour = TINTS[e.kind], { steps } = e.field;
  const path = [[e.x, up(e.y)]];
  for (let cell = e.cell, n = 0; e.field.goal === e.goal && steps[cell] > 0 && steps[cell] < 999 && n < 60; n++) {
    cell = BESIDE.map((b) => cell + b).reduce((best, b) => (steps[b] < steps[best] ? b : best), cell);
    path.push(place(cell));
  }
  ctx.setLineDash([4 * px, 4 * px]);
  line(ctx, colour, 2 * px, path);
  ctx.setLineDash([]);
  if (e.heardAt >= 0 && e.heardAgo < 9000) {
    const [x, y] = place(e.heardAt);
    line(ctx, colour, 1.5 * px, [[x - 0.2, y - 0.2], [x + 0.2, y + 0.2]]);
    line(ctx, colour, 1.5 * px, [[x + 0.2, y - 0.2], [x - 0.2, y + 0.2]]);
    label(ctx, px, "heard", x, y - 0.28, colour, "center", 10);
  }
  if (e.seenAt >= 0 && e.seenAgo < 9000) {
    const [x, y] = place(e.seenAt);
    ctx.strokeStyle = colour;
    ctx.lineWidth = 1.5 * px;
    ctx.strokeRect(x - 0.35, y - 0.35, 0.7, 0.7);
    label(ctx, px, "seen", x, y + 0.6, colour, "center", 10);
  }
  dot(ctx, colour, e.x, up(e.y), 0.3);
  const [fx, fy] = [[0, 1], [1, 0], [0, -1], [-1, 0]][e.facing];
  line(ctx, "#fff", 2.5 * px, [[e.x, up(e.y)], [e.x + fx * 0.45, up(e.y + fy * 0.45)]]);
}

const ago = (ms) => (ms > 90000 ? "never" : `${(ms / 1000).toFixed(1)} s ago`);

function drawChart(ctx, px, title, values, most, mark, colour, y, tall) {
  label(ctx, px, title, PANEL, y - 0.2);
  ctx.fillStyle = "#1a1612";
  ctx.fillRect(PANEL, y, WIDE - PANEL - 0.5, tall);
  const one = (WIDE - PANEL - 0.5) / SAMPLES;
  line(ctx, colour, 1.5 * px, values.map((v, i) => [PANEL + i * one, y + tall - tall * Math.min(1, v / most)]));
  if (mark) line(ctx, "#ff5050a0", px, [[PANEL, y + tall - (tall * mark) / most], [WIDE - 0.5, y + tall - (tall * mark) / most]]);
}

// The lantern's light by distance: a full one, and now.
function drawFalloff(ctx, px, { light, world }, y, tall) {
  const wide = WIDE - PANEL - 0.5, power = Math.min(1, Math.max(light.red, light.blue) / 330);
  label(ctx, px, `Light by distance: carries ${(REACH * light.spread).toFixed(1)} squares, ${!world.lit ? "eyes only" : world.gutter > 0 ? "lantern dying by itself" : "lantern lit"}`, PANEL, y - 0.2);
  ctx.fillStyle = "#1a1612";
  ctx.fillRect(PANEL, y, wide, tall);
  for (const [colour, spread, much] of [["#6a5a40", 1, 1], ["#f0a040", light.spread, power]]) {
    line(ctx, colour, 2 * px, Array.from({ length: 61 }, (_, i) => [PANEL + (wide * i) / 60, y + tall - tall * much * falloff(i / 10 / spread)]));
  }
  for (let d = 1; d < REACH; d++) label(ctx, px, String(d), PANEL + (wide * d) / REACH, y + tall - 3 * px, "#8c8068", "center", 9);
}

function remember(world, number, frameMs) {
  if (past.floor !== number || world.ms < past.last) Object.assign(past, { oil: [], ms: [], floor: number, last: world.ms, oilAt: 0 });
  if (world.ms === past.last) return;
  past.ms.push(frameMs);
  past.last = world.ms;
  if (world.ms >= past.oilAt) {
    past.oil.push(world.oil);
    past.oilAt = world.ms + 1000;
  }
  for (const list of [past.oil, past.ms]) if (list.length > SAMPLES) list.shift();
}

export default [{
  name: "Undercroft",
  size: ({ view }) => (view.world && view.walls ? [WIDE, SIDE] : null),
  draw(ctx, { view }, px) {
    const { world, walls, light, number, frameMs } = view;
    remember(world, number, frameMs);
    ctx.fillStyle = "#070605";
    ctx.fillRect(0, 0, WIDE, SIDE);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, SIDE, SIDE);
    ctx.clip();
    drawLight(ctx, view);
    drawDoors(ctx, px, world);
    drawWalls(ctx, px, view);
    drawNoises(ctx, px, world);
    for (const e of world.enemies) drawEnemy(ctx, px, e);
    for (const { x, y, kind } of world.omens) {
      ctx.setLineDash([2 * px, 3 * px]);
      ctx.strokeStyle = TINTS[kind];
      ctx.lineWidth = 2 * px;
      ctx.beginPath();
      ctx.arc(x, up(y), 0.35, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.setLineDash([]);
      label(ctx, px, "figure", x, up(y) - 0.45, TINTS[kind], "center", 10);
    }
    drawPlayer(ctx, px, view);
    ctx.restore();
    label(ctx, px, `${world.level.name}: ${walls.faces} walls in ${walls.slices} slices, numbered far to near`, PANEL, 0.7, "#ffe14d", "left", 13);
    drawFalloff(ctx, px, view, 1.7, 2.1);
    drawChart(ctx, px, `Oil: ${world.oil.toFixed(0)} of 100, one point a second. Under the line it burns low`, past.oil, 100, 35, "#f0a040", 4.8, 1.6);
    const ms = [...past.ms].sort((a, b) => a - b), at = (p) => ms[Math.floor(p * (ms.length - 1))] ?? 0;
    drawChart(ctx, px, `Frame: p50 ${at(0.5)}, p95 ${at(0.95)} ms. A release build is faster. Line: 67 ms, 15 fps`, past.ms, 100, 67, "#9fe0a0", 7.4, 1.6);
    world.enemies.forEach((e, i) => {
      const y = 9.7 + i * 1.65, colour = TINTS[e.kind];
      label(ctx, px, `${KINDS[e.kind]}: ${MOODS[e.mood]}, ${e.gap.toFixed(1)} squares off`, PANEL, y, colour, "left", 13);
      const lesson = !world.met[e.kind] ? "leaves you be until you have seen it" : !world.grabbed[e.kind] ? "its first grab takes only the light" : "its next grab is the end";
      label(ctx, px, lesson, PANEL, y + 1.1, "#a89a80");
      label(ctx, px, `heard a noise ${ago(e.heardAgo)}, saw you ${ago(e.seenAgo)}`, PANEL, y + 0.6, "#a89a80");
    });
    if (world.enemies.length === 0) label(ctx, px, "Nothing walks on this floor", PANEL, 9.9, "#a89a80");
    label(ctx, px, "Ring: where the light ends. Dashed: half as bright. Diamonds: how far a noise carries", PANEL, SIDE - 0.3, "#8c8068", "left", 10);
  },
}];

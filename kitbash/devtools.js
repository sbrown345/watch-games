// Written again from the source, as the page can't read constants.
const WIDE = 18, HIGH = 14, TURN = 2 * Math.PI;
const PARTS = ["Panel", "Ribs", "Monitor", "Vent", "Brick", "Tank", "Rune", "Crate", "Door", "Yard wall", "Container", "Cracked wall", "Ledge", "Girder", "Lintel", "Vault", "Arch", "Ashlar", "Footing", "Side of the steps", "Rail", "Far vault", "Far ashlar", "Tall wall", "Tall window", "Balusters", "Side of the hall's steps", "Three tall walls", "Three runes", "Railing", "Far tall wall", "Far window"];
const TALLNESS = [1.5, 1.5, 1.5, 1.5, 1.5, 1.5, 1.5, 0.64, 1.5, 2.25, 1, 1.5, 1, 1, 0.75, 2.5, 2.5, 1.5, 1, 1, 1.45, 2.5, 1.5, 2.5, 2.5, 0.64, 1.5, 2.5, 1.5, 0.64, 4, 4], RAISED = 1, WALL = 1.5;
const SHEET_SLANTS = 7, SIZES = ["L", "M", "S"];
const STEP = 0.14, MOST = 10, MIDDLE_FROM = 1.7, FAR_FROM = 4, WHOLE_FROM = 3.1, WATER_WHOLE_FROM = 2.4, WRONG_ROWS = 3, MOST_SLICES = 14, SMEARED_FROM = 7, NARROWEST = 0.05;
const FADE_PIXELS = 100, MOST_FADES = 3, FALL = 0.62;
const LIT_PIXELS = 130, FINE_LIT_PIXELS = 85, CLOSE_LIT_PIXELS = 60, CLOSE_LIGHT = 0.6, RELIEF_REACH = 3.2, LEAN_SHARE = 1.7, LEAST_LIGHT = 70, LIT_SLANTS = 11;
const LIGHT_SUM = [255 + 140 + 35, 255 + 70 + 10, 40 + 110 + 255, 225 + 60 + 255];
const LIGHT_COLOURS = ["#ffb040", "#ff7a30", "#4c9cff", "#e66cff"];
const ROCKET = "#f088ff", SPLASH = 2, SELF_SPLASH = 1.6, OPEN_ENOUGH = 0.75, SOLID = 0, DOOR = 10;
const DOOR_PART = 8, CRACK_PART = 11, RAIL_PART = 20, CRACK = 3, RAMP = 5, LAY_RAISED = 512;
const BOOK_LOW = 2, BOOK_UPPER = 4, BOOK_HEAD = 6, LOWER = 512, OUTSIDE = 256, ACROSS = 64, A_DOOR = 0;
const ALONG = [[1, 0], [-1, 0], [0, -1], [0, 1]], OUT = [[0, -1], [0, 1], [-1, 0], [1, 0]];
const MONSTERS = [["Drone", "#ff9a5c", 1.1], ["Brute", "#ff5fa8", 1.1], ["Warden", "#5cc8ff", 1.6]], ITEMS = ["+", "ammo", "key", "rockets"];
const TEXT = "#c9d4e8", DIM = "#8090ac", PICKED = "#fff27a";
// The gallery of a hall comes after its floor in everything that has a number for each square.
const CELLS = WIDE * HIGH;
const storeyOf = ({ level, eye }) => (level.tall && eye > level.raised ? CELLS : 0);
// The (:tight) and (:roomy) sizes of the wall pictures. The build doesn't say which it kept, so draw goes by the screen.
const TIGHT = { wide: [36, 27, 18], packed: true }, ROOMY = { wide: [72, 48, 24], packed: false }, TIGHT_SCREEN = 280;
let sheets = ROOMY;
const PANEL = { x: 19.2, cell: 1.72 };

function text(ctx, px, words, x, y, colour = TEXT, align = "left", size = 12) {
  ctx.font = `${size * px}px sans-serif`;
  ctx.textAlign = align;
  ctx.lineJoin = "round";
  ctx.lineWidth = 3 * px;
  ctx.strokeStyle = "#0b1020";
  ctx.strokeText(words, x, y);
  ctx.fillStyle = colour;
  ctx.fillText(words, x, y);
}

function line(ctx, colour, width, points) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, HIGH - y);
  ctx.stroke();
}

function dot(ctx, colour, x, y, r) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(x, HIGH - y, r, 0, TURN);
  ctx.fill();
}

const slantOf = (k) => Math.exp(k * STEP);
const held = (k) => Math.max(-MOST, Math.min(MOST, k));

// The lights in front of a wall, as Lights.face finds them. `relief` is whether one is near enough to show what the wall is made of.
function lightsOn(lights, x, y, side, long) {
  const near = [];
  let relief = false, pixels = lights.bigs === 0 ? LIT_PIXELS : FINE_LIT_PIXELS;
  for (const light of lights) {
    const dx = light.x - x, dy = light.y - y, along = dx * ALONG[side][0] + dy * ALONG[side][1], out = dx * OUT[side][0] + dy * OUT[side][1];
    if (out <= 0 || out >= light.reach || along <= -light.reach || along >= long + light.reach) continue;
    near.push({ light, along, out });
    const past = along < 0 ? along : along > long ? along - long : 0;
    if (past * past + out * out < CLOSE_LIGHT) pixels = CLOSE_LIT_PIXELS;
    if (past * past + out * out < RELIEF_REACH * light.power) relief = true;
  }
  return { near, relief, pixels: Math.trunc(pixels * lights.coarse / 2) };
}

// Which light pictures Lights.at asks for at a part of a wall.
function leans(near, part, boost) {
  let left = 0, right = 0;
  for (const { light, along, out } of near) {
    const aside = along - part, gap = aside * aside + out * out, much = boost * (1 / (light.soft + gap) - 1 / (light.soft + light.reach ** 2));
    if (much <= 0) continue;
    const share = aside * aside / gap, sum = LIGHT_SUM[light.colour] * light.power * much * LEAN_SHARE * share * (2 - share);
    if (aside > 0) right += sum; else left += sum;
  }
  return { left: left >= LEAST_LIGHT, right: right >= LEAST_LIGHT };
}

// The same sums as Walls.plain and Walls.face, for one wall whose left end is at x0, z0 in the camera's own squares.
function cut({ focal, high, close, cellar, tall }, part, x0, z0, ax, az, from, to, { near, pixels }, lit, plain, long) {
  const z1 = z0 + az;
  if (plain) return { k: held(Math.round(Math.log(z1 / z0) / STEP)), size: z0 > FAR_FROM && z1 > FAR_FROM && (long < 3 || cellar) ? 2 : 1, ends: [0, 1], shines: [] };
  const za = Math.max(NARROWEST, z0 + az * from), zb = Math.max(NARROWEST, z0 + az * to);
  const whole = from <= 0 && to >= 1 && z0 > NARROWEST && z1 > NARROWEST, slope = Math.log(zb / za);
  let k = held(whole ? Math.round(slope / STEP) : z0 <= NARROWEST ? MOST : z1 <= NARROWEST ? -MOST : Math.round(Math.log(z1 / z0) / STEP));
  if (lit && k % 2 !== 0) k += slope > k * STEP && k < MOST ? 1 : -1;
  const nearest = Math.min(za, zb), fits = nearest > FAR_FROM ? 2 : nearest > MIDDLE_FROM || !close ? 1 : 0;
  const slant = slantOf(k), bend = 1 - 1 / slant;
  let s0 = from, s1 = to;
  if (k !== 0 && !whole) {
    s0 = from <= 0 ? 0 : (1 - 1 / (1 + from * (slant - 1))) / bend;
    s1 = to >= 1 ? 1 : (1 - 1 / (1 + to * (slant - 1))) / bend;
  }
  const off = Math.abs(slope - (whole ? k * STEP : Math.log((1 - s0 * bend) / (1 - s1 * bend)))), reach = Math.min(high, focal * (tall ? Math.min(WALL, TALLNESS[part]) : TALLNESS[part]) / nearest);
  let many = Math.min(MOST_SLICES, Math.trunc(off * reach / ((lit ? 8 : 4) * WRONG_ROWS)) + 1);
  const smeared = many >= SMEARED_FROM, size = fits === 0 && smeared ? 1 : fits, wide = sheets.wide[size];
  if (lit) many = Math.min(MOST_SLICES, Math.max(many, Math.trunc(((x0 + ax * to) / zb - (x0 + ax * from) / za) * focal / pixels) + 1));
  const steepest = Math.abs(k) === MOST, falls = !cellar ? 0 : steepest ? FALL / 2 : lit ? FALL : 0;
  if (cellar && steepest) many = Math.max(many, Math.min(MOST_FADES, Math.trunc(((x0 + ax * to) / zb - (x0 + ax * from) / za) * focal / FADE_PIXELS) + 1));
  const first = Math.trunc(s0 * wide), last = Math.min(wide, Math.ceil(s1 * wide));
  many = Math.min(many, last - first);
  const partAt = (p) => (k === 0 ? p / wide : (1 / (1 - p / wide * bend) - 1) / (slant - 1));
  const ends = [partAt(first)], shines = [];
  for (let i = 1; i <= many; i++) {
    const end = i === many ? last : first + Math.trunc((last - first) * i / many);
    ends.push(partAt(end));
    if (lit && !smeared) shines.push(leans(near, (ends[i - 1] + ends[i]) / 2 * long, (1 / (1 - end / wide * bend) / Math.min(1, slant)) ** falls));
  }
  return { k, size, ends, shines };
}

// The part of a wall between the sides of the view, which are 45 degrees out, or null.
function inView(x0, z0, ax, az) {
  let from = 0, to = 1;
  for (const [in0, in1] of [[x0 + z0, x0 + z0 + ax + az], [z0 - x0, z0 - x0 + az - ax]]) {
    if (in0 <= 0 && in1 <= 0) return null;
    if (in0 <= 0) from = Math.max(from, in0 / (in0 - in1));
    if (in1 <= 0) to = Math.min(to, in0 / (in0 - in1));
  }
  return to - from < 0.004 ? null : { from, to };
}

function lightsNow(lights) {
  const all = lights.mAll.map(([x, y, reach], i) => ({ x, y, reach, power: lights.mPower[i], colour: lights.mColour[i], soft: i < lights.mBigs ? 1.5 : 0.6 }));
  return Object.assign(all, { reliefTo: lights.reliefTo, bigs: lights.mBigs, coarse: lights.mCoarse });
}

function doorFace(door, walls, eye, lights) {
  const { x, y, open, kind } = door;
  if (kind === CRACK) {
    const [left, foot, side] = door.across ? walls.y < y + 0.5 ? [x, y, 0] : [x + 1, y + 1, 1] : walls.x < x + 0.5 ? [x, y + 1, 2] : [x + 1, y, 3];
    return wall(walls, eye, lights, CRACK_PART, left, foot, side, 1, { from: 0, to: 1 });
  }
  const [left, foot, side, from, to] = door.across
    ? walls.y < y + 0.5 ? [x + open, y + 0.5, 0, 0, 1 - open] : [x + 1 + open, y + 0.5, 1, open, 1]
    : walls.x < x + 0.5 ? [x + 0.5, y + 1 + open, 2, open, 1] : [x + 0.5, y + open, 3, 0, 1 - open];
  return wall(walls, eye, lights, DOOR_PART, left, foot, side, 1, { from, to });
}

function wall(walls, { deepest, wholeFrom = WHOLE_FROM }, lights, part, x, y, side, long, piece) {
  const dx = x - walls.x, dy = y - walls.y, x0 = dx * walls.cos - dy * walls.sin, z0 = dx * walls.sin + dy * walls.cos;
  const [ex, ey] = ALONG[side].map((by) => by * long), ax = ex * walls.cos - ey * walls.sin, az = ex * walls.sin + ey * walls.cos;
  const seen = inView(x0, z0, ax, az);
  if (!seen) return null;
  const from = Math.max(seen.from, piece?.from ?? 0), to = Math.min(seen.to, piece?.to ?? 1);
  if (to - from <= 0.004) return null;
  const close = walls.level.close.includes(part);
  const z = z0 + az / 2, fall = z < deepest || piece ? lightsOn(lights, x, y, side, long) : { near: [], relief: false, pixels: LIT_PIXELS }, { near, relief } = fall;
  const shows = piece ? near.length > 0 : relief && z < lights.reliefTo, lit = shows && close;
  const plain = !piece && !shows && z0 > wholeFrom && z0 + az > wholeFrom;
  const middle = x0 + ax * from <= 0 === x0 + ax * to >= 0;
  return { part, x, y, side, long, from, to, near, lit, middle, ...cut({ focal: walls.focal, high: walls.mHigh, close, cellar: walls.level.cellar, tall: walls.level.tall }, part, x0, z0, ax, az, from, to, fall, lit, plain, long) };
}

// A wall as art/bake.py packs it into a number, with its part by its place among the level's.
const unpacked = (f, parts) => ({ x: f & 31, y: f >> 5 & 31, side: f >> 10 & 3, long: f >> 12 & 3, part: parts[f >> 14 & 15] });

// Everything Walls.draw draws in this frame, in its order.
function drawnNow(view) {
  const { walls, world } = view, { level } = walls, lights = lightsNow(view.mLights), cast = view.mCast;
  const eye = { deepest: lights.length > 0 ? view.mLights.reachesAhead : -1 };
  const book = level.books[Math.trunc(walls.y) * WIDE + Math.trunc(walls.x) + storeyOf(walls)]?.[walls.sector] ?? [0, 0, 0, 0, 0, 0];
  const ajar = world.doors.reduce((bits, door, i) => (door.open > 0 ? bits | 2 << i : bits), 1);
  const order = [], things = [...cast.mOrder].reverse();
  let next = 0;
  const until = (last) => {
    for (; next < things.length && things[next] >> 20 > last; next++) {
      if ((things[next] >> 8 & 15) !== A_DOOR) {
        order.push({ thing: things[next] });
        continue;
      }
      const face = doorFace(world.doors[things[next] & 255], walls, eye, lights);
      if (face) order.push({ face });
    }
  };
  const [flags] = book, upper = flags & BOOK_UPPER, column = Math.trunc(walls.x), row = Math.trunc(walls.y), { ramp } = level, onRamp = level.cells[row * WIDE + column] === RAMP;
  const steps = upper || level.tall ? [[BOOK_HEAD + (flags >> 14 & 1023), LOWER - 1]] : [];
  if (book[5] >> 12 > 0) {
    const far = (y) => 2 * (Math.abs(ramp[0] - column) + Math.abs(y - row));
    const last = Math.max(far(ramp[1]), far(ramp[3] - 1)) + (upper && (level.tall || !onRamp) ? LOWER : 0) + (column < ramp[2] ? 0 : ACROSS);
    steps.splice((level.tall ? !upper : onRamp) ? 1 : 0, 0, [BOOK_HEAD + (flags >> 4 & 1023), last]);
  }
  if (flags >> 24 > 0) steps.push([BOOK_HEAD + (flags >> 24), OUTSIDE - 1]);
  let first = BOOK_HEAD;
  for (const [end, last] of [...steps, [book.length, -1]]) {
    for (const entry of book.slice(first, end)) {
      if ((entry >> 20 & ajar) === 0) continue;
      until(entry >> 10 & 1023);
      const { x, y, side, long, part } = unpacked(level.walls[entry & 1023], level.parts), face = part === RAIL_PART ? null : wall(walls, eye, lights, part, x, y, side, long);
      if (face) order.push({ face });
    }
    until(last);
    first = end;
  }
  const mirrored = (level.mirrors[row * WIDE + column]?.[walls.sector] ?? []).flatMap((entry) => {
    const { x, y, side, long, part } = unpacked(level.walls[entry & 1023], level.parts);
    return wall(walls, { deepest: -1, wholeFrom: WATER_WHOLE_FROM }, lights, part, x, y, side, long) ?? [];
  });
  return { order, mirrored, lights, strips: stripsNow(view, book, ajar === 1 ? 0 : 1) };
}

// How many strips of floors and ceilings, at the most: those below the screen are left out as they come.
function stripsNow({ walls }, book, open) {
  const many = (range) => (range >> 6 & 63) - (range & 63);
  if (walls.level.tall) return many(walls.eye > walls.level.raised ? book[1] : book[2]) + (book[0] & BOOK_UPPER ? many(book[5] & 4095) : many(book[3]));
  return many(book[3 + open]) + many(book[1 + open]) + (walls.eye > RAISED ? many(book[5] & 4095) : 0) + (walls.level.cellar ? 0 : many(book[5] >> 12));
}

const WATER = "#40c8f060";
const DOOR_COLOURS = ["#e8d8b0", "#ff4030", "#b080ff", "#ff9040"];

// Lighter squares are a storey up, and arrows point up the ramp.
function drawHeights(ctx, px, level) {
  level.lay.forEach((lay, i) => {
    const x = i % WIDE, y = Math.floor(i / WIDE);
    if (lay & LAY_RAISED) {
      ctx.fillStyle = "#9cc4ff30";
      ctx.fillRect(x, HIGH - 1 - y, 1, 1);
    }
    if (level.cells[i] === RAMP) line(ctx, "#9cc4ff", 2 * px, [[x + 0.3, y + 0.35], [x + 0.5, y + 0.65], [x + 0.7, y + 0.35]]);
  });
  if (level.trap.length === 0) return;
  const [left, foot, right, head] = level.trap;
  ctx.setLineDash([3 * px, 3 * px]);
  line(ctx, "#b080ff", 1.5 * px, [[left, foot], [right + 1, foot], [right + 1, head + 1], [left, head + 1], [left, foot]]);
  ctx.setLineDash([]);
  text(ctx, px, "lights go out", (left + right + 1) / 2, HIGH - head - 0.65, "#b080ff", "center", 10);
}

function drawLevel(ctx, px, view) {
  const { level } = view.walls, { cells } = level;
  ctx.fillStyle = "#0e121b";
  ctx.fillRect(0, 0, WIDE, HIGH);
  ctx.globalAlpha = 0.6;
  view.mKit.planes.forEach((picture, i) => {
    const [left, head, pixels] = level.boxes[i];
    if (i % 2 === 0) ctx.drawImage(picture, left / pixels, HIGH - head / pixels, picture.width / pixels, picture.height / pixels);
  });
  ctx.globalAlpha = 1;
  drawHeights(ctx, px, level);
  cells.slice(0, CELLS).forEach((cell, i) => {
    if (cell !== 0 && cell !== 4) return;
    const wet = cell === 4 && level.cellar && !level.flames.some(([x, y]) => y * WIDE + x === i);
    ctx.fillStyle = wet ? "#2a6a8080" : cell === 4 ? "#6b5b3a" : "#1b2130";
    ctx.fillRect(i % WIDE, HIGH - 1 - Math.floor(i / WIDE), 1.01, 1.01);
  });
  for (const { x, y, side, long } of level.walls.map((f) => unpacked(f, level.parts))) line(ctx, "#48546c", px, [[x, y], [x + ALONG[side][0] * long, y + ALONG[side][1] * long]]);
  for (const { x, y, across, kind, open } of view.world.doors) {
    if (kind === CRACK && open > 0) continue;
    const ends = across ? [[x + open, y + 0.5], [x + 1, y + 0.5]] : [[x + 0.5, y + open], [x + 0.5, y + 1]];
    line(ctx, DOOR_COLOURS[kind], 4 * px, ends);
  }
}

// The way Monster.walk goes: to whichever square beside it is fewest steps from the player.
function wayOf(monster, steps) {
  const way = [[monster.x, monster.y]];
  let cell = monster.goal;
  for (let i = 0; i < 60; i++) {
    way.push([cell % WIDE + 0.5, Math.floor(cell / WIDE) % HIGH + 0.5]);
    const best = [1, -1, WIDE, -WIDE, WIDE + CELLS, -WIDE - CELLS].map((by) => cell + by).filter((c) => steps[c] > 0 && steps[c] < steps[cell]).sort((a, b) => steps[a] - steps[b])[0];
    if (best === undefined) break;
    cell = best;
  }
  return way;
}

function drawMonsters(ctx, px, world) {
  for (const m of world.monsters) {
    const [name, colour] = MONSTERS[m.kind], gone = m.dyingFor >= 0;
    if (m.awake && !gone) {
      ctx.setLineDash([4 * px, 4 * px]);
      line(ctx, colour, 1.5 * px, wayOf(m, world.field.steps));
      ctx.setLineDash([]);
    }
    ctx.globalAlpha = m.awake ? 1 : 0.5;
    dot(ctx, colour, m.x, m.y, m.kind === 2 ? 0.36 : 0.22);
    ctx.globalAlpha = 1;
    text(ctx, px, gone ? "bang" : `${name} ${m.health}${m.awake ? "" : ", asleep"}`, m.x, HIGH - m.y - 0.34, colour, "center", 10);
  }
  for (const barrel of world.barrels) {
    dot(ctx, barrel.fuse >= 0 ? "#ffd040" : "#d03028", barrel.x, barrel.y, 0.25);
    text(ctx, px, barrel.fuse >= 0 ? `${barrel.fuse} ms` : "barrel", barrel.x, HIGH - barrel.y - 0.32, "#ff8070", "center", 9);
  }
  for (const item of world.items) text(ctx, px, ITEMS[item.kind], item.x, HIGH - item.y + 0.1, "#a8f0a0", "center", 11);
}

function drawLights(ctx, px, lights, faces) {
  for (const light of lights) {
    const colour = LIGHT_COLOURS[light.colour], glow = ctx.createRadialGradient(light.x, HIGH - light.y, 0, light.x, HIGH - light.y, light.reach);
    glow.addColorStop(0, `${colour}99`);
    glow.addColorStop(1, `${colour}00`);
    ctx.fillStyle = glow;
    ctx.fillRect(light.x - light.reach, HIGH - light.y - light.reach, 2 * light.reach, 2 * light.reach);
    ctx.setLineDash([2 * px, 4 * px]);
    ctx.strokeStyle = colour;
    ctx.lineWidth = px;
    ctx.beginPath();
    ctx.arc(light.x, HIGH - light.y, light.reach, 0, TURN);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  for (const face of faces) {
    const [ax, ay] = ALONG[face.side].map((by) => by * face.long), middle = (face.from + face.to) / 2, to = [face.x + ax * middle, face.y + ay * middle];
    ctx.globalAlpha = face.lit ? 0.9 : 0.3;
    for (const { light } of face.near) line(ctx, LIGHT_COLOURS[light.colour], (face.lit ? 1.5 : 1) * px, [[light.x, light.y], to]);
    ctx.globalAlpha = 1;
  }
  for (const light of lights) dot(ctx, "#fff", light.x, light.y, 0.1);
}

// Where a rocket is going to burst, unless it meets a monster.
function endOf({ x, y, dx, dy }, { cells }, doors) {
  for (;; x += dx * 0.05, y += dy * 0.05) {
    const cell = cells[Math.trunc(y + dy * 0.05) * WIDE + Math.trunc(x + dx * 0.05)] ?? SOLID;
    if (cell === SOLID || cell >= DOOR && doors[cell - DOOR].open < OPEN_ENOUGH) return { x, y };
  }
}

function drawSplash(ctx, px, { x, y }, solid) {
  ctx.setLineDash(solid ? [] : [5 * px, 4 * px]);
  for (const [radius, colour] of [[SPLASH, "#ff9040"], [SELF_SPLASH, "#ff4030"]]) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = 2 * px;
    ctx.beginPath();
    ctx.arc(x, HIGH - y, radius, 0, TURN);
    ctx.stroke();
  }
  ctx.setLineDash([]);
}

function drawRockets(ctx, px, { flying, blasts }, level, doors) {
  for (const rocket of flying) {
    const end = endOf(rocket, level, doors), { x, y, dx, dy } = rocket;
    line(ctx, ROCKET, 1.5 * px, [[x, y], [end.x, end.y]]);
    line(ctx, ROCKET, 5 * px, [[x - dx * 0.25, y - dy * 0.25], [x + dx * 0.25, y + dy * 0.25]]);
    drawSplash(ctx, px, end, false);
    text(ctx, px, "rocket", x, HIGH - y - 0.35, ROCKET, "center", 10);
  }
  for (const blast of blasts) {
    drawSplash(ctx, px, blast, true);
    text(ctx, px, "splash, and inside red it hurts you", blast.x, HIGH - blast.y - SPLASH - 0.1, "#ff9040", "center", 10);
  }
}

function drawView(ctx, { x, y, sin, cos }) {
  const far = 5, end = (aside) => [x + far * (sin + aside * cos), y + far * (cos - aside * sin)];
  const [lx, ly] = end(-1), [rx, ry] = end(1);
  ctx.fillStyle = "#ffffff1c";
  ctx.beginPath();
  ctx.moveTo(x, HIGH - y);
  ctx.lineTo(lx, HIGH - ly);
  ctx.lineTo(rx, HIGH - ry);
  ctx.fill();
  dot(ctx, "#fff", x, y, 0.2);
  line(ctx, "#fff", 0.08, [[x, y], [x + 0.55 * sin, y + 0.55 * cos]]);
}

function drawFaces(ctx, px, order, picked) {
  order.forEach(({ face, thing }, i) => {
    if (thing) return;
    const [ax, ay] = ALONG[face.side].map((by) => by * face.long), [ox, oy] = OUT[face.side], at = (part, out = 0.06) => [face.x + ax * part + ox * out, face.y + ay * part + oy * out];
    const colour = `hsl(${220 - 180 * i / Math.max(1, order.length - 1)} 90% 62%)`;
    line(ctx, face === picked ? PICKED : colour, (face === picked ? 5 : 3.5) * px, [at(face.from), at(face.to)]);
    for (const end of face.ends) line(ctx, colour, px, [at(end, 0), at(end, 0.17)]);
    const [x, y] = at((face.from + face.to) / 2, 0.33);
    text(ctx, px, String(i + 1), x, HIGH - y + 0.1, colour, "center", 9);
  });
}

function budget(ctx, px, { order, strips }, walls, y) {
  const things = order.filter(({ thing }) => thing).length;
  const rows = [["Ground strips", strips, "#5d6f8c"], ["Wall slices", walls.slices, "#6aa8ff"], ["Light pictures", walls.lightPictures, "#ffa040"], ["Things", things, "#ff5fa8"]];
  const all = rows.reduce((sum, [, many]) => sum + many, 0);
  let x = 0;
  for (const [, many, colour] of rows) {
    const wide = WIDE * many / all;
    ctx.fillStyle = colour;
    ctx.fillRect(x, y, wide, 0.35);
    x += wide;
  }
  x = 0;
  for (const [name, many, colour] of rows) {
    text(ctx, px, `${name} ${many}`, x, y + 0.95, colour);
    x += WIDE / rows.length;
  }
}

function slantPicture(ctx, kit, part, size, k, x, y, wide, high) {
  const picture = kit.pictures[size][part][k + MOST], sheetWide = sheets.wide[size], column = sheets.packed || size === 0 ? (k + MOST) % SHEET_SLANTS * sheetWide : 0;
  ctx.drawImage(picture, column, 0, sheetWide, picture.height, x, y, wide, high);
}

function drawPart(ctx, px, kit, faces, picked) {
  const { part } = picked, { x, cell } = PANEL, high = cell * TALLNESS[part] / 0.9, mine = faces.filter((face) => face.part === part);
  text(ctx, px, `${PARTS[part]}, taken apart`, x, 0.2, PICKED, "left", 14);
  text(ctx, px, `${mine.length} drawn now, with ${new Set(mine.map(({ k }) => k)).size} of its 21 slants, large, medium or small`, x, 0.75, TEXT, "left", 11);
  for (let k = -MOST; k <= MOST; k++) {
    const i = k + MOST, left = x + i % 7 * (cell + 0.12), top = 1.1 + Math.floor(i / 7) * (high + 0.5), uses = mine.filter((face) => face.k === k);
    ctx.globalAlpha = uses.length ? 1 : 0.4;
    slantPicture(ctx, kit, part, kit.pictures[0][part].length > 0 ? 0 : 1, k, left, top, cell, high);
    ctx.globalAlpha = 1;
    if (uses.length) {
      ctx.strokeStyle = picked.k === k ? PICKED : "#6aa8ff";
      ctx.lineWidth = 2.5 * px;
      ctx.strokeRect(left, top, cell, high);
    }
    const sizes = SIZES.map((name, size) => [name, uses.filter((face) => face.size === size).length]).filter(([, many]) => many).map(([name, many]) => name + many).join(" ");
    text(ctx, px, `${k > 0 ? "+" : ""}${k}${sizes && `  ${sizes}`}`, left + cell / 2, top + high + 0.32, uses.length ? TEXT : DIM, "center", 10);
  }
  drawLight(ctx, px, kit, mine, part, 1.1 + 3 * (high + 0.5) + 0.35);
}

function drawLight(ctx, px, kit, mine, part, top) {
  const { x, cell } = PANEL, wide = (7 * cell + 0.72 - 1) / LIT_SLANTS, high = wide * TALLNESS[part] / 1.2;
  if (kit.lit[part].length === 0) return;
  text(ctx, px, "Laid over it: what light from the left catches, then from the right", x, top, TEXT, "left", 11);
  ["left", "right"].forEach((side, row) => {
    for (let i = 0; i < LIT_SLANTS; i++) {
      const left = x + i * (wide + 0.1), y = top + 0.2 + row * (high + 0.12), picture = kit.lit[part][row * LIT_SLANTS + i];
      const used = mine.some((face) => face.k + MOST === 2 * i && face.shines.some((shine) => shine[side]));
      ctx.fillStyle = "#161c2a";
      ctx.fillRect(left, y, wide, high);
      ctx.globalAlpha = used ? 1 : 0.55;
      ctx.drawImage(picture, left, y, wide, high);
      ctx.globalAlpha = 1;
      if (!used) continue;
      ctx.strokeStyle = "#ffa040";
      ctx.lineWidth = 2.5 * px;
      ctx.strokeRect(left, y, wide, high);
    }
  });
}

// The wall in the middle of the screen, or the nearest.
const pick = (faces) => faces.findLast(({ middle }) => middle) ?? faces.at(-1);

export default [{
  name: "Kitbash",
  size: ({ view }) => (view.walls && view.world && view.mKit ? [32.6, 16.8] : null),
  draw(ctx, { view }, px) {
    sheets = view.walls.mHigh === TIGHT_SCREEN ? TIGHT : ROOMY;
    const now = drawnNow(view), { order, mirrored, lights } = now, faces = order.flatMap(({ face }) => (face ? [face] : [])), picked = pick(faces);
    ctx.imageSmoothingEnabled = false;
    ctx.translate(0, 0.5);
    drawLevel(ctx, px, view);
    drawView(ctx, view.walls);
    drawLights(ctx, px, lights, faces);
    for (const { x, y, side, long, from, to } of mirrored) line(ctx, WATER, 9 * px, [from, to].map((part) => [x + ALONG[side][0] * long * part, y + ALONG[side][1] * long * part]));
    drawFaces(ctx, px, order, picked);
    drawMonsters(ctx, px, view.world);
    drawRockets(ctx, px, view.world, view.walls.level, view.world.doors);
    budget(ctx, px, now, view.walls, HIGH + 0.25);
    const all = [...faces, ...mirrored], slices = all.reduce((sum, face) => sum + face.ends.length - 1, 0), shone = faces.reduce((sum, face) => sum + face.shines.reduce((n, { left, right }) => n + left + right, 0), 0);
    // The app counts what it really drew, which shows up any mistake in the sums here.
    const agrees = all.length === view.walls.faces && slices === view.walls.slices && shone === view.walls.lightPictures;
    text(ctx, px, `${view.walls.faces} walls, numbered far to near, blue to yellow. Ticks are slices. Lines join a light to the walls it brightens.${mirrored.length ? ` ${mirrored.length} show again in the water.` : ""}${agrees ? "" : ` This map found ${all.length}, ${slices}, ${shone}.`}`, 0, HIGH + 1.7, agrees ? DIM : "#ff8070", "left", 11);
    if (picked) drawPart(ctx, px, view.mKit, faces, picked);
  },
}];

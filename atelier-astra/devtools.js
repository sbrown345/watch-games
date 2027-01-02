// The map is in the court's own units. The front camera is at the bottom, so left on the map is left on its screen.
const UNIT = 24, REACH = 14.5, MAP = 2 * REACH * UNIT, SIDE = 330;
const WORLDS = [["Sunken Cathedral", "#7578a0"], ["Astrolabe Sanctuary", "#b98262"], ["Lantern Pagoda", "#6b8290"]];
const QUIET = "#8b97b5", GOLD = "#ffcf75", GREEN = "#7ee08a", PALE = "#a8c7fa";

// From bake.ts: degrees round the court, distance, height, aim and lens at each stop.
const STOP_CAMERAS = [[0, 11.5, 3.8, 2.4, 410], [66, 9.6, 6.6, 1.85, 388], [153, 0.45, 13.4, 1, 483], [231, 9.3, 1.2, 2.32, 360], [360, 11.5, 3.8, 2.4, 410]];
const STOP_NAMES = ["front", "side", "above", "low, behind"];
const STOPS = 64, ARC = 16;
// From court.ts.
const EXTENT = 24, GRID = 4, INNER_RADIUS = 3, PAVING = 4.71, BRIDGE = 2.5, BRIDGE_END = 16.6, GATE = 4.78;
// From Gallery.onUpdate: the sun crosses the court and comes back.
const SUN_LOOP = 7680, SUN_FROM = 116, SUN_STEP = 8.5, SUN_FRAMES = 16;
const FAR = 24;

const places = [];
for (let y = -EXTENT; y <= EXTENT; y++) for (let x = -EXTENT; x <= EXTENT; x++) {
  const r = Math.hypot(x, y) / GRID;
  if (r >= INNER_RADIUS && (r <= 4.5 || Math.min(Math.abs(x), Math.abs(y)) <= 2)) places.push([x / GRID, y / GRID]);
}

const track = Array.from({ length: STOPS }, (_, i) => {
  const j = Math.floor(i / ARC), t = (i % ARC) / ARC, ease = t * t * (3 - 2 * t);
  const [degrees, away, height] = STOP_CAMERAS[j].map((v, n) => v + (STOP_CAMERAS[j + 1][n] - v) * ease);
  return { at: around(degrees, away), away, height };
});

function around(degrees, r) {
  const a = degrees * Math.PI / 180;
  return [r * Math.sin(a), -r * Math.cos(a)];
}

const spot = ([x, y]) => [(REACH + x) * UNIT, (REACH - y) * UNIT];

function dot(ctx, at, r, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(...at, r, 0, 2 * Math.PI);
  ctx.fill();
}

function line(ctx, points, colour, wide = 2) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = wide;
  ctx.beginPath();
  for (const p of points) ctx.lineTo(...p);
  ctx.stroke();
}

function write(ctx, text, x, y, colour = "#fff", size = 16, align = "left") {
  ctx.fillStyle = colour;
  ctx.font = `${size}px sans-serif`;
  ctx.textAlign = align;
  ctx.fillText(text, x, y);
}

function court(ctx, paving) {
  ctx.fillStyle = paving;
  ctx.globalAlpha = 0.45;
  const [cx, cy] = spot([0, 0]), wide = BRIDGE * UNIT, long = 2 * BRIDGE_END * UNIT;
  ctx.fillRect(cx - wide / 2, cy - long / 2, wide, long);
  ctx.fillRect(cx - long / 2, cy - wide / 2, long, wide);
  ctx.globalAlpha = 1;
  dot(ctx, [cx, cy], PAVING * UNIT, paving);
  dot(ctx, [cx, cy], (INNER_RADIUS - 0.15) * UNIT, "#141b30");
  write(ctx, "no walking", cx, cy + 40, QUIET, 15, "center");
  ctx.fillStyle = "#ffffff66";
  for (const p of places) {
    const [x, y] = spot(p);
    ctx.fillRect(x - 0.8, y - 0.8, 1.6, 1.6);
  }
  for (const x of [-GATE, GATE]) line(ctx, [spot([x, -1.12]), spot([x, 1.12])], "#101428", 6);
}

// The edge of the round screen, carried down onto the floor. Above the horizon it stops at FAR.
function seen(ctx, [sin, cos, away, height, down, level, lens]) {
  ctx.beginPath();
  for (let i = 0; i < 90; i++) {
    const a = i * Math.PI / 45, across = Math.cos(a) * 233 / lens, below = Math.sin(a) * 233 / lens, dip = down + below * level;
    const ahead = dip > 0 ? Math.min(FAR, height * (level - below * down) / dip) : FAR, u = across * (ahead * level + height * down), v = ahead - away;
    ctx.lineTo(...spot([u * cos - v * sin, u * sin + v * cos]));
  }
  ctx.closePath();
  ctx.fillStyle = "#ffcf751f";
  ctx.fill();
  ctx.strokeStyle = "#ffcf7590";
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function sunNow(previous) {
  const t = previous % SUN_LOOP;
  return (t >= SUN_LOOP / 2 ? SUN_LOOP - 1 - t : t) / 256;
}

function sun(ctx, previous) {
  const towards = (i) => SUN_FROM + i * SUN_STEP, now = towards(Math.min(SUN_FRAMES - 1, sunNow(previous)));
  for (let i = 0; i < SUN_FRAMES; i++) dot(ctx, spot(around(towards(i), 13)), 2.5, "#8a7440");
  const [x, y] = spot(around(now, 13));
  dot(ctx, [x, y], 13, "#ffcf7544");
  dot(ctx, [x, y], 8, "#fff0b8");
  write(ctx, "sun", x, y - 18, GOLD, 15, "center");
  return now;
}

function orbit(ctx, angle, target) {
  track.forEach(({ at }, i) => dot(ctx, spot(at), i % ARC === 0 ? 5 : 2, i === target ? GOLD : PALE));
  STOP_NAMES.forEach((name, i) => {
    const [x, y] = spot(track[i * ARC].at), [dx, dy, align] = [[14, 20], [14, 20], [100, -130], [-18, 5, "right"]][i];
    if (i === 2) line(ctx, [[x, y], [x + 96, y - 128]], PALE, 1);
    write(ctx, name, x + dx, y + dy, i * ARC === angle ? "#fff" : PALE, 15, align);
  });
}

function camera(ctx, [sin, cos, away]) {
  const [x, y] = spot([away * sin, -away * cos]);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-Math.atan2(sin, cos));
  ctx.fillStyle = GOLD;
  ctx.fillRect(-9, -7, 18, 16);
  ctx.beginPath();
  ctx.moveTo(0, -5);
  ctx.lineTo(-8, -15);
  ctx.lineTo(8, -15);
  ctx.fill();
  ctx.restore();
}

function explorer(ctx, { x, y, facing, cell, moving, goalX, goalY, route, next }, sunAt) {
  if (moving) {
    const points = [[x, y]];
    for (let i = next; i < route.length; i += 2) points.push([route[i], route[i + 1]]);
    line(ctx, points.map(spot), GREEN, 3);
    const [gx, gy] = spot([goalX, goalY]);
    ctx.strokeStyle = GOLD;
    ctx.beginPath();
    ctx.arc(gx, gy, 9, 0, 2 * Math.PI);
    ctx.stroke();
  }
  const [sx, sy] = around(sunAt, 1.1), here = spot([x, y]);
  line(ctx, [here, spot([x - sx, y - sy])], "#05070e", 8);
  const [px, py] = spot(places[cell]);
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(px - 4, py - 4, 8, 8);
  ctx.save();
  ctx.translate(...here);
  ctx.rotate(Math.PI - facing);
  ctx.fillStyle = "#ff5b4f";
  ctx.strokeStyle = "#fff";
  ctx.beginPath();
  for (const [ax, ay] of [[0, -14], [9, 9], [0, 4], [-9, 9]]) ctx.lineTo(ax, ay);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function height(ctx, x, y, [, , away, up, down, level], angle) {
  const step = 18, floor = y + 270, at = (r, h) => [x + 20 + r * step, floor - h * step];
  write(ctx, "The same camera from the side", x, y, "#fff", 17);
  ctx.fillStyle = "#26314e";
  ctx.fillRect(x, floor, 260, 5);
  ctx.fillRect(x + 20 - 14, floor - 6 * step, 28, 6 * step);
  line(ctx, [...track, track[0]].map((t) => at(t.away, t.height)), "#4b5b80", 1.5);
  line(ctx, [at(away, up), at(0, up - away * down / level)], GOLD, 1.5);
  track.forEach((t, i) => { if (i % ARC === 0) dot(ctx, at(t.away, t.height), 4, PALE); });
  dot(ctx, at(away, up), 7, GOLD);
  write(ctx, `view ${angle} of ${STOPS}, ${up.toFixed(1)} up`, x, floor + 28, GOLD);
}

function key(ctx, x, y, { moving }) {
  const rows = [
    [() => dot(ctx, [x + 9, y - 5], 7, "#ff5b4f"), "the explorer, and the shadow", "#fff"],
    [() => line(ctx, [[x, y + 21], [x + 18, y + 21]], GREEN, 3), moving ? "the way there" : "the way there (tap to walk)", moving ? "#fff" : QUIET],
    [() => { ctx.fillStyle = "#ffcf7544"; ctx.fillRect(x, y + 40, 18, 14); }, "floor the screen can see", "#fff"],
    [() => dot(ctx, [x + 9, y + 73], 4, PALE), `the ${STOPS} views in the app`, "#fff"],
    [() => { ctx.fillStyle = "#ffffff99"; for (const d of [2, 8, 14]) ctx.fillRect(x + d, y + 98, 2, 2); }, `${places.length} places to walk to`, "#fff"],
  ];
  rows.forEach(([mark, says, colour], i) => {
    mark();
    write(ctx, says, x + 30, y + i * 26, colour);
  });
}

const SIZE = 466, GAP = 40, CAPTION = 116;
// From Gallery.detail and background: how many strips each picture comes in.
const SCENE_STRIPS = 12, RAY_STRIPS = 6, SEAL_STRIPS = 8, CAST_SIZE = 28;
const CENTRE = 89;

function round(ctx, paint) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(SIZE / 2, SIZE / 2, SIZE / 2, 0, 2 * Math.PI);
  ctx.clip();
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, SIZE, SIZE);
  paint();
  ctx.restore();
}

function progress(ctx, done, all) {
  const wide = 300 / all, left = (SIZE - 300) / 2;
  for (let i = 0; i < all; i++) {
    ctx.fillStyle = i < done ? GREEN : "#26314e";
    ctx.fillRect(left + i * wide, SIZE + 14, wide - 3, 10);
  }
}

export default [{
  name: "Court",
  size: ({ view }) => (view.cam.length ? [MAP + SIDE, MAP] : null),
  draw(ctx, { view }) {
    const { cam, angle, target, previous, walker } = view, [name, paving] = WORLDS[view.world];
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, MAP, MAP);
    ctx.clip();
    court(ctx, paving);
    seen(ctx, cam);
    const sunAt = sun(ctx, previous);
    orbit(ctx, angle, target);
    explorer(ctx, walker, sunAt);
    camera(ctx, cam);
    ctx.restore();
    write(ctx, name, MAP + 30, 40, "#fff", 24);
    write(ctx, "seen from above", MAP + 30, 66, QUIET);
    key(ctx, MAP + 30, 118, walker);
    height(ctx, MAP + 30, 300, cam, angle);
  },
}, {
  name: "Layers of light",
  size: ({ view }) => (view.cam.length ? [3 * SIZE + 4 * GAP, 2 * (SIZE + CAPTION)] : null),
  draw(ctx, { view }) {
    const { panorama, shadowBuf, shafts, charBuf, draft, row, rayRow, sealRows, world, seals } = view;
    const drawn = view.painted || row >= SCENE_STRIPS, lit = row === 2 * SCENE_STRIPS, sealed = (seals >> world & 1) === 1, cast = view.textures.length;
    const whole = (picture) => () => ctx.drawImage(picture, 0, 0, SIZE, SIZE);
    const cells = [
      ["1. The scene", "Painted once, then kept", whole(panorama), Math.min(row, SCENE_STRIPS), SCENE_STRIPS, drawn],
      ["2. Multiply by the light map", "New colours move the shadows and waves", whole(shadowBuf), Math.max(0, row - SCENE_STRIPS), SCENE_STRIPS, lit],
      ["3. Add the light shafts", "Sunlight caught in the air", () => ctx.drawImage(shafts, CENTRE, CENTRE), rayRow, RAY_STRIPS, lit && rayRow === RAY_STRIPS],
      ["While the camera turns", "One small picture for each view", whole(draft), 1, 1, !drawn],
      ["The explorer", "One of 96 poses, lit again as the sun moves", () => ctx.drawImage(charBuf, 60, 60, SIZE - 120, SIZE - 120), cast, CAST_SIZE, cast === CAST_SIZE],
      ["The floor inlay", sealed ? "Lit: UP puts the plain floor back" : "Off: UP paints the glowing floor", () => ctx.drawImage(panorama, CENTRE, CENTRE, 288, 288, 0, 0, SIZE, SIZE), sealRows, SEAL_STRIPS, lit],
    ];
    ctx.imageSmoothingEnabled = true;
    cells.forEach(([title, detail, paint, done, all, on], i) => {
      ctx.save();
      ctx.translate(GAP + (i % 3) * (SIZE + GAP), Math.floor(i / 3) * (SIZE + CAPTION));
      ctx.globalAlpha = on ? 1 : 0.3;
      round(ctx, paint);
      ctx.globalAlpha = 1;
      progress(ctx, done, all);
      write(ctx, title, SIZE / 2, SIZE + 56, "#fff", 28, "center");
      write(ctx, detail, SIZE / 2, SIZE + 88, QUIET, 24, "center");
      ctx.restore();
    });
  },
}];

// Tabs for monkeyjump's DevTools: the whole mountain from above, and the flat pictures each frame is made of.
const LAKE = 460, END = 560, HALF = 62;
const INK = "#e8eef6", FAINT = "#93a3b8", WARM = "#ffbf75", SKIER = "#ff6a2a", PANEL = "#16202d", BACK = "#0d1520", LINE = "#33445a";
const CREDIT = "The look is modelled on Cold Smoke by Huisky (huisky.xyz/cold-smoke), MIT licence.";

const say = (ctx, words, x, y, { size = 15, colour = INK, align = "left", bold = false } = {}) => {
  ctx.fillStyle = colour;
  ctx.font = `${bold ? "600 " : ""}${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.fillText(words, x, y);
};
const line = (ctx, points, colour, width) => {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.stroke();
};
const dot = (ctx, x, y, r, colour) => {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.fill();
};
const box = (ctx, x, y, w, h, colour) => {
  ctx.fillStyle = colour;
  ctx.fillRect(x, y, w, h);
};

// The height of the snow, as Mountain.surface works it out.
function surface(v, x, z) {
  if (z < 0) return -0.368 * z;
  if (z >= LAKE) {
    const over = Math.abs(x) - 31 - (z - LAKE) * 0.6;
    return v.elevations[LAKE] + (over > 0 ? 0.005 * over * over : 0);
  }
  const i = Math.floor(z), t = z - i, mix = (a) => a[i] + (a[i + 1] - a[i]) * t;
  const past = Math.abs(x) - mix(x < 0 ? v.bankLeft : v.bankRight);
  return mix(v.elevations) + x * mix(v.camber) + (past > 0 ? 0.005 * past * past : 0);
}

const MAP = { wide: 960, tall: 640, left: 20, top: 66, scale: 1.64 };
const mapX = (z) => MAP.left + z * MAP.scale, mapY = (x) => MAP.top + (x + HALF) * MAP.scale;
const relief = { key: "", picture: undefined };
const trail = { seed: undefined, points: [] };

// Lit from the upper left, with the average slope taken away so the bumps show.
function paintRelief(v, key, fine) {
  const wide = END * fine, tall = 2 * HALF * fine, picture = document.createElement("canvas");
  picture.width = wide;
  picture.height = tall;
  const ctx = picture.getContext("2d"), image = ctx.createImageData(wide, tall), high = new Float32Array((wide + 1) * (tall + 1));
  for (let j = 0; j <= tall; j++) for (let i = 0; i <= wide; i++) high[j * (wide + 1) + i] = surface(v, j / fine - HALF, i / fine);
  for (let j = 0; j < tall; j++) for (let i = 0; i < wide; i++) {
    const a = j * (wide + 1) + i, down = (high[a + 1] - high[a]) * fine + (i < LAKE * fine ? 0.4 : 0), side = (high[a + wide + 1] - high[a]) * fine;
    const light = Math.max(0, Math.min(1, 0.62 - down * 0.36 - side * 0.5)), lake = i >= LAKE * fine && Math.abs(j / fine - HALF) < 31 + (i / fine - LAKE) * 0.6;
    const at = 4 * (j * wide + i);
    image.data[at] = lake ? 96 : 50 + 195 * light;
    image.data[at + 1] = lake ? 132 : 70 + 180 * light;
    image.data[at + 2] = lake ? 172 : 104 + 150 * light;
    image.data[at + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  Object.assign(relief, { key, picture });
}

function follow(v) {
  const seed = v.game.phase === 1 || v.game.phase === 2 ? `${v.game.mountain.seed}` : trail.seed, last = trail.points.at(-1);
  if (seed !== trail.seed || (last && v.distance < last[0] - 15)) Object.assign(trail, { seed, points: [] });
  if (v.game.phase === 1 && v.distance !== trail.points.at(-1)?.[0]) trail.points.push([v.distance, v.lateral, v.airTicks > 0, v.altitude]);
}

function drawMap(ctx, v) {
  const m = v.game.mountain, running = v.game.phase === 1 || v.game.phase === 2, started = v.segments.some((n) => n !== null);
  box(ctx, 0, 0, MAP.wide, MAP.tall, BACK);
  say(ctx, `${m.name || "..."}`, 20, 30, { size: 24, bold: true });
  say(ctx, `Mountain ${m.level}, made on the watch from the number ${m.seed}`, 20, 52, { colour: FAINT });
  say(ctx, m.ready ? `${m.jumpCount} jumps, ${m.count} trees, rocks and gate poles` : ["planning the bends", "shaping the snow", "aiming the camera", "planting trees and rocks", "working out what each ridge hides", "casting shadows", "finishing"][m.stage] + "...", MAP.wide - 20, 30, { align: "right", colour: WARM });
  if (!started || v.elevations[620] === null) return say(ctx, "The first mountain is being made.", 20, 120);
  const key = `${m.seed},${m.stage > 1 || m.ready}`;
  if (relief.key !== key) paintRelief(v, key, m.stage > 1 || m.ready ? 2 : 1);
  ctx.drawImage(relief.picture, MAP.left, MAP.top, END * MAP.scale, 2 * HALF * MAP.scale);
  ctx.save();
  ctx.beginPath();
  ctx.rect(MAP.left, MAP.top, END * MAP.scale, 2 * HALF * MAP.scale);
  ctx.clip();
  // The bends: everything else follows from these.
  const row = Array.from({ length: LAKE / 4 + 1 }, (_, i) => i * 4);
  for (const side of [-1, 1]) line(ctx, row.map((z) => [mapX(z), mapY(side * (side < 0 ? v.bankLeft : v.bankRight)[z])]), "rgba(40, 90, 150, 0.55)", 1);
  ctx.setLineDash([5, 5]);
  line(ctx, row.map((z) => [mapX(z), mapY(v.channel[z])]), "rgba(20, 50, 90, 0.7)", 1.2);
  ctx.setLineDash([]);
  m.nz.forEach((z, i) => dot(ctx, mapX(z), mapY(m.nx[i]), 2.6, "#1d4f86"));
  m.jz.forEach((z, i) => {
    line(ctx, [[mapX(z), mapY(m.jx[i] - 9)], [mapX(z), mapY(m.jx[i] + 9)]], "#d9531e", 3);
    say(ctx, `jump ${i + 1}`, mapX(z), mapY(m.jx[i] - 9) - 5, { size: 11, colour: "#a53a0e", align: "center", bold: true });
  });
  if (m.liftZ >= 0) {
    const turn = v.liftLine && m.count ? [...v.kind].map((k, i) => (k === 4 ? i : -1)).filter((i) => i >= 0) : [];
    if (turn.length === 2) line(ctx, turn.map((i) => [mapX(v.treeZ[i]), mapY(v.treeX[i])]), "#40474f", 1.5);
  }
  if (m.stage > 3 || m.ready) for (let i = 0; i < m.count; i++) {
    const kind = v.kind[i], x = mapX(v.treeZ[i]), y = mapY(v.treeX[i]);
    if (kind >= 5) dot(ctx, x, y, 3, "#ff8a1f");
    else if (kind === 4) box(ctx, x - 2.5, y - 2.5, 5, 5, "#40474f");
    else if (kind >= 2) dot(ctx, x, y, v.trunks[kind] * MAP.scale, "#3c4350");
    else for (const [dx, dy] of kind === 1 ? [[0, 0], [1, -3.4], [-1, 3.4]] : [[0, 0]]) dot(ctx, x + dx * MAP.scale, y + dy * MAP.scale, 3.4, "#1f5a48");
  }
  if (running) {
    // What the camera sees: from its place behind the skier to the far edge of the drawn snow.
    const sin = Math.sin(v.lensPan), cos = Math.cos(v.lensPan), wide = 233 / v.lensFocal, at = (far, side) => [mapX(v.cameraZ + far * cos - side * sin), mapY(v.cameraX + far * sin + side * cos)];
    const reach = v.farDepth;
    ctx.fillStyle = "rgba(255, 220, 120, 0.28)";
    ctx.beginPath();
    for (const [far, side] of [[0, 0], [reach, -wide * reach], [reach, wide * reach]]) ctx.lineTo(...at(far, side));
    ctx.fill();
    for (const far of [12, 36]) line(ctx, [at(far, -wide * far), at(far, wide * far)], "rgba(150, 90, 0, 0.8)", 1);
  }
  const points = trail.points;
  for (let i = 1; i < points.length; i++) line(ctx, [points[i - 1], points[i]].map(([z, x]) => [mapX(z), mapY(x)]), points[i][2] ? "#ffffff" : SKIER, points[i][2] ? 3 : 2);
  if (running) {
    dot(ctx, mapX(v.distance), mapY(v.lateral), 6, "#fff");
    dot(ctx, mapX(v.distance), mapY(v.lateral), 4.5, SKIER);
  }
  ctx.restore();
  say(ctx, "start", mapX(3), mapY(-HALF + 5), { size: 12, colour: "#24466b" });
  say(ctx, "frozen lake", mapX(LAKE + 46), mapY(-3), { size: 14, colour: "#fff", align: "center" });

  // The same mountain from the side.
  const top = 316, tall = 190, drop = -v.elevations[LAKE], height = (h) => top + 18 - h / drop * (tall - 34);
  box(ctx, 20, top - 16, END * MAP.scale, tall + 24, PANEL);
  say(ctx, `From the side: down ${Math.round(drop)} m in ${LAKE} m`, 30, top + tall - 2, { size: 13, colour: FAINT });
  ctx.fillStyle = "#dfe9f5";
  ctx.beginPath();
  ctx.moveTo(mapX(0), top + tall + 8);
  for (let z = 0; z <= END; z += 2) ctx.lineTo(mapX(z), height(surface(v, 0, z)));
  ctx.lineTo(mapX(END), top + tall + 8);
  ctx.globalAlpha = 0.18;
  ctx.fill();
  ctx.globalAlpha = 1;
  line(ctx, Array.from({ length: END / 2 + 1 }, (_, i) => [mapX(i * 2), height(surface(v, 0, i * 2))]), "#dfe9f5", 2);
  for (let i = 1; i < points.length; i++) if (points[i][2]) line(ctx, [points[i - 1], points[i]].map(([z, x, , up]) => [mapX(z), height(surface(v, x, z) + up)]), WARM, 2);
  if (running) {
    dot(ctx, mapX(v.distance), height(surface(v, v.lateral, v.distance) + v.altitude), 5.5, SKIER);
    say(ctx, `${Math.round(v.velocity * 3.6)} km/h${v.airTicks > 0 ? `, ${v.altitude.toFixed(1)} m up` : ""}`, Math.min(mapX(v.distance) + 12, 840), height(surface(v, v.lateral, v.distance) + v.altitude) - 8, { bold: true });
  }

  const notes = [
    ["#1d4f86", `${m.nz.length} bends. The watch picks these first, each with a place, a width and a tilt. Height, edges, camera and shadows follow from them.`],
    ["#d9531e", "Jumps. Each has a lip, a gate and a clear landing."],
    ["#e0b75a", "What the camera sees. The lines are at 12 and 36 m, where one flat snow picture takes over from another."],
    [SKIER, "Your tracks, white while you were in the air. The side view shows your flights."],
  ];
  notes.forEach(([colour, words], i) => {
    dot(ctx, 28, 549 + i * 23, 5, colour);
    say(ctx, words, 42, 554 + i * 23, { size: 14 });
  });
}

const PAGE = { wide: 960, tall: 830 };

function card(ctx, x, y, w, h, title, words) {
  box(ctx, x, y, w, h, PANEL);
  say(ctx, title, x + 12, y + 24, { size: 16, bold: true });
  words.forEach((text, i) => say(ctx, text, x + 12, y + h - 12 - (words.length - 1 - i) * 18, { size: 13, colour: FAINT }));
}
// Fits a picture in a space, and keeps its shape unless it's told to fill it.
function show(ctx, picture, x, y, w, h, fill = false) {
  if (!picture) return;
  const fit = Math.min(w / picture.width, h / picture.height), a = fill ? w : picture.width * fit, b = fill ? h : picture.height * fit;
  ctx.drawImage(picture, x + (w - a) / 2, y + (h - b) / 2, a, b);
}
const SNOW_BEHIND = "#9fb0c8";

function drawLayers(ctx, v) {
  box(ctx, 0, 0, PAGE.wide, PAGE.tall, BACK);
  say(ctx, "There is no 3D model in here", 20, 34, { size: 24, bold: true });
  say(ctx, "Every frame is flat pictures, squashed and tilted to fit the mountain, then stacked from the back to the front.", 20, 57, { colour: FAINT });

  card(ctx, 20, 74, 920, 158, "1  Sky, clouds and the far city", ["One wide picture. It slides as you turn and tips as you lean."]);
  // The middle band of it, which is the part you see.
  ctx.drawImage(v.valley, 0, v.valley.height * 0.47, v.valley.width, v.valley.width * 92 / 896, 32, 106, 896, 92);

  // Which of its four pictures each band of snow is on now, as snowpack() picks them.
  const near = Math.floor(v.cameraZ / 0.9 + 400.5), far = Math.floor(v.cameraZ / 4.5 + 80.5);
  const bands = [
    ["2  Far snow", 4, far & 3, "All the snow beyond. Steps every 4.5 m"],
    ["3  Middle snow, 12 to 36 m", 8, near % 4, "Steps in where the slope bends"],
    ["4  Near snow, up to 12 or 36 m", 0, near % 4, "36 m on an even slope. Steps every 0.9 m"],
  ];
  bands.forEach(([title, from, now, words], i) => {
    const x = 20 + i * 310;
    card(ctx, x, 244, 300, 196, title, [words]);
    show(ctx, v.grades[from + now], x + 12, 278, 276, 92, true);
    for (let k = 0; k < 4; k++) {
      show(ctx, v.grades[from + k], x + 12 + k * 70, 376, 66, 30, true);
      if (k === now) { ctx.strokeStyle = WARM; ctx.lineWidth = 2; ctx.strokeRect(x + 12 + k * 70, 376, 66, 30); }
    }
  });
  say(ctx, "Each band has four pictures, already squashed for its distance. Showing them in turn makes the snow run towards you.", 20, 462, { size: 14 });

  card(ctx, 20, 476, 610, 184, "5  Sun and shade on the snow", ["153 tiny shade pictures, laid over the snow as you pass. A small neural network learned the", "snow, and a light map the shade, from frames recorded in Cold Smoke."]);
  const middle = v.cameraZ < 0 ? 0 : Math.floor(v.cameraZ / 4.5 + 0.5), distant = v.cameraZ < 0 ? 0 : Math.floor(v.cameraZ / 9 + 0.5);
  [["far", v.veil, distant, 510], ["middle", v.dusk, middle, 558]].forEach(([name, sheet, now, y]) => {
    const wide = 512 / sheet.length;
    sheet.forEach((picture, i) => {
      box(ctx, 90 + i * wide, y, wide, 40, SNOW_BEHIND);
      ctx.drawImage(picture, 90 + i * wide, y, wide, 40);
    });
    say(ctx, name, 32, y + 25, { size: 13 });
    if (now < sheet.length) { ctx.strokeStyle = WARM; ctx.lineWidth = 2; ctx.strokeRect(90 + now * wide - 1, y - 1, wide + 2, 42); }
  });
  box(ctx, 640, 476, 300, 184, PANEL);
  say(ctx, "The shade ahead of you now", 652, 500, { size: 16, bold: true });
  box(ctx, 652, 514, 276, 54, SNOW_BEHIND);
  box(ctx, 652, 576, 276, 54, SNOW_BEHIND);
  ctx.imageSmoothingEnabled = true;
  if (distant < v.veil.length) ctx.drawImage(v.veil[distant], 652, 514, 276, 54);
  if (middle < v.dusk.length) ctx.drawImage(v.dusk[middle], 652, 576, 276, 54);
  say(ctx, "Far on top, middle below, 48 pixels wide", 652, 649, { size: 13, colour: FAINT });

  card(ctx, 20, 672, 455, 130, "6  Trees and rocks", ["Cut-outs, always facing you. Groves have 9 views, picked by your angle."]);
  const things = [v.props[0], v.bearings[2], v.bearings[6], v.props[2], v.props[3]];
  things.forEach((picture, i) => show(ctx, picture, 34 + i * 87, 704, 80, 70));
  card(ctx, 485, 672, 455, 130, "7  The skier", ["Drawn ahead of time from a 3D model, one picture for each pose."]);
  const sheet = v.poses.filter(Boolean), now = v.elapsed >> 3;
  for (let i = 0; i < 5; i++) show(ctx, sheet[(now + i * 5) % sheet.length], 497 + i * 87, 704, 82, 70);
  say(ctx, CREDIT, 20, 820, { size: 13, colour: WARM });
}

export default [{
  name: "Map",
  size: ({ view }) => (view.game ? [MAP.wide, MAP.tall] : null),
  draw(ctx, { view }) {
    follow(view);
    drawMap(ctx, view);
  },
}, {
  name: "How it's drawn",
  size: ({ view }) => (view.game ? [PAGE.wide, PAGE.tall] : null),
  draw(ctx, { view }) {
    drawLayers(ctx, view);
  },
}];

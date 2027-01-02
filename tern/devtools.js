// Written again from the source, as the page can't read constants.
const WIDE = 18, HIGH = 14, TURN = 2 * Math.PI, HEAD = 1.1, FOOT = 2.2;
const LEVELS = ["1 Blackout Stores", "2 Garden", "3 The Drain", "4 Waterworks", "5 The Tram", "6 The Loop", "7 Star Deck", "8 The Breach", "9 Outside", "10 Cold Store", "11 Coolant", "12 Reactor", "Wren's Workshop", "Trial Room"];
const SOLID = 0, CRATE = 4, AIR = 7, PIT = 8, DOOR = 10, CRACK = 3;
const [ENTER, PRESS] = [1, 2], HAS_WIRE = 6;
const MACHINES = [["Flyer", "#ff9a5c"], ["Heavy", "#ff5fa8"], ["Keeper", "#5cc8ff"]];
const ITEMS = [["medkit", "#7ee08a"], ["cells", "#ffb648"], ["key", "#ffe060"], ["charges", "#f088ff"]];
const DOORS = ["#e8d8b0", "#ff4030", "#b080ff", "#ff9040"];
const HALF = Math.SQRT1_2;
const ALONG = [[1, 0], [-1, 0], [0, -1], [0, 1], [HALF, -HALF], [-HALF, HALF], [HALF, HALF], [-HALF, -HALF]];
const TEXT = "#d9deea", DIM = "#8a94a8", READY = "#a6e22e", WIRE = "#5ad1ff";

function text(ctx, px, words, x, y, colour = TEXT, align = "center", size = 11) {
  ctx.font = `${size * px}px sans-serif`;
  ctx.textAlign = align;
  ctx.lineJoin = "round";
  ctx.lineWidth = 3 * px;
  ctx.strokeStyle = "#0b0d12";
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

const marked = (story, marks) => (story.mMarks & marks) === marks;

function drawFloor(ctx, px, view) {
  const { level } = view.walls;
  ctx.fillStyle = "#0b0d12";
  ctx.fillRect(0, 0, WIDE, HIGH);
  ctx.globalAlpha = 0.75;
  const { planes } = view.mKit, now = planes.slice(0, planes.length / (level.then.length ? 2 : 1)), roof = level.lows.length ? now.length - 1 : -1;
  now.forEach((picture, i) => {
    const [left, head, pixels] = level.boxes[i];
    if (i % 2 === 0 && i !== roof) ctx.drawImage(picture, left / pixels, HIGH - head / pixels, picture.width / pixels, picture.height / pixels);
  });
  ctx.globalAlpha = 1;
  level.cells.slice(0, WIDE * HIGH).forEach((cell, i) => {
    const x = i % WIDE, y = HIGH - 1 - Math.floor(i / WIDE);
    if (cell !== SOLID && cell !== CRATE && cell !== PIT) return;
    ctx.fillStyle = cell === PIT ? "#000000d0" : cell === CRATE ? (level.pool.length ? "#2a6a80" : "#6b5b3a") : "#1a1f2b";
    ctx.fillRect(x, y, 1.01, 1.01);
  });
  for (const f of level.walls) {
    const x = f & 31, y = f >> 5 & 31, long = f >> 12 & 3 || Math.SQRT2, [ax, ay] = ALONG[(f >> 10 & 3) + (f >> 12 & 3 ? 0 : 4)];
    line(ctx, "#6d7890", 1.5 * px, [[x, y], [x + ax * long, y + ay * long]]);
  }
}

function drawDoors(ctx, px, doors) {
  for (const { x, y, across, kind, open } of doors) {
    if (kind === CRACK && open > 0) continue;
    line(ctx, DOORS[kind], 4 * px, across ? [[x + open, y + 0.5], [x + 1, y + 0.5]] : [[x + 0.5, y + open], [x + 0.5, y + 1]]);
    if (kind === CRACK) text(ctx, px, "breaks", x + 0.5, HIGH - y - 0.15, DOORS[kind], "center", 9);
  }
}

// What the story still waits for: squares to step on, and things on the walls to press.
function drawStory(ctx, px, story) {
  for (const [event, x0, y0, x1, y1, needs] of story.mRules) {
    if (event !== ENTER) continue;
    ctx.setLineDash([4 * px, 4 * px]);
    ctx.strokeStyle = marked(story, needs) ? READY : DIM;
    ctx.lineWidth = 1.5 * px;
    ctx.strokeRect(x0 + 0.08, HIGH - y1 - 0.92, x1 - x0 + 0.84, y1 - y0 + 0.84);
    ctx.setLineDash([]);
  }
  story.mProps.forEach(([x, y], i) => {
    const rules = story.mRules.filter(([event, which]) => event === PRESS && which === i);
    if (rules.length === 0) return;
    const now = rules.some((r) => marked(story, r[5]));
    ctx.strokeStyle = now ? READY : DIM;
    ctx.lineWidth = 2.5 * px;
    ctx.strokeRect(x + 0.1, HIGH - y - 0.9, 0.8, 0.8);
    text(ctx, px, now ? "press" : "later", x + 0.5, HIGH - y - 0.4, now ? READY : DIM, "center", 10);
  });
}

function drawWire(ctx, px, story) {
  const { wire } = story;
  if (!wire.length) return;
  const ready = marked(story, story.mOptions[HAS_WIRE]), from = [wire[0] + 0.5, wire[1] + 0.5], to = [wire[2] + 0.5, wire[3] + 0.5];
  ctx.setLineDash(ready ? [] : [6 * px, 5 * px]);
  line(ctx, WIRE, 2 * px, [from, to]);
  ctx.setLineDash([]);
  dot(ctx, WIRE, ...from, 0.16);
  text(ctx, px, story.rides ? "riding" : ready ? "zip line: START here" : "zip line: shut", from[0], HIGH - from[1] - 0.3, WIRE);
}

function drawTrain(ctx, px, { train, track }) {
  if (!train) return;
  const [row, first, last] = track;
  line(ctx, "#4a5366", 5 * px, [[first, row + 0.5], [last + 1, row + 0.5]]);
  dot(ctx, "#ffd040", train.nose, row + 0.5, 0.22);
  text(ctx, px, `train${train.aboard ? ", you're on it" : ""}`, train.nose, HIGH - row - 1.05, "#ffd040");
}

function drawThings(ctx, px, world) {
  for (const { kind, x, y } of world.items) {
    dot(ctx, ITEMS[kind][1], x, y, 0.14);
    text(ctx, px, ITEMS[kind][0], x, HIGH - y - 0.24, ITEMS[kind][1], "center", 10);
  }
  for (const m of world.monsters) {
    const [name, colour] = MACHINES[m.kind], down = m.dyingFor >= 0;
    ctx.globalAlpha = m.awake && !down ? 1 : 0.5;
    dot(ctx, colour, m.x, m.y, 0.24);
    if (!down) line(ctx, colour, 2 * px, [[m.x, m.y], [m.x + 0.6 * Math.sin(m.facing), m.y + 0.6 * Math.cos(m.facing)]]);
    ctx.globalAlpha = 1;
    text(ctx, px, down ? "down" : `${name} ${m.health}${m.awake ? (m.sees ? ", sees you" : "") : ", asleep"}`, m.x, HIGH - m.y - 0.36, colour, "center", 10);
  }
  for (const { x, y } of world.shots) dot(ctx, "#fff27a", x, y, 0.09);
  for (const { x, y } of world.flying) dot(ctx, "#f088ff", x, y, 0.13);
}

function drawPlayer(ctx, { x, y, sin, cos }) {
  const far = 5, end = (aside) => [x + far * (sin + aside * cos), HIGH - y - far * (cos - aside * sin)];
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, WIDE, HIGH);
  ctx.clip();
  ctx.fillStyle = "#ffffff1f";
  ctx.beginPath();
  ctx.moveTo(x, HIGH - y);
  ctx.lineTo(...end(-1));
  ctx.lineTo(...end(1));
  ctx.fill();
  ctx.restore();
  dot(ctx, "#fff", x, y, 0.22);
  line(ctx, "#fff", 0.08, [[x, y], [x + 0.6 * sin, y + 0.6 * cos]]);
}

export default [{
  name: "Station",
  size: ({ view }) => (view.walls && view.world?.script && view.mKit ? [WIDE, HIGH + HEAD + FOOT] : null),
  buttons: ({ view }) => [
    ...LEVELS.map((name, n) => ({ name, run: `view.begin(${n}, false)`, on: n === view.number && view.at !== 0 })),
    { name: "Skip scene", run: "view.skip()" },
    { name: "No harm", run: `view.safe = ${!view.safe}`, on: view.safe },
  ],
  draw(ctx, { view }, px) {
    const { world, walls } = view, story = world.script;
    ctx.imageSmoothingEnabled = false;
    ctx.translate(0, HEAD);
    text(ctx, px, `${walls.level.name}   health ${world.health}   cells ${world.ammo}   charges ${world.rockets}   kills ${world.kills} of ${world.many}`, 0.2, -0.35, TEXT, "left", 13);
    drawFloor(ctx, px, view);
    drawTrain(ctx, px, walls.level);
    drawStory(ctx, px, story);
    drawWire(ctx, px, story);
    drawDoors(ctx, px, world.doors);
    drawThings(ctx, px, world);
    drawPlayer(ctx, walls);
    text(ctx, px, "Green is what the story waits for now: a wall to press, or squares to step on. Grey needs something else first.", 0.2, HIGH + 0.75, DIM, "left");
    text(ctx, px, story.scene ? "A scene is playing. Skip scene, START or BACK ends it." : `You are at ${world.x.toFixed(1)}, ${world.y.toFixed(1)}, ${world.z.toFixed(1)} up.`, 0.2, HIGH + 1.5, DIM, "left");
  },
}];

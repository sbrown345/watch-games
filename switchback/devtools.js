const WIDE = 640, HIGH = 512, NODES = 592, STEP = 4.0063, FARTHEST = 150, NEAREST = 2.3, SPREAD = 0.94, REDLINE = 7600, GRIP = 1.6;
const PANEL = WIDE + 14, SIDE = 300, FOOT = HIGH + 14, TRACE = 150;
const RIVALS = ["#4d8dff", "#c3cad6", "#e0b02c"], PLAYER = "#ff7a3a", INK = "#dbe4f2", FAINT = "#8494ad", LINE = "#2b3850";
// Milliseconds on average over 20 s of the first lap, from mj prof on the release build: for each draw of a kind, then for the rest of a frame.
const COST = { strips: 0.33, "road and roof": 0.56, walls: 0.53, "models and trees": 0.60 };
const REST = { "where all is": 13.7, "cars and race": 9, "light and shadow": 2.7, "numbers, sound": 3.9, "watch paints": 4.5 };
const history = { trail: [], grip: [], speed: [], total: -99 };

const text = (ctx, px, words, x, y, colour = INK, size = 12, align = "left") => {
  ctx.fillStyle = colour;
  ctx.font = `${size * px}px sans-serif`;
  ctx.textAlign = align;
  ctx.fillText(words, x, y);
};

const path = (ctx, points, colour, width) => {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.stroke();
};

const heat = (part) => `hsl(${Math.max(0, Math.min(1, part)) * 130} 90% 55%)`;

// How far across the road the walls and the models on a piece of it stand, packed as pieces() in art/bake.py says.
function dressing([, counts, ...rest]) {
  const walls = [], things = [], across = (word) => (word >> 16) * 0.008;
  let k = 0;
  for (let left = counts & 15; left > 0; left--) {
    const edge = rest[k++] & 0x30;
    walls.push(edge === 0 ? across(rest[k++]) : edge === 0x10 ? -8 : 8);
  }
  for (let left = (counts >> 4) & 15; left > 0; left--, k += 2) things.push(across(rest[k]));
  return { walls, things };
}

function remember(car, race) {
  if (car.total < history.total - 20 || race.ms < 0) Object.assign(history, { trail: [], grip: [], speed: [] });
  if (car.total !== history.total) history.speed[car.node] = car.speed;
  history.total = car.total;
  history.trail.push([car.x, HIGH - car.y, Math.max(Math.abs(car.frontUse), Math.abs(car.rearUse))]);
  history.grip.push([car.swing / 9.8, car.pull / 9.8]);
  if (history.trail.length > 400) history.trail.shift();
  if (history.grip.length > 40) history.grip.shift();
}

function drawMap(ctx, px, { view, track, scene, race }) {
  const ground = view.mKit?.ground;
  // It is painted for dusk, so it's shown brighter here.
  ctx.filter = "brightness(2.4)";
  if (ground) ctx.drawImage(ground, 0, 0, WIDE, HIGH);
  ctx.filter = "none";
  const spot = (i, right = 0) => [track.xs[i] + right * track.acrossX[i], HIGH - track.ys[i] - right * track.acrossY[i]];

  // The view: what the floor plan covers.
  const eye = [scene.x, HIGH - scene.y], s = scene.sin, c = scene.cos;
  const at = (z, x) => [eye[0] + z * s + x * c, eye[1] - z * c + x * s];
  ctx.fillStyle = "rgba(255, 240, 150, 0.25)";
  ctx.beginPath();
  for (const [z, x] of [[NEAREST, -NEAREST], [NEAREST, NEAREST], [FARTHEST, FARTHEST], [FARTHEST, -FARTHEST]]) ctx.lineTo(...at(z, x * SPREAD));
  ctx.fill();
  const quick = Math.max(...track.pace);
  for (let i = 0; i < NODES; i += 2) path(ctx, [spot(i, track.line[i]), spot((i + 2) % NODES, track.line[(i + 2) % NODES])], heat(track.pace[i] / quick), 1.6 * px);
  for (let i = 0; i < history.trail.length; i += 2) {
    const [x, y, use] = history.trail[i];
    ctx.fillStyle = heat(1.25 - use * 1.2);
    ctx.fillRect(x - px, y - px, 2 * px, 2 * px);
  }

  // The pieces drawn this frame, numbered from the first to the last.
  const nodes = scene.nodeOf, pieces = scene.order.filter((n) => n >= 0);
  pieces.forEach((piece, n) => {
    const a = nodes[piece], b = nodes[piece + 1], lit = `hsl(${200 + (n / pieces.length) * 140} 90% 65%)`;
    path(ctx, [spot(a, -8), spot(b, -8), spot(b, 8), spot(a, 8), spot(a, -8)], lit, 1.5 * px);
    const { walls, things } = dressing(track.pieces[a / 2]);
    for (const across of walls) path(ctx, [spot(a, across), spot(b, across)], lit, 4 * px);
    for (const across of things) {
      const [x, y] = spot(a, across);
      ctx.fillStyle = lit;
      ctx.fillRect(x - 2.5 * px, y - 2.5 * px, 5 * px, 5 * px);
    }
    const [x, y] = spot(a, 15);
    text(ctx, px, n + 1, x, y, "#fff", 11, "center");
  });

  const carAt = (x, y, heading, colour, big) => {
    ctx.save();
    ctx.translate(x, HIGH - y);
    ctx.rotate(heading);
    ctx.fillStyle = colour;
    ctx.beginPath();
    for (const [u, v] of [[0, -1.4], [0.8, 1], [-0.8, 1]]) ctx.lineTo(u * big * px, v * big * px);
    ctx.fill();
    ctx.restore();
  };
  race.rivals.forEach((r, i) => {
    const j = (r.node + 1) % NODES, mix = (a) => a[r.node] + (a[j] - a[r.node]) * r.past;
    carAt(mix(track.xs) + r.across * track.acrossX[r.node], mix(track.ys) + r.across * track.acrossY[r.node], track.headings[r.node], RIVALS[i], 7);
  });
  carAt(race.car.x, race.car.y, race.car.heading, "#fff", 10);
  carAt(race.car.x, race.car.y, race.car.heading, PLAYER, 7.5);
  if (race.care) text(ctx, px, `${race.care === 2 ? "BRAKE" : "ease off"} for ${Math.round(race.bendSpeed * 3.6)} km/h`, race.car.x + 12 * px, HIGH - race.car.y, race.care === 2 ? PLAYER : "#ffd23e", 13);
  text(ctx, px, "Quick line by speed (red slow, green fast). Dots: where the car went, red where a tyre let go.", 6, HIGH - 8, FAINT, 11);
}

function drawGrip(ctx, px, car) {
  const x = PANEL + 78, y = 106, r = 45;
  text(ctx, px, "Grip circle", PANEL, 14, INK, 14);
  for (const [grip, colour] of [[GRIP, "#5b6d8c"], [GRIP * 0.85, "#3f6b45"]]) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = 1.5 * px;
    ctx.beginPath();
    ctx.arc(x, y, grip * r, 0, 2 * Math.PI);
    ctx.stroke();
  }
  path(ctx, [[x - r * 1.2, y], [x + r * 1.2, y]], LINE, px);
  path(ctx, [[x, y - r * 1.2], [x, y + r * 1.2]], LINE, px);
  history.grip.forEach(([side, along], i) => {
    ctx.fillStyle = `rgba(255, 75, 58, ${(i + 1) / history.grip.length})`;
    ctx.beginPath();
    ctx.arc(x + side * r, y - along * r, (i === history.grip.length - 1 ? 5 : 2.5) * px, 0, 2 * Math.PI);
    ctx.fill();
  });
  text(ctx, px, "power", x, y - r * 1.62, FAINT, 11, "center");
  text(ctx, px, "brakes", x, y + r * 1.76, FAINT, 11, "center");
  const left = PANEL + 166, wide = SIDE - 170;
  const bar = (row, name, part, colour, note) => {
    const top = 34 + row * 27;
    text(ctx, px, name, left, top - 3, FAINT, 11);
    text(ctx, px, note, left + wide, top - 3, INK, 11, "right");
    ctx.fillStyle = LINE;
    ctx.fillRect(left, top, wide, 7);
    ctx.fillStyle = colour;
    ctx.fillRect(left, top, wide * Math.max(0, Math.min(1, part)), 7);
  };
  const front = Math.abs(car.frontUse), rear = Math.abs(car.rearUse);
  bar(0, "front tyres", front, heat(1.2 - front), front > 0.95 ? "sliding wide" : `${Math.round(front * 100)}%`);
  bar(1, "rear tyres", rear, heat(1.2 - rear), rear > 0.95 ? "tail out" : `${Math.round(rear * 100)}%`);
  bar(2, "weight on the nose", car.frontLoad, "#9f8cff", `${Math.round(car.frontLoad * 100)}%`);
  bar(3, `revs, gear ${car.gear + 1}`, car.revs / REDLINE, car.revs > REDLINE * 0.9 ? PLAYER : "#45d07a", Math.round(car.revs));
  bar(4, car.onGrass ? "speed, on grass" : "speed", car.speed / 55, "#6bc3ff", `${Math.round(car.speed * 3.6)} km/h`);
}

function drawBudget(ctx, px, scene) {
  const top = 206;
  text(ctx, px, "This frame, far to near", PANEL, top, INK, 14);
  const pieces = scene.order.filter((n) => n >= 0).length;
  const counts = { strips: scene.order.length - pieces, "road and roof": scene.quads, walls: scene.panels, "models and trees": scene.things };
  const colours = { strips: "#7fb85a", "road and roof": "#8f9bb0", walls: "#d99a5b", "models and trees": "#5fc4c9" };
  let x = PANEL;
  for (const n of scene.order) {
    const wide = SIDE / Math.max(24, scene.order.length);
    ctx.fillStyle = n < 0 ? colours.strips : colours["road and roof"];
    ctx.fillRect(x, top + (n < 0 ? 16 : 10), wide - px, n < 0 ? 10 : 22);
    x += wide;
  }
  text(ctx, px, "low: a strip of land   tall: a piece of road and all on it", PANEL, top + 46, FAINT, 11);
  let row = 0, all = 0;
  const line = (name, ms, colour) => {
    const y = top + 62 + row * 12.4;
    all += ms;
    text(ctx, px, name, PANEL, y, INK, 11);
    ctx.fillStyle = colour;
    ctx.fillRect(PANEL + 126, y - 8, ms * 6, 8);
    text(ctx, px, ms.toFixed(1), PANEL + 131 + ms * 6, y, FAINT, 10);
    row++;
  };
  for (const [name, count] of Object.entries(counts)) line(`${count} ${name}`, count * COST[name], colours[name]);
  for (const [name, ms] of Object.entries(REST)) line(name, ms, "#4b5a75");
  text(ctx, px, `about ${all.toFixed(0)} of 50 ms, from averages in mj`, PANEL, top + 62 + row * 12.4, FAINT, 10);
}

function drawPlan(ctx, px, scene) {
  const plan = scene.mGround?.plan;
  if (!plan) return;
  const top = 406, wide = 150, tall = (wide * plan.height) / plan.width;
  text(ctx, px, "The floor plan, turned for this frame", PANEL, top - 6, INK, 14);
  ctx.filter = "brightness(2.4)";
  ctx.drawImage(plan, PANEL, top, wide, tall);
  ctx.filter = "none";
  text(ctx, px, `${NEAREST} to ${FARTHEST} m`, PANEL + wide + 8, top + tall * 0.5, FAINT, 11);
}

function drawTrace(ctx, px, { track, race }) {
  const wide = PANEL + SIDE, y = (speed) => FOOT + TRACE - 16 - (speed / 55) * (TRACE - 40), x = (node) => (node / NODES) * wide;
  text(ctx, px, "Speed round the lap: grey is the quick line's, orange is yours. Shaded: height of the road.", 4, FOOT + 10, INK, 13);
  const peak = Math.max(...track.hs);
  ctx.fillStyle = "#1c2a3a";
  ctx.beginPath();
  ctx.moveTo(0, FOOT + TRACE - 16);
  track.hs.forEach((h, i) => ctx.lineTo(x(i), FOOT + TRACE - 16 - (h / peak) * 60));
  ctx.lineTo(wide, FOOT + TRACE - 16);
  ctx.fill();
  for (const kmh of [50, 100, 150]) {
    path(ctx, [[0, y(kmh / 3.6)], [wide, y(kmh / 3.6)]], LINE, px);
    text(ctx, px, kmh, wide - 2, y(kmh / 3.6) - 3, FAINT, 10, "right");
  }
  path(ctx, track.pace.map((v, i) => [x(i), y(v)]), "#8f9bb0", 1.5 * px);
  let run = [];
  for (let i = 0; i <= NODES; i++) {
    if (i < NODES && history.speed[i] !== undefined) run.push([x(i), y(history.speed[i])]);
    else if (run.length > 0) {
      path(ctx, run, PLAYER, 2 * px);
      run = [];
    }
  }
  const dot = (node, speed, colour) => {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(x(node), y(speed), 5 * px, 0, 2 * Math.PI);
    ctx.fill();
  };
  race.rivals.forEach((r, i) => dot(r.node, r.speed, RIVALS[i]));
  dot(race.car.node, race.car.speed, PLAYER);
  text(ctx, px, `place ${race.place}   lap ${race.lap}   ${race.laps.map((ms) => (ms / 1000).toFixed(1) + " s").join("  ")}   rescues ${race.rescues}`, 4, FOOT + TRACE - 2, FAINT, 12);
}

export default [{
  name: "Circuit",
  size: ({ view }) => (view.scene && view.race ? [PANEL + SIDE, FOOT + TRACE] : null),
  draw(ctx, { view }, px) {
    const { track, scene, race } = view;
    remember(race.car, race);
    ctx.fillStyle = "#0e1420";
    ctx.fillRect(0, 0, PANEL + SIDE, FOOT + TRACE);
    if (scene.sections === 0) return;
    drawMap(ctx, px, { view, track, scene, race });
    drawGrip(ctx, px, race.car);
    drawBudget(ctx, px, scene);
    drawPlan(ctx, px, scene);
    drawTrace(ctx, px, { track, race });
  },
}];

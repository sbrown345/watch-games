const BETWEEN = 3, OUTSIDE = 15;
const CHUNK_METRES = 20, PIECE_METRES = 5, TILE_METRES = 2.5;
const WINDOW = 7, PIECE_PIXELS = 100, PIECES_ACROSS = 4, PATCH_TILES = 5, TILE_PIXELS = 100, TILES_ACROSS = 8;
const WHOLE_PIXELS = 64, PLAN_WIDE = 448, NEAR_ROWS = 240, PLAN_HIGH = 448;
const VIEW_SLOPE = 0.73, HIDE_REACH = 2.5;
const HOURS = ["DAY", "GOLD", "DUSK", "NIGHT", "LAST"];

const INK = "#c9d4e8", DIM = "#7f8db0", GOLD = "#ffc94a", NEW = "#7dffb0", HERO = "#ff5fa8", CAT = "#ffb35c", BAD = "#ff7a6b", WAY = "#8fd0ff";

/** What shows where a floor has no paint: water or sky if the world has any under it, else the colour round it. */
const beneath = ({ floor, shop }) => (floor.mUnder ? "#16324a" : `#${(shop.border & 0xffffff).toString(16).padStart(6, "0")}`);

function text(ctx, px, words, x, y, ink = INK, align = "left", size = 12, bold = false) {
  ctx.font = `${bold ? "bold " : ""}${size * px}px sans-serif`;
  ctx.textAlign = align;
  ctx.lineJoin = "round";
  ctx.lineWidth = 3 * px;
  ctx.strokeStyle = "#0b1020";
  ctx.strokeText(words, x, y);
  ctx.fillStyle = ink;
  ctx.fillText(words, x, y);
}

function line(ctx, points, ink, width, dash = []) {
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.setLineDash(dash);
  ctx.strokeStyle = ink;
  ctx.lineWidth = width;
  ctx.stroke();
  ctx.setLineDash([]);
}

function dot(ctx, x, y, r, ink) {
  ctx.fillStyle = ink;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.fill();
}

function ring(ctx, x, y, r, ink, width, dash = []) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.setLineDash(dash);
  ctx.strokeStyle = ink;
  ctx.lineWidth = width;
  ctx.stroke();
  ctx.setLineDash([]);
}

// ---- The rules of story/solve.ts and Play.happens, read from the life that the watch has loaded.

const known = ({ mStory }) => new Set([...mStory.mFacts.keys()]);

function rules({ mLife, mId, mIndex }) {
  const full = (fact) => (fact.includes(":") ? fact : `${mId}:${fact}`);
  const people = mLife.get("people"), places = mLife.get("places");
  const beats = mLife.get("beats").map((b) => ({
    spot: b.get("at"), hours: b.get("hours"), needs: b.get("needs").map(full), without: b.get("without").map(full), gives: b.get("gives").map(full),
    choices: (b.get("choose") ?? []).map((c) => ({ text: c.get("text"), gives: c.get("gives").map(full) })),
  }));
  const between = mIndex === BETWEEN;
  return {
    full, people, places, beats, between,
    ready: full(between ? "morning" : mLife.get("last").get("ready")),
    hours: between ? [0] : [0, 1, 2, 3],
    name: (spot) => (spot < people.length ? people[spot].get("name") : places[spot - people.length][0]),
    there: (spot, hour) => spot >= people.length || people[spot].get("at")[between ? 0 : hour] !== null,
  };
}

const happens = ({ beats }, spot, hour, facts) =>
  beats.find((b) => b.spot === spot && b.hours & (1 << hour) && b.needs.every((f) => facts.has(f)) && !b.without.some((f) => facts.has(f)));

/** What a visit would do: "new" teaches something, "old" only talks, "" is nobody or nothing. */
function visit(rule, spot, hour, facts) {
  if (!rule.there(spot, hour)) return "";
  const beat = happens(rule, spot, hour, facts);
  if (!beat) return "";
  return [...beat.gives, ...beat.choices.flatMap((c) => c.gives)].some((f) => !facts.has(f)) ? "new" : "old";
}

const routes = new Map();

/** The fewest visits that finish the life from here, or null when it can't be finished. */
function route(rule, facts) {
  const matters = new Set(rule.beats.flatMap((b) => [...b.needs, ...b.without]).concat(rule.ready));
  const name = (set) => [...set].filter((f) => matters.has(f)).sort().join();
  const from = name(facts), kept = `${rule.ready} ${from}`;
  if (routes.has(kept)) return routes.get(kept);
  const spots = rule.people.length + rule.places.length, seen = new Set([from]);
  let ends = [{ facts, done: [] }], found = facts.has(rule.ready) ? [] : null;
  while (!found && ends.length) {
    const next = [];
    for (const { facts: has, done } of ends) {
      for (const hour of rule.hours) for (let spot = 0; spot < spots; spot++) {
        const beat = rule.there(spot, hour) && happens(rule, spot, hour, has);
        for (const choice of beat ? (beat.choices.length ? beat.choices : [null]) : []) {
          const more = new Set([...has, ...beat.gives, ...(choice?.gives ?? [])]), key = name(more);
          if (seen.has(key)) continue;
          seen.add(key);
          const steps = [...done, { spot, hour, choice: choice?.text, gives: [...more].filter((f) => !has.has(f)) }];
          if (!found && more.has(rule.ready)) found = steps;
          next.push({ facts: more, done: steps });
        }
      }
    }
    ends = next;
  }
  routes.set(kept, found);
  return found;
}

/** The last goal whose facts are known, as Play.aim picks it. */
function goalOf({ mLife }, { full }, facts) {
  const goals = mLife.get("goals");
  return Math.max(0, goals.findLastIndex((g) => g.get("needs").every((f) => facts.has(full(f)))));
}

// ---- World: all of it from above, in metres from its north-west corner.

const SIDE = 0.3;

function drawChunks(ctx, px, world) {
  const { mIds, mChunks, across, half } = world;
  let all = 0, held = 0;
  mIds.forEach((id, k) => {
    if (id === null) return;
    all++;
    const x = (k % across) * CHUNK_METRES - half, y = Math.floor(k / across) * CHUNK_METRES - half;
    if (mChunks[k]) {
      held++;
      ctx.strokeStyle = "#ffffff30";
      ctx.lineWidth = px;
      ctx.strokeRect(x, y, CHUNK_METRES, CHUNK_METRES);
    } else {
      ctx.fillStyle = "#0b1020a0";
      ctx.fillRect(x, y, CHUNK_METRES, CHUNK_METRES);
    }
  });
  return { all, held };
}

/** Walls and roofs. An upright face's shape has 10 numbers: normal, distance, corner, way right (2), height. A slope's has 13. */
function drawFaces(ctx, px, town) {
  const seen = { all: 0, large: 0, small: 0 }, drawn = [];
  for (const { things } of town.mChunks) for (const face of things.flat()) {
    seen.all++;
    const g = face.shape, [x, y] = [g[4], -g[5]];
    const points = g.length === 10
      ? [[x, y], [x + g[7], y - g[8]]]
      : [[x, y], [x + g[7], y - g[8]], [x + g[7] + g[10], y - g[8] - g[11]], [x + g[10], y - g[11]], [x, y]];
    if (face.seen !== town.mFrame) line(ctx, points, "#e8d8b058", px);
    else {
      seen[face.large ? "large" : "small"]++;
      drawn.push([points, face.large ? GOLD : "#ff8a5c"]);
    }
  }
  for (const [points, ink] of drawn) line(ctx, points, ink, 2 * px);
  return seen;
}

function drawEye(ctx, px, { x, y, sin, cos }) {
  const end = (way, long = 40) => [x + (sin + way * VIEW_SLOPE * cos) * long, -y - (cos - way * VIEW_SLOPE * sin) * long];
  ctx.beginPath();
  for (const [a, b] of [end(-1), [x, -y], end(1)]) ctx.lineTo(a, b);
  ctx.fillStyle = "#ffffff1c";
  ctx.fill();
  line(ctx, [end(-1), [x, -y], end(1)], "#ffffff90", px);
  dot(ctx, x, -y, 3 * px, "#fff");
}

function drawWays(ctx, px, { mPlaces, mNext }) {
  mNext.forEach((row, from) => row.forEach((to) => {
    if (to > from) line(ctx, [mPlaces[from], mPlaces[to]].map(([x, y]) => [x, -y]), "#8fd0ff50", px, [2 * px, 4 * px]);
  }));
}

function drawCat(ctx, px, { cat, mTo, mRoute, mFollows }) {
  if (!mFollows) line(ctx, [[cat.x, -cat.y], ...mRoute.map(([x, y]) => [x, -y]), [mTo[0], -mTo[1]]], CAT, 2 * px, [6 * px, 4 * px]);
  dot(ctx, cat.x, -cat.y, 5 * px, CAT);
  text(ctx, px, "Cat", cat.x + 8 * px, -cat.y + 4 * px, CAT);
}

function drawSpots(ctx, px, play, rule, facts, hour) {
  const inside = play.mInside ? 1 : 0;
  rule.places.forEach(([label, x, y, reach, within], i) => {
    if (within !== inside) return;
    const what = visit(rule, rule.people.length + i, hour, facts), ink = what === "new" ? NEW : what ? INK : DIM;
    ring(ctx, x, -y, reach, ink, (what === "new" ? 2 : 1) * px);
    text(ctx, px, label.toLowerCase(), x, -y - reach - 3 * px, ink, "center", 10);
  });
  play.mPeople.forEach(({ here, figure, name }, i) => {
    if (!here || figure === play.mGuide.cat) return;
    const what = visit(rule, i, hour, facts);
    dot(ctx, figure.x, -figure.y, 6 * px, what === "new" ? NEW : INK);
    line(ctx, [[figure.x, -figure.y], [figure.x + Math.sin(figure.facing) * 11 * px, -figure.y - Math.cos(figure.facing) * 11 * px]], "#fff", 2 * px);
    text(ctx, px, name, figure.x + 10 * px, -figure.y + 4 * px, what === "new" ? NEW : "#fff", "left", 12, true);
  });
}

function drawLastHour(ctx, px, { mCount, mLife }) {
  for (const [, label, x, y, z] of mLife.get("last").get("hides")) {
    ring(ctx, x, -y, HIDE_REACH, NEW, 2 * px);
    text(ctx, px, `${label}${z > 0 ? `, ${z.toFixed(0)} m up` : ""}`, x, -y - HIDE_REACH - 3 * px, NEW, "center", 11, true);
  }
  mCount.mFires.forEach(([x, y, size], i) => {
    const lit = i < mCount.mLit.length;
    if (lit) dot(ctx, x, -y, size / 2, "#ff5a2ca0");
    ring(ctx, x, -y, size / 2, "#ff8a5c", px, lit ? [] : [3 * px, 3 * px]);
  });
  const { x, y } = mCount.mBurner;
  dot(ctx, x, -y, 6 * px, BAD);
  text(ctx, px, "The burner", x + 9 * px, -y + 4 * px, BAD, "left", 12, true);
}

function drawHero(ctx, px, { x, y, z, facing }) {
  line(ctx, [[x, -y], [x + Math.sin(facing) * 14 * px, -y - Math.cos(facing) * 14 * px]], "#fff", 3 * px);
  dot(ctx, x, -y, 7 * px, "#fff");
  dot(ctx, x, -y, 5 * px, HERO);
  if (z > 0.3 && z < OUTSIDE) text(ctx, px, `${z.toFixed(1)} m up`, x + 11 * px, -y + 16 * px, HERO);
}

function key(ctx, px, x, y, rows) {
  for (const [ink, words, bold] of rows) {
    if (words) {
      if (ink) dot(ctx, x + 4 * px, y - 4 * px, 4 * px, ink);
      text(ctx, px, words, x + (ink ? 14 * px : 0), y, INK, "left", 12, bold);
    }
    y += (words ? 19 : 9) * px;
  }
}

function drawWorld(ctx, { view }, px) {
  const { play } = view, { world, walk } = play, { half, shop, town, floor } = world, { hour } = shop;
  const rule = rules(play), facts = known(play), counting = play.mCount !== null;
  ctx.fillStyle = beneath(world);
  ctx.fillRect(0, 0, 2 * half, 2 * half);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, 2 * half, 2 * half);
  ctx.clip();
  ctx.translate(half, half);
  ctx.drawImage(floor.mWhole, -half, -half, 2 * half, 2 * half);
  const chunks = drawChunks(ctx, px, world);
  drawEye(ctx, px, walk.eye);
  const faces = drawFaces(ctx, px, town);
  drawWays(ctx, px, play.mGuide);
  for (const { x, y } of play.mAnimals) dot(ctx, x, -y, 3 * px, "#fff");
  for (const one of play.mEchoes) if (one) { ring(ctx, one.x, -one.y, 5 * px, "#bfefff", 2 * px); text(ctx, px, `echo${one.z > 1 ? `, ${one.z.toFixed(0)} m up` : ""}`, one.x + 8 * px, -one.y + 4 * px, "#bfefff", "left", 10); }
  if (counting) drawLastHour(ctx, px, play);
  else drawSpots(ctx, px, play, rule, facts, hour);
  drawCat(ctx, px, play.mGuide);
  drawHero(ctx, px, walk.hero);
  ctx.restore();
  const goals = play.mLife.get("goals");
  key(ctx, px, 2 * half + 10 * px, 18 * px, [
    ["", play.mLife.get("title"), true],
    ["", `${play.mLife.get("hours")[hour] ?? HOURS[hour]}${play.mInside ? ", inside" : ""}`],
    ["", counting ? "Hide it before the fire comes" : goals[goalOf(play, rule, facts)].get("text"), true],
    [],
    [HERO, "you"], [CAT, "the cat, and where it leads"],
    [NEW, counting ? "a hiding place" : "has something new to tell"], ...(counting ? [] : [[INK, "talks, but nothing new"]]),
    [WAY, "the ways the cat knows"],
    [],
    ["", `${chunks.held} of ${chunks.all} squares in memory`], ["", "The dark ones aren't loaded."],
    [],
    ["", `${faces.all} walls and roofs loaded`], [GOLD, `${faces.large} in view, sharp`], ["#ff8a5c", `${faces.small} in view, half size`],
    [],
    ["", `${(town.bytes / 1024).toFixed(0)} KB of sharp pictures`], ["", `${(town.mSmallBytes / 1024).toFixed(0)} KB of half-size ones`],
  ]);
}

// ---- Story: who has something to say at which hour, and the shortest way to the end from here.

const STORY_WIDE = 800, STORY_HIGH = 640, ROW = 21, NAMES = 140, HOUR_WIDE = 42, STEPS_AT = 336, GOALS_AT = 590;

function wrap(ctx, words, wide) {
  const out = [""];
  for (const word of words.split(" ")) {
    const longer = out.at(-1) ? `${out.at(-1)} ${word}` : word;
    if (out.at(-1) && ctx.measureText(longer).width > wide) out.push(word);
    else out[out.length - 1] = longer;
  }
  return out;
}

function drawWhen(ctx, px, play, rule, facts, hour, next) {
  const spots = [...rule.people, ...rule.places].map((_, spot) => spot).filter((spot) => rule.hours.some((h) => visit(rule, spot, h, facts)));
  text(ctx, px, "Who has something to say", 0, 16, "#fff", "left", 14, true);
  ctx.fillStyle = "#ffffff18";
  if (rule.hours.includes(hour)) ctx.fillRect(NAMES + rule.hours.indexOf(hour) * HOUR_WIDE, 26, HOUR_WIDE, 24 + spots.length * ROW);
  for (const [i, h] of rule.hours.entries()) text(ctx, px, HOURS[h], NAMES + (i + 0.5) * HOUR_WIDE, 42, h === hour ? GOLD : DIM, "center", 11, true);
  spots.forEach((spot, row) => {
    const y = 64 + row * ROW, name = rule.name(spot);
    text(ctx, px, spot < rule.people.length ? name : name.toLowerCase(), 0, y, next?.spot === spot ? GOLD : INK, "left", 12, next?.spot === spot);
    for (const [i, h] of rule.hours.entries()) {
      const what = visit(rule, spot, h, facts), x = NAMES + (i + 0.5) * HOUR_WIDE;
      if (what) dot(ctx, x, y - 4, what === "new" ? 6 : 2.5, what === "new" ? NEW : DIM);
      if (next?.spot === spot && next.hour === h) ring(ctx, x, y - 4, 9, GOLD, 2);
    }
  });
  const y = 64 + spots.length * ROW + 10;
  key(ctx, 1, 0, y, [[NEW, "teaches something new"], [DIM, "talks, but nothing new"], [GOLD, "next on the shortest way"]]);
}

function drawSteps(ctx, px, play, rule, way) {
  text(ctx, px, way?.length ? `Shortest way on: ${way.length} to go` : "Shortest way on", STEPS_AT, 16, "#fff", "left", 14, true);
  if (!way) return text(ctx, px, "This life can't be finished any more!", STEPS_AT, 42, BAD, "left", 13, true);
  let y = 42;
  const mark = play.mId.length + 1;
  for (const [i, { spot, hour, choice, gives }] of way.entries()) {
    if (y > STORY_HIGH - 40) { text(ctx, px, `and ${way.length - i} more`, STEPS_AT, y, DIM); return; }
    const name = rule.name(spot), when = rule.between ? "" : `${HOURS[hour].toLowerCase()}, `;
    text(ctx, px, `${i + 1}. ${when}${spot < rule.people.length ? name : name.toLowerCase()}`, STEPS_AT, y, i ? INK : GOLD, "left", 12, i === 0);
    y += 16;
    if (choice) { ctx.font = "11px sans-serif"; for (const part of wrap(ctx, `“${choice}”`, GOALS_AT - STEPS_AT - 40)) { text(ctx, px, part, STEPS_AT + 16, y, WAY, "left", 11); y += 14; } }
    text(ctx, px, `learns ${gives.map((f) => f.slice(mark)).join(", ")}`, STEPS_AT + 16, y, DIM, "left", 11);
    y += 20;
  }
  text(ctx, px, rule.between ? "Then the sun comes up." : play.mCount ? "It is the last hour: World shows where to hide it." : "Then tap the sky for the last hour.", STEPS_AT, y, NEW);
}

function drawGoals(ctx, px, play, rule, facts) {
  const goals = play.mLife.get("goals"), at = goalOf(play, rule, facts);
  text(ctx, px, "What the watch says to do", GOALS_AT, 16, "#fff", "left", 14, true);
  goals.forEach((g, i) => text(ctx, px, `${i === at ? "▶ " : "    "}${g.get("text")}`, GOALS_AT, 42 + i * 18, i === at ? GOLD : i < at ? INK : DIM, "left", 12, i === at));
  let y = 42 + goals.length * 18 + 24;
  const mine = [...facts].filter((f) => f.startsWith(`${play.mId}:`)).map((f) => f.slice(play.mId.length + 1));
  const echoes = mine.filter((f) => f.startsWith("echo")).length, before = facts.size - mine.length;
  text(ctx, px, "What is known", GOALS_AT, y, "#fff", "left", 14, true);
  y += 22;
  ctx.font = "12px sans-serif";
  for (const part of wrap(ctx, mine.filter((f) => !f.startsWith("echo")).join(", ") || "nothing yet", STORY_WIDE - GOALS_AT)) { text(ctx, px, part, GOALS_AT, y); y += 17; }
  y += 6;
  text(ctx, px, `${echoes} of ${play.mLife.get("echoes").length} echoes found here`, GOALS_AT, y, "#bfefff");
  text(ctx, px, `${before} facts from other lives`, GOALS_AT, y + 18, DIM);
}

function drawStory(ctx, { view }, px) {
  const { play } = view, rule = rules(play), facts = known(play), way = route(rule, facts);
  drawWhen(ctx, 1, play, rule, facts, play.world.shop.hour, way?.[0]);
  drawSteps(ctx, 1, play, rule, way);
  drawGoals(ctx, 1, play, rule, facts);
}

// ---- Ground: the three maps of the floor, how they are laid down, and how the strips stand up on the screen.

const BOX = 330, GAP = 40, TOP = 48;

/** A map that wraps round, put back in order: each square of it is drawn where it lies in the world. */
function unroll(ctx, px, map, { many, west, north, pixels, state }) {
  const side = BOX / many;
  for (let j = 0; j < many; j++) for (let i = 0; i < many; i++) {
    const a = (west + i) % many, b = (north + j) % many, how = state(b * many + a);
    ctx.drawImage(map, a * pixels, b * pixels, pixels, pixels, i * side, j * side, side, side);
    if (!how) continue;
    ctx.fillStyle = `${how}40`;
    ctx.fillRect(i * side, j * side, side, side);
    ctx.strokeStyle = how;
    ctx.lineWidth = px;
    ctx.strokeRect(i * side + 2 * px, j * side + 2 * px, side - 4 * px, side - 4 * px);
  }
}

function drawGround(ctx, { view }, px) {
  const { world, walk } = view.play, { floor, shop, half, across, width } = world, { eye, hero } = walk;
  const { stamp } = shop, border = beneath(world), waiting = floor.mWest < 0;
  const box = (column, row, title, about, draw) => {
    ctx.save();
    ctx.translate(column * (BOX + GAP), row * (BOX + TOP + 24));
    text(ctx, px, title, 0, 16, "#fff", "left", 13, true);
    text(ctx, px, about, 0, 34, DIM, "left", 11);
    ctx.translate(0, TOP);
    ctx.fillStyle = border;
    ctx.fillRect(0, 0, BOX, BOX);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, BOX, BOX);
    ctx.clip();
    draw();
    ctx.restore();
    ctx.restore();
  };
  const spot = (metres, west, north, { x, y }) => [((x + half) - west) * BOX / metres, ((half - y) - north) * BOX / metres];
  const standing = (metres, west, north) => {
    const [ex, ey] = spot(metres, west, north, eye), [hx, hy] = spot(metres, west, north, hero);
    line(ctx, [[ex, ey], [ex + eye.sin * 26 * px, ey - eye.cos * 26 * px]], "#fff", 2 * px);
    dot(ctx, ex, ey, 4 * px, "#fff");
    dot(ctx, hx, hy, 5 * px, HERO);
  };
  const metres = 2 * half, pieceWest = floor.mPieceWest * PIECE_METRES, pieceNorth = floor.mPieceNorth * PIECE_METRES;
  const west = floor.mWest * TILE_METRES, north = floor.mNorth * TILE_METRES, middle = WINDOW * PIECE_METRES, close = PATCH_TILES * TILE_METRES;
  const lost = floor.mPieceStamps.filter((s) => s === 0).length, rough = floor.mHeldStamps.filter((s) => s !== stamp).length;
  const frame = (whole, x, y, side, ink) => { const k = BOX / whole; ctx.strokeStyle = ink; ctx.lineWidth = 2 * px; ctx.strokeRect(x * k, y * k, side * k, side * k); };

  box(0, 0, `1. All of the world, ${metres} m`, `${across * WHOLE_PIXELS} pixels across. It shows beyond the other two.`, () => {
    ctx.drawImage(floor.mWhole, 0, 0, BOX, BOX);
    frame(metres, pieceWest, pieceNorth, middle, WAY);
    if (!waiting) frame(metres, west, north, close, GOLD);
    standing(metres, 0, 0);
  });
  box(1, 0, `2. Round you, ${middle} m`, lost ? `${lost} of ${WINDOW * WINDOW} squares still to paint` : "every square painted", () => {
    unroll(ctx, px, floor.mMap, { many: WINDOW, west: floor.mPieceWest, north: floor.mPieceNorth, pixels: PIECE_PIXELS, state: (slot) => (floor.mPieceStamps[slot] === 0 ? BAD : floor.mPieceStamps[slot] !== stamp ? "#c79bff" : null) });
    if (!waiting) { ctx.save(); ctx.translate(-pieceWest * BOX / middle, -pieceNorth * BOX / middle); frame(middle, west, north, close, GOLD); ctx.restore(); }
    standing(middle, pieceWest, pieceNorth);
  });
  box(2, 0, `3. Underfoot, ${close} m`, waiting ? "being made" : rough ? `${PATCH_TILES ** 2 - rough} tiles sharp, ${rough} borrowed from map 2` : "every tile sharp", () => {
    if (waiting) return;
    unroll(ctx, px, floor.mPatch, { many: PATCH_TILES, west: floor.mWest, north: floor.mNorth, pixels: TILE_PIXELS, state: (slot) => (floor.mHeldStamps[slot] !== stamp ? GOLD : null) });
    standing(close, west, north);
  });
  box(0, 1, "4. Laid flat, turned the way you look", "Top: underfoot. Below the line: farther off.", () => {
    ctx.drawImage(floor.mPlan, 0, 0, BOX, BOX);
    line(ctx, [[0, NEAR_ROWS / PLAN_HIGH * BOX], [BOX, NEAR_ROWS / PLAN_HIGH * BOX]], GOLD, 2 * px, [6 * px, 4 * px]);
  });
  box(1, 1, `5. Cut into ${floor.mStrips.length} strips, each stretched`, "Wider and taller the nearer it is.", () => {
    ctx.fillStyle = "#1a2340";
    ctx.fillRect(0, 0, BOX, BOX);
    ctx.scale(BOX / width, BOX / width);
    floor.mStrips.forEach((strip, k) => {
      const named = (name) => [...strip].find(([key]) => String(key).includes(name))[1];
      const first = named("bitmapY"), high = named("bitmapHeight"), [wide, , left, , tall, top] = floor.mStripNumbers[k];
      ctx.drawImage(floor.mPlan, 0, first, PLAN_WIDE, high, left, first * tall + top + eye.horizon, PLAN_WIDE * wide, high * tall);
      line(ctx, [[0, first * tall + top + eye.horizon], [width, first * tall + top + eye.horizon]], "#ffffff50", px);
    });
    ring(ctx, width / 2, width / 2, width / 2, "#ffffffa0", 2 * px);
  });
  ctx.save();
  ctx.translate(2 * (BOX + GAP), BOX + TOP + 24);
  key(ctx, px, 0, 40, [
    ["", "How to read it", true],
    [HERO, "you"], ["#fff", "the camera, a few metres behind"],
    [WAY, "where map 2 lies"], [GOLD, "where map 3 lies"],
    [],
    [BAD, "not painted yet: map 1 shows there"], ["#c79bff", "still in the last hour's light"], [GOLD, "a tile borrowed from map 2"],
    [],
    ["", "Maps 2 and 3 wrap round: a square that"], ["", "comes in takes the place of one that went"], ["", "out. Here they are put back in order."],
    [],
    ["", `Pages of light in use: ${shop.mPages.filter((p) => p >= 0).length} of ${shop.mPages.length}`],
  ]);
  ctx.restore();
}

const playing = ({ view }) => view.play?.walk && view.play.mGuide;

export default [
  { name: "World", size: (app) => (playing(app) ? [app.view.play.world.half * (2 + SIDE * 2), app.view.play.world.half * 2] : null), draw: drawWorld },
  { name: "Story", size: (app) => (playing(app) ? [STORY_WIDE, STORY_HIGH] : null), draw: drawStory },
  { name: "Ground", size: (app) => (playing(app) ? [3 * BOX + 2 * GAP, 2 * (BOX + TOP) + 24] : null), draw: drawGround },
];

export { route, rules, visit };

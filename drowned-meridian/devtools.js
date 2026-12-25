const TITLE = 0;
const SCREEN = 466, DGRID = 30, DCELL = 16, NELL_H = 200, WALK_PX_PER_S = 150, IMG_GLINT = 67;

const SATCHEL = -1;
// The watch only knows its scenes by number. This is the order of SCENES in game/index.ts.
const CHAPTERS = [
  { name: "1 The Ghost on the Wire", scenes: ["Cable station", "Harbour", "Café do Gil", "Sacristy"] },
  { name: "2 The Horseman", scenes: ["Horseman's ledge", "Crater", "Lava tube"] },
  { name: "3 Nordlicht", scenes: ["Ship's hold", "Hessel's cabin"] },
  { name: "4 The Drowned Meridian", scenes: ["Bronze door", "River", "Hall of kings", "Pillar", "Way out"] },
];
const SCENES = CHAPTERS.flatMap(({ scenes }) => scenes);

const DARK = "#0d141b", CARD_BACK = "#16202a", PALE = "#ece5d6", DIM = "#93a0ac", FAINT = "#4c5a67";
const GOLD = "#ffd27a", DONE = "#7fd6a0", RED = "#ff8a73", BLUE = "#86c5ff", FLOOR = "#58d69a", VIOLET = "#c7a6ff";

const css = (rgb) => `#${rgb.toString(16).padStart(6, "0")}`;
const clamp = (n, low, high) => Math.min(high, Math.max(low, n));
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

function font(ctx, px, size, bold) {
  ctx.font = `${bold ? "bold " : ""}${size * px}px sans-serif`;
}

function text(ctx, px, words, x, y, colour = PALE, { align = "left", size = 12, bold = false } = {}) {
  font(ctx, px, size, bold);
  ctx.textAlign = align;
  ctx.fillStyle = colour;
  ctx.fillText(words, x, y);
}

function short(ctx, px, words, wide, size = 12) {
  font(ctx, px, size);
  if (ctx.measureText(words).width <= wide) return words;
  let end = words.length;
  while (end > 1 && ctx.measureText(`${words.slice(0, end).trimEnd()}…`).width > wide) end--;
  return `${words.slice(0, end).trimEnd()}…`;
}

function wrapped(ctx, px, words, wide, size = 12) {
  font(ctx, px, size);
  const lines = [""];
  for (const word of words.split(/\s+/)) {
    const longer = lines.at(-1) ? `${lines.at(-1)} ${word}` : word;
    if (lines.at(-1) && ctx.measureText(longer).width > wide) lines.push(word);
    else lines[lines.length - 1] = longer;
  }
  return lines;
}

function background(ctx, [wide, high]) {
  ctx.fillStyle = DARK;
  ctx.fillRect(0, 0, wide, high);
}

function dot(ctx, x, y, r, colour) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.fillStyle = colour;
  ctx.fill();
}

function line(ctx, colour, width, points, dash = []) {
  ctx.setLineDash(dash);
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.beginPath();
  for (const point of points) ctx.lineTo(...point);
  ctx.stroke();
  ctx.setLineDash([]);
}

function shape(ctx, points) {
  ctx.beginPath();
  for (const point of points) ctx.lineTo(...point);
  ctx.closePath();
}

const pairs = (flat) => Array.from({ length: flat.length / 2 }, (_, i) => [flat[i * 2], flat[i * 2 + 1]]);

function onScreen(ctx) {
  ctx.beginPath();
  ctx.arc(SCREEN / 2, SCREEN / 2, SCREEN / 2, 0, 2 * Math.PI);
}

// ---- The program: every script in the game, as the list of numbers in GD.P ----

const [RET, SAY, SET, CLR, GIVE, TAKE, GO, IFNOT, JMP, CHOICES, MORSE, SFX, CLIP, WAIT, WALK, FACE, CARD, , SHAKE, LISTEN, END, HOLD, SCRAP] = Array(23).keys();
const LENGTHS = { [RET]: 1, [SAY]: 3, [GO]: 3, [IFNOT]: 3, [WALK]: 3, [END]: 1, [SCRAP]: 1 };
const HS_STRIDE = 13, [USE, TALK, PICK, EXIT] = [0, 1, 2, 3];
const [IS, IS_NOT, HAS, HAS_NOT] = [1, 2, 3, 4];

const lengthOf = (P, pc) => (P[pc] === CHOICES ? 2 + 3 * P[pc + 1] : LENGTHS[P[pc]] ?? 2);
const optionsAt = (P, pc) => Array.from({ length: P[pc + 1] }, (_, i) => P.slice(pc + 2 + i * 3, pc + 5 + i * 3));
const termsAt = (C, at) => (at < 0 ? [] : Array.from({ length: C[at] }, (_, i) => [C[at + 1 + i * 2], C[at + 2 + i * 2]]));
const rulesAt = (L, at) => (at < 0 ? [] : Array.from({ length: L[at] }, (_, i) => [L[at + 1 + i * 2], L[at + 2 + i * 2]]));

function readThings({ SC_HS, S, L }, scene) {
  const list = SC_HS[scene];
  return Array.from({ length: list.length / HS_STRIDE }, (_, i) => {
    const [x, y, w, h, name, walkX, walkY, face, when, look, use, items, kind] = list.slice(i * HS_STRIDE, (i + 1) * HS_STRIDE);
    return { x, y, w, h, name: S[name], walkX, walkY, face, when, look, use, kind, rules: rulesAt(L, items) };
  });
}

// Everything the player can do, each with the script it starts.
function readDeeds(gd) {
  const { S, IT_NAME, IT_LOOK, IT_COMB, L, SC_HS } = gd, item = (i) => S[IT_NAME[i]];
  const verbs = { [USE]: "Use", [TALK]: "Talk to", [PICK]: "Take", [EXIT]: "Way out:" };
  const deeds = SC_HS.flatMap((_, scene) => readThings(gd, scene).flatMap((thing, spot) => [
    { does: `Look at ${thing.name}`, addr: thing.look },
    { does: `${verbs[thing.kind]} ${thing.name}`, addr: thing.use },
    ...thing.rules.map(([i, addr]) => ({ does: `${item(i)} on ${thing.name}`, addr, needs: i })),
  ].map((deed) => ({ ...deed, scene, spot, when: thing.when }))));
  IT_LOOK.forEach((addr, i) => deeds.push({ does: `Look at ${item(i)}`, addr, needs: i, when: -1 }));
  IT_COMB.forEach((at, i) => rulesAt(L, at).forEach(([other, addr]) => deeds.push({ does: `${item(other)} with ${item(i)}`, addr, needs: other, when: -1 })));
  return deeds.filter(({ addr }) => addr >= 0);
}

// For each number a script can reach, the tests that every way there has to pass.
function reach(P, addr) {
  const known = new Map([[addr, { tests: new Map(), said: "" }]]), todo = [addr];
  const visit = (pc, tests, said) => {
    const old = known.get(pc);
    const both = old ? new Map([...old.tests].filter(([test]) => tests.has(test))) : tests;
    if (old && both.size === old.tests.size) return;
    known.set(pc, { tests: both, said: old ? old.said : said });
    todo.push(pc);
  };
  while (todo.length) {
    const pc = todo.pop(), { tests, said } = known.get(pc), op = P[pc], next = pc + lengthOf(P, pc);
    const passing = (at, holds) => (at < 0 ? tests : new Map([...tests, [`${at} ${holds}`, { at, holds }]]));
    if (op === JMP) visit(P[pc + 1], tests, said);
    else if (op === IFNOT) {
      visit(next, passing(P[pc + 1], true), said);
      visit(P[pc + 2], passing(P[pc + 1], false), said);
    } else if (op === CHOICES) for (const [when, words, to] of optionsAt(P, pc)) visit(to, passing(when, true), words);
    else if (op !== RET && op !== END) visit(next, tests, said);
  }
  return known;
}

// A choice that can be taken once sets a flag of its own first, which only that choice tests.
function onceFlags({ P, C }) {
  const flags = new Map();
  for (let pc = 0; pc < P.length; pc += lengthOf(P, pc)) {
    if (P[pc] !== CHOICES) continue;
    for (const [when, said, to] of optionsAt(P, pc)) {
      const last = termsAt(C, when).at(-1);
      if (last?.[0] === IS_NOT && P[to] === SET && P[to + 1] === last[1]) flags.set(last[1], said);
    }
  }
  return flags;
}

// What each deed can change in the story, and the tests on the way to it.
function readEvents(gd) {
  const { P } = gd, once = onceFlags(gd), events = [];
  for (const deed of readDeeds(gd)) {
    const groups = new Map();
    for (const [pc, { tests, said }] of reach(P, deed.addr)) {
      const op = P[pc], what = P[pc + 1];
      if (![SET, GIVE, CLIP, GO].includes(op) || op === SET && once.has(what)) continue;
      const key = [...tests.keys()].sort().join();
      if (!groups.has(key)) groups.set(key, { ...deed, tests: [...tests.values()], said, flags: [], items: [], clips: [], to: -1 });
      const event = groups.get(key);
      if (op === GO) event.to = what;
      else event[op === SET ? "flags" : op === GIVE ? "items" : "clips"].push(what);
    }
    events.push(...groups.values());
  }
  return events;
}

// GD never changes while the app runs, so this is worked out once.
let story = null;
function readStory(gd) {
  if (story) return story;
  const events = readEvents(gd), tested = new Map();
  events.forEach((event, i) => {
    for (const at of [event.when, ...event.tests.map((test) => test.at)]) for (const [kind, flag] of termsAt(gd.C, at)) {
      if (kind === IS || kind === IS_NOT) tested.set(flag, (tested.get(flag) ?? new Set()).add(i));
    }
  });
  const matters = (event, i) => event.items.length || event.clips.length || event.to >= 0 || event.flags.some((flag) => [...tested.get(flag) ?? []].some((other) => other !== i));
  const names = new Map([...onceFlags(gd)].map(([flag, said]) => [flag, `ask “${gd.S[said]}”`]));
  gd.SC_ENTER.forEach((addr, scene) => {
    if (addr >= 0) for (const pc of reach(gd.P, addr).keys()) if (gd.P[pc] === SET && !names.has(gd.P[pc + 1])) names.set(gd.P[pc + 1], `reach ${SCENES[scene]}`);
  });
  for (const { flags, does } of events.toReversed()) for (const flag of flags) names.set(flag, does);
  const cleared = new Set();
  for (let pc = 0; pc < gd.P.length; pc += lengthOf(gd.P, pc)) if (gd.P[pc] === CLR) cleared.add(gd.P[pc + 1]);
  story = { cleared, events: events.filter(matters), setBy: (flag) => names.get(flag) };
  return story;
}

const holds = (g, [kind, what]) => (kind === IS ? g.flags[what] : kind === IS_NOT ? !g.flags[what] : g.inv.includes(what) === (kind === HAS));
const passes = (g, C, at) => termsAt(C, at).every((term) => holds(g, term));

const readGame = ({ flags, inv, clips, scene, held }) => ({ flags, inv, clips, scene, held });

/** The scenes the player can walk to from here. */
function reachable(g, gd) {
  const found = new Set([g.scene, SATCHEL]);
  for (const from of found) for (const event of readStory(gd).events) if (event.scene === from && event.to >= 0 && missing(g, gd, event)?.length === 0) found.add(event.to);
  return found;
}

/** What still has to happen for a deed: a list to do, or null when it can't happen any more. */
function missing(g, gd, { needs, when, tests }) {
  const { C, S, IT_NAME } = gd, { setBy } = readStory(gd), left = new Set();
  let closed = false;
  const want = ([kind, what], yes) => {
    if (holds(g, [kind, what]) === yes) return;
    if ((kind === IS) === yes && kind <= IS_NOT) left.add(setBy(what));
    else if (kind === HAS && yes) left.add(S[IT_NAME[what]]);
    else closed = true;
  };
  for (const { at, holds: yes } of [{ at: when, holds: true }, ...tests]) {
    const terms = termsAt(C, at);
    if (yes) for (const term of terms) want(term, true);
    else if (terms.every((term) => holds(g, term))) want(terms[0], false);
  }
  if (needs !== undefined && !g.inv.includes(needs)) left.add(S[IT_NAME[needs]]);
  return closed ? null : [...left];
}

function isDone(g, gd, { flags, items, clips }) {
  const { cleared } = readStory(gd), kept = flags.filter((flag) => !cleared.has(flag));
  if (flags.length) return (kept.length ? kept : flags).every((flag) => g.flags[flag]);
  return items.length ? items.every((item) => g.inv.includes(item)) : clips.length > 0 && clips.every((clip) => g.clips >> clip & 1);
}

// ---- Scene: what is in the picture, seen and unseen ----

const SCENE_SHEET = [790, 560], LIST = 496;
const KIND_COLOURS = [GOLD, VIOLET, DONE, BLUE], KIND_NAMES = ["use", "talk", "take", "way out"];

const scaleAt = ([yFar, hFar, yNear, hNear], y) => (hFar + (hNear - hFar) * clamp((y - yFar) / (yNear - yFar), 0, 1)) / NELL_H;

function drawNell(ctx, view, gd) {
  const { g, walking, walkT, now, reachUntil } = view, frame = walking ? 1 + Math.floor(walkT / 110) % 6 : now < reachUntil ? 7 : 0;
  const image = (g.face === 0 ? view.nellL : view.nellR)?.[frame], scale = scaleAt(gd.SC_NELL[g.scene], g.ny);
  if (!image) return null;
  const w = Math.trunc(image.width * scale), h = Math.trunc(image.height * scale), x = Math.trunc(g.nx) - Math.trunc(w / 2), y = Math.trunc(g.ny) - h;
  ctx.drawImage(image, x, y, w, h);
  return { x, y, w, h };
}

/** Sprites of a layer, on one side of Nell: "behind", "front", or null for both. */
function spritesOf(view, gd, layer, side) {
  const { g, now, imgs } = view, list = gd.SC_SPR[g.scene], shown = [];
  for (let i = 0; i < list.length; i += 7) {
    const [a, b, x, y, when, on, ms] = list.slice(i, i + 7), image = imgs.get(b >= 0 && ms > 0 && Math.trunc(now / ms) % 2 ? b : a);
    if (on !== layer || !image || !passes(g, gd.C, when)) continue;
    if (side && (y + image.height > g.ny) !== (side === "front")) continue;
    shown.push({ image, x, y });
  }
  return shown;
}

const paste = (ctx, list) => list.forEach(({ image, x, y }) => ctx.drawImage(image, x, y));

function drawThings(ctx, px, view, gd, things) {
  const { g, sel } = view;
  things.forEach(({ x, y, w, h, when, kind, walkX, walkY }, i) => {
    const seen = passes(g, gd.C, when), colour = seen ? KIND_COLOURS[kind] : RED, chosen = i === sel;
    if (chosen && walkX >= 0) line(ctx, "#fff", 1.5 * px, [[x + w / 2, y + h / 2], [walkX, walkY]], [3 * px, 3 * px]);
    if (chosen) { ctx.fillStyle = `${colour}50`; ctx.fillRect(x, y, w, h); }
    ctx.setLineDash(seen ? [] : [4 * px, 4 * px]);
    ctx.strokeStyle = colour;
    ctx.lineWidth = (chosen ? 3 : 1.5) * px;
    ctx.strokeRect(x, y, w, h);
    ctx.setLineDash([]);
  });
  const badges = [];
  things.forEach(({ x, y, w, h, when, kind }, i) => {
    let bx = clamp(x + 9 * px, 9 * px, SCREEN), by = y + 9 * px;
    while (badges.some(([ox, oy]) => Math.hypot(ox - bx, oy - by) < 19 * px)) by += 4 * px;
    badges.push([bx, by]);
    badge(ctx, px, i + 1, bx, by, passes(g, gd.C, when) ? KIND_COLOURS[kind] : RED);
  });
}

function badge(ctx, px, n, x, y, colour) {
  dot(ctx, x, y, 8.5 * px, DARK);
  dot(ctx, x, y, 7.5 * px, colour);
  text(ctx, px, n, x, y + 3.5 * px, DARK, { align: "center", size: 10, bold: true });
}

function drawScene(ctx, { view, module }, px) {
  background(ctx, SCENE_SHEET);
  const gd = module("GD"), { g } = view, { scene, nx, ny } = g, game = readGame(g), things = readThings(gd, scene), floor = pairs(gd.SC_WALK[scene]);
  text(ctx, px, `${SCENES[scene]}, with everything in it marked`, 14, 26, PALE, { size: 16 });
  ctx.save();
  ctx.translate(12, 42);
  ctx.save();
  onScreen(ctx);
  ctx.clip();
  ctx.drawImage(view.bg, 0, 0);
  paste(ctx, spritesOf(view, gd, 0, "behind"));
  ctx.fillStyle = "#0a10188c";
  ctx.fillRect(0, 0, SCREEN, SCREEN);
  shape(ctx, floor);
  ctx.fillStyle = `${FLOOR}38`;
  ctx.fill();
  ctx.restore();
  shape(ctx, floor);
  ctx.strokeStyle = FLOOR;
  ctx.lineWidth = 1.5 * px;
  ctx.stroke();
  drawNell(ctx, view, gd);
  paste(ctx, [...spritesOf(view, gd, 0, "front"), ...spritesOf(view, gd, 1, null)]);
  if (view.walking) line(ctx, "#fff", 2 * px, [[nx, ny], [view.tx, view.ty], ...(view.viaCorner ? [[view.finalX, view.finalY]] : [])]);
  drawThings(ctx, px, view, gd, things);
  dot(ctx, nx, ny, 4 * px, "#fff");
  onScreen(ctx);
  ctx.strokeStyle = "#ffffff60";
  ctx.lineWidth = 1.5 * px;
  ctx.stroke();
  ctx.restore();

  let y = 24;
  things.forEach((thing, i) => {
    const { name, kind, when, rules } = thing, gap = missing(game, gd, { when, tests: [] }), seen = gap?.length === 0;
    badge(ctx, px, i + 1, LIST + 9, y - 4, seen ? KIND_COLOURS[kind] : RED);
    text(ctx, px, short(ctx, px, name, 200, 13), LIST + 24, y, i === view.sel ? "#fff" : seen ? PALE : DIM, { size: 13, bold: i === view.sel });
    text(ctx, px, KIND_NAMES[kind], SCENE_SHEET[0] - 10, y, seen ? KIND_COLOURS[kind] : FAINT, { align: "right", size: 11 });
    const wide = SCENE_SHEET[0] - LIST - 34, takes = rules.map(([item]) => gd.S[gd.IT_NAME[item]]);
    const note = !gap ? "hidden: its part is over" : !seen ? `hidden until: ${gap.join(", ")}` : takes.length ? `answers to: ${takes.join(", ")}` : "";
    const lines = note ? wrapped(ctx, px, note, wide, 11).slice(0, 2) : [];
    lines.forEach((words, k) => text(ctx, px, words, LIST + 24, y + 15 + k * 13, seen ? DIM : RED, { size: 11 }));
    y += lines.length > 1 ? 52 : 41;
  });
  const scale = scaleAt(gd.SC_NELL[scene], ny), foot = 528;
  ctx.fillStyle = `${FLOOR}70`;
  ctx.fillRect(14, foot - 10, 12, 12);
  text(ctx, px, "where Nell can walk", 32, foot, DIM);
  text(ctx, px, `Here she is drawn ${Math.trunc(scale * NELL_H)} pixels tall and walks ${Math.round(WALK_PX_PER_S * (0.45 + 0.55 * scale))} pixels a second.`, 14, foot + 20, DIM);
}

// ---- Picture: the layers of one frame ----

const PICTURE_SHEET = [790, 656];

const hash = (n) => ((Math.imul(n, 1103515245) + 12345 & 0x7fffffff) >> 8) & 0xffff;
const added = (ctx, image, x, y) => {
  if (!image) return;
  ctx.globalCompositeOperation = "lighter";
  ctx.drawImage(image, x, y);
  ctx.globalCompositeOperation = "source-over";
};
const centred = (ctx, image, x, y) => added(ctx, image, image && x - Math.trunc(image.width / 2), image && y - Math.trunc(image.height / 2));

// The effects of Fx.mc, by number.
const EFFECTS = [,
  ["lamp glow", (ctx, { imgs, now }, x, y, image, flicker, _, i) => {
    const r = hash(Math.trunc(now / 90) + i * 31) % 100;
    centred(ctx, imgs.get(image + (flicker > 0 ? (r < flicker ? 0 : r > 100 - Math.trunc(flicker / 2) ? 2 : 1) : 1)), x, y);
  }],
  ["glints on water", (ctx, { imgs, now }, x, y, w, h, n) => {
    for (let i = 0; i < n; i++) {
      const life = 1400 + hash(i * 7) % 1200, at = now + hash(i * 13) % life, t = at % life, cycle = Math.trunc(at / life);
      if (t <= Math.trunc(life / 2)) added(ctx, imgs.get(IMG_GLINT), x + hash(i * 17 + cycle * 3) % w + Math.trunc(t * 12 / 1000), y + hash(i * 23 + cycle * 5) % h);
    }
  }],
  ["dust", (ctx, { now }, x, y, w, h, n) => {
    ctx.fillStyle = css(0xe8d7a8);
    for (let i = 0; i < n; i++) {
      if ((Math.trunc(now / 300) + i) % 5 === 0) continue;
      const speed = 6 + hash(i * 3) % 10;
      ctx.fillRect(x + (hash(i * 11) % w + Math.trunc(now * speed / 4000)) % w, y + (hash(i * 19) % h + Math.trunc(Math.sin(now / 1000 + i) * 8) + h) % h, 2, 2);
    }
  }],
  ["ink line", (ctx, { now }, x, y, w, amp) => {
    const off = Math.trunc(now / 25), points = [];
    for (let i = 0; i <= w; i += 5) {
      const k = Math.trunc((i + off) / 5);
      points.push([x + i, hash(Math.trunc(k / 4)) % 3 ? y + hash(k) % (amp * 2 + 1) - amp : y]);
    }
    line(ctx, css(0x1b2a5a), 2, points);
  }],
  ["gulls", (ctx, { now }, y, w, speed, salt) => {
    const x = (Math.trunc(now * speed / 1000) + salt * 97) % (w + 80) - 40, by = y + Math.trunc(Math.sin(now / 700 + salt) * 10), flap = (Math.trunc(now / 160) + salt) % 2 ? -2 : 5;
    line(ctx, css(0xf2eee6), 2, [[x - 8, by - flap], [x, by], [x + 8, by - flap]]);
  }],
  ["candles", (ctx, { imgs, now }, x, y, image, _, __, i) => {
    const r = hash(Math.trunc(now / 70) + i * 13) % 3;
    centred(ctx, imgs.get(image + r), x, y);
    ctx.beginPath();
    ctx.ellipse(x, y - 1 - r, 2, 4 + r, 0, 0, 2 * Math.PI);
    ctx.fillStyle = css(0xfff4c0);
    ctx.fill();
  }],
];

function drawEffects(ctx, view, gd) {
  const list = gd.SC_FX[view.g.scene], names = new Set();
  for (let i = 0; i < list.length; i += 6) {
    const [name, draw] = EFFECTS[list[i]];
    names.add(name);
    draw(ctx, view, ...list.slice(i + 1, i + 6), i);
  }
  return [...names];
}

/** drawInFront(): the cut-out of the painting that is nearer than the floor under Nell's feet. */
function cutOut(view, gd) {
  const { g, imgs } = view, grid = gd.SC_DGRID[g.scene], list = gd.SC_OCC[g.scene], cell = (v) => clamp(Math.trunc(Math.trunc(v) / DCELL), 0, DGRID - 1);
  const feet = grid[cell(Math.trunc(g.ny) - 2) * DGRID + cell(g.nx)];
  const cuts = Array.from({ length: list.length / 4 }, (_, i) => ({ image: imgs.get(list[i * 4]), x: list[i * 4 + 1], y: list[i * 4 + 2], from: list[i * 4 + 3] }));
  const at = cuts.findIndex(({ from }) => from > feet);
  return { grid, feet, cuts, at, cut: cuts[at] };
}

// depthLayers() in tools/depth.ts: a spot can hide Nell if it is nearer than the cut and farther floor lies below it.
const inside = (poly, x, y) => poly.reduce((is, [xi, yi], i) => {
  const [xj, yj] = poly.at(i - 1);
  return (yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi ? !is : is;
}, false);

const touches = ({ image, x, y }, box) => image && box && x < box.x + box.w && x + image.width > box.x && y < box.y + box.h && y + image.height > box.y;

const scratch = document.createElement("canvas");

function layersOf(view, gd) {
  const { cut } = cutOut(view, gd), behind = spritesOf(view, gd, 0, "behind"), front = [...spritesOf(view, gd, 0, "front"), ...spritesOf(view, gd, 1, null)];
  let box = null;
  return [
    { name: "Painting", draw: (ctx) => { ctx.drawImage(view.bg, 0, 0); return "one 466 × 466 picture"; } },
    { name: "Behind Nell", draw: (ctx) => { paste(ctx, behind); return behind.length ? plural(behind.length, "cut-out") : "nothing here"; } },
    { name: "Light and air", draw: (ctx) => drawEffects(ctx, view, gd).join(", ") },
    { name: "Nell", draw: (ctx) => { box = drawNell(ctx, view, gd); return `${box?.h ?? 0} pixels tall`; } },
    { name: "Painting again", draw(ctx) {
      if (!cut || !touches(cut, box)) return cut ? "none touches her" : "she is in front of it all";
      paste(ctx, [cut]);
      return "the part nearer than her";
    } },
    { name: "In front", draw: (ctx) => { paste(ctx, front); return front.length ? plural(front.length, "cut-out") : "nothing here"; } },
  ];
}

function drawSlab(ctx, px, i, { name, draw }) {
  const x = 14 + i * 116, y = 26, wide = 0.4, tall = 0.58, lean = 0.16;
  ctx.save();
  ctx.transform(wide, lean, 0, tall, x, y);
  onScreen(ctx);
  ctx.save();
  ctx.clip();
  ctx.fillStyle = "#1d2a3673";
  ctx.fillRect(0, 0, SCREEN, SCREEN);
  const says = draw(ctx);
  ctx.restore();
  onScreen(ctx);
  ctx.strokeStyle = "#ffffff80";
  ctx.lineWidth = 2.5 * px;
  ctx.stroke();
  ctx.restore();
  const middle = x + SCREEN * wide / 2 - 20, foot = y + SCREEN * (tall + lean / 2) + 34;
  text(ctx, px, `${i + 1} ${name}`, middle, foot, PALE, { align: "center", size: 13 });
  wrapped(ctx, px, says, 108 * px, 11).forEach((words, k) => text(ctx, px, words, middle, foot + 16 + k * 14, DIM, { align: "center", size: 11 }));
}

function drawPicture(ctx, { view, module }, px) {
  background(ctx, PICTURE_SHEET);
  const gd = module("GD"), { g } = view, layers = layersOf(view, gd);
  text(ctx, px, "One frame, back to front", 14, 26, PALE, { size: 16 });
  layers.forEach((layer, i) => drawSlab(ctx, px, i, layer));

  const top = 458, side = 180, k = side / SCREEN;
  scratch.width = scratch.height = SCREEN;
  const flat = scratch.getContext("2d");
  onScreen(flat);
  flat.clip();
  for (const { draw } of layers) draw(flat);
  ctx.drawImage(scratch, 14, top, side, side);
  ctx.save();
  ctx.translate(14, top);
  ctx.scale(k, k);
  onScreen(ctx);
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2 * px / k;
  ctx.stroke();
  ctx.restore();
  text(ctx, px, "Together", 14 + side / 2, top - 8, GOLD, { align: "center", size: 13 });

  const { grid, feet, cuts, at, cut } = cutOut(view, gd), left = 226, cell = side / (SCREEN / DCELL);
  text(ctx, px, "How near each spot is", left + side / 2, top - 8, PALE, { align: "center", size: 13 });
  ctx.save();
  ctx.beginPath();
  ctx.arc(left + side / 2, top + side / 2, side / 2, 0, 2 * Math.PI);
  ctx.clip();
  const walk = pairs(gd.SC_WALK[g.scene]), floor = Array.from(grid, (_, i) => inside(walk, (i % DGRID + 0.5) * DCELL, (Math.floor(i / DGRID) + 0.5) * DCELL));
  const hides = (i) => {
    if (!cut || floor[i] || grid[i] < cut.from + 6) return false;
    for (let below = i + DGRID; below < grid.length; below += DGRID) if (floor[below] && grid[below] < cut.from) return true;
    return false;
  };
  for (let i = 0; i < grid.length; i++) {
    const near = grid[i] / 255;
    ctx.fillStyle = hides(i) ? `rgb(${90 + 165 * near} ${60 + 110 * near} ${50 * near})` : `rgb(${20 + 70 * near} ${40 + 130 * near} ${60 + 150 * near})`;
    ctx.fillRect(left + (i % DGRID) * cell, top + Math.floor(i / DGRID) * cell, cell + 0.3, cell + 0.3);
  }
  ctx.translate(left, top);
  ctx.scale(k, k);
  shape(ctx, walk);
  ctx.strokeStyle = FLOOR;
  ctx.lineWidth = 1.5 * px / k;
  ctx.stroke();
  ctx.restore();
  dot(ctx, left + g.nx * k, top + g.ny * k, 5 * px, DARK);
  dot(ctx, left + g.nx * k, top + g.ny * k, 4 * px, "#fff");

  const x = 436, words = 344, low = Math.min(feet, ...cuts.map(({ from }) => from)) - 12, high = Math.max(feet, ...cuts.map(({ from }) => from)) + 12, along = (near) => x + (near - low) / (high - low) * words;
  text(ctx, px, "Why Nell can walk behind things", x, top - 8, PALE, { size: 13 });
  const say = (row, line, colour = DIM) => text(ctx, px, line, x, top + 16 + row * 17, colour);
  say(0, "She is a flat cut-out on a flat painting. The map on the left");
  say(1, `says how near each spot is. Nell's feet are on ${feet} of 255.`);
  if (!cuts.length) return say(3, "Nothing in this painting can hide her.");
  line(ctx, FAINT, 2 * px, [[along(low), top + 84], [along(high), top + 84]]);
  cuts.forEach(({ from }, i) => {
    const chosen = i === at;
    line(ctx, chosen ? GOLD : DIM, (chosen ? 4 : 2) * px, [[along(from), top + 74], [along(from), top + 94]]);
    text(ctx, px, from, along(from), top + 110, chosen ? GOLD : DIM, { align: "center", size: 11 });
  });
  dot(ctx, along(feet), top + 84, 6 * px, "#fff");
  text(ctx, px, "feet", along(feet), top + 66, "#fff", { align: "center", size: 11 });
  say(7, `The build cut the painting ${plural(cuts.length, "time")}, at the marks.`);
  say(8, cut ? "The gold cut is the first one nearer than her feet." : "Her feet are nearer than every cut, so she covers it all.", cut ? GOLD : DIM);
  if (cut) say(9, "Only that piece is painted again, over her.", GOLD);
}

// ---- Story: what opens what ----

const STORY_SHEET = [800, 660];

function storyCard(g, gd, name, scene) {
  const events = readStory(gd).events.filter((event) => (event.scene ?? SATCHEL) === scene);
  const rows = events.filter(({ flags, items, clips }) => flags.length || items.length || clips.length).map((event) => {
    const done = isDone(g, gd, event), left = done ? [] : missing(g, gd, event);
    return { ...event, done, left };
  });
  const seen = new Set(), ways = events.filter(({ to }) => to >= 0 && !seen.has(to) && seen.add(to)).map((event) => ({ to: event.to, open: missing(g, gd, event)?.length === 0 }));
  const same = (a, b) => a.flags.length > 0 && a.flags.join() === b.flags.join(), first = (row) => rows.findIndex((other) => same(other, row));
  const shown = rows.filter(({ done, left }) => done || left), firsts = shown.filter((row) => first(row) < 0 || rows[first(row)] === row);
  const grouped = firsts.flatMap((row) => [row, ...shown.filter((other) => other !== row && same(other, row)).map((other) => ({ ...other, does: `or ${other.does}` }))]);
  return { scene, name, rows: grouped, ways };
}

const rowHigh = ({ said, done, left }) => 18 + (said && !done ? 15 : 0) + (left?.length ? 15 : 0);

function drawCard(ctx, px, gd, g, near, x, y, wide, { scene, name, rows, ways }) {
  const here = scene === g.scene, high = 34 + rows.reduce((sum, row) => sum + rowHigh(row), 0) + (ways.length ? 24 : 2);
  ctx.fillStyle = CARD_BACK;
  ctx.fillRect(x, y, wide, high);
  if (here) { ctx.strokeStyle = GOLD; ctx.lineWidth = 1.5 * px; ctx.strokeRect(x, y, wide, high); }
  text(ctx, px, name, x + 10, y + 20, here ? GOLD : PALE, { size: 14, bold: true });
  if (here) text(ctx, px, "you are here", x + wide - 10, y + 20, GOLD, { align: "right", size: 11 });
  let at = y + 42;
  for (const row of rows) {
    const { does, said, done, left, items, clips } = row, ready = !done && !left.length;
    const gains = [...items.map((item) => gd.S[gd.IT_NAME[item]]), ...(clips.length ? [clips.length > 1 ? `${clips.length} clippings` : "clipping"] : [])];
    const gain = items.length > 1 ? `${items.length} things` : gains.join(", ");
    if (done) line(ctx, DONE, 2 * px, [[x + 11, at - 5], [x + 14, at - 1], [x + 20, at - 9]]);
    else dot(ctx, x + 15, at - 4, 4.5 * px, ready ? GOLD : FAINT);
    if (ready && !near.has(scene)) dot(ctx, x + 15, at - 4, 2.7 * px, CARD_BACK);
    font(ctx, px, 11);
    const right = gain ? ctx.measureText(gain).width + 12 : 0;
    text(ctx, px, short(ctx, px, does, wide - 40 - right), x + 28, at, ready ? "#fff" : done ? DIM : PALE);
    if (gain) text(ctx, px, gain, x + wide - 10, at, done ? FAINT : GOLD, { align: "right", size: 11 });
    if (said && !done) text(ctx, px, short(ctx, px, `say “${gd.S[said]}”`, wide - 40, 11), x + 28, at += 15, VIOLET, { size: 11 });
    if (left?.length) text(ctx, px, short(ctx, px, `first: ${left.join(", ")}`, wide - 40, 11), x + 28, at += 15, DIM, { size: 11 });
    at += 18;
  }
  let wx = x + 10;
  for (const { to, open } of ways) {
    const words = `→ ${SCENES[to]}`;
    text(ctx, px, words, wx, at + 2, open ? BLUE : FAINT, { size: 11 });
    wx += ctx.measureText(words).width + 12;
  }
  return high;
}

function drawStory(ctx, { view, module }, px) {
  background(ctx, STORY_SHEET);
  const gd = module("GD"), g = readGame(view.g), [wide] = STORY_SHEET;
  let first = 0, x = 14, mine = null;
  for (const { name, scenes } of CHAPTERS) {
    const cards = scenes.map((scene, i) => storyCard(g, gd, scene, first + i)), bar = 34, now = g.scene >= first && g.scene < first + scenes.length;
    if (now) mine = first ? cards : [...cards, storyCard(g, gd, "In the satchel", SATCHEL)];
    text(ctx, px, name, x, 24, now ? GOLD : DIM, { size: 13, bold: now });
    cards.forEach(({ rows, scene }, i) => {
      const done = rows.filter((row) => row.done).length / Math.max(1, rows.length), left = x + i * (bar + 5);
      ctx.fillStyle = "#2a3744";
      ctx.fillRect(left, 34, bar, 9);
      ctx.fillStyle = DONE;
      ctx.fillRect(left, 34, bar * done, 9);
      if (scene === g.scene) { ctx.strokeStyle = GOLD; ctx.lineWidth = 1.5 * px; ctx.strokeRect(left - 2, 32, bar + 4, 13); }
    });
    font(ctx, px, 13, now);
    x += Math.max(scenes.length * (bar + 5), ctx.measureText(name).width) + 22;
    first += scenes.length;
  }
  const near = reachable(g, gd), gap = 12, column = (wide - 28 - gap) / 2, ends = [62, 62];
  for (const card of mine) {
    const i = ends[0] <= ends[1] ? 0 : 1;
    ends[i] += drawCard(ctx, px, gd, g, near, 14 + i * (column + gap), ends[i], column, card) + gap;
  }
  const y = Math.max(...ends) + 14, { S, IT_NAME, CLIP_TITLE } = gd;
  dot(ctx, 20, y - 4, 4.5 * px, GOLD);
  text(ctx, px, "you can do this now", 32, y);
  dot(ctx, 164, y - 4, 4.5 * px, GOLD);
  dot(ctx, 164, y - 4, 2.7 * px, DARK);
  text(ctx, px, "once you get there", 176, y);
  dot(ctx, 300, y - 4, 4.5 * px, FAINT);
  text(ctx, px, "something else comes first", 312, y);
  text(ctx, px, "on the right: what you get", 478, y, GOLD);
  text(ctx, px, `${CLIP_TITLE.filter((_, i) => g.clips >> i & 1).length} of ${CLIP_TITLE.length} clippings found`, wide - 14, y, DIM, { align: "right" });
  wrapped(ctx, px, `In the satchel: ${g.inv.map((item) => S[IT_NAME[item]]).join(", ")}`, wide - 28).forEach((words, i) => text(ctx, px, words, 14, y + 24 + i * 17));
}

// ---- Script: the engine at work ----

const SCRIPT_SHEET = [800, 700], WORDS_AT = 330, MAP = { x: 14, y: 72, side: 6.2, columns: 48 }, ROWS = 27;
const OP_COLOURS = { [SAY]: "#e8b46a", [CARD]: "#e8b46a", [CHOICES]: VIOLET, [IFNOT]: BLUE, [JMP]: "#5b8fc4", [SET]: DONE, [CLR]: DONE, [GIVE]: DONE, [TAKE]: DONE, [CLIP]: DONE, [GO]: RED, [WALK]: RED, [FACE]: RED };
const OTHER_OP = "#75808c";
const WAITS = [, "for a tap, to go on", "for you to choose", "for Nell to get there", "for the clock", "for you to send Morse", "for a tap, to go on", "for the message to end", "for the picture to fade"];

function describe(g, gd, pc) {
  const { P, S, C, IT_NAME, SPK_NAME, CLIP_TITLE, MORSE } = gd, [op, a, b] = P.slice(pc, pc + 3), item = (i) => S[IT_NAME[i]], { setBy } = readStory(gd);
  const term = ([kind, what]) => (kind === IS ? `done: ${setBy(what)}` : kind === IS_NOT ? `not done: ${setBy(what)}` : `${kind === HAS ? "has" : "hasn't"} ${item(what)}`);
  switch (op) {
    case SAY: return [`${a < 0 ? "Narrator" : S[SPK_NAME[a]]}: “${S[b]}”`];
    case SET: return [`mark done: ${setBy(a)}`];
    case CLR: return [`mark not done: ${setBy(a)}`];
    case GIVE: return [`give ${item(a)}`];
    case TAKE: return [`take away ${item(a)}`];
    case GO: return [`go to ${SCENES[a]}`];
    case IFNOT: return [`if ${termsAt(C, a).map(term).join(" and ")}`, passes(g, C, a)];
    case JMP: return [`jump to ${a}`];
    case CHOICES: return ["let the player choose"];
    case MORSE: return [`send in Morse: ${MORSE[a]}`];
    case LISTEN: return [`listen: ${MORSE[a]}`];
    case SFX: return ["play a sound"];
    case CLIP: return [`paste in: ${S[CLIP_TITLE[a]]}`];
    case WAIT: return [`wait ${a / 1000} s`];
    case WALK: return [`Nell walks to ${a}, ${b}`];
    case FACE: return [`Nell turns ${a ? "right" : "left"}`];
    case CARD: return [`title card: ${S[a].replace("\n", " ")}`];
    case SHAKE: return ["shake the picture"];
    case HOLD: return [`hold ${item(a)}`];
    case SCRAP: return ["open the scrapbook"];
    case END: return ["the end"];
    default: return ["done"];
  }
}

function programMap(gd) {
  const { P } = gd, starts = [];
  for (let pc = 0; pc < P.length; pc += lengthOf(P, pc)) starts.push(pc);
  return starts;
}

function drawProgram(ctx, px, gd, starts, from, to) {
  const { x, y, side, columns } = MAP, { P } = gd, spot = (i) => [x + (i % columns) * side, y + Math.floor(i / columns) * side];
  for (const pc of starts) {
    const colour = OP_COLOURS[P[pc]] ?? OTHER_OP, end = pc + lengthOf(P, pc), listed = pc >= from && pc < to;
    ctx.fillStyle = P[pc] === RET ? "#2c3945" : colour;
    for (let i = pc; i < end; i++) {
      ctx.globalAlpha = listed ? 1 : i === pc ? 0.55 : 0.3;
      ctx.fillRect(...spot(i), side - 0.8, side - 0.8);
    }
  }
  ctx.globalAlpha = 1;
  const rows = Math.ceil(P.length / columns);
  text(ctx, px, "The whole game is a list of", x, 26, PALE, { size: 16 });
  text(ctx, px, `${P.length.toLocaleString("en")} numbers`, x, 48, GOLD, { size: 16 });
  const foot = y + rows * side + 22;
  [["#e8b46a", "someone speaks"], [VIOLET, "a choice"], [BLUE, "a test"], [DONE, "the story moves on"], [RED, "Nell moves"], [OTHER_OP, "sound, waiting, Morse"]].forEach(([colour, words], i) => {
    const kx = x + (i % 2) * 145, ky = foot + Math.floor(i / 2) * 19;
    ctx.fillStyle = colour;
    ctx.fillRect(kx, ky - 9, 10, 10);
    text(ctx, px, words, kx + 16, ky, DIM);
  });
  text(ctx, px, "The first number of a step says what to do.", x, foot + 64, DIM);
  text(ctx, px, "The rest say who, what or where.", x, foot + 81, DIM);
  text(ctx, px, "The bright part is the list on the right.", x, foot + 98, DIM);
  return spot;
}

/** The steps to list: round the one that runs, or the scripts of the thing the player tapped. */
function listed({ view, gd, starts }) {
  const { g, sel } = view, { P } = gd, { pc, wait } = g;
  if (pc >= 0 || wait) {
    const now = starts.findLastIndex((start) => (wait ? start + lengthOf(P, start) === pc : start === pc));
    const from = Math.max(0, now - 7);
    return { now: starts[now], steps: starts.slice(from, from + ROWS) };
  }
  if (sel < 0) return { steps: [] };
  const { look, use } = readThings(gd, g.scene)[sel], whole = (addr) => {
    const at = starts.indexOf(addr), end = starts.findIndex((start, i) => i >= at && P[start] === RET);
    return addr < 0 ? [] : starts.slice(at, end + 1);
  };
  return { look, use, steps: [...whole(look), ...whole(use)].slice(0, ROWS) };
}

function drawScript(ctx, { view, module }, px) {
  background(ctx, SCRIPT_SHEET);
  const gd = module("GD"), { P, S, C } = gd, { g } = view, game = readGame(g), starts = programMap(gd), { now, look, use, steps } = listed({ view, gd, starts });
  const spot = drawProgram(ctx, px, gd, starts, steps[0] ?? -1, steps.length ? steps.at(-1) + 1 : -1), right = SCRIPT_SHEET[0] - 14;
  if (now !== undefined) {
    const [mx, my] = spot(now);
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 2 * px;
    ctx.strokeRect(mx - 3, my - 3, MAP.side * Math.min(lengthOf(P, now), MAP.columns - now % MAP.columns) + 5, MAP.side + 5);
  }
  const head = now !== undefined ? (g.wait ? `Waiting ${WAITS[g.wait]}` : "Running") : view.sel >= 0 ? `If you pick ${readThings(gd, g.scene)[view.sel].name}` : view.walking ? "Waiting for Nell to get there" : "Nothing is running";
  text(ctx, px, head, WORDS_AT, 26, PALE, { size: 16 });
  if (!steps.length) {
    text(ctx, px, "Tap a thing in the picture to see its script here.", WORDS_AT, 50, DIM);
    return text(ctx, px, "Then choose to look at it or use it, and watch it run.", WORDS_AT, 68, DIM);
  }
  const ends = [];
  let y = 56;
  for (const [i, pc] of steps.entries()) {
    if (y > SCRIPT_SHEET[1] - 14) break;
    if (pc === look || pc === use) { text(ctx, px, pc === look ? "Look" : "Use", WORDS_AT, y, GOLD, { size: 13, bold: true }); y += 20; }
    while (ends.length && ends.at(-1) <= pc) ends.pop();
    const [words, passed] = describe(game, gd, pc), op = P[pc], current = pc === now, indent = WORDS_AT + 44 + ends.length * 14;
    if (current) { ctx.fillStyle = "#ffffff20"; ctx.fillRect(WORDS_AT - 6, y - 14, right - WORDS_AT + 12, 20); }
    text(ctx, px, pc, WORDS_AT + 32, y, current ? "#fff" : FAINT, { align: "right", size: 11 });
    const mark = passed === undefined ? 0 : 34;
    text(ctx, px, short(ctx, px, words, right - indent - mark), indent, y, op === RET ? FAINT : current ? "#fff" : OP_COLOURS[op] ?? OTHER_OP);
    if (mark) text(ctx, px, passed ? "yes" : "no", right, y, passed ? DONE : RED, { align: "right" });
    y += op === RET && P[steps[i + 1]] !== RET ? 26 : 20;
    if (op === IFNOT && P[pc + 2] > pc) ends.push(P[pc + 2]);
    if (op === CHOICES) for (const [when, said, to] of optionsAt(P, pc)) {
      if (y > SCRIPT_SHEET[1] - 14) break;
      const open = passes(game, C, when);
      text(ctx, px, short(ctx, px, `“${S[said]}”`, right - indent - 80), indent + 14, y, open ? PALE : FAINT);
      text(ctx, px, open ? `to ${to}` : "hidden", right, y, open ? VIOLET : FAINT, { align: "right", size: 11 });
      y += 19;
    }
  }
}

const inGame = ({ view }) => view.mode !== TITLE && view.bg !== null;
const tab = (name, size, draw) => ({ name, size: (app) => (inGame(app) ? size : null), draw });

export default [tab("Scene", SCENE_SHEET, drawScene), tab("Picture", PICTURE_SHEET, drawPicture), tab("Story", STORY_SHEET, drawStory), tab("Script", SCRIPT_SHEET, drawScript)];

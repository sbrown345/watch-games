const [JAB, KICK, HEAVY, SPECIAL, ANTIAIR, SUPER, ULTIMATE, IDLE, ADVANCE, RETREAT, GUARD, DASH, HOP, HIT, BLOCKSTUN, DOWNED, RISE, KO, WIN] = Array(19).keys();
const [CALL, LIVE, CUT_IN, ROUND_END, RESULT, TALK] = Array(6).keys();
const [INTRO, , , , BATTLE, RESULT_SCREEN, EPILOGUE] = Array(7).keys();
const [HANA, KAIDEN] = [0, 1];
const HZ = 30, FULL = 100, DESPERATE = 300, LANCE_HAND = 62, STAGE_EDGE = 310, CUT_TICKS = 22;
const FLOOR = 370, BODY = 150, STANDING_RADIUS = 25, SCREEN = 466, INV_POSE_SCALE = 1.3849;
const LAYER_FIELDS = 9;

const NAMES = ["Hana", "Kaiden"], COLOURS = ["#51ffce", "#ff6f8a"];
const MOVE_NAMES = [
  ["Jab", "Kick", "Heavy", "Heart Ray", "Rising Lotus", "Logos Bloom", "Harvest Dawn"],
  ["Jab", "Kick", "Heavy", "Orion Lance", "Gravity Sigil", "Crown", "Maldek's Fall"],
];
const STATE_NAMES = { [IDLE]: "Ready", [ADVANCE]: "Walk in", [RETREAT]: "Step back", [GUARD]: "Guard", [DASH]: "Dash", [HOP]: "Hop", [HIT]: "Stunned", [BLOCKSTUN]: "Blocking", [DOWNED]: "Down", [RISE]: "Getting up", [KO]: "Knocked out", [WIN]: "Winner" };
const PALE = "#c9d4e8", DIM = "#7484a3", DARK = "#0b1020", CARD = "#141c33", GOLD = "#ffd36b";
const WIND_UP = "#e0a030", STRIKES = "#ff4545", OPEN = "#4a78d8";
const CAN_BE_HIT = "#6aa2ff", BLOCKS = "#4fe08a", SAFE = "#9aa3b5", ARMOUR = GOLD;

const nameOf = (f, state = f.state) => (state < IDLE ? MOVE_NAMES[f.kind][state] : STATE_NAMES[state]);
const css = (argb) => `#${(argb & 0xffffff).toString(16).padStart(6, "0")}`;
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

function text(ctx, px, words, x, y, colour = PALE, align = "left", size = 12) {
  ctx.font = `${size * px}px sans-serif`;
  ctx.textAlign = align;
  ctx.lineJoin = "round";
  ctx.lineWidth = 3 * px;
  ctx.strokeStyle = DARK;
  ctx.strokeText(words, x, y);
  ctx.fillStyle = colour;
  ctx.fillText(words, x, y);
}

function background(ctx, wide, high) {
  ctx.fillStyle = DARK;
  ctx.fillRect(0, 0, wide, high);
}

function key(ctx, px, x, y, items) {
  for (const [colour, words] of items) {
    ctx.fillStyle = colour;
    ctx.fillRect(x, y - 9 * px, 10 * px, 10 * px);
    text(ctx, px, words, x + 14 * px, y);
    x += 28 * px + ctx.measureText(words).width;
  }
}

// ---- What the watch paints, in its own screen pixels ----

const layersOf = ({ bgLayers }) => Array.from({ length: bgLayers.length / LAYER_FIELDS }, (_, i) => {
  const [bitmap, x, top, across, down, travel, wide, solid, bottom] = bgLayers.slice(i * LAYER_FIELDS, (i + 1) * LAYER_FIELDS);
  return { bitmap, x, top, across, down, travel, wide, solid, bottom };
});

function drawSky(ctx, { skyBmp, skyX0, skyY0, skyW, skyH, zoom, floorY }) {
  if (skyBmp) ctx.drawImage(skyBmp, SCREEN / 2 + skyX0 * zoom, floorY + skyY0 * zoom, skyW * zoom, skyH * zoom);
}

function drawLayer(ctx, { bitmap, x, top, across, down, travel }, { cam, zoom, floorY, shakeX, shakeY }) {
  ctx.drawImage(bitmap, SCREEN / 2 + (x - cam * travel) * zoom + shakeX * travel, floorY + top * zoom + shakeY * travel, bitmap.width * across * zoom, bitmap.height * down * zoom);
}

const foreLayer = ({ foreBmp, foreX0, foreY0, foreSx, foreSy, foreT }) => foreBmp && { bitmap: foreBmp, x: foreX0, top: foreY0, across: foreSx, down: foreSy, travel: foreT };

function drawPose(ctx, cast, { state, age, facing, height, x }, { ox, oy, zoom }) {
  const bitmap = cast.curBmp ?? cast.fallback, lunge = state < IDLE ? cast.curLunge : 0, drop = state === DOWNED || state === KO ? Math.min(age, 6) * 3 : 0;
  if (!bitmap) return;
  ctx.save();
  ctx.translate(ox + (x + (cast.curDx + lunge) * facing) * zoom, oy + (FLOOR - height + cast.curDy + drop) * zoom);
  ctx.scale(facing * zoom * INV_POSE_SCALE, zoom * INV_POSE_SCALE);
  ctx.drawImage(bitmap, 0, 0);
  ctx.restore();
}

function drawFighters(ctx, arena, { player, cpu, lead }) {
  const { castA, castB, shadow, ox, oy, zoom } = arena;
  const pair = [[castB, cpu], [castA, player]];
  if (lead === cpu) pair.reverse();
  for (const [cast, f] of pair) {
    if (shadow) ctx.drawImage(shadow, ox + f.x * zoom - 72, oy + (FLOOR + 1) * zoom - 12);
    drawPose(ctx, cast, f, arena);
  }
}

// ---- Fight ----

const FIGHT_WIDE = 800, ARENA_HIGH = 410, FLOOR_AT = 312, TABLE_HIGH = 212;
const TICK = 4.6, ROW = 19;

const lanceTravel = ({ age, moves }) => Math.min(340, (age - moves[SPECIAL].startup + 1) * 80);

function strikeBox({ kind, state, age, moves }) {
  if (state >= IDLE) return null;
  const { startup, activeEnd, reach, low, high } = moves[state], now = age >= startup && age < activeEnd;
  if (age >= activeEnd) return null;
  return { now, low, high, reach: now && kind === KAIDEN && state === SPECIAL ? Math.min(reach, LANCE_HAND + lanceTravel({ age, moves })) : reach };
}

const hurtRadius = ({ state, moves }) => (state < IDLE ? moves[state].hurtRadius : STANDING_RADIUS);

function defence({ kind, state, age, moves }) {
  if (state >= DOWNED || (state === SUPER || state === ULTIMATE) && age < moves[state].startup) return SAFE;
  if (state === GUARD || state === RETREAT || state === BLOCKSTUN) return BLOCKS;
  return kind === KAIDEN && state === HEAVY && age < moves[HEAVY].startup ? ARMOUR : CAN_BE_HIT;
}

function doing(f) {
  const { state, age, struck } = f, name = nameOf(f);
  if (state >= IDLE) return name;
  const { startup, activeEnd, duration } = f.moves[state];
  if (age < startup) return `${name}: strikes in ${startup - age}`;
  if (age >= activeEnd) return `${name}: open for ${duration - age}`;
  return `${name}: ${struck ? "landed" : "striking"}`;
}

function headline({ mode, fight }) {
  const { phase, round, remaining, freeze, ticks, lead, player, cpu } = fight;
  if (mode === RESULT_SCREEN) return `${NAMES[lead.kind]} wins, ${plural(lead.wins, "round")} to ${(lead === player ? cpu : player).wins}`;
  if (mode !== BATTLE) return "Every move of both fighters";
  if (phase === TALK) return "They talk first, then fight";
  if (phase === CALL) return `Round ${round} is about to start`;
  if (phase === CUT_IN) return `${NAMES[lead.kind]}'s cut-in: the fight waits ${plural(CUT_TICKS - ticks, "tick")}`;
  if (phase === ROUND_END) return `${NAMES[lead.kind]} takes round ${round}`;
  return freeze > 0 ? `Hit! Both freeze for ${plural(freeze, "tick")}` : `Round ${round}, ${Math.ceil(remaining / HZ)} s left`;
}

function drawArena(ctx, px, { arena, fight }) {
  const { ox, oy, zoom } = arena, { player, cpu } = fight;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, FIGHT_WIDE, ARENA_HIGH);
  ctx.clip();
  ctx.translate(FIGHT_WIDE / 2, FLOOR_AT - FLOOR);

  ctx.save();
  ctx.scale(1 / zoom, 1 / zoom);
  ctx.translate(-ox, -oy);
  drawSky(ctx, arena);
  for (const layer of layersOf(arena)) drawLayer(ctx, layer, arena);
  ctx.beginPath();
  ctx.rect(-SCREEN * 3, -SCREEN, SCREEN * 7, SCREEN * 3);
  ctx.fillStyle = "#0b102070";
  ctx.fill();
  ctx.arc(SCREEN / 2, SCREEN / 2, SCREEN / 2, 0, 2 * Math.PI, true);
  ctx.fillStyle = "#0b1020b0";
  ctx.fill("evenodd");
  drawFighters(ctx, arena, fight);
  ctx.beginPath();
  ctx.arc(SCREEN / 2, SCREEN / 2, SCREEN / 2, 0, 2 * Math.PI);
  ctx.strokeStyle = "#ffffffb0";
  ctx.lineWidth = 1.5 * px * zoom;
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = "#ffffff30";
  for (const edge of [-STAGE_EDGE - STANDING_RADIUS - 6, STAGE_EDGE + STANDING_RADIUS]) ctx.fillRect(edge, FLOOR - 220, 6, 220);
  for (const f of [player, cpu]) if (f.state < KO) drawBody(ctx, px, f);
  for (const f of [player, cpu]) drawStrike(ctx, px, f);
  drawDistance(ctx, px, player.x, cpu.x);
  drawDoing(ctx, px, player, "right", 22);
  drawDoing(ctx, px, cpu, "left", -22);
  drawImpact(ctx, px, fight);
  ctx.restore();
}

function drawBody(ctx, px, f) {
  const r = hurtRadius(f), top = FLOOR - f.height - BODY, colour = defence(f);
  ctx.fillStyle = `${colour}38`;
  ctx.fillRect(f.x - r, top, 2 * r, BODY);
  ctx.strokeStyle = colour;
  ctx.lineWidth = 1.5 * px;
  ctx.strokeRect(f.x - r, top, 2 * r, BODY);
}

function drawStrike(ctx, px, f) {
  const strike = strikeBox(f);
  if (!strike) return;
  const { now, reach, low, high } = strike, x = f.facing > 0 ? f.x : f.x - reach, y = FLOOR - f.height - high;
  ctx.save();
  if (now) {
    ctx.fillStyle = `${STRIKES}${f.struck ? "38" : "70"}`;
    ctx.fillRect(x, y, reach, high - low);
  } else ctx.setLineDash([6 * px, 5 * px]);
  ctx.strokeStyle = now ? STRIKES : WIND_UP;
  ctx.lineWidth = 2 * px;
  ctx.strokeRect(x, y, reach, high - low);
  ctx.restore();
}

function drawDistance(ctx, px, left, right) {
  const y = FLOOR + 20;
  ctx.strokeStyle = PALE;
  ctx.lineWidth = px;
  ctx.beginPath();
  for (const x of [left, right]) { ctx.moveTo(x, y - 5); ctx.lineTo(x, y + 5); }
  ctx.moveTo(left, y);
  ctx.lineTo(right, y);
  ctx.stroke();
  text(ctx, px, `${right - left} apart`, (left + right) / 2, y + 17 * px, PALE, "center");
}

function drawDoing(ctx, px, f, align, inward) {
  text(ctx, px, doing(f), f.x + inward, FLOOR - f.height - BODY - 32, COLOURS[f.kind], align, 13);
}

function drawImpact(ctx, px, { impact, impactAge, impactX, blocked }) {
  if (!impact || impactAge > 20) return;
  text(ctx, px, blocked ? `Blocked: -${impact.chip}` : `-${impact.damage}`, impactX, FLOOR - 118 - impactAge, blocked ? BLOCKS : GOLD, "center", 17);
}

function drawMoves(ctx, px, x, f, other, role) {
  const playing = other !== null, gap = playing && Math.abs(other.x - f.x), bars = x + 100, numbers = bars + 38 * TICK;
  const rounds = playing ? `, ${f.life} life, ${f.meter}% charge` : "";
  text(ctx, px, `${NAMES[f.kind]}${role}${rounds}`, x, 0, COLOURS[f.kind]);
  text(ctx, px, "damage", numbers + 50, 0, DIM, "right");
  text(ctx, px, "reach", numbers + 98, 0, DIM, "right");
  f.moves.forEach(({ startup, activeEnd, duration, damage, reach }, i) => {
    const y = 20 + i * ROW, now = playing && f.state === i;
    const ready = i < SUPER || playing && f.meter === FULL && (i === ULTIMATE) === f.life <= DESPERATE;
    const colour = now ? "#fff" : ready || !playing ? PALE : DIM;
    if (now) {
      ctx.fillStyle = "#ffffff1c";
      ctx.fillRect(x - 6, y - 13, 392, ROW);
    }
    ctx.globalAlpha = ready || now || !playing ? 1 : 0.4;
    for (const [from, to, fill] of [[0, startup, WIND_UP], [startup, activeEnd, STRIKES], [activeEnd, duration, OPEN]]) {
      ctx.fillStyle = fill;
      ctx.fillRect(bars + from * TICK, y - 10, (to - from) * TICK - 1, 12);
    }
    ctx.globalAlpha = 1;
    if (now) {
      ctx.fillStyle = "#fff";
      ctx.fillRect(bars + Math.min(f.age, duration) * TICK, y - 14, 3, ROW + 1);
    }
    text(ctx, px, MOVE_NAMES[f.kind][i], x, y, colour);
    text(ctx, px, damage, numbers + 50, y, colour, "right");
    const reaches = playing && ready && gap <= reach + hurtRadius(other);
    text(ctx, px, reach, numbers + 98, y, reaches ? BLOCKS : colour, "right");
  });
}

function drawTable(ctx, px, { mode, fight: { player, cpu } }) {
  const playing = mode === BATTLE, [left, right] = playing || player.kind === HANA ? [player, cpu] : [cpu, player];
  drawMoves(ctx, px, 10, left, playing ? right : null, playing ? " (you)" : "");
  drawMoves(ctx, px, 414, right, playing ? left : null, "");
  const y = 20 + 7 * ROW + 14;
  key(ctx, px, 10, y, [[WIND_UP, "wind-up"], [STRIKES, "can hit"], [OPEN, "open to a counter"], ...(playing ? [[BLOCKS, "in reach now"]] : [])]);
  text(ctx, px, "30 ticks a second", 790, y, DIM, "right");
}

const fightTab = {
  name: "Fight",
  size: ({ view }) => [FIGHT_WIDE, (view.mode === BATTLE ? ARENA_HIGH + 26 : 0) + 30 + TABLE_HIGH],
  draw(ctx, { view }, px) {
    const playing = view.mode === BATTLE;
    background(ctx, FIGHT_WIDE, 700);
    if (playing) {
      drawArena(ctx, px, view);
      key(ctx, px, 10, ARENA_HIGH + 17, [[STRIKES, "strike"], [WIND_UP, "strike to come"], [CAN_BE_HIT, "can be hit"], [BLOCKS, "blocks"], [ARMOUR, "shrugs it off"], [SAFE, "can't be hit"]]);
      text(ctx, px, "The ring is the watch", 790, ARENA_HIGH + 17, DIM, "right");
    }
    text(ctx, px, headline(view), 10, 20, "#fff", "left", 15);
    ctx.translate(0, playing ? ARENA_HIGH + 54 : 54);
    drawTable(ctx, px, view);
  },
};

// ---- Opponent ----

const SLOTS = 19, STRIDE = 7;
const FAR = 139, CLOSE = 103, MAX_GAP = 220;
const WHEEL = { x: 240, y: 318, inner: 102, outer: 150 };

const nextSlot = (sequence) => (sequence + STRIDE) % SLOTS;
const ready = ({ state }) => state >= IDLE && state <= GUARD;
const readAfter = (level) => (level === 0 ? 3 : 2);
const readSlots = (level) => 9 + 2 * level;

const isRead = (state, repeats, sequence, level) => repeats >= readAfter(level) || (state === SPECIAL || state >= SUPER) && sequence < readSlots(level);

function pick({ player: p, cpu }, gap, sequence) {
  if (p.state < IDLE && sequence < 13 && gap <= p.moves[p.state].reach + 35) return GUARD;
  if (cpu.meter === FULL && sequence >= 5) return SUPER;
  if (gap > FAR) return sequence < 5 ? SPECIAL : sequence === 11 ? DASH : ADVANCE;
  if (sequence < 4) return RETREAT;
  if (sequence < 7) return GUARD;
  if (p.height > 0) return ANTIAIR;
  if (sequence < 10) return SPECIAL;
  if (gap > CLOSE) return KICK;
  return sequence < 15 ? HEAVY : JAB;
}

function strike({ player: p, cpu }, gap, open, strongest, safe) {
  const radius = hurtRadius(p);
  let best = IDLE, score = 0;
  for (let i = JAB; i <= SUPER; i++) {
    if (i === SUPER && cpu.meter !== FULL) continue;
    const m = cpu.moves[i === SUPER && cpu.life <= DESPERATE ? ULTIMATE : i];
    let lands = m.startup;
    if (cpu.kind === KAIDEN && i === SPECIAL && gap - radius > LANCE_HAND + 80) lands += Math.floor((gap - radius - LANCE_HAND - 1) / 80);
    if (gap > m.reach + radius || lands >= open || lands >= m.activeEnd || m.high < p.height) continue;
    if (safe && m.duration - lands >= (m.knockback >= 36 ? 24 : 8) + p.moves[p.state].startup) continue;
    const value = strongest ? m.damage : 100 - lands;
    if (value > score) { score = value; best = i; }
  }
  return best;
}

// Match.cpuIntent for the tick to come, with a reason for each way out of it.
function cpuIntent(fight, gap) {
  const { player: p, cpu, level, decision, tactic } = fight, attacking = p.state < IDLE;
  let { sequence, repeats, read } = fight;
  if (!ready(cpu)) return { intent: IDLE, sequence, repeats, read, why: "It can't act until this is over." };
  if (attacking && p.entered !== fight.answered) {
    repeats = p.state === fight.last ? repeats + 1 : 0;
    sequence = nextSlot(sequence);
    read = isRead(p.state, repeats, sequence, level);
  }
  const say = (intent, why) => ({ intent, sequence, repeats, read, why });
  if (attacking) {
    const m = p.moves[p.state], name = nameOf(p);
    if (p.age < m.activeEnd) {
      if (read && gap <= m.reach + 35) return say(GUARD, `It read your ${name}, so it guards.`);
    } else if (read || decision === 0 && (level > 1 || gap <= 143)) {
      const open = m.duration - p.age - 1, answer = strike(fight, gap, open, read ? level > 0 : level > 2, read && repeats > 0);
      if (answer !== IDLE) return say(answer, `Your ${name} left you open for ${plural(open + 1, "tick")}.`);
      if (read && repeats > 0 && gap > 140) return say(DASH, `Too far to punish your ${name}, so it closes in.`);
    }
  }
  if (decision > 0) return say(tactic, `It sticks with this for ${plural(decision, "more tick")}.`);
  sequence = nextSlot(sequence);
  return say(pick(fight, gap, sequence), "It takes the next slot on the wheel.");
}

const actionColour = (action) => ({ [ADVANCE]: "#4a78d8", [DASH]: "#9a6cf0", [GUARD]: "#3fae6c", [RETREAT]: "#2f7f63", [SUPER]: "#e0b23a" })[action] ?? "#c9414f";

function wedge(ctx, at, inner, outer, gap = 0.012) {
  const from = (at - 0.5) / SLOTS * 2 * Math.PI - Math.PI / 2 + gap, to = (at + 0.5) / SLOTS * 2 * Math.PI - Math.PI / 2 - gap;
  ctx.beginPath();
  ctx.arc(WHEEL.x, WHEEL.y, outer, from, to);
  ctx.arc(WHEEL.x, WHEEL.y, inner, to, from, true);
  ctx.closePath();
}

function drawWheel(ctx, px, fight, gap) {
  const { x, y, inner, outer } = WHEEL, { cpu, sequence, level } = fight, next = nextSlot(sequence);
  for (let at = 0; at < SLOTS; at++) {
    const slot = at * STRIDE % SLOTS, action = pick(fight, gap, slot), angle = at / SLOTS * 2 * Math.PI, sin = Math.sin(angle), cos = -Math.cos(angle);
    const shown = action === SUPER && cpu.life <= DESPERATE ? ULTIMATE : action, now = slot === sequence;
    wedge(ctx, at, inner, outer);
    ctx.globalAlpha = now || slot === next ? 1 : 0.55;
    ctx.fillStyle = actionColour(action);
    ctx.fill();
    ctx.globalAlpha = 1;
    if (slot < readSlots(level)) {
      wedge(ctx, at, outer + 3, outer + 8, 0.03);
      ctx.fillStyle = GOLD;
      ctx.fill();
    }
    if (slot === next) {
      wedge(ctx, at, inner, outer);
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 2.5 * px;
      ctx.stroke();
    }
    if (now) {
      ctx.beginPath();
      for (const [far, side] of [[inner - 3, 0], [inner - 24, 8], [inner - 24, -8]]) ctx.lineTo(x + sin * far - cos * side, y + cos * far + sin * side);
      ctx.fillStyle = "#fff";
      ctx.fill();
    }
    const align = Math.abs(sin) < 0.2 ? "center" : sin > 0 ? "left" : "right";
    text(ctx, px, nameOf(cpu, shown), x + sin * (outer + 15), y + cos * (outer + 18) + 4 * px, now || slot === next ? "#fff" : DIM, align);
  }
}

function drawThought(ctx, px, fight, thought) {
  const { cpu, phase, freeze } = fight, { x, y } = WHEEL;
  text(ctx, px, "right now", x, y - 26, DIM, "center");
  text(ctx, px, nameOf(cpu), x, y - 6, COLOURS[cpu.kind], "center", 16);
  if (phase !== LIVE || freeze > 0) return;
  const { intent } = thought;
  text(ctx, px, "next tick", x, y + 20, DIM, "center");
  text(ctx, px, ready(cpu) ? nameOf(cpu, intent === SUPER && cpu.life <= DESPERATE ? ULTIMATE : intent) : "busy", x, y + 39, "#fff", "center", 16);
}

function drawZones(ctx, px, x, y, gap) {
  const wide = 296, at = (d) => x + d / MAX_GAP * wide, zones = [[0, CLOSE, "close"], [CLOSE, FAR, "mid"], [FAR, MAX_GAP, "far"]];
  text(ctx, px, "1. Distance and your attack fill it in", x, y, "#fff", "left", 14);
  for (const [from, to, name] of zones) {
    const here = gap > from && gap <= to;
    ctx.fillStyle = here ? "#3a5490" : CARD;
    ctx.fillRect(at(from), y + 14, at(to) - at(from) - 2, 26);
    text(ctx, px, name, (at(from) + at(to)) / 2, y + 31, here ? "#fff" : DIM, "center");
  }
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  for (const [across, down] of [[0, 42], [-6, 52], [6, 52]]) ctx.lineTo(at(gap) + across, y + down);
  ctx.fill();
  text(ctx, px, `${gap} apart`, Math.min(at(gap), x + wide - 30), y + 66, PALE, "center");
}

function drawReading(ctx, px, x, y, fight) {
  const { player, sequence, repeats, last, level } = fight, next = nextSlot(sequence);
  const moves = [JAB, KICK, HEAVY, SPECIAL, ANTIAIR, ...(player.meter === FULL ? [player.life <= DESPERATE ? ULTIMATE : SUPER] : [])];
  text(ctx, px, "2. Will it see your next move coming?", x, y, "#fff", "left", 14);
  moves.forEach((move, i) => {
    const row = y + 24 + i * 22, inARow = move === last ? repeats + 1 : 0, read = isRead(move, inARow, next, level);
    text(ctx, px, nameOf(player, move), x, row, PALE);
    for (let n = 0; n < readAfter(level); n++) {
      ctx.fillStyle = n < inARow ? "#ff8a5c" : CARD;
      ctx.fillRect(x + 92 + n * 16, row - 10, 13, 12);
    }
    text(ctx, px, read ? "yes: it will block" : "no", x + 148, row, read ? "#ff8a5c" : BLOCKS);
  });
}

const opponentTab = {
  name: "Opponent",
  size: ({ view }) => (view.mode === BATTLE ? [800, 640] : null),
  draw(ctx, { view: { fight } }, px) {
    const { player, cpu, level } = fight, gap = cpu.x - player.x, thought = cpuIntent(fight, gap), right = 492;
    background(ctx, 800, 640);
    text(ctx, px, `${NAMES[cpu.kind]} doesn't roll dice: the game walks round this wheel`, 10, 26, "#fff", "left", 15);
    text(ctx, px, "Each choice moves one slot clockwise. So does each attack you start.", 10, 48);
    drawWheel(ctx, px, fight, gap);
    drawThought(ctx, px, fight, thought);
    text(ctx, px, "White outline: the next slot", 10, 588, PALE);
    text(ctx, px, "Gold rim: a special or super started here is read", 10, 608, GOLD);
    drawZones(ctx, px, right, 110, gap);
    drawReading(ctx, px, right, 218, fight);
    text(ctx, px, `Boxes: ${readAfter(level)} repeats of one move and it knows.`, right, 396, DIM);
    text(ctx, px, `Chapter ${level + 1}: ${readSlots(level)} of ${SLOTS} slots read a special.`, right, 416, DIM);
    text(ctx, px, "3. Why it does what it does next", right, 462, "#fff", "left", 14);
    text(ctx, px, fight.phase !== LIVE ? "The fight isn't running." : fight.freeze > 0 ? "Frozen by the hit." : thought.why, right, 486);
  },
};

// ---- Frame ----

const PANEL = { across: 0.36, lean: 0.1, down: 0.72, step: 90, top: 70 };
const [FX_HEART_RAY, FX_ORION_LANCE, FX_BEAM_LIGHT, FX_BEAM_DARK, FX_LOTUS, FX_SIGIL, FX_CROWN, FX_SUN, FX_PLANET, FX_SPARK_LIGHT, FX_SPARK_DARK, , FX_GUARD] = Array(15).keys();
const BURST_SIZES = [1.1, 1.4, 2.0, 2.2, 2.0, 3.4, 4.2];
const [SPARK, DEBRIS] = [0, 1];
const HUD_X = 63, HUD_Y = 42;

// Below this row of the screen the layer's solid part hides whatever is behind it, so the watch skips those pixels there.
function hidesFrom({ x, top, travel, wide, solid }, { cam, zoom, floorY, shakeX, shakeY }) {
  if (solid === null) return SCREEN;
  const left = SCREEN / 2 + (x - cam * travel) * zoom + shakeX * travel;
  return left <= -2 && left + wide * zoom >= SCREEN + 2 ? Math.max(1, Math.trunc(floorY + shakeY * travel + solid * zoom) + 2) : SCREEN;
}

function sprite(ctx, { strips, pivots }, id, k, x, y, across, down = across, turn = 0) {
  const frames = strips[id], bitmap = frames && (frames[Math.min(Math.trunc(k), frames.length - 1)] ?? frames[0]);
  if (!bitmap) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.scale(across, down);
  ctx.drawImage(bitmap, pivots[id * 2], pivots[id * 2 + 1]);
  ctx.restore();
}

function bloom(ctx, x, y, radius, colour) {
  const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
  glow.addColorStop(0, `${colour}c0`);
  glow.addColorStop(1, `${colour}00`);
  ctx.fillStyle = glow;
  ctx.fillRect(x - radius, y - radius, 2 * radius, 2 * radius);
}

function drawBehind(ctx, fx, { ox, oy, zoom: z }, { phase, lead, player, cpu }) {
  const { spin, hex } = fx;
  for (const { kind, state, facing, moves, x, ...f } of [player, cpu].filter((f) => phase !== CUT_IN || f === lead)) {
    const age = phase === CUT_IN ? 0 : f.age, at = (ahead) => ox + (x + facing * ahead) * z;
    if (state === ANTIAIR && kind === KAIDEN && age <= moves[ANTIAIR].activeEnd + 4) {
      const { startup } = moves[ANTIAIR], s = (age < startup ? 0.5 + age * 0.22 : 1.6 - (age - startup) * 0.06) * z;
      sprite(ctx, fx, FX_SIGIL, age % 2, at(125), oy + (FLOOR - 95) * z, s * 0.83, s * 0.83, age * 0.2 * facing);
    }
    if (state !== SUPER && state !== ULTIMATE) continue;
    if (kind === KAIDEN) {
      if (state === ULTIMATE) {
        const s = (1.6 + age * 0.05) * z * 1.2, { startup, activeEnd } = moves[ULTIMATE];
        sprite(ctx, fx, FX_PLANET, age < startup ? 0 : age < activeEnd ? 1 : 2, at(170), oy + (70 + age * 9) * z, s, s, age * 0.03);
      }
      sprite(ctx, fx, FX_CROWN, Math.trunc(spin / 3) % 2, at(150), oy + 155 * z, 1.7 * Math.min(1, (age + 1) / 4) * z);
    } else if (state === ULTIMATE) {
      const rise = Math.min(age, 10), s = (1.2 + rise * 0.14) * z, y = oy + (300 - rise * 15) * z;
      bloom(ctx, at(40), y, 120 * s, "#ffb238");
      sprite(ctx, fx, FX_SUN, Math.trunc(spin / 2) % 2, at(40), y, s * 0.83);
    } else {
      ctx.fillStyle = "#ffe9a048";
      for (const corners of hex) {
        ctx.beginPath();
        for (const [cx, cy] of corners) ctx.lineTo(cx, cy);
        ctx.fill();
      }
      sprite(ctx, fx, FX_LOTUS, 0, ox + x * z, oy + 376 * z, 2.4 * z, 2 * z);
    }
  }
}

function beam(ctx, bitmap, from, to, y, half) {
  if (bitmap && half > 0) ctx.drawImage(bitmap, Math.min(from, to), y - half, Math.abs(to - from), 2 * half);
}

function drawMoveLight(ctx, fx, f, { ox, oy, zoom: z }, live) {
  const { kind, state, facing, age, x } = f, { startup, activeEnd } = f.moves[state], at = (ahead) => ox + (x + facing * ahead) * z, over = Math.max(0, age - activeEnd);
  if (state === SPECIAL && kind === HANA) {
    const y = oy + 258 * z, half = (age < activeEnd ? 24 + age % 2 * 5 : 24 - over * 6) * z;
    if (age < startup) return bloom(ctx, at(58), y, (40 + age * 7) * z, "#50ffcb");
    beam(ctx, fx.beams[0], at(58), at(438), y, half * 1.6);
    beam(ctx, fx.beams[0], at(58), at(438), y, half * 0.75);
    if (age < activeEnd) sprite(ctx, fx, FX_HEART_RAY, 2, at(58 + Math.min(380, (age - startup + 1) * 95)), y, facing * 1.3 * z, 1.3 * z);
  } else if (state === SPECIAL) {
    const y = oy + 252 * z, travel = lanceTravel(f), tail = over * 70;
    if (age < startup) return bloom(ctx, at(LANCE_HAND), y, (36 + age * 6) * z, "#ff3657");
    if (tail >= travel) return;
    beam(ctx, fx.beams[2], at(LANCE_HAND + tail), at(LANCE_HAND + travel - 30), y, (11 + age % 2 * 3) * z);
    sprite(ctx, fx, FX_ORION_LANCE, age % 3, at(LANCE_HAND + travel), y, facing * 1.3 * z, 1.3 * z);
  } else if (state === ANTIAIR && kind === HANA && age <= activeEnd + 8) {
    const s = (age < startup ? 2 + age * 0.2 : 2.7) * z;
    sprite(ctx, fx, FX_LOTUS, age < startup ? 0 : age < activeEnd ? 1 : 2, at(0), oy + 376 * z, facing * s, s);
  } else if (state >= SUPER && live && age >= startup && age <= activeEnd + 3) {
    const y = oy + 260 * z, half = (age < activeEnd ? 30 + age % 2 * 6 : 30 - over * 9) * (state === ULTIMATE ? 1.5 : 1.15) * z, end = facing > 0 ? 480 : -14;
    beam(ctx, fx.beams[kind === HANA ? 1 : 3], at(60), end, y, half * 1.8);
    beam(ctx, fx.strips[kind === HANA ? FX_BEAM_LIGHT : FX_BEAM_DARK]?.[fx.spin % 2], at(60), end, y, half);
  }
}

function drawBurst(ctx, fx, { ox, oy, zoom: z }, { impactAge: age, impactX, impactMove, impacts, blocked, lead }) {
  const x = ox + impactX * z, y = oy + 265 * z, s = BURST_SIZES[impactMove] * z;
  if (blocked && age < 6) sprite(ctx, fx, FX_GUARD, age < 3 ? 0 : 1, x, y, (1.3 + age * 0.1) * z);
  if (!blocked && age < 8) sprite(ctx, fx, lead.kind === HANA ? FX_SPARK_LIGHT : FX_SPARK_DARK, age / 2, x, y, s, s, impacts % 4 * 0.4);
}

function drawRings(ctx, { spin, ringX, ringY, ringBorn, ringLife, ringSize, ringTint, ringFlat }, { ox, oy, zoom }) {
  ringLife.forEach((life, i) => {
    const t = (spin - ringBorn[i]) / life;
    if (!(t < 1)) return;
    const r = ringSize[i] * t * (2 - t) * zoom * 0.8;
    ctx.beginPath();
    ctx.ellipse(ox + ringX[i] * zoom, oy + ringY[i] * zoom, r, ringFlat[i] ? r * 0.28 : r, 0, 0, 2 * Math.PI);
    ctx.strokeStyle = css(ringTint[i]);
    ctx.lineWidth = 8;
    ctx.stroke();
  });
}

function drawParticles(ctx, { spin, pUsed, pMeta, pX, pY, pVx, pVy, pCol }, { ox, oy, zoom }) {
  for (let i = 0; i < pUsed; i++) {
    const left = (pMeta[i] >> 12) - spin, t = (pMeta[i] >> 2 & 31) - left, kind = pMeta[i] & 3;
    if (left <= 0) continue;
    const x = pX[i] + pVx[i] * (t - (kind === SPARK ? 0.03 * t * t : 0)), y = pY[i] + pVy[i] * t + (kind === SPARK ? 0.3 : kind === DEBRIS ? 0.55 : 0) * t * t;
    ctx.strokeStyle = css(pCol[i]);
    ctx.lineWidth = kind === SPARK ? 5 : 7;
    ctx.beginPath();
    ctx.moveTo(ox + x * zoom, oy + y * zoom);
    ctx.lineTo(ox + (x + pVx[i]) * zoom, oy + (y + pVy[i]) * zoom);
    ctx.stroke();
  }
}

function drawLight(ctx, fx, arena, fight) {
  for (const f of [fight.player, fight.cpu]) if (f.state >= SPECIAL && f.state <= ULTIMATE) drawMoveLight(ctx, fx, f, arena, fight.phase === LIVE);
  if (fight.impactAge < 11) drawBurst(ctx, fx, arena, fight);
  drawRings(ctx, fx, arena);
  drawParticles(ctx, fx, arena);
}

function drawScore(ctx, { names, cut, moveName, banner }, { phase, ticks, lead }) {
  if (phase !== TALK && names) ctx.drawImage(names, HUD_X, HUD_Y);
  if (phase === CUT_IN) {
    const slide = ticks < 6 ? (6 - ticks) * 80 : ticks > 17 ? (17 - ticks) * 95 : 0;
    if (cut) ctx.drawImage(cut, lead.kind === HANA ? slide : -slide, 155, SCREEN, 155);
    if (moveName) ctx.drawImage(moveName, (SCREEN - moveName.width - slide) / 2, 302);
  } else if ((phase === CALL || phase === ROUND_END) && banner) ctx.drawImage(banner, (SCREEN - banner.width) / 2, 214 - banner.height / 2);
}

// After a super or a knockout lands, Effects.drawImpactFrame paints two frames without scenery: black on white, then the
// attacker's colour on black. Only the ring such a hit starts tells which frame this is.
function impactFrame({ spin, ringNext, ringBorn, ringSize, ringFlat }) {
  const last = (ringNext + ringBorn.length - 1) % ringBorn.length, frame = spin - ringBorn[last];
  return ringFlat[last] && ringSize[last] >= 190 && frame <= 2 ? frame : 0;
}

function drawShapes(ctx, fx, arena, fight, frame) {
  const { ox, oy, zoom } = arena, size = 5.8 * zoom;
  ctx.fillStyle = frame === 1 ? "#fff" : "#000";
  ctx.fillRect(0, 0, SCREEN, SCREEN);
  if (frame === 1) ctx.filter = "brightness(0)";
  sprite(ctx, fx, fight.lead.kind === HANA ? FX_SPARK_LIGHT : FX_SPARK_DARK, 1, ox + fight.impactX * zoom, oy + 265 * zoom, size, size, fight.impacts * 0.7);
  drawPose(ctx, arena.castA, fight.player, arena);
  drawPose(ctx, arena.castB, fight.cpu, arena);
  ctx.filter = "none";
  if (frame === 1) return;
  ctx.globalCompositeOperation = "multiply";
  ctx.fillStyle = fight.lead.kind === HANA ? "#ffe0a0" : "#ff5a78";
  ctx.fillRect(0, 0, SCREEN, SCREEN);
}

function panel(ctx, px, i, { name, notes, covered = SCREEN, paint }) {
  const { across, lean, down, step, top } = PANEL, x = i * step;
  ctx.save();
  ctx.transform(across, lean, 0, down, x, top);
  const round = new Path2D();
  round.arc(SCREEN / 2, SCREEN / 2, SCREEN / 2, 0, 2 * Math.PI);
  ctx.save();
  ctx.clip(round);
  ctx.fillStyle = "#ffffff0a";
  ctx.fillRect(0, 0, SCREEN, SCREEN);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, SCREEN, covered);
  ctx.clip();
  paint();
  ctx.restore();
  ctx.fillStyle = "#c04fd02c";
  ctx.fillRect(0, covered, SCREEN, SCREEN);
  ctx.restore();
  ctx.strokeStyle = "#ffffff70";
  ctx.lineWidth = 3;
  ctx.stroke(round);
  ctx.restore();
  const middle = x + across * SCREEN / 2;
  text(ctx, px, `${i + 1} ${name}`, middle, 462, "#fff", "center");
  notes.forEach((note, n) => text(ctx, px, note, middle, 480 + n * 16, n ? GOLD : DIM, "center"));
}

const slideOf = (travel, { cam, zoom, shakeX }) => {
  const slide = Math.round((shakeX - cam * zoom) * travel);
  return slide === 0 ? "centred" : `${Math.abs(slide)} px ${slide > 0 ? "right" : "left"}`;
};

function drawPoses(ctx, px, y, f, { frames, shown }) {
  const wide = 790 / frames.length;
  text(ctx, px, `${NAMES[f.kind]}'s ${frames.length} poses`, 5, y, COLOURS[f.kind]);
  frames.forEach((bitmap, i) => {
    const x = 5 + i * wide, now = i === shown;
    ctx.fillStyle = bitmap ? "#2c3b63" : CARD;
    ctx.fillRect(x, y + 6, wide - 2, 34);
    if (bitmap) {
      const fit = Math.min((wide - 3) / bitmap.width, 32 / bitmap.height);
      ctx.globalAlpha = now ? 1 : 0.7;
      ctx.drawImage(bitmap, x + (wide - 2 - bitmap.width * fit) / 2, y + 39 - bitmap.height * fit, bitmap.width * fit, bitmap.height * fit);
      ctx.globalAlpha = 1;
    }
    if (!now) return;
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 2 * px;
    ctx.strokeRect(x, y + 6, wide - 2, 34);
  });
}

function drawFight(ctx, px, { arena, effects, fight }) {
  const backs = layersOf(arena), fore = foreLayer(arena), hides = backs.map((layer) => hidesFrom(layer, arena));
  const coveredBy = (from) => Math.min(SCREEN, ...hides.slice(from));
  const names = ["Far", "Middle", "Ground"], travels = ["1/8", "1/3", "2/3"];
  const panels = [
    { name: "Sky", notes: ["stands still"], covered: coveredBy(0), paint: () => drawSky(ctx, arena) },
    ...backs.map((layer, i) => ({ name: names[i], notes: [`${travels[i]} speed`, slideOf(layer.travel, arena)], covered: coveredBy(i + 1), paint: () => drawLayer(ctx, layer, arena) })),
    { name: "Fighters", notes: ["full speed", slideOf(1, arena)], paint() { drawBehind(ctx, effects, arena, fight); drawFighters(ctx, arena, fight); } },
    { name: "Front", notes: ["9/10 speed", slideOf(0.9, arena)], paint: () => fore && drawLayer(ctx, fore, arena) },
    { name: "Light", notes: ["effects"], paint: () => drawLight(ctx, effects, arena, fight) },
    { name: "Score", notes: ["stands still"], paint: () => drawScore(ctx, arena, fight) },
  ];
  const impact = impactFrame(effects);
  if (impact) for (const p of panels) {
    if (p.name === "Fighters") Object.assign(p, { notes: ["and a burst"], paint: () => drawShapes(ctx, effects, arena, fight, impact) });
    else if (p.name === "Light") Object.assign(p, { notes: ["lines only"], paint() {} });
    else if (p.name !== "Score") Object.assign(p, { notes: ["skipped"], covered: SCREEN, paint() {} });
  }
  background(ctx, 800, 640);
  text(ctx, px, impact ? `A big hit: no scenery for 2 frames. This is frame ${impact}` : "One frame, pulled apart: painted from 1 to 8", 10, 26, "#fff", "left", 15);
  text(ctx, px, `Zoom ${arena.zoom.toFixed(2)}`, 790, 26, PALE, "right");
  key(ctx, px, 10, 48, [["#7a3a8c", "hidden by a layer in front, so the watch skips it"]]);
  panels.forEach((p, i) => panel(ctx, px, i, p));
  text(ctx, px, "An empty box isn't in memory now", 795, 536, DIM, "right");
  drawPoses(ctx, px, 536, fight.player, arena.castA);
  drawPoses(ctx, px, 592, fight.cpu, arena.castB);
}

// PolarityView.drawIntro and drawEpilogue: how far the camera is along the shot, 0 to 1.
function shotProgress({ mode, shot, since, feedback, frameLog }, SHOTS) {
  const now = frameLog.last;
  if (mode === EPILOGUE) {
    const u = (now - since) % 12000 / 12000;
    return 0.5 + Math.min(u, 1 - u) * 0.4;
  }
  const from = shot === 0 ? 0 : SHOTS[shot - 1][7];
  return Math.min(1, Math.max(0, (now - feedback.musicAt - from) / (SHOTS[shot][7] - from)));
}

function drawFilm(ctx, px, view, SHOTS) {
  const { backdrop, shot } = view, u = shotProgress(view, SHOTS), e = u * u * (3 - 2 * u), [, x0, y0, side0, x1, y1, side1] = SHOTS[shot];
  const mix = (a, b) => a + (b - a) * e, x = mix(x0, x1), y = mix(y0, y1), r = mix(side0, side1) / 2, { width, height } = backdrop, top = 60;
  background(ctx, width, height + top);
  text(ctx, px, `The film is ${SHOTS.length} still paintings. This is number ${shot + 1}.`, 4, 20, "#fff", "left", 15);
  text(ctx, px, "White: what the watch shows. Gold: both ends of the camera's path.", 4, 42);
  ctx.translate(0, top);
  ctx.drawImage(backdrop, 0, 0);
  ctx.beginPath();
  ctx.rect(0, 0, width, height);
  ctx.arc(x, y, r, 0, 2 * Math.PI, true);
  ctx.fillStyle = "#0b1020a0";
  ctx.fill("evenodd");
  const ring = (cx, cy, radius, colour, wide) => {
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, 2 * Math.PI);
    ctx.strokeStyle = colour;
    ctx.lineWidth = wide * px;
    ctx.stroke();
  };
  ring(x0, y0, side0 / 2, `${GOLD}90`, 1.5);
  ring(x1, y1, side1 / 2, `${GOLD}90`, 1.5);
  ring(x, y, r, "#fff", 3);
}

const frameTab = {
  name: "Frame",
  size({ view: { mode, backdrop } }) {
    if (mode === BATTLE) return [800, 640];
    return (mode === INTRO || mode === EPILOGUE) && backdrop ? [backdrop.width, backdrop.height + 60] : null;
  },
  draw(ctx, { view, module }, px) {
    if (view.mode === BATTLE) drawFight(ctx, px, view);
    else drawFilm(ctx, px, view, module("globals").SHOTS);
  },
};

export default [fightTab, opponentTab, frameTab];

const [PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING] = [1, 2, 3, 4, 5, 6];
const NAMES = ["", "pawn", "knight", "bishop", "rook", "queen", "king"];
const FLIGHT = 16, EASE = [0, 1, 4, 9, 16, 23, 32, 41, 50, 59, 68, 77, 84, 91, 96, 99, 100];
const SCREEN = 466, HIGH = 17, LOW = 18;
const [SWEEP_END, IMPACT, LAST_FALL, CURTAIN] = [90, 130, 48, 154];

const PALE = "#d9e2e4", DIM = "#7f959b", DARK = "#071417", CARD = "#10262a", GOLD = "#ffcf73", GOOD = "#5fd99a", BAD = "#ff6f5a", BLUE = "#79b8ff";
const LIGHT_SQUARE = "#8fa6a4", DARK_SQUARE = "#3d5a5c";

const square = (i) => "abcdefgh"[i % 8] + (8 - Math.floor(i / 8));
const kindAt = (board, i) => Math.abs(board[i]);
const capital = (words) => words[0].toUpperCase() + words.slice(1);
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

function text(ctx, px, words, x, y, colour = PALE, align = "left", size = 12, bold = false) {
  ctx.font = `${bold ? "bold " : ""}${size * px}px sans-serif`;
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

function arrow(ctx, [ax, ay], [bx, by], colour, width) {
  const long = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / long, uy = (by - ay) / long, head = width * 3.2;
  ctx.strokeStyle = ctx.fillStyle = colour;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(bx - ux * head, by - uy * head);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(bx, by);
  ctx.lineTo(bx - ux * head - uy * head * 0.6, by - uy * head + ux * head * 0.6);
  ctx.lineTo(bx - ux * head + uy * head * 0.6, by - uy * head - ux * head * 0.6);
  ctx.fill();
}

function dot(ctx, x, y, r, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.fill();
}

// ---- The rules, as in Chess.mc and Bot.mc. A piece is its kind times its side: 1 is White, -1 is Black.

const CHESS_KNIGHT = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
const CHESS_DIRS = [[-1, -1], [-1, 1], [1, -1], [1, 1], [-1, 0], [1, 0], [0, -1], [0, 1]];
const inside = (row, col) => row >= 0 && row < 8 && col >= 0 && col < 8;
const rowOf = (i) => Math.floor(i / 8);

/** Every piece of side `by` that bears on a square, the cheapest first. `xray` looks through one piece of the other side. */
function attackers(board, i, by, xray = false) {
  const found = [], row = rowOf(i), col = i % 8, see = (r, c, kind) => { if (inside(r, c) && board[r * 8 + c] === kind * by) found.push({ at: r * 8 + c, kind }); };
  see(row + by, col - 1, PAWN);
  see(row + by, col + 1, PAWN);
  for (const [r, c] of CHESS_KNIGHT) see(row + r, col + c, KNIGHT);
  CHESS_DIRS.forEach(([down, across], way) => {
    let through = xray;
    for (let step = 1, r = row + down, c = col + across; inside(r, c); step++, r += down, c += across) {
      const kind = board[r * 8 + c] * by;
      if (kind < 0 && through) { through = false; continue; }
      if (kind === QUEEN || kind === (way < 4 ? BISHOP : ROOK) || step === 1 && kind === KING) found.push({ at: r * 8 + c, kind });
      if (kind !== 0) break;
    }
  });
  return found.sort((a, b) => a.kind - b.kind);
}
const cheapest = (board, i, by, xray) => attackers(board, i, by, xray)[0]?.kind ?? 0;

function pseudo({ board, castle, ep }, from) {
  const side = Math.sign(board[from]), kind = board[from] * side, row = rowOf(from), col = from % 8, out = [];
  if (kind === PAWN) {
    const ahead = from - 8 * side;
    if (board[ahead] === 0) {
      out.push(ahead);
      if (row === (side > 0 ? 6 : 1) && board[ahead - 8 * side] === 0) out.push(ahead - 8 * side);
    }
    for (const c of [-1, 1]) if (inside(0, col + c) && (board[ahead + c] * side < 0 || ahead + c === ep)) out.push(ahead + c);
    return out;
  }
  if (kind === KNIGHT) return CHESS_KNIGHT.map(([r, c]) => [row + r, col + c]).filter(([r, c]) => inside(r, c) && board[r * 8 + c] * side <= 0).map(([r, c]) => r * 8 + c);
  for (const [down, across] of CHESS_DIRS.slice(kind === ROOK ? 4 : 0, kind === BISHOP ? 4 : 8)) {
    for (let r = row + down, c = col + across; inside(r, c); r += down, c += across) {
      const there = board[r * 8 + c] * side;
      if (there <= 0) out.push(r * 8 + c);
      if (there !== 0 || kind === KING) break;
    }
  }
  if (kind === KING && from === (side > 0 ? 60 : 4)) {
    const safe = (i) => !cheapest(board, i, -side), right = side > 0 ? 1 : 4, free = (...at) => at.every((i) => board[i] === 0);
    if (castle & right && free(from + 1, from + 2) && board[from + 3] === ROOK * side && safe(from) && safe(from + 1) && safe(from + 2)) out.push(from + 2);
    if (castle & right * 2 && free(from - 1, from - 2, from - 3) && board[from - 4] === ROOK * side && safe(from) && safe(from - 1) && safe(from - 2)) out.push(from - 2);
  }
  return out;
}

/** The board after a move, with what it took. */
function played({ board, ep }, from, to, promote) {
  const after = board.slice(), side = Math.sign(board[from]), kind = board[from] * side, castles = kind === KING && Math.abs(to - from) === 2;
  let took = Math.abs(board[to]);
  if (kind === PAWN && to === ep) { took = PAWN; after[to + 8 * side] = 0; }
  after[from] = 0;
  after[to] = kind === PAWN && (to < 8 || to > 55) ? promote * side : board[from];
  if (castles) {
    const rook = to > from ? from + 3 : from - 4;
    after[(from + to) / 2] = after[rook];
    after[rook] = 0;
  }
  return { after, took, castles };
}

const moves = (position, from) => {
  const side = Math.sign(position.board[from]);
  return pseudo(position, from).filter((to) => {
    const { after } = played(position, from, to, QUEEN);
    return !cheapest(after, after.indexOf(KING * side), -side);
  });
};
const piecesOf = (board, side) => board.flatMap((n, i) => (n * side > 0 ? [i] : []));
const canMove = (position, side) => piecesOf(position.board, side).some((i) => moves(position, i).length > 0);

const BOT_VALUE = [0, 100, 300, 320, 500, 900, 2000], BOT_MATE = 100000, LUCK = 24;
const centre = (i) => 7 - Math.trunc((Math.abs(2 * rowOf(i) - 7) + Math.abs(2 * (i % 8) - 7)) / 2);

/** What the bot works out once, before it weighs a move. */
function outlook({ board }, side) {
  const worth = (of) => piecesOf(board, of).reduce((sum, i) => sum + (kindAt(board, i) === KING ? 0 : BOT_VALUE[kindAt(board, i)]), 0);
  const own = worth(side), theirs = worth(-side), home = side > 0 ? 7 : 0;
  return {
    side, home, ahead: own - theirs >= 300, endgame: own + theirs <= 2600,
    opening: piecesOf(board, side).filter((i) => rowOf(i) === home && [KNIGHT, BISHOP].includes(kindAt(board, i))).length >= 2,
    risks: piecesOf(board, side).filter((i) => kindAt(board, i) !== KING && cheapest(board, i, -side, true)),
  };
}

function candidates(position, side) {
  return piecesOf(position.board, side).flatMap((from) => moves(position, from).flatMap((to) =>
    (kindAt(position.board, from) === PAWN && (to < 8 || to > 55) ? [KNIGHT, BISHOP, ROOK, QUEEN] : [QUEEN]).map((promote) => ({ from, to, promote }))));
}

/** What a side stands to lose on a square: the piece, less the cheapest attacker if the piece is guarded. */
function lossOn(board, i) {
  const side = Math.sign(board[i]), [attacker] = attackers(board, i, -side);
  if (!attacker || kindAt(board, i) === KING) return 0;
  return BOT_VALUE[kindAt(board, i)] - (cheapest(board, i, side) ? BOT_VALUE[attacker.kind] : 0);
}

function worstThreat(board, to, { side, risks }) {
  let worst = 0;
  for (const i of [to, ...risks]) if (board[i] * side > 0) worst = Math.max(worst, lossOn(board, i));
  return Math.trunc(worst * 9 / 10);
}

function place(from, to, kind, castles, { home, opening, endgame }) {
  const gain = centre(to) - centre(from), file = to % 8;
  if (kind === PAWN) return (opening && (file === 3 || file === 4) ? 30 : 0) + (endgame ? Math.abs(home - rowOf(to)) * 12 : gain * 3);
  if (kind === KNIGHT || kind === BISHOP) return gain * (kind === KNIGHT ? 9 : 5) + (opening && rowOf(from) === home ? 25 : 0);
  if (kind === QUEEN) return opening ? -25 : gain * 2;
  if (kind === KING) return castles ? 60 : endgame ? gain * 8 : -35;
  return opening ? -15 : 0;
}

/** Bot.evaluate, with its score kept in parts and without the luck. */
function evaluate(position, move, view) {
  const { board, castle } = position, { side, ahead, endgame } = view, { from, to, promote } = move, kind = kindAt(board, from);
  const { after, took, castles } = played(position, from, to, promote), promotes = kind === PAWN && (to < 8 || to > 55);
  const takes = BOT_VALUE[took] + (promotes ? BOT_VALUE[promote] - 100 : 0);
  const next = { board: after, castle, ep: kind === PAWN && Math.abs(to - from) === 16 ? (from + to) / 2 : -1 };
  const checks = cheapest(after, after.indexOf(-KING * side), side) > 0, stuck = (checks || ahead && endgame || promotes) && !canMove(next, -side);
  const mate = checks && stuck, check = mate ? BOT_MATE : checks ? 40 : stuck ? -BOT_MATE / 4 : 0;
  const danger = mate ? 0 : worstThreat(after, to, view), where = mate ? 0 : place(from, to, kind, castles, view);
  return { ...move, kind, took, promotes, castles, mate, checks, takes, check, danger, where, score: takes + check - danger + where };
}

const LUCK_STEP = 1103515245, LUCK_BACK = [1, 2, 3, 4, 5].reduce((x) => Math.imul(x, 2 - Math.imul(LUCK_STEP, x)), LUCK_STEP), LUCK_ADD = 12345;
const nextSeed = (seed) => (Math.imul(seed, LUCK_STEP) + LUCK_ADD) & 0x7fffffff;
const seedBefore = (seed) => Math.imul(seed - LUCK_ADD, LUCK_BACK) & 0x7fffffff;

/** The luck each weighed move got. The bot keeps only its latest seed, so this winds it back to the first. */
function addLuck(weighed, latest) {
  const drawn = weighed.filter((m) => !m.mate);
  let seed = drawn.reduce(seedBefore, latest);
  for (const move of drawn) {
    seed = nextSeed(seed);
    move.luck = (seed >> 16) % LUCK;
    move.score += move.luck;
  }
}

// ---- What the bot is thinking, or thought last

const BOARD_PAGE = 0;

/** The board before Black's last move, from the picture that the view kept for its flight. */
function beforeReply({ undo, inFlight, mover, lastFrom, lastTo, rookFrom }) {
  const board = inFlight.slice(), [was, , castle] = undo;
  board[lastFrom] = mover;
  if (rookFrom >= 0) board[rookFrom] = -ROOK;
  const file = [0, 1, 2, 3, 4, 5, 6, 7].find((c) => was[48 + c] === PAWN && board[48 + c] === 0 && was[32 + c] === 0 && board[32 + c] === PAWN);
  return { position: { board, castle, ep: file === undefined ? -1 : 40 + file }, from: lastFrom, to: lastTo };
}

function thought(view) {
  const { bot, game, step } = view;
  if (bot) {
    const { sim, cands, next, scan, seed } = bot, { board, castle, ep, turn } = sim, position = { board, castle, ep }, mind = outlook(position, turn);
    const all = cands.map((c) => ({ from: (c >> 6) % 64, to: c % 64, promote: c >> 12 }));
    const weighed = all.slice(0, next).map((m) => evaluate(position, m, mind));
    addLuck(weighed, seed);
    return { phase: step < FLIGHT ? "landing" : scan < 64 ? "listing" : "weighing", position, mind, weighed, count: all.length, waiting: all.slice(next), chosen: weighed.find((m) => m.from === bot.from && m.to === bot.to && m.promote === bot.promotion) };
  }
  const { undo, inFlight, state } = view, over = state !== "" && state !== "Check";
  if (undo && inFlight.length && game.turn > 0) {
    const { position, from, to } = beforeReply(view), mind = outlook(position, -1), weighed = candidates(position, -1).map((m) => evaluate(position, m, mind));
    return { phase: "played", position, mind, weighed, count: weighed.length, waiting: [], chosen: weighed.find((m) => m.from === from && m.to === to && (!m.promotes || -m.promote === game.board[to])) };
  }
  const { board, castle, ep, turn } = game, position = { board, castle, ep }, mind = outlook(position, turn);
  const weighed = over ? [] : candidates(position, turn).map((m) => evaluate(position, m, mind));
  return { phase: over ? "over" : "yours", position, mind, weighed, count: weighed.length, waiting: [], chosen: undefined };
}

// ---- A flat board

const CELL = 56, BOARD_SIDE = 8 * CELL;
const middle = (i) => [(i % 8 + 0.5) * CELL, (rowOf(i) + 0.5) * CELL];

function drawSprite(ctx, men, n, x, y, scale = 1) {
  ctx.drawImage(men, ((n > 0 ? n : 6 - n) - 1) * 48, 0, 48, 80, x - 24 * scale, y - 60 * scale, 48 * scale, 80 * scale);
}

function drawSquares(ctx, px, tint = () => null) {
  for (let i = 0; i < 64; i++) {
    ctx.fillStyle = (rowOf(i) + i) % 2 ? DARK_SQUARE : LIGHT_SQUARE;
    ctx.fillRect(i % 8 * CELL, rowOf(i) * CELL, CELL, CELL);
    const colour = tint(i);
    if (!colour) continue;
    ctx.fillStyle = colour;
    ctx.fillRect(i % 8 * CELL, rowOf(i) * CELL, CELL, CELL);
  }
  for (let k = 0; k < 8; k++) {
    text(ctx, px, "abcdefgh"[k], (k + 0.5) * CELL, BOARD_SIDE + 14 * px, DIM, "center", 11);
    text(ctx, px, 8 - k, -5 * px, (k + 0.5) * CELL + 4 * px, DIM, "right", 11);
  }
}

function drawMen(ctx, men, board) {
  board.forEach((n, i) => { if (n) drawSprite(ctx, men, n, middle(i)[0], middle(i)[1] + 16); });
}

function ringSquare(ctx, i, colour, width) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.strokeRect(i % 8 * CELL + width / 2, rowOf(i) * CELL + width / 2, CELL - width, CELL - width);
}

// ---- Opponent

const OPPONENT = [960, 580], LIST = 14, ROW = 25, LIST_X = 508;
const COLUMNS = [["takes", 200], ["check", 250], ["danger", 305], ["place", 352], ["luck", 388], ["score", 432]];

const moveName = ({ kind, from, to, promotes, promote }) => `${capital(NAMES[kind])} ${square(from)} ${square(to)}${promotes ? ` = ${NAMES[promote]}` : ""}`;

function reason({ kind, from, to, mate, took, promotes, promote, castles, checks, danger }, { opening, home }) {
  if (mate) return "gives checkmate";
  const good = [], a = (n) => `a ${NAMES[n]}`;
  if (took) good.push(`takes ${a(took)}`);
  if (promotes) good.push(`makes ${a(promote)}`);
  if (checks) good.push("gives check");
  if (castles) good.push("castles");
  else if (opening && [KNIGHT, BISHOP].includes(kind) && rowOf(from) === home) good.push(`brings out ${a(kind)}`);
  else if (!took && centre(to) > centre(from)) good.push("moves towards the middle");
  if (danger) good.push(good.length ? `but can lose ${danger}` : `can lose ${danger}, the others are worse`);
  return good.join(" and ").replace(" and but", ", but") || "nothing else scores better";
}

function headline({ phase, chosen, weighed, count, mind, position }, state) {
  if (phase === "landing") return ["Your piece is landing. Then the watch thinks.", ""];
  if (phase === "listing") return [`Listing its moves: ${count} so far`, "Then it tries each one and scores the board it leaves."];
  if (phase === "weighing" && !chosen) return [`${count} moves to weigh`, "It tries each one and scores the board it leaves."];
  if (phase === "weighing") return [`Weighed ${weighed.length} of ${count}. Best so far: ${moveName(chosen).toLowerCase()}`, `It ${reason(chosen, mind)}.`];
  if (phase === "played") return [`Why the watch played ${moveName(chosen).toLowerCase()}`, `It ${reason(chosen, mind)}.`];
  if (phase === "over") return mind.side < 0 && !canMove(position, -1) ? [state, "The watch has no move left to weigh."] : [`${state}: the game is over`, ""];
  return ["Your move. This is how the watch would score it", "It scores its own moves the same way once yours lands."];
}

const signed = (n) => (n > 0 ? `+${n}` : n === 0 ? "·" : `${n}`);

function drawList(ctx, px, { phase, weighed, count, chosen }) {
  const ranked = weighed.toSorted((a, b) => b.score - a.score), shown = ranked.slice(0, LIST), lucky = phase === "weighing";
  if (chosen && !shown.includes(chosen)) shown[LIST - 1] = chosen;
  if (!shown.length) return;
  for (const [name, x] of COLUMNS) text(ctx, px, name, LIST_X + x, 92, name === "score" ? PALE : DIM, "right", 11);
  const reach = phase === "played" ? ranked[0].score - LUCK + 1 : Infinity;
  shown.forEach((m, k) => {
    const y = 116 + k * ROW, best = m === chosen, ink = best ? "#fff" : m.score >= reach ? PALE : k < 3 && phase !== "played" ? PALE : DIM;
    if (best) {
      ctx.fillStyle = "#ffcf7330";
      ctx.fillRect(LIST_X - 8, y - 17, 448, ROW - 1);
    } else if (m.score >= reach) {
      ctx.fillStyle = "#ffcf7360";
      ctx.fillRect(LIST_X - 8, y - 17, 3, ROW - 1);
    }
    text(ctx, px, moveName(m), LIST_X, y, best ? GOLD : ink);
    const cells = [[m.takes, m.takes ? GOOD : DIM], [m.mate ? "mate" : m.check < 0 ? "stuck" : m.check, m.mate || m.check > 0 ? GOOD : m.check < 0 ? BAD : DIM], [-m.danger, m.danger ? BAD : DIM], [m.where, m.where > 0 ? BLUE : m.where < 0 ? BAD : DIM], [lucky ? m.luck ?? 0 : "?", DIM], [m.mate ? "wins" : m.score, ink]];
    cells.forEach(([value, colour], c) => {
      const last = c === cells.length - 1;
      text(ctx, px, typeof value === "number" && !last ? signed(value) : value, LIST_X + COLUMNS[c][1], y, colour, "right", 12, last && best);
    });
  });
  if (count > shown.length) text(ctx, px, phase === "weighing" || phase === "listing" ? `${plural(count - weighed.length, "move")} still to weigh` : `and ${plural(count - shown.length, "worse move")}`, LIST_X, 116 + shown.length * ROW, DIM);
}

function drawProgress(ctx, { phase, weighed, count }) {
  if (phase !== "weighing") return;
  ctx.fillStyle = "#345353";
  ctx.fillRect(24, 56, BOARD_SIDE, 4);
  ctx.fillStyle = GOLD;
  ctx.fillRect(24, 56, BOARD_SIDE * weighed.length / count, 4);
}

const opponentTab = {
  name: "Opponent",
  size: ({ view }) => (view.men && view.page === BOARD_PAGE && view.solo ? OPPONENT : null),
  draw(ctx, { view }, px) {
    const mind = thought(view), { position: { board }, phase, weighed, waiting, chosen } = mind, [title, why] = headline(mind, view.state);
    background(ctx, ...OPPONENT);
    text(ctx, px, title, 24, 24, "#fff", "left", 15, true);
    text(ctx, px, why, 24, 46, DIM);
    drawProgress(ctx, mind);
    ctx.save();
    ctx.translate(24, 72);
    drawSquares(ctx, px);
    if (chosen) for (const i of [chosen.from, chosen.to]) ringSquare(ctx, i, GOLD, 3);
    for (const { from, to } of waiting) arrow(ctx, middle(from), middle(to), "#0a1c1f50", 2);
    drawMen(ctx, view.men, board);
    const best = weighed.toSorted((a, b) => b.score - a.score);
    for (const m of best.toReversed()) {
      const rank = best.indexOf(m);
      if (m !== chosen) arrow(ctx, middle(m.from), middle(m.to), rank < 4 ? "#79b8ffd0" : "#9fd0ff48", rank < 4 ? 3.5 : 2);
    }
    if (chosen) arrow(ctx, middle(chosen.from), middle(chosen.to), GOLD, 6);
    ctx.restore();
    drawList(ctx, px, mind);
    if (phase === "over") return;
    const notes = [
      ["takes", "what it captures or promotes to"], ["danger", "the most you could win back next"],
      ["place", "middle of the board, new pieces, castling"], ["luck", phase === "played" ? "0 to 23, so the edge-marked moves had a chance too" : "0 to 23, so games differ"],
    ];
    notes.forEach(([name, words], k) => {
      text(ctx, px, name, LIST_X, 506 + k * 19, PALE);
      text(ctx, px, words, LIST_X + 58, 506 + k * 19, DIM);
    });
  },
};

// ---- Threats

const THREATS = [960, 580], FULL_SET = [0, 8, 2, 2, 2, 1, 1];

function threatsOn(board, side) {
  return piecesOf(board, side).map((i) => ({ i, loss: lossOn(board, i), by: attackers(board, i, -side)[0], guard: attackers(board, i, side)[0] }))
    .filter(({ loss, i, by }) => loss > 0 || by && kindAt(board, i) === KING).sort((a, b) => b.loss - a.loss);
}

function controlTint(board, i) {
  const white = attackers(board, i, 1).length, black = attackers(board, i, -1).length, lead = Math.min(3, Math.abs(white - black));
  return lead ? `${white > black ? "#f6e6bd" : "#1a2fd0"}${["", "38", "68", "98"][lead]}` : null;
}

const SIDES = { 1: "White", [-1]: "Black" };

function drawDangers(ctx, px, board, side, x, y) {
  const list = threatsOn(board, side);
  text(ctx, px, `${SIDES[side]} could lose`, x, y, side > 0 ? GOLD : BLUE, "left", 14, true);
  if (!list.length) text(ctx, px, "Nothing. Every piece is safe or a fair swap.", x, y + 24, DIM);
  list.slice(0, 5).forEach(({ i, loss, by, guard }, k) => {
    const line = y + 24 + k * 21, king = kindAt(board, i) === KING;
    text(ctx, px, `${capital(NAMES[kindAt(board, i)])} ${square(i)}`, x, line);
    text(ctx, px, `to the ${NAMES[by.kind]} on ${square(by.at)}${king ? "" : guard ? ", then takes it back" : ", unguarded"}`, x + 90, line, DIM);
    text(ctx, px, king ? "check" : `-${loss}`, x + 428, line, BAD, "right");
  });
  if (list.length > 5) text(ctx, px, `and ${list.length - 5} more`, x, y + 24 + 5 * 21, DIM);
}

function drawTaken(ctx, px, men, board, x, y) {
  const worth = { 1: 0, [-1]: 0 };
  for (const n of board) if (Math.abs(n) !== KING) worth[Math.sign(n) || 1] += BOT_VALUE[Math.abs(n)];
  const lead = worth[1] - worth[-1];
  text(ctx, px, lead ? `${SIDES[Math.sign(lead)]} is ${Math.abs(lead)} up` : "Even: neither side is up", x, y, "#fff", "left", 14, true);
  text(ctx, px, "pawn 100, knight 300, bishop 320, rook 500, queen 900", x, y + 19, DIM, "left", 11);
  [1, -1].forEach((side, row) => {
    const gone = FULL_SET.flatMap((full, kind) => Array(Math.max(0, full - board.filter((n) => n === kind * side && n).length)).fill(kind * side));
    const top = y + 62 + row * 40;
    text(ctx, px, `${SIDES[side]} lost`, x, top - 8, DIM);
    gone.forEach((n, k) => drawSprite(ctx, men, n, x + 100 + k * Math.min(26, 310 / gone.length), top, 0.6));
  });
}

const threatsTab = {
  name: "Threats",
  size: ({ view }) => (view.men && view.page === BOARD_PAGE ? THREATS : null),
  draw(ctx, { view }, px) {
    const { game: { board }, men, selected, legal, pending } = view;
    background(ctx, ...THREATS);
    const chosen = selected >= 0 && pending < 0;
    text(ctx, px, chosen ? `Where is the ${NAMES[kindAt(board, selected)]} on ${square(selected)} safe?` : "Who holds which square, and who is in danger", 24, 24, "#fff", "left", 15, true);
    text(ctx, px, chosen ? "Green is safe or a fair swap. Red is what it could lose there." : "Warm squares are held by White, blue ones by Black. Arrows show what can be won.", 24, 46, DIM);
    ctx.save();
    ctx.translate(24, 72);
    drawSquares(ctx, px, chosen ? undefined : (i) => controlTint(board, i));
    if (chosen) {
      const { castle, ep } = view.game;
      drawMen(ctx, men, board);
      ringSquare(ctx, selected, GOLD, 4);
      for (const to of legal) {
        const { after, took } = played({ board, castle, ep }, selected, to, QUEEN), risk = lossOn(after, to) - BOT_VALUE[took], [x, y] = middle(to);
        ringSquare(ctx, to, risk > 0 ? BAD : GOOD, 4);
        const words = risk > 0 || took;
        dot(ctx, x, words ? y - 14 : y, 6, risk > 0 ? BAD : GOOD);
        if (words) text(ctx, px, risk > 0 ? `-${risk}` : `+${-risk}`, x, y + 18, risk > 0 ? BAD : GOOD, "center", 12, true);
      }
    } else {
      const all = [...threatsOn(board, 1), ...threatsOn(board, -1)];
      for (const { i } of all) ringSquare(ctx, i, BAD, 4);
      drawMen(ctx, men, board);
      for (const { i, by } of all) {
        const [ax, ay] = middle(by.at), [bx, by2] = middle(i), k = 16 / Math.hypot(bx - ax, by2 - ay);
        arrow(ctx, [ax + (bx - ax) * k, ay + (by2 - ay) * k], [bx - (bx - ax) * k, by2 - (by2 - ay) * k], BAD, 4);
      }
    }
    ctx.restore();
    drawDangers(ctx, px, board, 1, LIST_X, 88);
    drawDangers(ctx, px, board, -1, LIST_X, 262);
    drawTaken(ctx, px, men, board, LIST_X, 436);
  },
};

// ---- Picture

const PICTURE = [1080, 700], SLIDE = 0.62;
const cameraYaw = (pose) => (pose <= 16 ? (pose - 8) * 1.5 : 0), cameraPitch = (pose) => (pose === HIGH ? 73 : pose === LOW ? 38 : 55.5);

/** The pieces as RooklightView.drawScene places them, with the one in the air last. */
function scene(view, order) {
  const { step, spotlight, inFlight, game, centers, lastFrom, lastTo, rookFrom, rookTo, mover, selected } = view;
  const stillFlying = step < FLIGHT && (!spotlight || spotlight.frame < spotlight.impact), flying = step < FLIGHT && !spotlight;
  const board = stillFlying ? inFlight : game.board, at = (from, to) => [0, 64].map((k) => Math.trunc(centers[k + from] + (centers[k + to] - centers[k + from]) * EASE[step] / 100));
  const men = order.filter((i) => board[i]).map((i) => ({ n: board[i], row: rowOf(i), x: centers[i], y: centers[64 + i], lift: selected === i ? 5 : 0 }));
  const castling = flying && rookFrom >= 0;
  if (castling) { const [x, y] = at(rookFrom, rookTo); men.push({ n: game.board[rookTo], row: rowOf(rookTo), x, y, lift: 0 }); }
  if (flying) {
    const [x, y] = at(lastFrom, lastTo), jump = Math.abs(mover) === KNIGHT ? 28 : castling ? 18 : 6;
    men.push({ n: mover, row: rowOf(lastTo), x, y, lift: Math.trunc(jump * step * (FLIGHT - step) / 64) });
  }
  return men;
}

const column = (n) => (n > 0 ? n - 1 : 5 - n);

function drawFloor(ctx, floorMap, pose, men) {
  const band = pose === HIGH ? 0 : pose === LOW ? 2 : 1;
  for (const { n, x, y, lift } of men) {
    const u = column(n) * 64;
    if (lift <= 2) { ctx.drawImage(floorMap, u, band * 88, 64, 88, x - 30, y - 32, 64, 88); continue; }
    ctx.drawImage(floorMap, u, 352 + band * 64, 64, 64, x - 30, y - 16 + lift, 64, 64);
    ctx.drawImage(floorMap, u, 264, 64, 88, x - 30 + (lift >> 1), y - 32 - Math.trunc(lift / 3), 64, 88);
  }
}

function drawActors(ctx, sheet, pose, men) {
  for (const { n, row, x, y, lift } of men) ctx.drawImage(sheet, column(n) * 48, pose === LOW ? (row >> 2) * 80 : 0, 48, 80, x - 24, y - 60 - lift, 48, 80);
}

const EDGES = [0, 1, 10, 9];
function outline(ctx, { corners }, i, colour, width) {
  ctx.beginPath();
  for (const e of EDGES) { const k = (i + rowOf(i) + e) * 2; ctx.lineTo(corners[k], corners[k + 1]); }
  ctx.closePath();
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.stroke();
}

function drawMarks(ctx, view) {
  const { lastFrom, lastTo, selected, legal, centers, game: { board } } = view;
  if (lastTo >= 0) { outline(ctx, view, lastFrom, "#c29048", 3); outline(ctx, view, lastTo, "#e5b458", 3); }
  if (selected >= 0) outline(ctx, view, selected, "#ffed7a", 3);
  for (const i of legal) if (board[i]) outline(ctx, view, i, "#ff5938", 3); else { dot(ctx, centers[i], centers[64 + i], 8, "#143532"); dot(ctx, centers[i], centers[64 + i], 5, "#ffdf73"); }
}

function drawBase(ctx, { pose, base, dial }) {
  if (pose <= 16) ctx.drawImage(dial, 0, 0);
  ctx.drawImage(base, pose <= 16 ? 33 : 0, pose <= 16 ? 61 : 0);
}

/** One see-through sheet of the stack, leaning back, with `paint` in the watch's own pixels. */
function slide(ctx, px, x, y, words, paint, sheet = "#a8d8dc14") {
  ctx.save();
  ctx.translate(x, y);
  ctx.transform(SLIDE * 0.72, SLIDE * 0.3, 0, SLIDE, 0, 0);
  ctx.beginPath();
  ctx.arc(SCREEN / 2, SCREEN / 2, SCREEN / 2, 0, 2 * Math.PI);
  ctx.fillStyle = sheet;
  ctx.fill();
  ctx.strokeStyle = "#a8d8dc80";
  ctx.lineWidth = 2 * px;
  ctx.stroke();
  ctx.clip();
  paint();
  ctx.restore();
  text(ctx, px, words, x + SCREEN * SLIDE * 0.36, y + SCREEN * SLIDE * 1.3 + 16, PALE, "center");
}

/** The 19 places the board was photographed from, seen from high on its right. */
function drawCameras(ctx, px, x, y, pose, boards) {
  const turn = 52 * Math.PI / 180, tip = 24 * Math.PI / 180;
  const at = (a, b, c) => { const across = a * Math.cos(turn) + b * Math.sin(turn), deep = b * Math.cos(turn) - a * Math.sin(turn); return [x + across, y - c * Math.cos(tip) + deep * Math.sin(tip)]; };
  const spot = (i) => { const yaw = cameraYaw(i) * Math.PI / 180 * 2.6, pitch = cameraPitch(i) * Math.PI / 180; return at(190 * Math.cos(pitch) * Math.sin(yaw), 190 * Math.cos(pitch) * Math.cos(yaw), 190 * Math.sin(pitch)); };
  for (let i = 0; i < 64; i++) {
    const col = i % 8 - 4, row = rowOf(i) - 4;
    ctx.beginPath();
    for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) ctx.lineTo(...at((col + a) * 14, (row + b) * 14, 0));
    ctx.fillStyle = (row + col) % 2 ? DARK_SQUARE : LIGHT_SQUARE;
    ctx.fill();
  }
  const [cx, cy] = spot(pose);
  ctx.beginPath();
  for (const [a, b] of [[-56, 56], [56, 56], [56, -56], [-56, -56]]) { ctx.moveTo(cx, cy); ctx.lineTo(...at(a, b, 0)); }
  ctx.strokeStyle = "#ffcf7380";
  ctx.lineWidth = px;
  ctx.stroke();
  boards.forEach((board, i) => dot(ctx, ...spot(i), i === pose ? 7 : 4, i === pose ? GOLD : board ? BLUE : "#66868f"));
  text(ctx, px, "above", spot(HIGH)[0] - 9, spot(HIGH)[1] - 8, DIM, "right", 11);
  text(ctx, px, "low", spot(LOW)[0] + 10, spot(LOW)[1] + 5, DIM, "left", 11);
}

function trick({ bot, step, spotlight, zoom }) {
  if (spotlight) return `Close-up: the finished picture is kept and magnified ${spotlight.zoom.toFixed(2)} times.`;
  if (bot && step === FLIGHT) return "The watch keeps this whole picture while it thinks, and draws only the gold bar.";
  if (zoom > 1) return `Zoomed in: the watch keeps this picture and magnifies it ${zoom.toFixed(1)} times.`;
  if (step < FLIGHT) return "The moving piece is drawn last. Its shadow slides away as it rises.";
  return "Pieces are drawn from the far row to the near row, so near ones cover far ones.";
}

function drawBoardPicture(ctx, px, view, order) {
  const { pose, men: sheet, floorMap, boards } = view, men = scene(view, order), y = 78;
  text(ctx, px, "Nothing here is 3D: flat pictures, stacked", 24, 26, "#fff", "left", 15, true);
  text(ctx, px, trick(view), 24, 48, DIM);
  slide(ctx, px, 24, y, "1. Board", () => drawBase(ctx, view));
  slide(ctx, px, 234, y, "2. Marks", () => drawMarks(ctx, view));
  slide(ctx, px, 444, y, "3. Shadows, reflections", () => drawFloor(ctx, floorMap, pose, men), "#8fa6a4c0");
  slide(ctx, px, 654, y, `4. ${plural(men.length, "piece")}`, () => drawActors(ctx, sheet, pose, men));
  slide(ctx, px, 864, y, "= the watch", () => { drawBase(ctx, view); drawMarks(ctx, view); drawFloor(ctx, floorMap, pose, men); drawActors(ctx, sheet, pose, men); });

  text(ctx, px, "The 12 pictures of a piece from this side", 24, 510, PALE);
  ctx.drawImage(sheet, 0, 0, 576, 80, 24, 518, 576, 80);
  text(ctx, px, "and what each leaves on the shiny floor", 24, 616, PALE);
  ctx.fillStyle = LIGHT_SQUARE;
  ctx.fillRect(24, 624, 576, 60);
  ctx.drawImage(floorMap, 0, 88 * (pose === HIGH ? 0 : pose === LOW ? 2 : 1) + 6, 768, 80, 24, 624, 576, 60);

  text(ctx, px, "Photographed from 19 places", 650, 510, PALE);
  [["now", GOLD], ["in memory", BLUE], ["not loaded", "#66868f"]].forEach(([words, colour], k) => {
    dot(ctx, 657, 532 + k * 20, 5, colour);
    text(ctx, px, words, 670, 536 + k * 20, DIM);
  });
  drawCameras(ctx, px, 900, 645, pose, boards);
}

// The checkmate shot, as Finale.scene and Finale.topple draw it

const BAND_TURN = 24, KING_AT = [159, 267];

function shot({ finale, game: { board } }, frame) {
  const { king, fromYaw, fromPitch, startX, startY, order, xs, ys } = finale, t = Math.min(1, frame / SWEEP_END), s = t * t * (3 - 2 * t);
  const yaw = (fromYaw + ((rowOf(king) < 4 ? -79 : 79) - fromYaw) * s) * Math.PI / 180, pitch = (fromPitch + (33 - fromPitch) * s) * Math.PI / 180, size = 37 + 85 * s;
  const kx = Math.trunc(startX + (KING_AT[0] - startX) * s), ky = Math.trunc(startY + (KING_AT[1] - startY) * s);
  const a = Math.cos(yaw) * size, b = -Math.sin(yaw) * size, c = -b * Math.sin(pitch), d = a * Math.sin(pitch), file = king % 8, rank = rowOf(king);
  return {
    size, kx, ky, band: Math.trunc(s * BAND_TURN + 0.5), floor: [a, c, b, d, kx - a * (file + 1) - b * (rank + 1), ky - c * (file + 1) - d * (rank + 1)],
    men: order.map((i) => ({ n: board[i], x: xs[i], y: ys[i] })), turned: Math.round(Math.abs(yaw * 180 / Math.PI - fromYaw)), pitch: Math.round(pitch * 180 / Math.PI),
  };
}

function drawMarble(ctx, { tiles }, { floor }) {
  const unit = tiles.width / 9;
  ctx.save();
  ctx.transform(...floor.slice(0, 4).map((n) => n / unit), floor[4], floor[5]);
  ctx.drawImage(tiles, 0, 0);
  ctx.restore();
}

function drawCast(ctx, { pieces }, { men, size, band }) {
  const scale = size * 0.0375;
  for (const { n, x, y } of men) ctx.drawImage(pieces, column(n) * 32, band * 48, 32, 48, x - 16 * scale, y - 36 * scale, 32 * scale, 48 * scale);
}

function drawPortrait(ctx, { portrait, fall }, { kx, ky, size, band }, frame, rects) {
  if (frame < SWEEP_END) {
    const scale = size / 60;
    ctx.drawImage(portrait, band % 5 * 72, Math.floor(band / 5) * 112, 72, 112, kx - 36 * scale, ky - 84 * scale, 72 * scale, 112 * scale);
    return;
  }
  const [u, v, wide, high, dx, dy] = rects[Math.min(frame - SWEEP_END, LAST_FALL)], sx = 304 / 171, sy = 216 / 122;
  ctx.drawImage(fall, u, v, wide, high, KING_AT[0] - 72 + dx * sx, KING_AT[1] - 166 + dy * sy, wide * sx, high * sy);
}

function drawTimeline(ctx, px, frame) {
  const wide = 1032, at = (f) => 24 + f / CURTAIN * wide;
  for (const [from, to, words, colour] of [[0, SWEEP_END, "the camera circles in", "#2c5d63"], [SWEEP_END, IMPACT, "the king falls", "#7a4a2f"], [IMPACT, CURTAIN, "winner", "#8a6a24"]]) {
    ctx.fillStyle = colour;
    ctx.fillRect(at(from), 60, at(to) - at(from) - 2, 20);
    text(ctx, px, words, (at(from) + at(to)) / 2, 75, PALE, "center");
  }
  ctx.fillStyle = "#fff";
  ctx.fillRect(at(frame) - 2, 54, 4, 32);
}

function drawFinale(ctx, px, view, rects) {
  const { finale } = view, frame = Math.max(0, finale.frame - 1), now = shot(view, frame), circling = frame < SWEEP_END, y = 96;
  text(ctx, px, "Checkmate: one flat board, turned and squashed into a floor", 24, 26, "#fff", "left", 15, true);
  text(ctx, px, circling ? `turned ${now.turned}°, looking down ${now.pitch}°` : `picture ${Math.min(frame - SWEEP_END, LAST_FALL) + 1} of ${LAST_FALL + 1} of the fall`, 1056, 26, GOLD, "right");
  drawTimeline(ctx, px, frame);
  const backdrop = finale.backdrop, king = () => drawPortrait(ctx, finale, now, frame, rects);
  const behind = () => { if (backdrop) ctx.drawImage(backdrop, 0, 0); else { drawMarble(ctx, finale, now); drawCast(ctx, finale, now); } };
  slide(ctx, px, 24, y, "One flat board", () => ctx.drawImage(finale.tiles, 17, 17));
  slide(ctx, px, 234, y, "1. Turned and squashed", () => drawMarble(ctx, finale, now));
  slide(ctx, px, 444, y, backdrop ? "2. Kept as one picture" : `2. ${plural(now.men.length, "piece")}`, () => (backdrop ? ctx.drawImage(backdrop, 0, 0) : drawCast(ctx, finale, now)));
  slide(ctx, px, 654, y, "3. The king", king);
  slide(ctx, px, 864, y, "= the watch", () => { behind(); king(); });
  const [u, v, wide, high] = rects[Math.min(Math.max(0, frame - SWEEP_END), LAST_FALL)];
  text(ctx, px, "The king's fall is 49 finished pictures", 24, 516, PALE);
  ctx.drawImage(finale.fall, 24, 526, 236, 161);
  if (!circling) { ctx.strokeStyle = GOLD; ctx.lineWidth = 2 * px; ctx.strokeRect(24 + u * 236 / 852, 526 + v * 161 / 580, wide * 236 / 852, high * 161 / 580); }
  if (circling) {
    text(ctx, px, "The other pieces, from the camera's side now", 330, 516, PALE);
    ctx.drawImage(finale.pieces, 0, now.band * 48, 384, 48, 330, 530, 726, 91);
    text(ctx, px, `View ${now.band + 1} of ${BAND_TURN + 1}. Each piece grows as the camera nears.`, 330, 645, DIM);
    return;
  }
  text(ctx, px, "Nothing else is drawn again while it falls", 330, 516, PALE);
  const at = Math.min(frame - SWEEP_END, LAST_FALL);
  for (let k = -2; k <= 2; k++) {
    if (!rects[at + k]) continue;
    const [u, v, wide, high, dx, dy] = rects[at + k];
    ctx.globalAlpha = k ? 0.45 : 1;
    ctx.drawImage(finale.fall, u, v, wide, high, 330 + (k + 2) * 142 + dx * 0.9, 540 + dy * 0.9, wide * 0.9, high * 0.9);
  }
  ctx.globalAlpha = 1;
  text(ctx, px, "now", 330 + 2 * 142 + 64, 672, GOLD, "center");
}

const pictureTab = {
  name: "Picture",
  size: ({ view }) => (view.men && view.page === BOARD_PAGE ? PICTURE : null),
  draw(ctx, { view, module }, px) {
    background(ctx, ...PICTURE);
    const globals = module("globals");
    if (view.finale) drawFinale(ctx, px, view, globals.FALL_RECTS);
    else drawBoardPicture(ctx, px, view, globals.DRAW_ORDER[view.pose]);
  },
};

export default [opponentTab, threatsTab, pictureTab];

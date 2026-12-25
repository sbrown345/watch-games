const [EMPTY, X, O, DRAW] = [0, 1, 2, 3];
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const [MSG_BOARD, MSG_MOVE] = [84, 77];
const MARK = ["", "X", "O"], COLOUR = ["#46506a", "#55aaff", "#ffaa00", "#7ee08a"];
const WIDTH = 920, HEIGHT = 760, QUIET = "#8b97b5";
const BYTE = 74;

function write(ctx, text, x, y, colour = "#fff", size = 18, align = "center") {
  ctx.fillStyle = colour;
  ctx.font = `${size}px sans-serif`;
  ctx.textAlign = align;
  ctx.fillText(text, x, y);
}

function mark(ctx, who, x, y, r) {
  ctx.strokeStyle = COLOUR[who];
  ctx.beginPath();
  if (who === O) ctx.arc(x, y, r, 0, 2 * Math.PI);
  if (who === X) for (const s of [1, -1]) {
    ctx.moveTo(x - r, y - s * r);
    ctx.lineTo(x + r, y + s * r);
  }
  ctx.stroke();
}

function arrow(ctx, from, to, y, on) {
  const point = Math.sign(to - from) * 12;
  ctx.strokeStyle = ctx.fillStyle = on ? "#fff" : COLOUR[EMPTY];
  ctx.lineWidth = 3;
  ctx.setLineDash(on ? [] : [6, 6]);
  ctx.beginPath();
  ctx.moveTo(from, y);
  ctx.lineTo(to - point, y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(to, y);
  ctx.lineTo(to - point, y - 7);
  ctx.lineTo(to - point, y + 7);
  ctx.fill();
}

function watch(ctx, who, x, me, playing) {
  ctx.lineWidth = playing ? 6 : 2;
  ctx.strokeStyle = playing ? COLOUR[who] : COLOUR[EMPTY];
  ctx.beginPath();
  ctx.arc(x, 105, 56, 0, 2 * Math.PI);
  ctx.stroke();
  ctx.lineWidth = 8;
  mark(ctx, who, x, 105, 22);
  write(ctx, who === X ? "Host" : "Guest", x, 28);
  write(ctx, who === me ? "this watch" : "the other one", x, 188, who === me ? "#fff" : QUIET, 16);
}

function packet(ctx, x, y, bytes) {
  bytes.forEach(({ value, says, cells, colour = "#fff" }, i) => {
    const left = x + i * BYTE;
    ctx.strokeStyle = "#5a6a8c";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(left, y, BYTE - 6, 44);
    write(ctx, value, left + BYTE / 2 - 3, y + (cells ? 20 : 29), colour);
    cells?.forEach((who, k) => {
      ctx.fillStyle = COLOUR[who];
      ctx.fillRect(left + BYTE / 2 - 3 - cells.length * 7 + k * 14, y + 28, 12, 10);
    });
    write(ctx, says, left + BYTE / 2 - 3, y + 62, QUIET, 14);
  });
}

// The board goes out two bits to a cell, the first cell in the lowest bits.
const packed = (cells) => ({ value: cells.reduce((sum, who, i) => sum | (who << (2 * i)), 0), cells });

function radio(ctx, { me, board, turn, winner, round, linked, pending, note }) {
  const playing = linked && winner === EMPTY ? turn : EMPTY, told = me === X || linked;
  watch(ctx, X, 80, me, playing === X);
  watch(ctx, O, WIDTH - 80, me, playing === O);
  write(ctx, told ? "The whole board, 4 times a second" : note, WIDTH / 2, 22, "#fff", 16);
  arrow(ctx, 160, WIDTH - 160, 38, told);
  if (told) packet(ctx, 167, 52, [
    { value: MSG_BOARD, says: "board" }, { value: round, says: "round" },
    { ...packed(board.slice(0, 4)), says: "cells 0-3" }, { ...packed(board.slice(4, 8)), says: "cells 4-7" }, { ...packed(board.slice(8)), says: "cell 8" },
    { value: turn, says: "turn", colour: COLOUR[turn] }, { value: winner, says: "winner", colour: winner === EMPTY ? "#fff" : COLOUR[winner] }, { value: 0, says: "spare" },
  ]);
  const asking = me === O && pending >= 0;
  arrow(ctx, WIDTH - 160, 160, 146, asking);
  if (asking) {
    packet(ctx, 350, 160, [{ value: MSG_MOVE, says: "move" }, { value: round, says: "round" }, { value: pending, says: "cell", colour: COLOUR[O] }]);
    write(ctx, "sent again until it lands", 172, 188, QUIET, 15, "left");
  } else write(ctx, !linked ? note : playing === O ? "O's move will come back this way" : "Nothing to ask for", WIDTH / 2, 176, QUIET, 16);
}

const has = (board, line, who) => line.filter((i) => board[i] === who).length;

function lineState(board, line) {
  const x = has(board, line, X), o = has(board, line, O);
  if (x && o) return { says: "blocked", colour: COLOUR[EMPTY] };
  const who = x ? X : o ? O : EMPTY, count = x + o;
  if (count === 3) return { says: `${MARK[who]} wins`, colour: COLOUR[who], who, count };
  return { says: count ? `${MARK[who]} has ${count}` : "open", colour: count ? COLOUR[who] : QUIET, who, count };
}

function drawBoard(ctx, x, y, cell, { me, board, winner, cursor, pending, linked, turn }) {
  board.forEach((who, i) => {
    const left = x + (i % 3) * cell, top = y + Math.floor(i / 3) * cell, cx = left + cell / 2, cy = top + cell / 2;
    const threat = who === EMPTY && winner === EMPTY && [X, O].find((w) => LINES.some((l) => l.includes(i) && has(board, l, w) === 2));
    ctx.fillStyle = "#141d33";
    ctx.fillRect(left + 3, top + 3, cell - 6, cell - 6);
    write(ctx, i, left + 16, top + 24, QUIET, 15);
    ctx.lineWidth = 12;
    mark(ctx, who, cx, cy, cell / 4);
    if (i === pending) {
      ctx.setLineDash([10, 8]);
      ctx.lineWidth = 5;
      mark(ctx, O, cx, cy, cell / 4);
      ctx.setLineDash([]);
    } else if (threat) write(ctx, `${MARK[threat]} wins here`, cx, cy + 6, COLOUR[threat], 16);
    if (i === cursor && linked && winner === EMPTY && turn === me && pending < 0) {
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 2;
      ctx.strokeRect(left + 5, top + 5, cell - 10, cell - 10);
    }
  });
  for (const line of LINES) {
    const { who, count } = lineState(board, line);
    if (count !== 3) continue;
    const [a, b] = [line[0], line[2]].map((i) => [x + (i % 3 + 0.5) * cell, y + (Math.floor(i / 3) + 0.5) * cell]);
    ctx.strokeStyle = COLOUR[who];
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(...a);
    ctx.lineTo(...b);
    ctx.stroke();
  }
}

function drawLines(ctx, x, y, board) {
  LINES.forEach((line, n) => {
    const { says, colour } = lineState(board, line), left = x + (n % 4) * 112, top = y + Math.floor(n / 4) * 140;
    for (let i = 0; i < 9; i++) {
      ctx.fillStyle = line.includes(i) ? colour : "#1b2540";
      ctx.fillRect(left + (i % 3) * 25, top + Math.floor(i / 3) * 25, 22, 22);
    }
    write(ctx, says, left + 36, top + 96, colour === COLOUR[EMPTY] ? QUIET : colour, 16);
  });
}

function verdict({ winner, turn, round, linked, me }) {
  if (winner === DRAW) return ["A draw: the board is full", COLOUR[DRAW]];
  if (winner !== EMPTY) return [`${MARK[winner]} has a line and wins`, COLOUR[winner]];
  if (!linked) return [me === X ? "Waiting for O to join" : "Looking for X", QUIET];
  return [`${MARK[turn]} to play, round ${round + 1}`, COLOUR[turn]];
}

export default [{
  name: "Game",
  size: ({ view }) => (view.mMe === EMPTY ? null : [WIDTH, HEIGHT]),
  draw(ctx, { view }) {
    const game = {
      me: view.mMe, board: view.mBoard, turn: view.mTurn, winner: view.mWinner, round: view.mRound,
      cursor: view.mCursor, pending: view.mPending, linked: view.mLinked, note: view.mNote,
    };
    radio(ctx, game);
    drawBoard(ctx, 20, 290, 145, game);
    const [says, colour] = verdict(game);
    write(ctx, says, 490, 330, colour, 26, "left");
    write(ctx, "The 8 lines, checked after every move", 490, 382, "#fff", 18, "left");
    drawLines(ctx, 490, 410, game.board);
  },
}];

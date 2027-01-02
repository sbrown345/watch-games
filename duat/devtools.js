const WALLS = { 1: "#8d7347", 2: "#a5844c", 3: "#b8955a", 4: "#2f8a7b", 5: "#7d3b32", 6: "#d8b24a", 7: "#4a4f8a", 12: "#8a2f2f" };
const FIRST_DOOR = 32, FIRST_SECRET = 64, MOVING = 99;
const KEYS = ["#c98a4b", "#ffd24a", "#5ab0ff"];
const [ITEM, ENEMY, SHOT] = [1, 2, 3];
const DEAD = 5;
const ENEMIES = ["#ff9d3c", "#ff5b4f", "#e04bff"];

function dot(ctx, x, y, r, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.fill();
}

function drawCell(ctx, code, x, y, world) {
  if (WALLS[code]) {
    ctx.fillStyle = WALLS[code];
    ctx.fillRect(x, y, 1, 1);
  } else if (code >= FIRST_SECRET && code < MOVING) {
    ctx.fillStyle = "#c04fd0";
    ctx.fillRect(x, y, 1, 1);
  } else if (code >= FIRST_DOOR && code < FIRST_SECRET) {
    const door = code - FIRST_DOOR, shut = 1 - world.mDOpen[door], upright = world.mDVert[door];
    ctx.fillStyle = KEYS[world.mDKey[door]];
    if (upright) ctx.fillRect(x + 0.35, y, 0.3, shut);
    else ctx.fillRect(x, y + 0.35, shut, 0.3);
  }
}

function drawThing(ctx, { cls, kind, live, st, hp, x, y }) {
  if (cls === ENEMY) {
    const dead = st >= DEAD;
    dot(ctx, x, y, dead ? 0.15 : 0.34, dead ? "#6b4a45" : ENEMIES[kind]);
    if (dead) return;
    ctx.fillStyle = "#fff";
    ctx.font = "0.5px sans-serif";
    ctx.fillText(String(hp), x + 0.4, y - 0.3);
  } else if (live && cls === ITEM) dot(ctx, x, y, 0.18, "#7ee08a");
  else if (live && cls === SHOT) dot(ctx, x, y, 0.14, "#fff27a");
}

function drawPlayer(ctx, { mPx, mPy, mDx, mDy, mPlx, mPly }) {
  const see = 5;
  ctx.fillStyle = "#ffffff2e";
  ctx.beginPath();
  ctx.moveTo(mPx, mPy);
  ctx.lineTo(mPx + (mDx - mPlx) * see, mPy + (mDy - mPly) * see);
  ctx.lineTo(mPx + (mDx + mPlx) * see, mPy + (mDy + mPly) * see);
  ctx.fill();
  dot(ctx, mPx, mPy, 0.36, "#fff");
  dot(ctx, mPx, mPy, 0.24, "#2f7bff");
}

export default [{
  name: "Map",
  size: ({ view }) => (view.mWorld.mGrid ? [32, 32] : null),
  draw(ctx, { view }) {
    const { mWorld: world } = view, grid = world.mGrid;
    ctx.fillStyle = "#241d14";
    ctx.fillRect(0, 0, 32, 32);
    grid.forEach((code, i) => drawCell(ctx, code, i % 32, Math.floor(i / 32), world));
    for (const thing of world.mThings) drawThing(ctx, thing);
    drawPlayer(ctx, world);
  },
}];

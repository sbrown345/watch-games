const SPACING = 1.2, ROW_SPACING = SPACING * 0.8660254, WEST_COLUMN = -10, SOUTH_ROW = -21;
const AROUND = 1008, TALL = 264, ABOVE = 108, FOCAL = 160.4282, PIXEL = 2, HORIZON = 94;
const TILE_SIDE = 12, AROUND_TILES = AROUND / TILE_SIDE, RING_TILES = AROUND_TILES / 2, ROWS = 21;
const WARP_WIDE = 36, WARPS = [0, 124, 168, TALL], CORNERS_ACROSS = AROUND / WARP_WIDE, CELLS_ACROSS = 9, CELL_TILES = 3;
const NEAR_UNITS = 250, MOST_AHEAD = 0.7, FARTHEST = 60;
const NOWHERE = -1, BOOK_NEAR = 1;
const LEFT = -13.2, TOP = 11.6, WIDE = 43, HIGH = 34.6;
const HERE = "#9be84a", NEXT = "#5ab0ff", MESH = "#ff4060", PIP = "#ff5fa8", FAINT = "#c9d4e8";

function text(ctx, px, words, x, y, colour = FAINT, align = "left") {
  ctx.fillStyle = colour;
  ctx.font = `${12 * px}px sans-serif`;
  ctx.textAlign = align;
  ctx.fillText(words, x, y);
}

function path(ctx, points) {
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
}

function stroke(ctx, colour, width) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.stroke();
}

function dot(ctx, x, y, r, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(x, -y, r, 0, 2 * Math.PI);
  ctx.fill();
}

const around = (tile, many = AROUND_TILES) => ((tile % many) + many) % many;

// The distance of what the spot sees just below the horizon, all the way round.
function drawSurroundings(ctx, px, ring) {
  const near = ring.book[BOOK_NEAR];
  path(ctx, Array.from({ length: CORNERS_ACROSS }, (_, i) => {
    const way = i * WARP_WIDE / FOCAL, far = Math.min(FARTHEST, NEAR_UNITS / near[CORNERS_ACROSS + i]);
    return [ring.x + Math.sin(way) * far, -ring.y - Math.cos(way) * far];
  }));
  ctx.closePath();
  ctx.fillStyle = "#9be84a18";
  ctx.fill();
  stroke(ctx, "#9be84a80", px);
}

function drawSpots(ctx, px, lattice) {
  lattice.forEach((row, r) => row.forEach((spot, c) => {
    const j = r + SOUTH_ROW;
    if (spot !== NOWHERE) dot(ctx, (c + WEST_COLUMN + (j & 1) / 2) * SPACING, j * ROW_SPACING, 3 * px, "#6d7fa3");
  }));
}

function drawCamera(ctx, px, { x, y, heading, mPipAt }, wide) {
  const half = wide / 2 / PIXEL / FOCAL, long = 60, end = (way) => [x + Math.sin(way) * long, -y - Math.cos(way) * long];
  path(ctx, [end(heading - half), [x, -y], end(heading + half)]);
  ctx.fillStyle = "#ffffff1c";
  ctx.fill();
  stroke(ctx, "#ffffffa0", 1.5 * px);
  dot(ctx, x, y, 4 * px, "#fff");
  dot(ctx, x + Math.sin(heading) * mPipAt, y + Math.cos(heading) * mPipAt, 5 * px, PIP);
}

function drawRing(ctx, px, { spot, x, y }, colour) {
  if (spot === NOWHERE) return;
  dot(ctx, x, y, 6 * px, colour);
}

function drawPlanKey(ctx, px, stroll, here, next) {
  const x = LEFT + 36.2, row = 20 * px;
  let y = -TOP + 1.2;
  const line = (colour, words) => {
    if (colour) dot(ctx, x + 4 * px, -y + 4 * px, 4 * px, colour);
    text(ctx, px, words, x + (colour ? 14 * px : 0), y);
    y += row;
  };
  line("#6d7fa3", "spots with a picture");
  line(HERE, `spot ${here.spot}, on screen`);
  line(NEXT, next.spot === NOWHERE ? "next spot: none" : `spot ${next.spot}, next`);
  line("#fff", "camera and its view");
  line(PIP, stroll.touring ? "Pip, on the tour" : "Pip");
  line("#ffe45c", "stars");
  line("#ffb366", "lanterns");
  y += row / 2;
  text(ctx, px, "Green outline:", x, y);
  text(ctx, px, "how far this spot", x, y + row * 0.8);
  text(ctx, px, "sees each way", x, y + row * 1.6);
}

function drawTiles(ctx, picture, base, from, to, tall = TALL) {
  for (let tile = from; tile < to; tile++) {
    ctx.drawImage(picture, around(tile - base, RING_TILES) * TILE_SIDE, 0, TILE_SIDE, tall, around(tile) * TILE_SIDE, 0, TILE_SIDE, tall);
  }
}

function drawHere(ctx, px, stage, ring) {
  ctx.globalAlpha = 0.4;
  ctx.drawImage(ring.colour, 0, 0, AROUND, TALL);
  ctx.globalAlpha = 1;
  drawTiles(ctx, stage.mPaint, ring.mBase, ring.from, ring.to);
  for (let i = 0; i < CELLS_ACROSS; i++) {
    const x = around(stage.mFirst + i, CORNERS_ACROSS) * WARP_WIDE;
    for (let band = 0; band < 3; band++) {
      ctx.beginPath();
      ctx.rect(x, WARPS[band], WARP_WIDE, WARPS[band + 1] - WARPS[band]);
      stroke(ctx, MESH, 1.5 * px);
    }
  }
}

function drawNext(ctx, px, ring, scale) {
  ctx.save();
  ctx.scale(scale, scale);
  ctx.fillStyle = "#1a2340";
  ctx.fillRect(0, 0, AROUND, TALL);
  if (ring.spot !== NOWHERE && ring.book) {
    ctx.drawImage(ring.colour, 0, 0, AROUND, TALL);
    drawTiles(ctx, ring.ink, ring.mBase, ring.from, ring.to);
    if (ring.mRow < ROWS) drawTiles(ctx, ring.ink, ring.mBase, ring.newFrom, ring.newTo, ring.mRow * TILE_SIDE);
  }
  ctx.restore();
}

// The corners of the mesh as Stage.show puts them on the screen, a column at a time.
function bend(near, first, heading, east, north, wide, tall) {
  const horizon = tall / 2 + PIXEL * (HORIZON - 120);
  return Array.from({ length: CELLS_ACROSS + 1 }, (_, i) => {
    const column = around(first + i, CORNERS_ACROSS), way = column * WARP_WIDE / FOCAL, s = Math.sin(way), c = Math.cos(way);
    const ahead = (east * s + north * c) / NEAR_UNITS, aside = (east * c - north * s) * PIXEL * FOCAL / NEAR_UNITS;
    const straight = wide / 2 + PIXEL * ((first + i) * WARP_WIDE - heading * FOCAL);
    return WARPS.map((row, band) => {
      const n = near[column + band * CORNERS_ACROSS], grow = 1 / (1 - Math.min(MOST_AHEAD, ahead * n));
      let x = straight - aside * n * grow, y = horizon + PIXEL * (row - ABOVE) * grow;
      if (band === 0) y = Math.min(0, y);
      if (band === WARPS.length - 1) y = Math.max(tall, y);
      if (i === 0) x = Math.min(0, x);
      if (i === CELLS_ACROSS) x = Math.max(wide, x);
      return { x, y, straight, level: horizon + PIXEL * (row - ABOVE) };
    });
  });
}

// A cell stops short of its fourth corner by this gap, so Stage.cell stretches it.
const stretch = (size, gap) => (gap > 1 ? Math.max(size / 2, size - gap / PIXEL) : size);

function drawBent(ctx, px, stage, ring, corners, wide) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(wide / 2, wide / 2, wide / 2, 0, 2 * Math.PI);
  ctx.clip();
  const picture = stage.mPaint;
  for (let i = 0; i < CELLS_ACROSS; i++) for (let band = 0; band < 3; band++) {
    const a = corners[i][band], b = corners[i + 1][band], c = corners[i][band + 1], high = WARPS[band + 1] - WARPS[band];
    const over = stretch(WARP_WIDE, corners[i + 1][band + 1].x - b.x - c.x + a.x), down = stretch(high, corners[i + 1][band + 1].y - b.y - c.y + a.y);
    ctx.save();
    ctx.transform((b.x - a.x) / over, (b.y - a.y) / over, (c.x - a.x) / down, (c.y - a.y) / down, a.x, a.y);
    ctx.drawImage(picture, around((stage.mFirst + i) * CELL_TILES - ring.mBase, RING_TILES) * TILE_SIDE, WARPS[band], WARP_WIDE, high, 0, 0, WARP_WIDE, high);
    ctx.restore();
  }
  const grid = (colour, width, spot) => {
    for (const column of corners) { path(ctx, column.map(spot)); stroke(ctx, colour, width); }
    WARPS.forEach((_, band) => { path(ctx, corners.map((column) => spot(column[band]))); stroke(ctx, colour, width); });
  };
  grid("#ffffff90", px, ({ straight, level }) => [straight, level]);
  grid(MESH, 2 * px, ({ x, y }) => [x, y]);
  ctx.restore();
}

export default [{
  name: "Spots",
  size: ({ view }) => (view.stroll ? [WIDE, HIGH] : null),
  draw(ctx, { view, module }, px) {
    const { stroll } = view, { stage, jar: { taken } } = stroll, { here, next } = stage, { LATTICE, STARS, LANTERNS } = module("globals");
    ctx.translate(-LEFT, TOP);
    ctx.save();
    ctx.beginPath();
    ctx.rect(LEFT, -TOP, 36, HIGH);
    ctx.clip();
    ctx.fillStyle = "#11182a";
    ctx.fillRect(LEFT, -TOP, 36, HIGH);
    drawSurroundings(ctx, px, here);
    drawSpots(ctx, px, LATTICE);
    for (const [x, y] of LANTERNS) dot(ctx, x, y, 4 * px, "#ffb366");
    STARS.forEach(([x, y], i) => { if (!taken[i]) dot(ctx, x, y, 4 * px, "#ffe45c"); });
    drawRing(ctx, px, here, HERE);
    drawRing(ctx, px, next, NEXT);
    drawCamera(ctx, px, stroll, stage.mWidth);
    ctx.restore();
    drawPlanKey(ctx, px, stroll, here, next);
  },
}, {
  name: "Bent panorama",
  size: ({ view }) => (view.stroll ? [AROUND, TALL + 50 + view.stroll.stage.mHeight] : null),
  draw(ctx, { view }, px) {
    const { stroll } = view, { stage, x, y, heading } = stroll, { here, next, mFirst, mWidth: wide, mHeight: tall } = stage;
    const line = 16 * px, east = x - here.x, north = y - here.y, low = 2 * line + TALL + 12 * px;
    text(ctx, px, `Spot ${here.spot}, all the way round. The bright part is painted, and the camera sees what is under the red mesh`, 0, 12 * px);
    ctx.save();
    ctx.translate(0, line);
    drawHere(ctx, px, stage, here);
    ctx.restore();
    ctx.save();
    ctx.translate(0, low);
    drawBent(ctx, px, stage, here, bend(here.book[BOOK_NEAR], mFirst, heading, east, north, wide, tall), wide);
    ctx.restore();
    const right = wide + 38, scale = (AROUND - right) / AROUND, building = next.spot !== NOWHERE && next.mRow < ROWS;
    text(ctx, px, `The camera is ${Math.hypot(east, north).toFixed(2)} m from the spot,`, right, low + 2 * line);
    text(ctx, px, "so the mesh is bent from white to red.", right, low + 3 * line);
    text(ctx, px, next.spot === NOWHERE ? "No next spot yet" : `Next is spot ${next.spot}, ${building ? `row ${next.mRow} of ${ROWS}` : next.to > next.from ? "built" : "waiting"}`, right, low + 6 * line, NEXT);
    ctx.translate(right, low + 6.6 * line);
    drawNext(ctx, px, next, scale);
    if (next.spot === NOWHERE) return;
    text(ctx, px, "Its colours are still numbers: the light of the hour", 0, TALL * scale + 1.2 * line);
    text(ctx, px, "gives them their real ones when it goes on screen.", 0, TALL * scale + 2.2 * line);
  },
}];

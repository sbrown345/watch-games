const WORLD = 4096, MAP = 640, ACROSS = 16, FAR = WORLD / ACROSS, NEAR = 128, NEAR_ACROSS = WORLD / NEAR, SPREAD = 0.73;
const PANEL = MAP + 14, SIDE = 352, FOOT = MAP + 30, SECTION = 190, GRID = 32, GRID_ROW = 129, HEIGHT_STEP = 3, AHEAD = 3000;
const INK = "#dbe4f2", FAINT = "#8494ad", LINE = "#2b3850", PLANE = "#ff5a4a", GOLD = "#ffc04a";
const COLOUR = { far: "#9f8cff", mountains: "#ff9a5a", floor: "#58d0c0", cells: "#8fe05a" };
// Milliseconds on average over the first half of the course, from mj prof on the release build: for each piece of a kind, then for the rest of a frame.
const COST = { slices: 0.9, squares: 0.45, mountains: 0.55, strips: 0.5, cells: 0.85 };
const REST = { "plans, photographs": 7, "trees, viaduct, gates": 6, "plane and its flight": 5, "numbers, sound": 4, "watch paints": 14 };
const trail = [];

const text = (ctx, px, words, x, y, colour = INK, size = 12, align = "left") => {
  ctx.fillStyle = colour;
  ctx.font = `${size * px}px sans-serif`;
  ctx.textAlign = align;
  ctx.fillText(words, x, y);
};

const outline = (ctx, points, colour, width, fill) => {
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  ctx.closePath();
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.stroke();
};

const spot = (x, y) => [(x / WORLD) * MAP, MAP - (y / WORLD) * MAP];
const square = (k, side, across) => {
  const x = (k % across) * side, y = Math.floor(k / across) * side;
  return [spot(x, y), spot(x + side, y), spot(x + side, y + side), spot(x, y + side)];
};
const slant = (shape) => Math.hypot(((shape >> 10) & 2047) - 1024, ((shape >> 21) & 2047) - 1024);

function height(land, x, y) {
  const i = Math.floor(x / GRID), j = Math.floor(y / GRID);
  if (i < 0 || j < 0 || i > 127 || j > 127) return 0;
  const p = land.heights[j * GRID_ROW + i], u = x / GRID - i, v = y / GRID - j, at = (n) => (p >>> (8 * n)) & 255;
  return ((at(0) * (1 - u) + at(1) * u) * (1 - v) + (at(2) * (1 - u) + at(3) * u) * v) * HEIGHT_STEP;
}

function drawMap(ctx, px, view) {
  const { land, scene, flight, course } = view, side = MAP / ACROSS;
  land.squares.forEach((picture, k) => {
    if (picture) ctx.drawImage(picture, 1, 1, 62, 62, (k % ACROSS) * side, MAP - side - Math.floor(k / ACROSS) * side, side + 0.5, side + 0.5);
  });
  ctx.fillStyle = "rgba(8, 12, 22, 0.35)";
  ctx.fillRect(0, 0, MAP, MAP);

  // Tiles of the photograph in memory: sharp ones, and those still waiting for their own.
  land.photos.forEach((photo, n) => {
    const across = n === 0 ? 16 : 8, size = MAP / across;
    for (const held of photo.held) {
      if (held < 0) continue;
      const id = held % 1000, sharp = held < 1000;
      ctx.setLineDash(sharp ? [] : [3 * px, 3 * px]);
      ctx.strokeStyle = n === 0 ? "rgba(255, 255, 255, 0.55)" : "rgba(140, 190, 255, 0.35)";
      ctx.lineWidth = (n === 0 ? 1 : 2) * px;
      ctx.strokeRect((id % across) * size + px, Math.floor(id / across) * size + px, size - 2 * px, size - 2 * px);
    }
  });
  ctx.setLineDash([]);

  const far = scene.far;
  far.mList.forEach((packed, n) => {
    const done = n < far.mAt;
    outline(ctx, square(packed & 2047, FAR, ACROSS), done ? COLOUR.far : "rgba(159, 140, 255, 0.35)", (done ? 1.3 : 0.8) * px);
  });
  // Darker the more it slants, numbered in the order they are drawn.
  scene.mSeen.forEach((packed, n) => {
    const k = packed & 2047, at = square(k - ACROSS * ACROSS, NEAR, NEAR_ACROSS), steep = Math.min(1, slant(land.shapes[k]) / 500);
    outline(ctx, at, COLOUR.mountains, 1.3 * px, `rgba(255, ${190 - steep * 170}, 60, 0.45)`);
    if (scene.mSeen.length < 40) text(ctx, px, n + 1, (at[0][0] + at[2][0]) / 2, (at[0][1] + at[2][1]) / 2 + 3 * px, "#fff", 8, "center");
  });

  const edges = scene.mEdges, eye = [view.x, view.y], { sin: s, cos: c } = scene;
  const at = (z, t) => spot(eye[0] + z * (s + t * c), eye[1] + z * (c - t * s));
  edges.slice(0, -1).forEach((z, r) => outline(ctx, [at(z, -SPREAD), at(z, SPREAD), at(edges[r + 1], SPREAD), at(edges[r + 1], -SPREAD)], r < 2 ? COLOUR.floor : COLOUR.cells, 1.2 * px));
  outline(ctx, [spot(...eye), at(AHEAD, -SPREAD), at(AHEAD, SPREAD)], "rgba(255, 255, 255, 0.25)", px);

  trail.push(spot(flight.x, flight.y));
  if (trail.length > 1500) trail.shift();
  ctx.fillStyle = PLANE;
  for (let i = 0; i < trail.length; i += 4) ctx.fillRect(trail[i][0] - px * 0.7, trail[i][1] - px * 0.7, 1.4 * px, 1.4 * px);
  course.gates.forEach((g, n) => {
    const [x, y] = spot(g[0], g[1]), next = n === course.next;
    ctx.strokeStyle = n < course.next ? "#5b6d8c" : GOLD;
    ctx.lineWidth = (next ? 3 : 1.5) * px;
    ctx.beginPath();
    ctx.arc(x, y, (next ? 7 : 5) * px, 0, 2 * Math.PI);
    ctx.stroke();
    text(ctx, px, n + 1, x + 9 * px, y + 4 * px, GOLD, 11);
  });
  const [x, y] = spot(flight.x, flight.y);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(flight.heading);
  outline(ctx, [[0, -11], [2, -3], [11, 0], [2, 3], [0, 9], [-2, 3], [-11, 0], [-2, -3]].map(([u, v]) => [u * px, v * px]), "#fff", px, PLANE);
  ctx.restore();
}

function drawParts(ctx, px, view) {
  const { scene } = view, far = scene.far;
  text(ctx, px, "What this frame is made of, far to near", PANEL, 14, INK, 14);
  const parts = [
    ["slices of sky and far picture", 6, "slices", COLOUR.far],
    ["far squares, for the next one", far.painted, "squares", COLOUR.far],
    ["mountain squares, to 660 m", scene.drawn, "mountains", COLOUR.mountains],
    ["strips of level floor, from a plan", scene.strips, "strips", COLOUR.floor],
    ["cells of hillside, up to 400 m", scene.cells, "cells", COLOUR.cells],
  ];
  let y = 34, all = 0;
  const line = (name, ms, colour) => {
    text(ctx, px, name, PANEL + 10, y, INK, 11);
    ctx.fillStyle = colour;
    ctx.fillRect(PANEL, y - 9, 5, 11);
    ctx.fillRect(PANEL + 216, y - 9, ms * 5, 10);
    text(ctx, px, ms.toFixed(1), PANEL + 221 + ms * 5, y, FAINT, 10);
    all += ms;
    y += 16;
  };
  for (const [name, count, kind, colour] of parts) line(`${count} ${name}`, count * COST[kind], colour);
  for (const [name, ms] of Object.entries(REST)) line(name, ms, "#4b5a75");
  text(ctx, px, `about ${all.toFixed(0)} ms on the watch, from averages in mj`, PANEL + 10, y, FAINT, 11);
}

function drawPictures(ctx, px, view) {
  const { scene, land } = view, far = scene.far;
  const put = (title, picture, x, y, wide) => {
    if (!picture) return;
    const tall = (wide * picture.height) / picture.width;
    text(ctx, px, title, x, y - 5, FAINT, 11);
    ctx.fillStyle = "#31415c";
    ctx.fillRect(x, y, wide, tall);
    ctx.drawImage(picture, x, y, wide, tall);
  };
  text(ctx, px, "Pictures the ground is cut from", PANEL, 226, INK, 14);
  put(`Far land, picture ${far.swaps}`, far.pictures[far.shown], PANEL, 250, 172);
  put(`Next one, ${Math.min(100, Math.round((100 * far.mAt) / Math.max(1, far.mList.length)))}% painted`, far.pictures[far.shown === 0 ? 1 : 0], PANEL + 180, 250, 172);
  put(`Plan 640 to 400 m${scene.turned > 0 ? ", new" : ""}`, scene.mPlans[0], PANEL, 358, 172);
  put("Plan 400 to 6 m", scene.mPlans[1], PANEL + 180, 358, 172);
  put(`2 m a pixel, ${land.photos[0].loads} tiles read`, land.photos[0].picture, PANEL, 466, 172);
  put(`4 m a pixel, ${land.photos[1].loads} tiles read`, land.photos[1].picture, PANEL + 180, 466, 172);
}

function drawSection(ctx, px, view) {
  const { land, scene, flight } = view, wide = PANEL + SIDE, foot = FOOT + SECTION - 16;
  const x = (z) => (z / AHEAD) * wide, y = (h) => foot - h * 0.19;
  text(ctx, px, "The land straight ahead, from the side. Its colour says how it is drawn; dark parts are out of sight.", 4, FOOT - 4, INK, 13);
  let steepest = -99;
  for (let z = 6; z < AHEAD; z += 12) {
    const h = height(land, view.x + z * scene.sin, view.y + z * scene.cos), seen = (h - view.h) / z >= steepest;
    steepest = Math.max(steepest, (h - view.h) / z);
    const colour = z < 400 ? (h > 0.3 ? COLOUR.cells : COLOUR.floor) : z < 640 ? (h > 0.3 ? COLOUR.mountains : COLOUR.floor) : COLOUR.far;
    ctx.globalAlpha = seen ? 1 : 0.25;
    ctx.fillStyle = colour;
    ctx.fillRect(x(z), y(h) - 2, x(12) + 0.5, foot - y(h) + 2);
  }
  ctx.globalAlpha = 1;
  for (const z of scene.mEdges) {
    ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
    ctx.fillRect(x(z), FOOT + 6, px, foot - FOOT - 6);
  }
  for (const z of [400, 640, 1000, 2000]) text(ctx, px, `${z} m`, x(z), foot + 12, FAINT, 10, "center");
  ctx.fillStyle = PLANE;
  ctx.beginPath();
  ctx.arc(x(17), y(flight.h), 4 * px, 0, 2 * Math.PI);
  ctx.fill();
  const degrees = (a) => Math.round((a * 180) / Math.PI);
  text(ctx, px, `bank ${degrees(flight.bank)}°   climb ${degrees(flight.climb)}°   wings carry ${flight.load.toFixed(1)} g   air rises ${flight.lift.toFixed(1)} m/s${flight.stalled ? "   STALLED" : flight.warned ? "   near a stall" : ""}`, wide - 4, FOOT + 14, INK, 12, "right");
}

export default [{
  name: "Ground",
  size: ({ view }) => (view.scene && view.flight ? [PANEL + SIDE, FOOT + SECTION] : null),
  draw(ctx, { view }, px) {
    ctx.fillStyle = "#0e1420";
    ctx.fillRect(0, 0, PANEL + SIDE, FOOT + SECTION);
    drawMap(ctx, px, view);
    drawParts(ctx, px, view);
    drawPictures(ctx, px, view);
    drawSection(ctx, px, view);
  },
}];

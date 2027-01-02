const FLOOR_HALF = 20, TILE_METRES = 2.5, PATCH_TILES = 5, NOTHING = -1;
const LIGHT_WIDE = 384, LIGHT_HIGH = 528;
const VIEW_SLOPE = 0.73, FOCAL = 320, CLOSEST = 0.3;
const HOUR_NAMES = ["Day", "Golden hour", "Dusk", "Night", "Dawn"];
const SIDE = 9.4;
const SHARP = "#ffd24a", SMALL = "#ff8a5c", LEFT_OUT = "#8fa0c0", PIP = "#ff5fa8", MAIL = "#fff7e6", PIG = "#ffb0c8";

function text(ctx, px, words, x, y, colour = "#c9d4e8", align = "left") {
  ctx.font = `${12 * px}px sans-serif`;
  ctx.textAlign = align;
  ctx.lineJoin = "round";
  ctx.lineWidth = 3 * px;
  ctx.strokeStyle = "#0b1020";
  ctx.strokeText(words, x, y);
  ctx.fillStyle = colour;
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
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.fill();
}

// An upright wall's shape has 10 numbers: normal, distance, corner, way right (2), height. A slope's has 13.
function readFaces({ faces, mFrame }) {
  return faces.map((face) => {
    const g = face.shape, upright = g.length === 10;
    return {
      face, upright, normal: g.slice(0, 3), corner: g.slice(4, 7), seen: face.seen === mFrame, sharp: face.large !== null, until: face.until,
      right: upright ? [g[7], g[8], 0] : g.slice(7, 10), fall: upright ? [0, 0, -g[9]] : g.slice(10, 13),
    };
  });
}

function drawRoofs(ctx, faces) {
  const roofs = faces.filter(({ upright, normal, until }) => !upright && normal[2] > 0 && until > 0);
  const middle = ({ corner, right, fall }) => corner[2] + (right[2] + fall[2]) / 2;
  roofs.sort((a, b) => middle(a) - middle(b));
  for (const { face, corner: [x, y], right, fall, seen } of roofs) {
    const wide = face.smallWide, high = face.smallHigh;
    ctx.save();
    ctx.globalAlpha = seen ? 1 : 0.55;
    ctx.transform(right[0] / wide, -right[1] / wide, fall[0] / high, -fall[1] / high, x, -y);
    for (const half of face.small) ctx.drawImage(half, 0, 0);
    ctx.restore();
  }
}

function drawWalls(ctx, px, faces) {
  for (const drawn of [false, true]) for (const { upright, corner: [x, y], right, fall, seen, sharp } of faces) {
    if (seen !== drawn) continue;
    const foot = upright ? [] : [[x + right[0] + fall[0], -y - right[1] - fall[1]], [x + fall[0], -y - fall[1]], [x, -y]];
    path(ctx, [[x, -y], [x + right[0], -y - right[1]], ...foot]);
    stroke(ctx, !seen ? `${LEFT_OUT}70` : sharp ? SHARP : SMALL, (seen ? upright ? 3 : 1.5 : 1) * px);
  }
}

function drawEye(ctx, px, { x, y, sin, cos }) {
  const long = 60, end = (way) => [x + (sin + way * VIEW_SLOPE * cos) * long, -y - (cos - way * VIEW_SLOPE * sin) * long];
  path(ctx, [end(-1), [x, -y], end(1)]);
  ctx.fillStyle = "#ffffff24";
  ctx.fill();
  stroke(ctx, "#ffffffc0", 1.5 * px);
  dot(ctx, x, -y, 4 * px, "#fff");
}

function drawPip(ctx, px, { x, y, z, floor, facing }) {
  path(ctx, [[x, -y], [x + Math.sin(facing) * 1.3, -y - Math.cos(facing) * 1.3]]);
  stroke(ctx, "#fff", 3 * px);
  dot(ctx, x, -y, 7 * px, "#fff");
  dot(ctx, x, -y, 5 * px, PIP);
  if (z > 0.3) text(ctx, px, `${z.toFixed(1)} m up${z > floor + 0.1 ? "" : ", standing"}`, x + 11 * px, -y + 4 * px, "#ffb8d8");
}

function drawStars(ctx, px, stars, taken, picture) {
  const side = 18 * px;
  stars.forEach(([x, y, z], i) => {
    if (taken[i]) return;
    ctx.drawImage(picture, x - side / 2, -y - side / 2, side, side);
    if (z > 2) text(ctx, px, `${Math.round(z)} m up`, x + 9 * px, -y + 4 * px);
  });
}

function drawStanding(ctx, { mStanding, shapes }) {
  for (const [kind, x, y, wide, tall] of mStanding.toSorted((a, b) => b[2] - a[2])) ctx.drawImage(shapes[kind].small[0], x - wide / 2, -y - tall, wide, tall);
}

function drawLetters(ctx, px, post) {
  const { at, spot } = post;
  if (at < 0 && !spot) return;
  if (at < 0) {
    dot(ctx, spot[0], -spot[1], 6 * px, MAIL);
    text(ctx, px, "the first letter", spot[0] + 9 * px, -spot[1] + 4 * px, MAIL);
    return;
  }
  post.mLetters.forEach(({ to, x, y, reach }, i) => {
    const now = i === at;
    ctx.beginPath();
    ctx.arc(x, -y, reach, 0, 2 * Math.PI);
    stroke(ctx, now ? MAIL : `${MAIL}60`, (now ? 3 : 1) * px);
    text(ctx, px, `Letter ${i + 1}: ${to}${i < at ? " ✓" : ""}`, x, -y - reach - 5 * px, now ? MAIL : "#bdb7ab", "center");
  });
}

function drawKey(ctx, px, faces, { hour, left, touring }) {
  const row = 20 * px, x = FLOOR_HALF + 0.8, seen = faces.filter((f) => f.seen), sharp = seen.filter((f) => f.sharp).length;
  let y = -FLOOR_HALF + 1;
  const line = (colour, words) => {
    if (colour) dot(ctx, x + 4 * px, y - 4 * px, 4 * px, colour);
    text(ctx, px, words, x + (colour ? 14 * px : 0), y);
    y += row;
  };
  line(null, HOUR_NAMES[hour]);
  y += row / 2;
  line(null, `${faces.length} walls and roofs`);
  line(SHARP, `${sharp} drawn, sharp`);
  line(SMALL, `${seen.length - sharp} drawn, small`);
  line(LEFT_OUT, `${faces.length - seen.length} left out`);
  y += row / 2;
  line("#fff", "camera and its view");
  line(PIP, touring ? "Pip, on the tour" : "Pip");
  line(PIG, "pigs");
  line(null, `${left} stars left`);
}

// Where the camera puts a spot: metres to its right, ahead of it and below it.
function fromEye({ x, y, z, sin, cos }, [px, py, pz]) {
  const dx = px - x, dy = py - y;
  return { right: dx * cos - dy * sin, ahead: dx * sin + dy * cos, below: z - pz };
}

const along = (from, way, part = 1) => from.map((v, i) => v + way[i] * part);

function biggestWall(eye, faces, wide) {
  const onScreen = (metres) => Math.min(wide, Math.max(0, wide / 2 + metres * FOCAL));
  let best = null, most = 0;
  for (const wall of faces) {
    if (!wall.upright || !wall.seen || wall.face.both) continue;
    const a = fromEye(eye, wall.corner), b = fromEye(eye, along(wall.corner, wall.right));
    if (a.ahead < 1 || b.ahead < 1) continue;
    const across = Math.abs(onScreen(a.right / a.ahead) - onScreen(b.right / b.ahead)), area = across * -wall.fall[2] / Math.min(a.ahead, b.ahead);
    if (area > most) { best = wall; most = area; }
  }
  return best;
}

function drawSheet(ctx, px, sheet, faces, wall) {
  ctx.drawImage(sheet, 0, 0);
  for (const { face, seen, sharp } of faces) {
    if (!seen) continue;
    ctx.beginPath();
    ctx.rect(...face.light);
    stroke(ctx, sharp ? SHARP : SMALL, px);
  }
  if (!wall) return;
  ctx.beginPath();
  ctx.rect(...wall.face.light);
  stroke(ctx, "#fff", 3 * px);
}

function drawPieces(ctx, px, pieces, wall, room) {
  const [, , wide, high] = wall.face.light, columns = pieces.length / 2, gap = 12 * px;
  const tall = Math.min(room.high - gap, (room.wide - columns * 2 * gap) * high / wide), across = tall * wide / high / columns;
  pieces.forEach((piece, i) => {
    const low = i % 2, x = room.x + Math.floor(i / 2) * (across + 2 * gap) + low * gap, y = room.y + low * gap;
    ctx.drawImage(piece, x, y, across, tall);
  });
}

function drawScreen(ctx, px, eye, faces, wall, pieces, wide) {
  const middle = wide / 2, spot = ({ right, ahead, below }) => [middle + right * FOCAL / ahead, eye.horizon + below * FOCAL / ahead];
  ctx.beginPath();
  ctx.arc(middle, middle, middle, 0, 2 * Math.PI);
  ctx.save();
  ctx.fillStyle = "#1a2340";
  ctx.fill();
  ctx.clip();
  if (wall) layWall(ctx, eye, wall, pieces, spot);
  for (const { corner, right, fall, seen, sharp } of faces) {
    if (!seen) continue;
    const foot = along(corner, fall), points = [corner, along(corner, right), along(foot, right), foot].map((at) => fromEye(eye, at)), out = [];
    points.forEach((to, i) => {
      const from = points.at(i - 1);
      if (to.ahead >= CLOSEST !== from.ahead >= CLOSEST) {
        const part = (CLOSEST - from.ahead) / (to.ahead - from.ahead);
        out.push(spot({ right: from.right + (to.right - from.right) * part, ahead: CLOSEST, below: from.below + (to.below - from.below) * part }));
      }
      if (to.ahead >= CLOSEST) out.push(spot(to));
    });
    if (out.length < 3) continue;
    path(ctx, [...out, out[0]]);
    stroke(ctx, sharp ? SHARP : SMALL, px);
  }
  ctx.restore();
}

// The same two shears for each column as Town.draw.
function layWall(ctx, eye, { corner, right, fall }, pieces, spot) {
  const columns = pieces.length / 2, { width: wide, height: high } = pieces[0];
  const edge = (k) => {
    const at = fromEye(eye, along(corner, right, k / columns)), next = fromEye(eye, along(corner, right, (k + 1) / columns));
    if (at.ahead < CLOSEST) {
      at.right += (CLOSEST - at.ahead) / (next.ahead - at.ahead) * (next.right - at.right);
      at.ahead = CLOSEST;
    }
    return [spot(at), spot({ ...at, below: at.below - fall[2] })];
  };
  for (let k = 0; k < columns; k++) {
    const [[x0, y0], [, y2]] = edge(k), [[x1, y1], [, y3]] = edge(k + 1), across = (x1 - x0) / wide;
    for (const [piece, down, tall, top] of [[pieces[2 * k], y1 - y0, y2 - y0, y0], [pieces[2 * k + 1], y3 - y2, y3 - y1, y1 + y2 - y3]]) {
      ctx.save();
      ctx.transform(across, down / wide, 0, tall / high, x0, top);
      ctx.drawImage(piece, 0, 0);
      ctx.restore();
    }
  }
}

export default [{
  name: "Town",
  size: ({ view }) => (view.walk ? [2 * FLOOR_HALF + SIDE, 2 * FLOOR_HALF] : null),
  draw(ctx, { view, module }, px) {
    const { STARS, PIGS } = module("globals"), { world, eye, post, touring } = view.walk, { town, floor, pip, shop } = world, taken = town.taken, faces = readFaces(town);
    ctx.translate(FLOOR_HALF, FLOOR_HALF);
    ctx.save();
    ctx.beginPath();
    ctx.rect(-FLOOR_HALF, -FLOOR_HALF, 2 * FLOOR_HALF, 2 * FLOOR_HALF);
    ctx.clip();
    ctx.drawImage(floor.mMap, -FLOOR_HALF, -FLOOR_HALF, 2 * FLOOR_HALF, 2 * FLOOR_HALF);
    drawRoofs(ctx, faces);
    drawEye(ctx, px, eye);
    drawWalls(ctx, px, faces);
    drawStanding(ctx, town);
    for (const [x, y] of PIGS) dot(ctx, x, -y, 4 * px, PIG);
    drawStars(ctx, px, STARS, taken, pip.mStars[0]);
    drawLetters(ctx, px, post);
    drawPip(ctx, px, pip);
    ctx.restore();
    drawKey(ctx, px, faces, { hour: shop.hour, left: taken.filter((got) => !got).length, touring });
  },
}, {
  name: "One wall",
  size: ({ view }) => (view.walk ? [LIGHT_WIDE + 50 + view.walk.world.width, 740] : null),
  draw(ctx, { view }, px) {
    const { world, eye } = view.walk, wide = world.width, faces = readFaces(world.town), wall = biggestWall(eye, faces, wide);
    const pieces = wall && (wall.sharp ? wall.face.large : wall.face.small), left = LIGHT_WIDE + 50, line = 16 * px;
    text(ctx, px, `1. The light of the whole town: ${HOUR_NAMES[world.shop.hour].toLowerCase()}`, 0, line);
    ctx.save();
    ctx.translate(0, line + 8 * px);
    drawSheet(ctx, px, world.shop.mSheet, faces, wall);
    ctx.restore();
    ["White: the biggest wall in view", "Yellow: what else is drawn, sharp", "Orange: what else is drawn, small"].forEach((words, i) => text(ctx, px, words, 0, 2 * line + 8 * px + LIGHT_HIGH + i * 1.3 * line, ["#fff", SHARP, SMALL][i]));
    if (wall) {
      text(ctx, px, `2. The biggest wall in view: light × paint, cut into ${pieces.length} triangles`, left, line);
      drawPieces(ctx, px, pieces, wall, { x: left, y: line + 8 * px, wide, high: 740 - wide - 3.5 * line });
    }
    text(ctx, px, "3. Each triangle sheared to its place on the screen", left, 740 - wide - 8 * px);
    ctx.translate(left, 740 - wide);
    drawScreen(ctx, px, eye, faces, wall, pieces, wide);
  },
}];

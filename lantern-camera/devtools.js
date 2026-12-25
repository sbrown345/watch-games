const WALL = 3.95, NEAR = 1.35, FAR = 14;
const ROOM = { x: 4.6, z: 14.1 };
const STAGE = { x: 9.8, y: 0.7, side: 4.2, step: 4.75 };
const SLICES = 6;
const BUFFER = 233, HALF = 116, HORIZON = 91, FOCAL = 137, EYE = 1.58, CLOSEST = 0.55;
const FLOOR_TOP = 152;
const LAMPS = [[-1.63, 8.5], [1.63, 8.5]];
const [InHall, FindKey, , GateOpen, Escaped] = [0, 1, 2, 3, 4];
const VAULT_KEY = [0.75, 6.9], VAULT_KEEPER = [-1.62, 6.55], GATE_Z = 10.76, GATE_HALF = 1.1;
const SEEN = "#ffd24a", NEXT = "#5ab0ff", PLAYER = "#ff6b5f";

const hex = (colour) => `#${(colour & 0xffffff).toString(16).padStart(6, "0")}`;
const across = (x) => ROOM.x + x, down = (z) => ROOM.z - z;

function text(ctx, px, words, x, y, colour = "#c9d4e8", align = "center") {
  ctx.fillStyle = colour;
  ctx.font = `${12 * px}px sans-serif`;
  ctx.textAlign = align;
  ctx.fillText(words, x, y);
}

function outline(ctx, points) {
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.closePath();
}

function dot(ctx, x, z, r, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(across(x), down(z), r, 0, 2 * Math.PI);
  ctx.fill();
}

function corners(face) {
  const out = [];
  for (let i = 1; i < face.length; i += 3) out.push([face[i], face[i + 1], face[i + 2]]);
  return out;
}

// The part of a face in front of the camera, on the 233 pixel picture.
function project(face, [cx, cz, sine, cosine]) {
  const seen = corners(face).map(([x, y, z]) => [(x - cx) * cosine - (z - cz) * sine, EYE - y, (x - cx) * sine + (z - cz) * cosine]);
  const out = [], put = ([x, y, z]) => out.push([HALF + x * FOCAL / z, HORIZON + y * FOCAL / z]);
  seen.forEach((to, i) => {
    const from = seen.at(i - 1);
    if (to[2] >= CLOSEST !== from[2] >= CLOSEST) {
      const part = (CLOSEST - from[2]) / (to[2] - from[2]);
      put(from.map((v, k) => v + part * (to[k] - v)));
    }
    if (to[2] >= CLOSEST) put(to);
  });
  return out;
}

function drawRoom(ctx, px, faces) {
  for (const face of faces) {
    const points = corners(face), upright = points.some(([, y]) => y !== points[0][1]);
    if (!upright && points[0][1] > 0) continue;
    outline(ctx, points.map(([x, , z]) => [across(x), down(z)]));
    ctx.fillStyle = ctx.strokeStyle = hex(face[0]);
    ctx.lineWidth = (upright ? 4 : 1) * px;
    if (upright) ctx.stroke();
    else ctx.fill();
  }
}

function drawView(ctx, px, [x, z, sine, cosine], colour, name, drop) {
  const long = 20, side = HALF / FOCAL;
  const end = (way) => [across(x + (sine + way * side * cosine) * long), down(z + (cosine - way * side * sine) * long)];
  ctx.save();
  ctx.beginPath();
  ctx.rect(across(-WALL), down(FAR), 2 * WALL, ROOM.z);
  ctx.clip();
  outline(ctx, [[across(x), down(z)], end(-1), end(1)]);
  ctx.fillStyle = `${colour}30`;
  ctx.fill();
  ctx.strokeStyle = colour;
  ctx.lineWidth = 1.5 * px;
  ctx.stroke();
  ctx.restore();
  dot(ctx, x, z, 5 * px, colour);
  text(ctx, px, name, across(x), down(z) + drop * px, colour);
}

function drawPlayer(ctx, px, view) {
  const { mPlayer: x, mPlayerZ: z, mHeading: way, mDestination: to } = view;
  if (to) {
    ctx.strokeStyle = PLAYER;
    ctx.lineWidth = 2 * px;
    ctx.setLineDash([4 * px, 4 * px]);
    outline(ctx, [[across(x), down(z)], [across(to[0]), down(to[1])]]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(across(to[0]), down(to[1]), 7 * px, 0, 2 * Math.PI);
    ctx.stroke();
  }
  dot(ctx, x, z, 7 * px, "#fff");
  dot(ctx, x, z, 5 * px, PLAYER);
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = 2 * px;
  outline(ctx, [[across(x), down(z)], [across(x + Math.sin(way) * 0.6), down(z + Math.cos(way) * 0.6)]]);
  ctx.stroke();
}

function drawThings(ctx, px, quest) {
  for (const [x, z] of LAMPS) dot(ctx, x, z, 5 * px, quest === InHall ? "#ffcf7a" : "#beffff");
  if (quest === InHall) return;
  dot(ctx, ...VAULT_KEEPER, 5 * px, "#c79bff");
  text(ctx, px, "keeper", across(VAULT_KEEPER[0]), down(VAULT_KEEPER[1]) - 8 * px, "#d9bfff");
  if (quest === FindKey) {
    dot(ctx, ...VAULT_KEY, 5 * px, "#ffce6f");
    text(ctx, px, "key", across(VAULT_KEY[0]) + 9 * px, down(VAULT_KEY[1]) + 4 * px, "#ffce6f", "left");
  }
  if (quest !== GateOpen && quest !== Escaped) {
    ctx.fillStyle = "#e8eef5";
    ctx.fillRect(across(-GATE_HALF), down(GATE_Z) - 2 * px, 2 * GATE_HALF, 4 * px);
  }
}

function circle(ctx) {
  ctx.beginPath();
  ctx.arc(BUFFER / 2, BUFFER / 2, BUFFER / 2, 0, 2 * Math.PI);
}

function drawSlice(ctx, faces, camera, first, last) {
  const dim = "#0b102080";
  ctx.fillStyle = "#172733";
  ctx.fillRect(0, 0, BUFFER, BUFFER);
  ctx.fillStyle = "#314049";
  ctx.fillRect(0, FLOOR_TOP, BUFFER, BUFFER - FLOOR_TOP);
  faces.slice(0, last).forEach((face, i) => {
    if (i === first) {
      ctx.fillStyle = dim;
      ctx.fillRect(0, 0, BUFFER, BUFFER);
    }
    outline(ctx, project(face, camera));
    ctx.fillStyle = hex(face[0]);
    ctx.fill();
  });
}

function drawSlices(ctx, px, faces, camera, painted, finished) {
  const many = Math.ceil(faces.length / SLICES), { x, y, side, step } = STAGE;
  for (let k = 0; k < SLICES; k++) {
    const left = x + (k % 2) * step, top = y + Math.floor(k / 2) * step, first = k * many, last = Math.min(first + many, faces.length);
    const done = painted < 0 || last <= painted, now = done && painted >= 0 && last === painted;
    text(ctx, px, `${k + 1}. faces ${first + 1} to ${last}${k === SLICES - 1 ? ", then show" : ""}`, left + side / 2, top - 5 * px, now ? NEXT : "#c9d4e8");
    ctx.save();
    ctx.translate(left, top);
    ctx.scale(side / BUFFER, side / BUFFER);
    circle(ctx);
    ctx.save();
    ctx.clip();
    if (done && k === SLICES - 1) ctx.drawImage(finished, 0, 0);
    else if (done) drawSlice(ctx, faces, camera, first, last);
    ctx.restore();
    circle(ctx);
    ctx.strokeStyle = now ? NEXT : "#3a4a66";
    ctx.lineWidth = (now ? 3 : 1) * px * BUFFER / side;
    ctx.stroke();
    ctx.restore();
  }
}

export default [{
  name: "Room and slices",
  size: ({ view }) => (view.mBackground || view.mFace >= 0 ? [STAGE.x + STAGE.step + STAGE.side + 0.1, ROOM.z + 0.7] : null),
  draw(ctx, { view }, px) {
    const faces = view.mSceneFaces, painted = view.mFace, coming = painted >= 0, quest = view.mQuest;
    drawRoom(ctx, px, faces);
    if (view.mBackground && !view.mChangingRoom) drawView(ctx, px, view.mCamera, SEEN, "camera", 18);
    if (coming) drawView(ctx, px, view.mPendingCamera, NEXT, "next camera", -10);
    drawThings(ctx, px, quest);
    drawPlayer(ctx, px, view);
    drawSlices(ctx, px, faces, coming ? view.mPendingCamera : view.mCamera, painted, view.mBackground);
  },
}];

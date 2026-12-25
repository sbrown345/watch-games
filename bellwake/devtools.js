const HORIZON = 120, FOCAL_LENGTH = 490, CAMERA_HEIGHT = 3.3, VILLAGE_DISTANCE = 6;
const WALK_RADIUS = 4.2, TRUNK_CLEARANCE = 0.45;
const Hill = { X: 0.1, Z: 0.45, BASE: 1.9, TOP: 0.78 };
const STEPS = 6, STRIDE = 2;
const MAP_CENTER = 320, TEXELS_PER_UNIT = 32;
const FOX_WAYS = 8;

const HALF = 10.8, SIDE = 9.6;
const PALE = "#a9c0c4", GOLD = "#ffd24a", BLUE = "#8fdcff", FOX = "#ff8a3d";

function dot(ctx, x, z, r, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(x, -z, r, 0, 2 * Math.PI);
  ctx.fill();
}

function ring(ctx, x, z, r, colour, width, dash = []) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.arc(x, -z, r, 0, 2 * Math.PI);
  ctx.stroke();
  ctx.setLineDash([]);
}

function write(ctx, text, x, y, px, { colour = "#fff", size = 12, align = "left" } = {}) {
  ctx.font = `${size * px}px sans-serif`;
  ctx.textAlign = align;
  ctx.lineJoin = "round";
  ctx.lineWidth = 3 * px;
  ctx.strokeStyle = "#0b1518";
  ctx.strokeText(text, x, y);
  ctx.fillStyle = colour;
  ctx.fillText(text, x, y);
}

function stripDepths({ x, z, c, s, center }, turning) {
  const scale = (9 + VILLAGE_DISTANCE) / (VILLAGE_DISTANCE - x * s - z * c), start = Math.trunc(132 * scale), bands = turning ? 12 : 18;
  const depths = [];
  for (let row = 2 * center - HORIZON; row > start;) {
    depths.push(FOCAL_LENGTH * CAMERA_HEIGHT / row);
    row = Math.max(start, Math.trunc(row * (bands - 1) / bands));
  }
  return [...depths, FOCAL_LENGTH * CAMERA_HEIGHT / start];
}

function drawStrips(ctx, camera, depths, px) {
  const { x, z, c, s, center } = camera, wide = center / FOCAL_LENGTH;
  const at = (depth, side) => [x + depth * (s + side * wide * c), -(z + depth * (c - side * wide * s))];
  for (let i = 0; i + 1 < depths.length; i++) {
    ctx.fillStyle = i % 2 ? "#8fdcff24" : "#8fdcff60";
    ctx.beginPath();
    for (const p of [at(depths[i], -1), at(depths[i], 1), at(depths[i + 1], 1), at(depths[i + 1], -1)]) ctx.lineTo(...p);
    ctx.fill();
  }
  ctx.strokeStyle = BLUE;
  ctx.lineWidth = 1.5 * px;
  ctx.beginPath();
  for (const p of [at(depths.at(-1), -1), [x, -z], at(depths.at(-1), 1)]) ctx.lineTo(...p);
  ctx.stroke();
}

function drawTicks(ctx, x, z, r, count, picked, px, colour) {
  for (let i = 0; i < count; i++) {
    const a = i * 2 * Math.PI / count, sin = Math.sin(a), cos = Math.cos(a), on = i === picked, long = on ? 20 * px : 5 * px;
    ctx.strokeStyle = on ? colour : "#ffffff90";
    ctx.lineWidth = (on ? 5 : 1.5) * px;
    ctx.beginPath();
    ctx.moveTo(x + r * sin, -(z + r * cos));
    ctx.lineTo(x + (r + long) * sin, -(z + (r + long) * cos));
    ctx.stroke();
  }
}

function drawFox(ctx, { mFox: { x, z }, mHeading, mStartX, mStartZ, mDirX, mDirZ, mWalkDistance }, px) {
  if (mWalkDistance > 0) {
    const toX = mStartX + mDirX * mWalkDistance, toZ = mStartZ + mDirZ * mWalkDistance;
    ctx.strokeStyle = FOX;
    ctx.lineWidth = 2.5 * px;
    ctx.setLineDash([6 * px, 5 * px]);
    ctx.beginPath();
    ctx.moveTo(x, -z);
    ctx.lineTo(toX, -toZ);
    ctx.stroke();
    ctx.setLineDash([]);
    ring(ctx, toX, toZ, 5 * px, FOX, 2.5 * px);
  }
  ctx.save();
  ctx.translate(x, -z);
  ctx.rotate(mHeading);
  ctx.beginPath();
  for (const [a, b] of [[0, -14], [9, 9], [0, 4], [-9, 9]]) ctx.lineTo(a * px, b * px);
  ctx.closePath();
  ctx.fillStyle = FOX;
  ctx.fill();
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = 1.5 * px;
  ctx.stroke();
  ctx.restore();
}

function picture(ctx, image, x, y, wide, tall) {
  ctx.fillStyle = "#1b2a2e";
  ctx.fillRect(x, y, wide, tall);
  if (!image) return;
  const k = Math.min(wide / image.width, tall / image.height);
  ctx.drawImage(image, x + (wide - image.width * k) / 2, y + (tall - image.height * k) / 2, image.width * k, image.height * k);
}

export default [{
  name: "Orchard",
  size: ({ view }) => (view.mCamera.center ? [2 * HALF + SIDE, 2 * HALF] : null),
  draw(ctx, { view }, px) {
    const { mCamera: camera, mHill: hill, mStep: step, mRemaining, mWest, mEast, mFox: fox } = view;
    const turning = mRemaining !== 0, bays = view.mBays, turns = view.mTurnFrames, hills = view.mHills, steps = bays.length * STEPS;
    const hillAngle = camera.angle + Math.atan2(hill.right, hill.depth), hillView = Math.trunc(hillAngle * hills.length / (2 * Math.PI) + hills.length + 0.5) % hills.length;
    const turnView = Math.trunc((step + STRIDE / 2) / STRIDE) % turns.length;
    ctx.fillStyle = "#0f191c";
    ctx.fillRect(0, 0, 2 * HALF + SIDE, 2 * HALF);
    ctx.translate(HALF, HALF);

    const ground = MAP_CENTER / TEXELS_PER_UNIT, depths = stripDepths(camera, turning);
    ctx.drawImage(view.mMeadow.mMap, -ground, -ground, 2 * ground, 2 * ground);
    ctx.fillStyle = "#0f191ca8";
    ctx.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
    drawStrips(ctx, camera, depths, px);
    ring(ctx, 0, 0, WALK_RADIUS, "#ffffffb0", 1.5 * px, [4 * px, 5 * px]);
    dot(ctx, Hill.X, Hill.Z, Hill.BASE, "#8bc34a90");
    ring(ctx, Hill.X, Hill.Z, Hill.TOP, "#fff", 1.5 * px);
    drawTicks(ctx, Hill.X, Hill.Z, Hill.BASE, hills.length, (hillView + hills.length / 2) % hills.length, px, GOLD);
    for (const tree of [mWest, mEast]) {
      dot(ctx, tree.x, tree.z, TRUNK_CLEARANCE, "#ff9d2e");
      ring(ctx, tree.x, tree.z, TRUNK_CLEARANCE, "#fff", 1.5 * px);
    }
    drawFox(ctx, view, px);
    dot(ctx, camera.x, camera.z, 7 * px, BLUE);
    write(ctx, "Camera", camera.x + 11 * px, -camera.z + 4 * px, px);
    write(ctx, "Tree", mWest.x, -mWest.z - 0.6, px, { align: "center" });
    write(ctx, "Tree", mEast.x, -mEast.z - 0.6, px, { align: "center" });
    write(ctx, "Hill", Hill.X + Hill.BASE + 0.35, -Hill.Z + 1.1, px);
    write(ctx, "The fox stays inside", 0, WALK_RADIUS + 14 * px, px, { align: "center" });

    const left = HALF, wide = SIDE - 0.4, line = 16 * px;
    const facing = Math.trunc((view.mHeading - camera.angle) * 4 / Math.PI + 16.5) % FOX_WAYS;
    const parts = [
      ["Ground", `One flat picture, laid down in ${depths.length - 1} blue strips`, null, 0],
      ["Village and sky", turning ? `Turning: ${turnView + 1} of ${turns.length} small pictures` : `Picture ${view.mIndex + 1} of ${bays.length}, one for each stop`, turning ? turns[turnView] : bays[view.mIndex], 4.4],
      ["Hill", `Picture ${hillView + 1} of ${hills.length}, chosen by the gold tick`, hills[hillView], 4.4],
      ["Fox", `Side ${facing + 1} of ${FOX_WAYS}, by where it faces`, view.mFoxes[facing * 2], 3.6],
    ];
    let y = 1.2 - HALF;
    for (const [name, about, image, tall] of parts) {
      write(ctx, name, left, y, px, { size: 15 });
      write(ctx, about, left, y + line, px, { colour: PALE });
      if (tall) picture(ctx, image, left, y + line + 8 * px, wide, tall);
      y += line + tall + 34 * px;
    }
  },
}];

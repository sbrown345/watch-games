const [CLOUDWING, NOIR, ASTROLABE] = [0, 1, 2];
const WIDE = 800, TALL = 640, TOP = 64, PANEL = 560;
const PALE = "#aebdcc", GOLD = "#ffd24a", BLUE = "#8fdcff";
const NOIR_ROOM_WIDE = 360, NOIR_ROOM_TALL = 233, PARALLAX = 1.26;

const { sin, cos, PI, trunc, min, max } = Math;

function write(ctx, text, x, y, px, { colour = "#fff", size = 12, align = "left" } = {}) {
  ctx.font = `${size * px}px sans-serif`;
  ctx.textAlign = align;
  ctx.lineJoin = "round";
  ctx.lineWidth = 3 * px;
  ctx.strokeStyle = "#0b1018";
  ctx.strokeText(text, x, y);
  ctx.fillStyle = colour;
  ctx.fillText(text, x, y);
}

function title(ctx, name, about, px) {
  ctx.fillStyle = "#0f1520";
  ctx.fillRect(0, 0, WIDE, TALL);
  write(ctx, name, 0, 18, px, { size: 16 });
  write(ctx, about, 0, 42, px, { colour: PALE });
}

const middle = (ctx, image, x, y, wide, tall = wide) => ctx.drawImage(image, x - wide / 2, y - tall / 2, wide, tall);

function placed(ctx, image, [a, b, e, c, d, f]) {
  ctx.save();
  ctx.transform(a, c, b, d, e, f);
  ctx.drawImage(image, 0, 0);
  ctx.restore();
}

const flying = (scene, camH) => ({ w: scene.mW, h: scene.mH, horY: scene.mH * 0.36, focal: scene.mW * 0.78, camX: scene.mCamX, camY: scene.mCamY, yaw: scene.mYaw, camH });

// Mode7Plane.draw takes one upright rectangle of the map for each strip of the screen.
function cutsOf(plane, { horY, camH, focal, w }) {
  const { mY0, mY1 } = plane;
  return mY0.map((y0, i) => {
    const y1 = mY1[i], dy = max(2, (y0 + y1) / 2 - horY), z = camH * focal / dy, forward = (y) => z - (y - horY - dy) * z / dy;
    return { y0, y1, dy, z, near: forward(y1), far: forward(y0), half: w / 2 * z / focal, colour: `hsl(${200 - 180 * i / (mY0.length - 1)} 95% 65%)` };
  });
}

function drawMap(ctx, map, cuts, view, [left, top, span], points, px) {
  const { camX, camY, yaw } = view, k = PANEL / span, thin = px / k;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, TOP, PANEL, PANEL);
  ctx.clip();
  ctx.fillStyle = "#1b2736";
  ctx.fillRect(0, TOP, PANEL, PANEL);
  ctx.translate(0, TOP);
  ctx.scale(k, k);
  ctx.translate(-left, -top);
  ctx.drawImage(map, 0, 0);
  ctx.fillStyle = "#0008";
  ctx.fillRect(left, top, span, span);

  ctx.save();
  ctx.translate(camX, camY);
  ctx.rotate(yaw);
  for (const { near, far, half, colour } of cuts.filter((cut) => 2 * cut.half < 1.2 * span)) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(near, -half, far - near, 2 * half);
    ctx.clip();
    ctx.rotate(-yaw);
    ctx.drawImage(map, -camX, -camY);
    ctx.restore();
    ctx.strokeStyle = colour;
    ctx.lineWidth = 2 * thin;
    ctx.strokeRect(near, -half, far - near, 2 * half);
  }
  ctx.fillStyle = BLUE;
  ctx.beginPath();
  ctx.arc(0, 0, 7 * thin, 0, 2 * PI);
  ctx.fill();
  ctx.fillRect(0, -2 * thin, 18 * thin, 4 * thin);
  ctx.restore();

  for (const { x, y, colour, name, image, wide } of points) {
    if (image) middle(ctx, image, x, y, wide * thin);
    else {
      ctx.strokeStyle = colour;
      ctx.lineWidth = 3 * thin;
      ctx.beginPath();
      ctx.arc(x, y, 6 * thin, 0, 2 * PI);
      ctx.stroke();
    }
    if (name) write(ctx, name, x + (image ? wide / 2 : 10) * thin, y + 4 * thin, thin, { colour });
  }
  write(ctx, "Camera", camX + 11 * thin, camY + 16 * thin, thin, { colour: BLUE });
  ctx.restore();
}

function drawStrips(ctx, map, cuts, { w, horY, camX, camY, yaw, focal }, y, gap, px) {
  const x = PANEL + 28, k = (WIDE - x) / w;
  for (const { y0, y1, dy, z, colour } of cuts) {
    const across = focal / z, along = dy / z, a = -across * sin(yaw), b = across * cos(yaw), c = -along * cos(yaw), d = -along * sin(yaw);
    const u = camX + cos(yaw) * z, v = camY + sin(yaw) * z, tall = (y1 - y0) * k;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w * k, tall);
    ctx.clip();
    ctx.fillStyle = "#1b2736";
    ctx.fillRect(x, y, w * k, tall);
    ctx.translate(x, y - y0 * k);
    ctx.scale(k, k);
    placed(ctx, map, [a, b, w / 2 - a * u - b * v, c, d, horY + dy - c * u - d * v]);
    ctx.restore();
    ctx.fillStyle = colour;
    ctx.fillRect(x - 10 * px, y, 6 * px, max(tall, px));
    y += tall + gap;
  }
}

function drawFlight(ctx, { name, map, plane, view, area, points }, px) {
  const cuts = cutsOf(plane, view);
  title(ctx, name, `The ground is one flat picture. Each frame cuts ${cuts.length} rectangles from it and stretches each into a strip of the screen.`, px);
  drawMap(ctx, map, cuts, view, area, points, px);
  write(ctx, "The strips, pulled apart", PANEL + 18, TOP + 12, px);
  drawStrips(ctx, map, cuts, view, TOP + 26, 12, px);
}

function ahead({ camX, camY, yaw, camH, focal, horY }, screenY) {
  const z = camH * focal / (screenY - horY);
  return { x: camX + cos(yaw) * z, y: camY + sin(yaw) * z };
}

function cloudwing(ctx, scene, px) {
  const view = flying(scene, 19 + sin(scene.mTime * 1.1) * 1.6 - scene.mBoost * 2.5), ringsY = scene.mRingY;
  const points = [
    ...scene.mRingX.map((x, i) => ({ x, y: ringsY[i], colour: GOLD, name: i ? "" : "Ring" })),
    { x: 172, y: 53, image: scene.mLighthouse, wide: 44, name: "Lighthouse" },
    { ...ahead(view, scene.mH * 0.68 + 62), colour: "#ffb199", name: "Plane" },
  ];
  drawFlight(ctx, { name: "Cloudwing", map: scene.mMap, plane: scene.mMode7, view, area: [-8, -8, 240], points }, px);
}

function overworld(ctx, scene, px) {
  const view = flying(scene, 22 + sin(scene.mTime * 0.9) * 1.8);
  const points = [{ x: 92, y: 94, colour: GOLD, name: "Temple light" }, { ...ahead(view, scene.mH * 0.67 + 62), colour: "#ffb199", name: "Airship" }];
  drawFlight(ctx, { name: "Astrolabe, above the clouds", map: scene.mSea, plane: scene.mMode7, view, area: [-8, -8, 240], points }, px);
}

function candlekeep(ctx, scene, px) {
  const { mW: w, mH: h, mOrbit: orbit, mFloor: floor } = scene, yaw = orbit - PI / 2, orbitDist = 66;
  const view = { w, h, horY: h * 0.47, focal: w * 0.85, camH: 24, yaw, camX: 64 - cos(yaw) * orbitDist, camY: 64 - sin(yaw) * orbitDist };
  const cuts = cutsOf(scene.mMode7, view);
  title(ctx, "Candlekeep", "The camera swings to and fro around a flat floor. The hero, the wall and the lights are flat pictures laid on top.", px);
  drawMap(ctx, floor, cuts, view, [-14, -14, 156], [{ ...ahead(view, h * 0.72), image: scene.mHero, wide: 64, name: "Hero" }], px);
  const k = PANEL / 156;
  ctx.strokeStyle = BLUE;
  ctx.lineWidth = 1.5 * px;
  ctx.setLineDash([5 * px, 5 * px]);
  ctx.beginPath();
  ctx.arc((64 + 14) * k, TOP + (64 + 14) * k, orbitDist * k, PI / 2 - 0.52, PI / 2 + 0.52);
  ctx.stroke();
  ctx.setLineDash([]);

  const x = PANEL + 18, wide = WIDE - x, s = wide / w;
  write(ctx, "Wall: slid and squeezed", x, TOP + 12, px);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, TOP + 24, wide, 150);
  ctx.clip();
  ctx.fillStyle = "#1b2736";
  ctx.fillRect(x, TOP + 24, wide, 150);
  ctx.translate(x, TOP + 24 - 0.12 * h * s);
  ctx.scale(s, s);
  const wallX = 2.65 * cos(orbit), shear = sin(orbit) * 0.14, wx = w / 2 - sin(orbit) * w * 0.24, wy = h * 0.42;
  placed(ctx, scene.mWall, [wallX, 0, wx - wallX * 64, shear, 2.38, wy - shear * 64 - 2.38 * 48]);
  ctx.restore();
  write(ctx, "Floor: strips, pulled apart", x, TOP + 200, px);
  drawStrips(ctx, floor, cuts, view, TOP + 214, 14, px);
}

function drawLayer(ctx, { name, back = "#1b2736", draw }, [x, y, side], screen, px) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x + side / 2, y + side / 2, side / 2, 0, 2 * PI);
  ctx.clip();
  ctx.fillStyle = back;
  ctx.fillRect(x, y, side, side);
  ctx.translate(x, y);
  ctx.scale(side / screen, side / screen);
  draw();
  ctx.restore();
  write(ctx, name, x + side / 2, y + side + 16 * px, px, { align: "center" });
}

function noir(ctx, scene, px) {
  const { mW: w, mH: h, mTime: time, mWorldX: worldX, mFacing: facing, mRoom, mLanternMask, mGlowWarm } = scene;
  const roomWide = NOIR_ROOM_WIDE * h / NOIR_ROOM_TALL, maxPan = roomWide - w, pan = min(1, max(0, (worldX - 0.12) / 0.76)) * maxPan;
  const stride = -Math.abs(sin(time * 7.5)), detX = roomWide * (0.14 + worldX * 0.72), detY = h * 0.67 + stride * 4;
  const lanternX = detX + facing * 42, lanternY = detY - 22, flicker = 1 + sin(time * 11.3) * 0.05 + sin(time * 19.7) * 0.03;
  const near = pan - pan * PARALLAX;
  const sway = sin(time * 2.1) * 0.22 + sin(time * 3.7) * 0.07;
  const room = () => {
    ctx.drawImage(mRoom, 0, 0, roomWide, h);
    placed(ctx, scene.mSign, [1.25, sway, roomWide * 0.465 - 30 - sway * 4, 0, 1.25, h * 0.325]);
  };
  const detective = () => placed(ctx, scene.mDetective, [2.45 * facing, sin(time * 7.5) * 0.05, detX - 2.45 * facing * 32 - sin(time * 7.5) * 1.6, 0, 2.45, detY - 2.45 * 32]);
  const front = () => {
    ctx.drawImage(scene.mFgLeft, near - 6, h * 0.1, w * 0.36, h * 0.86);
    ctx.drawImage(scene.mFgRight, near + roomWide * 0.88, h * 0.56, w * 0.34, h * 0.44);
  };
  const light = () => {
    ctx.drawImage(scene.mSunbeam, roomWide * 0.56, h * 0.36, 196, h * 0.52);
    middle(ctx, mGlowWarm, lanternX, lanternY, 132 * flicker);
    middle(ctx, mGlowWarm, near + w * 0.22, h * 0.21, 88);
  };
  const dark = () => middle(ctx, mLanternMask, lanternX, lanternY, w * 1.95 * flicker);
  title(ctx, "Lantern & Glass", "The alley is wider than the screen, and the watch looks through a sliding window. Nearer things slide faster.", px);

  const k = 400 / h, left = (WIDE - roomWide * k) / 2;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, TOP, WIDE, 400);
  ctx.clip();
  ctx.translate(left, TOP);
  ctx.scale(k, k);
  room();
  ctx.fillStyle = "#0009";
  ctx.beginPath();
  ctx.rect(0, 0, roomWide, h);
  ctx.arc(pan + w / 2, h / 2, w / 2, 0, 2 * PI, true);
  ctx.fill();
  detective();
  ctx.globalAlpha = 0.85;
  front();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = BLUE;
  ctx.lineWidth = 2.5 * px / k;
  ctx.beginPath();
  ctx.arc(pan + w / 2, h / 2, w / 2, 0, 2 * PI);
  ctx.stroke();
  ctx.restore();

  const inWindow = (draw) => () => { ctx.translate(-pan, 0); draw(); }, side = 128, gap = (WIDE - 5 * side) / 4;
  [["1. Alley and sign", room], ["2. Detective", detective], ["3. Near things", front], ["4. Darkness", dark, "#8fa3bb"], ["5. Light", light]]
    .forEach(([name, draw, back], i) => drawLayer(ctx, { name, back, draw: inWindow(draw) }, [i * (side + gap), 484, side], w, px));
}

function shrine(ctx, scene, px) {
  const { mW: w, mH: h, mTime: time, mOrrery, mGlowWarm } = scene, pan = scene.mShrinePan + sin(time * 0.55) * 14;
  const ox = w / 2 + pan * 1.18, oy = h * 0.48 + sin(time * 1.9) * 8;
  const ring = (angle, wideX, wideY, scale) => () => {
    const c = cos(angle) * scale, s = sin(angle) * scale;
    placed(ctx, mOrrery, [c * wideX, -s, ox - (c * wideX - s) * 32, s * wideY, c * wideY, oy - (s + c) * wideY * 32]);
  };
  const parts = [
    { name: "1. Chamber", draw: () => ctx.drawImage(scene.mShrine, pan - 32, -32, w + 64, h + 64) },
    { name: "2. Darkness around the middle", back: "#8fa3bb", draw: () => middle(ctx, scene.mLanternMask, ox, oy, w * 1.55) },
    { name: "3. Beam", draw: () => ctx.drawImage(scene.mSunbeam, ox - 120, h * 0.14, 180, h * 0.56) },
    { name: "4. Ring, squashed flat", draw: ring(time * 0.85, 1, 0.56, 2.65) },
    { name: "5. The same ring, turning back", draw: ring(-time * 1.25, 0.72, 1, 1.95) },
    { name: "6. Glow, growing and shrinking", draw: () => middle(ctx, mGlowWarm, ox, oy, 108 + sin(time * 3.4) * 18) },
  ];
  title(ctx, "Astrolabe, inside", "Six flat layers, drawn in this order. The two rings are one picture, turned opposite ways.", px);
  const side = 244, gap = (WIDE - 3 * side) / 2;
  parts.forEach((part, i) => drawLayer(ctx, part, [i % 3 * (side + gap), TOP + trunc(i / 3) * (side + 42), side], w, px));
}

export default [{
  name: "How it works",
  size: ({ view }) => (view.mCloudwing ? [WIDE, TALL] : null),
  draw(ctx, { view }, px) {
    const { mScene } = view;
    if (mScene === CLOUDWING) cloudwing(ctx, view.mCloudwing, px);
    else if (mScene === NOIR) noir(ctx, view.mNoir, px);
    else if (mScene !== ASTROLABE) candlekeep(ctx, view.mCandlekeep, px);
    else if (view.mAstrolabe.mInShrine) shrine(ctx, view.mAstrolabe, px);
    else overworld(ctx, view.mAstrolabe, px);
  },
}];

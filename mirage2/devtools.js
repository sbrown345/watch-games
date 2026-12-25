const WIDE = 800, TALL = 650;
const TURN = 2 * Math.PI;
const INK = "#eef2ff", DIM = "#93a0c0", CAR = "#ff5b4f", SEEN = "#ffe07a";

function say(ctx, px, words, x, y, { colour = INK, align = "left", big = false } = {}) {
  ctx.font = `${big ? "bold " : ""}${Math.max(big ? 18 : 14, 11 * px)}px sans-serif`;
  ctx.textAlign = align;
  ctx.fillStyle = colour;
  ctx.fillText(words, x, y);
}

function dot(ctx, x, y, r, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TURN);
  ctx.fill();
}

function line(ctx, points, colour, width, close = false) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
  if (close) ctx.closePath();
  ctx.stroke();
}

function shape(ctx, points, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.fill();
}

function apart(ctx, draw) {
  ctx.save();
  draw();
  ctx.restore();
}

// Garmin lists a matrix by rows, a canvas by columns.
const matrix = ([a, b, x, c, d, y]) => new DOMMatrix([a, c, b, d, x, y]);
const through = (m, x, y) => { const p = m.transformPoint({ x, y }); return [p.x, p.y]; };
const corners = (m, w, h) => [[0, 0], [w, 0], [w, h], [0, h]].map(([x, y]) => through(m, x, y));

function put(ctx, picture, m) {
  apart(ctx, () => {
    ctx.imageSmoothingEnabled = false;
    ctx.transform(m.a, m.b, m.c, m.d, m.e, m.f);
    ctx.drawImage(picture, 0, 0);
  });
}

function island(ctx, scene, px) {
  const { mTrackAng: at, mSteerOff: steer, mModeBlend: over, mExplodeT: explode, mTime: time, mW: w, mH: h, mLayers: layers, mCar: car } = scene;
  const rx = 49 + steer, ry = 41 + steer * 0.8;
  const u = 80 + Math.cos(at) * rx, v = 80 + Math.sin(at) * ry;
  const facing = Math.atan2(-Math.cos(at) * ry, Math.sin(at) * rx) + Math.PI / 2;
  const yaw = facing * (1 - over) + time * 0.35 * over;
  const anchorU = u * (1 - over) + 80 * over, anchorV = v * (1 - over) + 80 * over;
  const anchorY = h * (0.68 - over * 0.11), scale = 3.15 - over * 0.85, squash = 0.54 + over * 0.16;
  const horizon = h * (0.24 - over * 0.14);
  const ground = new DOMMatrix().translate(w / 2, anchorY).scale(1, squash).rotate(-yaw * 180 / Math.PI).scale(scale).translate(-anchorU, -anchorV);

  say(ctx, px, "Five flat pictures and a car, painted bottom to top", 20, 30, { big: true });

  const zoom = 1.45, across = 380, down = 430;
  apart(ctx, () => {
    ctx.translate(20, 76);
    ctx.beginPath();
    ctx.rect(0, 0, across, down);
    ctx.fillStyle = "#166ea0";
    ctx.fill();
    ctx.clip();
    ctx.translate(across / 2, down / 2);
    ctx.scale(zoom, zoom);
    ctx.translate(-80, -80);
    for (const layer of layers) ctx.drawImage(layer, 0, 0);
    const back = ground.inverse(), rim = [];
    for (let i = 0; i <= 72; i++) {
      const y = h / 2 + Math.sin(i / 72 * TURN) * h / 2;
      rim.push(through(back, w / 2 + Math.cos(i / 72 * TURN) * w / 2, Math.max(horizon, y)));
    }
    ctx.beginPath();
    for (const [x, y] of rim) ctx.lineTo(x, y);
    ctx.closePath();
    ctx.rect(-200, -200, 600, 600);
    ctx.fillStyle = "#050a18a0";
    ctx.fill("evenodd");
    line(ctx, rim, SEEN, 2.5 * px / zoom, true);
    line(ctx, [[u, v], [u + Math.sin(facing) * 24, v - Math.cos(facing) * 24]], INK, 4 * px / zoom);
    dot(ctx, u, v, 7, INK);
    dot(ctx, u, v, 5, CAR);
  });
  say(ctx, px, "From above", 20, 64);
  say(ctx, px, "Inside the line: what the watch shows", 20, 530, { colour: SEEN });
  say(ctx, px, "The car, and the way it faces", 20, 554, { colour: CAR });

  const step = 82 + explode * 12, base = 545, cx = 560, small = 1.25;
  const place = (up) => new DOMMatrix().translate(cx, base - up).scale(1, 0.5).rotate(-yaw * 180 / Math.PI).scale(small).translate(-80, -80);
  const names = ["1  road", "2  grass", "4  bridge", "5  walls", "6  roofs"];
  layers.forEach((layer, i) => {
    const m = place((i + (i > 1 ? 1 : 0)) * step * 5 / 6), edge = corners(m, 160, 160);
    shape(ctx, edge, "#2a4a7a48");
    line(ctx, edge, "#7f9fd066", px, true);
    put(ctx, layer, m);
    say(ctx, px, names[i], 715, m.transformPoint({ x: 80, y: 80 }).y + 5);
  });
  const onCar = place(2 * step * 5 / 6), [carX, carY] = through(onCar, u, v);
  line(ctx, corners(onCar, 160, 160), CAR, px, true);
  line(ctx, [[carX, carY], through(place(step * 5 / 6), u, v)], CAR, px);
  car.forEach((slice, i) => put(ctx, slice, new DOMMatrix().translate(carX, carY - i * 3).scale(1, 0.5).rotate((facing - yaw) * 180 / Math.PI).translate(-24, -24)));
  say(ctx, px, "3  car", 715, onCar.transformPoint({ x: 80, y: 80 }).y + 5, { colour: CAR });
}

const STRIPS = 10, hue = (i, alpha = 1) => `hsl(${i * 33} 90% 65% / ${alpha})`;

function strips(band, map, { w, horizon, camX, camY, high, yaw, ceiling }) {
  const focal = w * 0.78, tops = band.mY0, ends = band.mY1;
  return tops.map((top, i) => {
    const end = ends[i], middle = (top + end) / 2, down = Math.max(3, ceiling ? horizon - middle : middle - horizon);
    const far = high * focal / down, across = focal / far, along = (ceiling ? 1 : -1) * down / far;
    const m = new DOMMatrix([-Math.sin(yaw) * across, Math.cos(yaw) * along, Math.cos(yaw) * across, Math.sin(yaw) * along, 0, 0]);
    const [x, y] = through(m, camX + Math.cos(yaw) * far, camY + Math.sin(yaw) * far);
    return { top, end, map, m: new DOMMatrix([m.a, m.b, m.c, m.d, w / 2 - x, middle - y]) };
  });
}

function trenchMap(ctx, px, picture, cuts, { w, camX, camY, yaw }, left, top) {
  const side = 270, zoom = 1.3;
  apart(ctx, () => {
    ctx.translate(left, top);
    ctx.beginPath();
    ctx.rect(0, 0, side, side);
    ctx.fillStyle = "#0c1226";
    ctx.fill();
    ctx.clip();
    ctx.translate(side / 2, side - 22);
    ctx.scale(zoom, zoom);
    ctx.rotate(-yaw - Math.PI / 2);
    ctx.translate(-camX, -camY);
    ctx.drawImage(picture, 0, 0);
    cuts.forEach(({ top: y0, end, m }, i) => {
      const back = m.inverse(), edge = [[0, y0], [w, y0], [w, end], [0, end]].map(([x, y]) => through(back, x, y));
      shape(ctx, edge, hue(i, 0.22));
      line(ctx, edge, hue(i), 2 * px / zoom, true);
    });
    dot(ctx, camX, camY, 5, INK);
    dot(ctx, camX, camY, 3.6, CAR);
  });
}

function trench(ctx, scene, px) {
  const { mW: w, mH: h, mTime: time, mYaw: yaw, mCamX: camX, mCamY: camY, mFloor: floor, mCeil: ceil } = scene;
  const high = 9.5 + Math.sin(time * 1.4) * 1.8, seen = { w, horizon: h / 2, camX, camY, yaw };
  const below = strips(scene.mFloorBand, floor, { ...seen, high }), above = strips(scene.mCeilBand, ceil, { ...seen, high: 19 - high, ceiling: true });
  say(ctx, px, "Two flat pictures, cut into strips, make a floor and a ceiling", 20, 30, { big: true });

  const zoom = 0.88, gap = 5, left = 20, top = 68;
  apart(ctx, () => {
    ctx.translate(left, top);
    ctx.scale(zoom, zoom);
    ctx.imageSmoothingEnabled = true;
    [...above.map((cut, i) => ({ ...cut, i, shift: (STRIPS - 1 - i) * gap })), ...below.map((cut, i) => ({ ...cut, i, shift: (STRIPS + i) * gap }))].forEach(({ top: y0, end, map, m, i, shift }) => {
      apart(ctx, () => {
        ctx.translate(0, shift);
        ctx.beginPath();
        ctx.rect(0, y0, w, end - y0);
        ctx.fillStyle = map === floor ? "#5e7690" : "#281e44";
        ctx.fill();
        ctx.clip();
        ctx.transform(m.a, m.b, m.c, m.d, m.e, m.f);
        ctx.drawImage(map, 0, 0);
      });
      ctx.fillStyle = hue(i);
      ctx.fillRect(w + 4, y0 + shift, 10, end - y0);
    });
  });
  say(ctx, px, "The screen, its strips pulled apart", left, 56);
  trenchMap(ctx, px, ceil, above, seen, 490, 68);
  trenchMap(ctx, px, floor, below, seen, 490, 368);
  say(ctx, px, "The ceiling picture", 490, 56);
  say(ctx, px, "The floor picture", 490, 356);
  say(ctx, px, "On the right, ahead is up and the dot is you.", 20, TALL - 40, { colour: DIM });
  say(ctx, px, "Each box is the piece that one strip shows.", 20, TALL - 18, { colour: DIM });
}

function kyoto(ctx, scene, px) {
  const { mW: w, mH: h, mTime: time, mTop: picture, mRippleBoost: boost, mBoat: boat, mBoatX, mBoatDir } = scene;
  const waterY = Math.trunc(h * 0.56), deep = h - waterY, wide = w / 233, tall = waterY / 136, gap = 8, left = 20, top = 48;
  const boatX = mBoatX * w, boatY = waterY - 22 + Math.sin(time * 2.4) * 2.5, boatWide = 1.55 * mBoatDir;
  say(ctx, px, "One picture, drawn again upside down in ten strips", 20, 30, { big: true });
  apart(ctx, () => {
    ctx.translate(left, top);
    ctx.drawImage(picture, 0, 0, w, waterY);
    put(ctx, boat, matrix([boatWide, 0, boatX - boatWide * 32, 0, 1.55, boatY - 31]));
  });

  const amp = 4.5 + boost * 9, middle = 640, stretch = 5;
  const wave = (i) => Math.sin(time * 3.8 + i * 0.95) * amp * (0.4 + (i + 0.5) / STRIPS);
  const rowOf = (i) => top + waterY + 30 + (i + 0.5) / STRIPS * deep + i * gap;
  for (let i = 0; i < STRIPS; i++) {
    const y0 = waterY + Math.trunc(deep * i / STRIPS), y1 = waterY + Math.trunc(deep * (i + 1) / STRIPS);
    const shear = Math.cos(time * 3.8 + i * 0.95) * 0.06 * (1 + boost), depth = (i + 0.5) / STRIPS;
    apart(ctx, () => {
      ctx.translate(left, top + 30 + i * gap);
      ctx.beginPath();
      ctx.rect(0, y0, w, y1 - y0);
      ctx.fillStyle = "#264866";
      ctx.fill();
      ctx.clip();
      put(ctx, picture, matrix([wide, shear, wave(i), 0, -tall * 0.88, waterY + tall * 0.88 * 136]));
      if (i < 4) put(ctx, boat, matrix([boatWide, shear, boatX + wave(i) * 1.2 - boatWide * 32, 0, -1.55 * 0.85, waterY + (waterY - boatY) * 0.85 + 1.55 * 0.85 * 20]));
      ctx.globalCompositeOperation = "multiply";
      ctx.fillStyle = `rgb(${[139 - 101 * depth, 178 - 106 * depth, 206 - 104 * depth].join(" ")})`;
      ctx.fillRect(0, y0, w, y1 - y0);
    });
  }
  const curve = [];
  for (let i = -0.4; i <= STRIPS - 0.6; i += 0.1) curve.push([middle + wave(i) * stretch, rowOf(i)]);
  line(ctx, [[middle, rowOf(-0.4)], [middle, rowOf(STRIPS - 0.6)]], "#5d6b8f", px);
  line(ctx, curve, "#6fd3ff", 2 * px);
  for (let i = 0; i < STRIPS; i++) {
    const x = middle + wave(i) * stretch, y = rowOf(i);
    line(ctx, [[middle, y], [x, y]], SEEN, 3 * px);
    dot(ctx, x, y, 5, SEEN);
  }
  say(ctx, px, "Above the water: the picture", 505, top + 20);
  say(ctx, px, "Below it: the same picture", 505, top + 44);
  say(ctx, px, "How far each strip slides", middle, top + waterY + 14, { align: "center", colour: SEEN });
  if (boost > 0) say(ctx, px, "Ripple!", middle, top + waterY - 10, { align: "center", big: true, colour: "#6fd3ff" });
}

function drift(ctx, scene, px) {
  const { mW: w, mH: h, mPosZ: pos, mPlayerX: side, mPalm: palm } = scene;
  const base = Math.trunc(pos), part = pos - base, bend = Math.sin(pos * 0.08) * 1.45, hill = Math.sin(pos * 0.11 + 1) * 34, horizon = h * 0.44 + hill;
  const ROAD = 0.72 / 0.45, KERB = ROAD * 1.18, SEGS = 11, eye = side * 1.4;
  const cuts = [];
  for (let i = SEGS; i >= 0; i--) {
    const z = Math.max(0.35, (i + 1 - part) * 1.35), rise = Math.sin((pos + z) * 0.14) * 12 * (1 - Math.min(1, z / 16));
    cuts.push({ i, z, x: bend * z * z * 0.065, rise, y: Math.min(h + 20, horizon + h * 0.14 / (z * 0.14 + 0.18) + rise) });
  }
  say(ctx, px, "No map: 11 slices of road, bent by a formula", 20, 30, { big: true });

  const zoom = 25, cx = 400, foot = 494, at = (x, z) => [cx + x * zoom, foot - z * zoom];
  apart(ctx, () => {
    ctx.beginPath();
    ctx.rect(20, 66, WIDE - 40, foot - 46);
    ctx.fillStyle = "#1c1230";
    ctx.fill();
    ctx.clip();
    for (let n = 1; n < cuts.length; n++) {
      const far = cuts[n - 1], near = cuts[n], light = (base + near.i) & 1, seen = near.y > far.y;
      const strip = (half, colour) => shape(ctx, [at(far.x - half, far.z), at(far.x + half, far.z), at(near.x + half, near.z), at(near.x - half, near.z)], colour);
      ctx.globalAlpha = seen ? 1 : 0.3;
      strip(40, light ? "#3a215e" : "#2d1a4c");
      strip(KERB, light ? "#f5efe6" : "#ee3c58");
      strip(ROAD, light ? "#2c2a42" : "#242236");
      if (!light) strip(ROAD * 0.05, "#52d8ff");
      if ((base + near.i) % 3 === 0 && 1.15 / near.z > 0.09) {
        const [x, y] = at(near.x + (((base + near.i) / 3) & 1 ? 1 : -1) * ROAD * 1.48, near.z);
        ctx.drawImage(palm, x - 20, y - 36, 40, 40);
      }
    }
    ctx.globalAlpha = 1;
    const seen = 1 / 0.9 / 1.15, end = 18;
    shape(ctx, [at(eye, 0), at(eye - seen * end, end), at(eye + seen * end, end)], "#ffe07a1c");
    line(ctx, [at(eye - seen * end, end), at(eye, 0), at(eye + seen * end, end)], SEEN, 1.5 * px);
    dot(ctx, ...at(eye, 0), 7, SEEN);
    const carZ = (h * 0.14 / (h * 0.78 - horizon) - 0.18) / 0.14, [x, y] = at(eye + side * 68 * carZ / (1.15 * w * 0.45), carZ);
    ctx.fillStyle = INK;
    ctx.fillRect(x - 10, y - 14, 20, 28);
    ctx.fillStyle = CAR;
    ctx.fillRect(x - 8, y - 12, 16, 24);
  });
  say(ctx, px, "The road from above", 20, 56);
  say(ctx, px, "What the watch sees", 190, 56, { colour: SEEN });
  say(ctx, px, "The car", 360, 56, { colour: CAR });

  const ground = 592, long = (WIDE - 80) / 17;
  for (let n = 1; n < cuts.length; n++) {
    const far = cuts[n - 1], near = cuts[n];
    shape(ctx, [[40 + near.z * long, 645], [40 + near.z * long, ground + near.rise * 3.5], [40 + far.z * long, ground + far.rise * 3.5], [40 + far.z * long, 645]], (base + near.i) & 1 ? "#f5efe6" : "#ee3c58");
  }
  say(ctx, px, "The same slices from the side, near to far: a second formula makes the hills", 20, 538);
}

function wyrm(ctx, scene, px) {
  const { mW: w, mH: h, mTime: now, mLean: lean, mBreath: breath, mTorso: torso, mWing: wing, mHead: head, mJaw: jaw, mSeg: seg, mFire: fire } = scene;
  const shake = breath > 0.1 ? 5 * breath : 0, midX = w / 2 + lean + Math.sin(now * 48) * shake, midY = h * 0.54 + Math.cos(now * 56) * shake * 0.8;
  const body = (t) => [midX + Math.sin(t * 1.4) * 14, midY + Math.sin(t * 2.6) * 10];
  const [cx, cy] = body(now);
  const tail = (n) => (t) => [cx + Math.sin(t * 2.2 - n * 0.42) * (12 + n * 11), cy + 46 + n * 15];
  const neck = (t) => [cx + Math.sin(t * 2.1) * 12, cy - 58];
  const skull = (t) => [cx + Math.sin(t * 2.1 + 0.5) * 18, cy - 96 + Math.cos(t * 2.6) * 6];
  const [headX, headY] = skull(now), chin = (t) => [headX, headY + 14 + breath * 22 + Math.abs(Math.sin(t * 1.9)) * 6];
  const still = (picture, scale, [x, y]) => ({ picture, m: matrix([scale, 0, x - scale * picture.width / 2, 0, scale, y - scale * picture.height / 2]) });
  const flap = Math.sin(now * 3.8), angle = -0.35 + flap * 0.42, cw = Math.cos(angle) * 2.45, sw = Math.sin(angle) * 2.45, slant = -sw + flap * 0.34;
  const tilt = Math.sin(now * 1.8) * 0.14, ch = Math.cos(tilt) * 2.15, sh = Math.sin(tilt) * 2.15;
  const parts = [
    ...[0, 1, 2, 3, 4, 5].map((n) => ({ ...still(seg, 1.65 - n * 0.15, tail(n)(now)), colour: "#6fd3ff" })),
    { picture: wing, m: matrix([cw, slant, cx + 22 - slant * 32, sw, cw, cy - 18 - cw * 32]), colour: CAR },
    { picture: wing, m: matrix([-cw, -slant, cx - 22 + slant * 32, sw, cw, cy - 18 - cw * 32]), colour: CAR },
    { ...still(torso, 2.2, [cx, cy]), colour: SEEN },
    { ...still(seg, 1.7, neck(now)), colour: "#6fd3ff" },
    { ...still(jaw, 1.95, chin(now)), colour: "#7ee08a" },
    { picture: head, m: matrix([ch, -sh, headX - ch * 32 + sh * 24, sh, ch, headY - sh * 32 - ch * 24]), colour: "#d99bff" },
  ];
  say(ctx, px, "Five pictures make a dragon of twelve parts, and sine waves move it", 20, 30, { big: true });

  apart(ctx, () => {
    const zoom = 1.2;
    ctx.translate(232, 56);
    ctx.scale(zoom, zoom);
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, w / 2, 0, TURN);
    ctx.fillStyle = "#171b2e";
    ctx.fill();
    ctx.globalAlpha = 0.75;
    for (const { picture, m } of parts) put(ctx, picture, m);
    ctx.globalAlpha = 1;
    for (const { picture, m, colour } of parts) line(ctx, corners(m, picture.width, picture.height), colour, 1.5 * px / zoom, true);
    if (breath > 0.05) for (let b = 0; b < 3; b++) {
      const x = headX + Math.sin(now * 9 + b) * 16, y = headY + 34 + (1 - breath + b * 0.22) * 155;
      ctx.globalCompositeOperation = "lighter";
      ctx.drawImage(fire, x - 48, y - 48);
      ctx.globalCompositeOperation = "source-over";
    }
    const joints = [...[5, 4, 3, 2, 1, 0].map(tail), body, neck, skull];
    line(ctx, joints.map((joint) => joint(now)), INK, 3 * px / zoom);
    for (const joint of [...joints, chin]) {
      const path = [];
      for (let t = 0; t <= 4.6; t += 0.08) path.push(joint(now + t));
      line(ctx, path, "#ffffffb0", 1.5 * px / zoom);
      dot(ctx, ...joint(now), 5, INK);
    }
  });

  [[head, "head", "#d99bff"], [jaw, "jaw", "#7ee08a"], [torso, "body", SEEN], [wing, "wing, used twice", CAR], [seg, "tail and neck, used 7 times", "#6fd3ff"]].forEach(([picture, name, colour], i) => {
    const y = 52 + i * 116, scale = 1.25;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(picture, 24, y, picture.width * scale, picture.height * scale);
    ctx.strokeStyle = colour;
    ctx.lineWidth = 1.5 * px;
    ctx.strokeRect(24, y, picture.width * scale, picture.height * scale);
    say(ctx, px, name, 24, y + picture.height * scale + 18, { colour });
  });
  say(ctx, px, "White: the joints, and the path each one swings along", 24, TALL - 10, { colour: DIM });
}

const hex = (colour) => `#${colour.toString(16).padStart(6, "0")}`;
const [STILL, FALL, POOL, FIRE, RUNES] = [
  { from: 0, to: 12, name: "Rock and moss: never change", mark: [70, 80, 105] },
  { from: 12, to: 20, name: "Waterfall: 8 colours go round", mark: [80, 190, 255] },
  { from: 20, to: 26, name: "Pool: 6 colours go round", mark: [70, 225, 160] },
  { from: 26, to: 30, name: "Flames: 4 colours go round", mark: [255, 110, 70] },
  { from: 30, to: 32, name: "Runes: 2 colours pulse", mark: [255, 215, 90] },
];

function byNumber(picture, palette) {
  const owner = new Map();
  for (const group of [STILL, FALL, POOL, FIRE, RUNES]) for (let i = group.from; i < group.to; i++) owner.set(palette[i], group);
  const copy = new OffscreenCanvas(picture.width, picture.height), pen = copy.getContext("2d", { willReadFrequently: true });
  pen.drawImage(picture, 0, 0);
  const pixels = pen.getImageData(0, 0, copy.width, copy.height), { data } = pixels;
  for (let i = 0; i < data.length; i += 4) {
    const { mark } = owner.get(data[i] << 16 | data[i + 1] << 8 | data[i + 2]) ?? STILL;
    data.set(mark, i);
  }
  pen.putImageData(pixels, 0, 0);
  return copy;
}

function loom(ctx, scene, px) {
  const { mPal: palette, mCavern: cavern, mTorchX, mTime: time, mW: w, mH: h } = scene, side = 372;
  say(ctx, px, "The picture never changes. Only its 32 colours do", 20, 30, { big: true });
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(cavern, 20, 74, side, side);
  ctx.drawImage(byNumber(cavern, palette), 408, 74, side, side);
  say(ctx, px, "The whole cavern, without the dark", 20, 64);
  say(ctx, px, "Which pixels each group of colours paints", 408, 64);
  const x = 20 + mTorchX * side, y = 74 + (0.56 + Math.cos(time * 1.4) * 24 / h) * side;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2 * px;
  ctx.beginPath();
  ctx.arc(x, y, 14, 0, TURN);
  ctx.stroke();
  say(ctx, px, "your light", x + 20, y + 5);

  const box = 34, row = (group, left, top) => {
    say(ctx, px, group.name, left, top - 8, { colour: `rgb(${group === STILL ? "147 160 192" : group.mark.join(" ")})` });
    for (let i = group.from; i < group.to; i++) {
      ctx.fillStyle = hex(palette[i]);
      ctx.fillRect(left + (i - group.from) * box, top, box - 3, box - 3);
    }
  };
  row(FALL, 20, 490);
  row(POOL, 320, 490);
  row(FIRE, 562, 490);
  row(STILL, 20, 570);
  row(RUNES, 562, 570);
}

const TRICKS = [["mHighland", island], ["mTrench", trench], ["mKyoto", kyoto], ["mOutrun", drift], ["mDragon", wyrm], ["mLoom", loom]];

export default [{
  name: "The trick",
  size: ({ view }) => (view.mHighland ? [WIDE, TALL] : null),
  draw(ctx, { view }, px) {
    const [field, show] = TRICKS[view.mScene];
    ctx.fillStyle = "#0a0f20";
    ctx.fillRect(0, 0, WIDE, TALL);
    show(ctx, view[field], px);
  },
}];

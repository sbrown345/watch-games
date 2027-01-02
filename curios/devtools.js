const WIDE = 800, TALL = 600, TURN = 2 * Math.PI;
const INK = "#f0e8dc", DIM = "#a09484", LIT = "#ffb95c", COOL = "#7fd0ff";

function say(ctx, px, words, x, y, colour = DIM, big = false) {
  ctx.font = `${big ? "bold " : ""}${Math.max(big ? 19 : 14, 11 * px)}px sans-serif`;
  ctx.fillStyle = colour;
  ctx.fillText(words, x, y);
}

function frame(ctx, px, x, y, wide, tall, colour = LIT) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = 2.5 * px;
  ctx.strokeRect(x, y, wide, tall);
}

function line(ctx, px, colour, ...points) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = 1.5 * px;
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.stroke();
}

function dot(ctx, x, y, r, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TURN);
  ctx.fill();
}

function back(ctx, x, y, wide, tall) {
  ctx.fillStyle = "#2c2a34";
  ctx.fillRect(x, y, wide, tall);
}

// Every picture in a set, in a grid, with the ones in use framed.
function sheet(ctx, px, pictures, used, x, y, across, wide, tall) {
  pictures.forEach((picture, i) => {
    const left = x + (i % across) * (wide + 6), top = y + Math.floor(i / across) * (tall + 6);
    back(ctx, left, top, wide, tall);
    const fit = Math.min(wide / picture.width, tall / picture.height);
    ctx.drawImage(picture, left + (wide - picture.width * fit) / 2, top + (tall - picture.height * fit) / 2, picture.width * fit, picture.height * fit);
    if (used(i)) frame(ctx, px, left, top, wide, tall);
  });
}

const wrap = (value, size) => ((value % size) + size) % size;

function tunnel(ctx, px, curio, { BANDS }, { PLAIN_AWAY, STRIDES_PER_CELL }) {
  const { mRings: { albums }, mStride, mThing: thing, mLantern: lantern, mWave: wave } = curio;
  const pictures = [albums[0].pictures], at = mStride / STRIDES_PER_CELL, first = Math.floor(at), part = at - first, near = 40, unit = 96;
  say(ctx, px, `From the side. Each block is one ready-made ring, lit by a palette ${lantern ? "for its distance" : "that the sound wave picks"}.`, 20, 62);
  const shown = [0, 1, 2, 3, 4, 5, 6].map((i) => PLAIN_AWAY.findIndex((away) => away >= i - part - 0.001));
  for (let i = 0; i <= 6; i++) {
    const x = near + (i - part) * unit, gate = (first + i) % 4 === 0;
    ctx.fillStyle = lantern ? `hsl(32 55% ${Math.max(8, 52 - i * 7)}%)` : "#16303a";
    ctx.fillRect(Math.max(20, x), 90, unit - 4, 90);
    say(ctx, px, gate ? "arch" : (first + i) % 4 === 2 ? "candles" : "plain", Math.max(24, x + 6), 110, INK);
  }
  if (!lantern) line(ctx, px, COOL, [near + wave / BANDS * unit, 84], [near + wave / BANDS * unit, 190]);
  dot(ctx, near + thing * unit, 160, 8, "#ff5b4f");
  dot(ctx, near, 160, 8, LIT);
  say(ctx, px, "you", near - 12, 200, LIT);
  say(ctx, px, `The ${pictures[0].length} pictures of a plain ring, one for each of the ${STRIDES_PER_CELL} strides through a cell near you. Framed: on show now.`, 20, 236);
  sheet(ctx, px, pictures[0], (s) => shown.includes(s), 20, 250, 15, 46, 42);
}

function crypt(ctx, px, curio, { CRYPT_ROWS }) {
  const { mBack, mFront, mX, mY } = curio;
  say(ctx, px, "First this", 20, 62);
  ctx.drawImage(mBack, 20, 74, 370, 370);
  say(ctx, px, "then the walker, then the parts nearer than they are", 410, 62);
  back(ctx, 410, 74, 370, 370);
  if (mY > CRYPT_ROWS[0]) ctx.drawImage(mFront, 410, 74, 370, 370);
  say(ctx, px, "Both are the same picture. Its numbers hold a depth and a colour, so a palette can hide everything behind the walker.", 20, 474);
  say(ctx, px, `The walker is ${mY.toFixed(1)} cells in and ${Math.abs(mX).toFixed(1)} to the ${mX < 0 ? "left" : "right"}. START colours each depth.`, 20, 500, INK);
}

function shaft(ctx, px, curio, { GAP, LEVEL_LONG, RAY_LIMIT, RAY_ROWS }) {
  const { mFloors: floors, mZ, mY, mPitch, mLoop } = curio;
  const cell = 24, top = 330, at = (z, y) => [20 + z * cell, top - y * cell];
  say(ctx, px, "The level from the side. One ray for each row of the screen, so a tilt costs nothing.", 20, 62);
  for (let z = 0; z < LEVEL_LONG; z++) for (let y = 0; y < 11; y++) {
    const open = y >= floors[z] && y < floors[z] + GAP;
    ctx.fillStyle = open ? "#1a2238" : "#75563c";
    ctx.fillRect(20 + z * cell, top - (y + 1) * cell, cell - 1, cell - 1);
  }
  const pitch = mPitch + (mLoop > 0 ? TURN - mLoop : 0), c = Math.cos(pitch), s = Math.sin(pitch);
  for (let row = 0; row < RAY_ROWS; row += 2) {
    const tilt = 1 - (2 * row + 1) / RAY_ROWS, rz = c - s * tilt, ry = s + c * tilt;
    let away = 0;
    while (away < RAY_LIMIT) {
      const z = Math.floor(mZ + rz * away), y = Math.floor(mY + ry * away) - floors[z + LEVEL_LONG];
      if (y < 0 || y >= GAP) break;
      away += 0.04;
    }
    line(ctx, px * 0.6, "#ffb95ca0", at(mZ, mY), at(mZ + rz * away, mY + ry * away));
  }
  dot(ctx, ...at(mZ, mY), 6, COOL);
}

function tower(ctx, px, curio, { STAIRS_ROUND, TOWER_STEPS, TOWER_SYMMETRY }) {
  const step = Math.floor(wrap(-curio.mClimb / STAIRS_ROUND * TOWER_SYMMETRY, 1) * TOWER_STEPS) % TOWER_STEPS;
  say(ctx, px, "Four storeys, sixteen pictures each. They cover an eighth of a turn, and the rest looks the same.", 20, 62);
  curio.mStoreys.forEach((turns, k) => sheet(ctx, px, turns, (s) => s === step, 20, 76 + k * 88, 8, 90, 38));
  say(ctx, px, "The thirteen views of a stair. Only the front half of the spiral is ever drawn.", 20, 452);
  sheet(ctx, px, curio.mStairs, () => false, 20, 466, 13, 53, 40);
}

function village(ctx, px, curio, { LAND_CHUNK, LAND_ROWS, LOG_RADIUS }) {
  say(ctx, px, "The whole village, laid flat. The frame is the part wrapped over the log now.", 20, 62);
  const zoom = 0.49, tall = LAND_ROWS * zoom;
  ctx.save();
  ctx.beginPath();
  ctx.rect(40, 76, 384 * zoom, tall);
  ctx.clip();
  curio.mLand.forEach((part, i) => ctx.drawImage(part, 40, 76 + i * LAND_CHUNK * zoom, part.width * zoom, part.height * zoom));
  const from = curio.mAt + curio.mRows[0], long = curio.mRows.at(-1) - curio.mRows[0];
  for (const y of [wrap(from, LAND_ROWS), wrap(from, LAND_ROWS) - LAND_ROWS]) frame(ctx, px * 2, 41, 76 + y * zoom, 384 * zoom - 2, long * zoom);
  ctx.restore();
  const x = 560, y = 330, r = 170;
  dot(ctx, x, y, r, "#3e5a30");
  for (let i = 0; i < curio.mRows.length; i++) {
    const a = curio.mRows[i] / LOG_RADIUS;
    dot(ctx, x + Math.sin(-a) * r, y - Math.cos(a) * r, 3 * px, LIT);
  }
  say(ctx, px, "Equal steps round the log become", 480, 540);
  say(ctx, px, "thinner and thinner rows at the horizon.", 480, 560);
}

function ridges(ctx, px, curio) {
  const first = Math.floor(curio.mAt);
  say(ctx, px, "Eight slices of one landscape. Flying forward only makes them bigger. Framed: the nearest.", 20, 62);
  sheet(ctx, px, curio.mCards, (k) => k === (first + 1) * 5 % 8, 20, 76, 2, 377, 95);
  say(ctx, px, "Nine pictures of the plane, one for each tilt.", 20, 512);
  sheet(ctx, px, curio.mPlane, () => false, 20, 524, 9, 78, 50);
}

function planet(ctx, px, curio) {
  const put = (picture, x, y, side, turn) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(turn);
    ctx.drawImage(picture, -side / 2, -side / 2, side, side);
    ctx.restore();
  };
  say(ctx, px, "The hills turn at 0.4 of the speed of the ground, so they seem further away. The circle is the watch.", 20, 62);
  put(curio.mHills, 400, 400, 500, curio.mTurn * 0.4);
  put(curio.mGround, 400, 400, 460, curio.mTurn);
  ctx.strokeStyle = LIT;
  ctx.lineWidth = 2.5 * px;
  ctx.beginPath();
  ctx.arc(400, 226, 156, 0, TURN);
  ctx.stroke();
}

function city(ctx, px, curio, { CITY_STEPS, PLAN }) {
  const step = wrap(Math.round(curio.mTurn / (Math.PI / 2) * CITY_STEPS), CITY_STEPS);
  say(ctx, px, "Seven kinds of block, from the one side in use. The cars and windows are palette numbers.", 20, 62);
  sheet(ctx, px, curio.mBlocks.map((turns) => turns[step]), () => false, 20, 76, 7, 102, 150);
  say(ctx, px, "All sixteen sides of one block. After a quarter turn they start again.", 20, 262);
  sheet(ctx, px, curio.mBlocks[2], (s) => s === step, 20, 276, 16, 42, 66);
  const colours = ["#8a3a28", "#5a6a90", "#8a90a0", "#a09a88", "#3a5a90", "#3c7a3c", "#24262c"];
  say(ctx, px, "The street plan", 20, 372);
  curio.mPlan.forEach((kind, i) => {
    ctx.fillStyle = colours[kind];
    ctx.fillRect(20 + (i % PLAN) * 17, 384 + Math.floor(i / PLAN) * 17, 16, 16);
  });
  dot(ctx, 20 + wrap(curio.mX, PLAN) * 17, 384 + wrap(curio.mY, PLAN) * 17, 5, LIT);
}

function doorways(ctx, px, curio, globals, { HALL_FROM, HALL_MIDDLES, STRIDES_PER_CELL }) {
  const away = Math.max(HALL_FROM, curio.mStrides / STRIDES_PER_CELL);
  say(ctx, px, `You are ${away.toFixed(1)} cells from the arch. The hall is four pictures, cut by depth.`, 20, 62);
  curio.mLayers.forEach((picture, k) => {
    const x = 20 + (k % 2) * 390, y = 84 + Math.floor(k / 2) * 250;
    back(ctx, x, y, 370, 210);
    const fit = Math.min(370 / picture.width, 210 / picture.height);
    ctx.drawImage(picture, x + (370 - picture.width * fit) / 2, y + (210 - picture.height * fit) / 2, picture.width * fit, picture.height * fit);
    say(ctx, px, `${HALL_MIDDLES[k].toFixed(1)} cells past the arch: drawn at ${((HALL_FROM + HALL_MIDDLES[k]) / (away + HALL_MIDDLES[k])).toFixed(2)} of full size`, x, y + 230, INK);
  });
}

function drive(ctx, px, curio, { HOUSE_GAP }) {
  const { mAt, mLane, mHouses } = curio, first = Math.floor(mAt / HOUSE_GAP), part = mAt - first * HOUSE_GAP;
  const x0 = 200, y0 = 560, unit = 58;
  say(ctx, px, "The street from above. The number is which of sixteen views each house shows.", 20, 62);
  ctx.fillStyle = "#24283a";
  ctx.fillRect(x0 - 1.3 * unit, 80, 2.6 * unit, 490);
  for (let i = 1; i <= 6; i++) for (const side of [-1, 1]) {
    const away = i * HOUSE_GAP - part + 0.4, off = side * 2 - mLane;
    const view = Math.floor(wrap(-Math.atan2(off, away) / (Math.PI / 2) * 16 + 0.5, 16));
    const x = x0 + side * 2 * unit, y = y0 - away * unit;
    line(ctx, px * 0.6, "#ffb95c60", [x0 + mLane * unit, y0], [x, y]);
    ctx.fillStyle = "#6a7ab0";
    ctx.fillRect(x - 26, y - 26, 52, 52);
    say(ctx, px, String(view), x - 8, y + 5, INK);
  }
  dot(ctx, x0 + mLane * unit, y0, 8, LIT);
  sheet(ctx, px, mHouses[2], () => false, 420, 80, 4, 86, 116);
}

function arena(ctx, px, curio) {
  say(ctx, px, "The floor by itself. A scorch mark is painted into it once and costs nothing after that.", 20, 62);
  ctx.drawImage(curio.mFloor, 20, 76, 470, 470);
  say(ctx, px, "A burst is one of four pictures,", 520, 90);
  say(ctx, px, "turned, stretched and tinted.", 520, 110);
  sheet(ctx, px, curio.mBursts, () => false, 520, 124, 2, 120, 120);
  say(ctx, px, "START sweeps the floor.", 520, 410, INK);
}

function focus(ctx, px, curio) {
  say(ctx, px, `The lens is set to ${curio.mAt.toFixed(1)}. Each layer shows the framed one of its three pictures.`, 20, 62);
  curio.mLayers.forEach((set, layer) => {
    const level = Math.min(2, Math.floor(Math.abs(curio.mAt - layer) * 1.3 + 0.3));
    say(ctx, px, `${layer}: ${["city", "lantern", "flowers"][layer]}`, 20, 90 + layer * 170, INK);
    sheet(ctx, px, set, (k) => k === level, 130, 76 + layer * 170, 3, 200, 160);
  });
}

const TRICKS = [
  ["Rings of a corridor, and light as a list of colours", tunnel], ["Hiding things by depth, without a depth buffer", crypt], ["A raycaster on its side", shaft],
  ["An eighth of a tower is enough", tower], ["A village wrapped round a log", village], ["Mountains cut into cards", ridges], ["Two turning pictures", planet],
  ["A city of ready-made blocks", city], ["Postcards from inside the next room", doorways], ["Houses that turn to face you", drive], ["A floor that remembers", arena], ["A lens made of three blurs", focus],
];

export default [{
  name: "The trick",
  size: ({ view }) => (view.mCurio ? [WIDE, TALL] : null),
  draw(ctx, { view, module }, px) {
    const [title, show] = TRICKS[view.mAt];
    ctx.fillStyle = "#17141a";
    ctx.fillRect(0, 0, WIDE, TALL);
    say(ctx, px, title, 20, 32, INK, true);
    ctx.imageSmoothingEnabled = true;
    show(ctx, px, view.mCurio, module("globals"), module("Baked"));
  },
}];

const WIDE = 800, TALL = 650;
const YAWS = 36, ROWS = 6, TURN_STEP = 2 * Math.PI / YAWS, TILT_STEP = 0.2094, MOST_BENT = 0.8;
const TABLE_RADIUS = 1.95;
const FEW = 6, PEEL_NUMBERS = 2;
const BIGGER = 3;
const KINDS = [["Chest", "#ff9d5c"], ["Crown", "#ff5f7a"], ["Goblet", "#ffd84a"], ["Vase", "#6fb4ff"], ["Coins", "#8ee07a"]];
const INK = "#fff3da", DIM = "#a3978c", EYE = "#7fffd4", LAMP = "#ffd884";

function say(ctx, px, words, x, y, { colour = INK, align = "left", big = false } = {}) {
  ctx.font = `${big ? "bold " : ""}${Math.max(big ? 18 : 14, 11 * px)}px sans-serif`;
  ctx.textAlign = align;
  ctx.fillStyle = colour;
  ctx.fillText(words, x, y);
}

function line(ctx, points, colour, width) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.stroke();
}

function dot(ctx, x, y, r, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.fill();
}

// Yaw 0 looks from the front of the table, which is at the bottom here.
const towards = (yaw) => [Math.sin(yaw), Math.cos(yaw)];

function table(ctx, view, scene, props, px) {
  const cx = 222, cy = 292, unit = 80, yaw = view.mYaw, [dx, dy] = towards(yaw), at = (x, y) => [cx + x * unit, cy - y * unit];
  const side = TABLE_RADIUS * unit;
  ctx.drawImage(scene.mTable, cx - side, cy - side, side * 2, side * 2);
  dot(ctx, cx, cy, side, "#1a120ca8");
  const shadow = scene.mShadow;
  for (const prop of props) {
    const [x, y] = at(prop.shadowX, prop.shadowY), wide = prop.shadowPart * shadow.width * unit;
    ctx.drawImage(shadow, x, y, wide, wide);
  }

  const [lookX, lookY] = at(...view.mAt), half = scene.mMiddleX / (scene.mUnit * view.mZoom) * unit, far = 2.55 * unit;
  ctx.save();
  ctx.beginPath();
  ctx.rect(cx - 212, cy - 212, 424, 424);
  ctx.clip();
  for (const s of [-1, 1]) line(ctx, [[lookX + s * dy * half - dx * 500, lookY - s * dx * half - dy * 500], [lookX + s * dy * half + dx * 500, lookY - s * dx * half + dy * 500]], EYE, 1.5 * px);
  ctx.restore();

  for (const prop of props) {
    const [name, colour] = KINDS[prop.kind.mKind], [x, y] = at(prop.x, prop.y), r = prop.kind.half * prop.size * 0.66 * unit, shown = prop.mShown % YAWS;
    dot(ctx, x, y, r, "#120d14a0");
    for (let i = 0; i < YAWS; i++) {
      const [tx, ty] = towards(i * TURN_STEP + prop.mSpin), used = i === shown;
      line(ctx, [[x + tx * r * (used ? 0.15 : 0.84), y + ty * r * (used ? 0.15 : 0.84)], [x + tx * r * (used ? 1.12 : 1), y + ty * r * (used ? 1.12 : 1)]], used ? colour : "#ffffff60", used ? 4 : 1);
    }
    if (props.length <= FEW) say(ctx, px, name, x, y - r - 5, { align: "center", colour });
  }

  const mx = lookX - cx, my = lookY - cy, along = mx * dx + my * dy, back = Math.sqrt(along * along - mx * mx - my * my + far * far) - along;
  const eye = [lookX + dx * back, lookY + dy * back];
  dot(ctx, ...eye, 9, EYE);
  line(ctx, [eye, [eye[0] - dx * 26, eye[1] - dy * 26]], EYE, 4);
  say(ctx, px, "you", eye[0] + (dx < 0 ? -14 : 14), eye[1] + 5, { colour: EYE, align: dx < 0 ? "right" : "left" });

  const hung = scene.lampAt, [lx, ly] = towards(scene.mLampYaw), lamp = hung ? at(...hung) : [cx + lx * far, cy + ly * far];
  const glow = ctx.createRadialGradient(...lamp, 0, ...lamp, 26);
  glow.addColorStop(0, "#fff4cc");
  glow.addColorStop(0.35, LAMP);
  glow.addColorStop(1, "#ffd88400");
  dot(ctx, ...lamp, 26, glow);
  say(ctx, px, "lamp", lamp[0], lamp[1] - 16, { colour: LAMP, align: "center" });
}

// How far each corner of a prop's mesh moves, in pixels of its picture, as Prop.drawWhole() and drawCells() work it out.
function mesh(prop, kind) {
  const { cells, box, side } = kind, pull = kind.pulls[prop.mShown], within = (v, most) => Math.max(-most, Math.min(most, v));
  const turn = within(prop.mTurn, TURN_STEP * MOST_BENT), tilt = within(prop.mTilt, TILT_STEP * MOST_BENT), corners = [];
  for (let j = 0; j <= cells; j++) for (let i = 0; i <= cells; i++) {
    const x = box[2] * i / cells, y = box[3] * j / cells, u = x + box[0] - side / 2, v = y + box[1] - side / 2, p = corners.length * 4;
    const moved = cells === 1
      ? [turn * (pull[0] * u + pull[1] * v + pull[2]) + tilt * (pull[6] * u + pull[7] * v + pull[8]), turn * (pull[3] * u + pull[4] * v + pull[5]) + tilt * (pull[9] * u + pull[10] * v + pull[11])]
      : [pull[p] * turn + pull[p + 2] * tilt, pull[p + 1] * turn + pull[p + 3] * tilt];
    corners.push([x, y, ...moved]);
  }
  return corners;
}

function bent(ctx, px, prop, kind, picture, left, top, scale) {
  const { cells, box } = kind, wide = box[2] / cells, high = box[3] / cells, corners = mesh(prop, kind);
  const at = (n) => { const [x, y, mx, my] = corners[n]; return [left + (x + mx * BIGGER) * scale, top + (y + my * BIGGER) * scale]; };
  const around = (j, i) => { const n = j * (cells + 1) + i; return [n, n + 1, n + cells + 1, n + cells + 2].map(at); };
  ctx.imageSmoothingEnabled = true;
  for (let j = 0; j < cells; j++) for (let i = 0; i < cells; i++) {
    const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = around(j, i);
    ctx.save();
    ctx.transform((x1 + x3 - x0 - x2) / 2 / wide, (y1 + y3 - y0 - y2) / 2 / wide, (x2 + x3 - x0 - x1) / 2 / high, (y2 + y3 - y0 - y1) / 2 / high, (x0 + x1 + x2 + x3) / 4, (y0 + y1 + y2 + y3) / 4);
    ctx.drawImage(picture, i * wide, j * high, wide, high, -wide / 2, -high / 2, wide, high);
    ctx.restore();
  }
  ctx.strokeStyle = "#ffffff50";
  ctx.lineWidth = px;
  ctx.setLineDash([4, 4]);
  ctx.strokeRect(left, top, box[2] * scale, box[3] * scale);
  ctx.setLineDash([]);
  const [, colour] = KINDS[kind.mKind];
  for (let j = 0; j < cells; j++) for (let i = 0; i < cells; i++) {
    const [a, b, c, d] = around(j, i);
    line(ctx, [a, b, d, c, a], colour, 1.5 * px);
  }
}

const hex = (colour) => `#${(colour & 0xffffff).toString(16).padStart(6, "0")}`;

function steps(ctx, prop, unlit, px) {
  const { kind } = prop, [name, colour] = KINDS[kind.mKind], picture = prop.mPaint, numbers = kind.mHeld[prop.mShown], palette = prop.mTable;
  const left = 470, top = 90, fit = 112 / Math.max(kind.box[2], kind.box[3]), wide = kind.box[2] * fit, high = kind.box[3] * fit;
  say(ctx, px, `How the ${name.toLowerCase()} gets its picture`, left, 62, { colour });
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(numbers, left, top, wide, high);
  ctx.drawImage(picture, left + 206, top, wide, high);
  palette.slice(1).forEach((c, i) => {
    ctx.fillStyle = hex(c);
    ctx.fillRect(left + 126 + (i % 11) * 6, top + 4 + Math.floor(i / 11) * 4.5, 6, 4.5);
  });
  say(ctx, px, "numbers", left + 56, top + 132, { align: "center" });
  say(ctx, px, unlit ? "+ no lamp," : "+ lamp's", left + 159, top + 132, { align: "center", colour: LAMP });
  say(ctx, px, "255 colours", left + 159, top + 149, { align: "center", colour: LAMP });
  say(ctx, px, unlit ? "= the numbers" : "= lit picture", left + 262, top + 132, { align: "center" });

  const degrees = (angle) => `${Math.abs(angle * 180 / Math.PI).toFixed(1)}°`;
  bent(ctx, px, prop, kind, picture, left + 18, 300, 186 / Math.max(kind.box[2], kind.box[3]));
  const beside = left + 232;
  say(ctx, px, "You moved", beside, 306);
  say(ctx, px, `${degrees(prop.mTurn)} round`, beside, 330, { colour });
  say(ctx, px, `${degrees(prop.mTilt)} ${prop.mTilt < 0 ? "down" : "up"}`, beside, 350, { colour });
  say(ctx, px, "since it was", beside, 374);
  say(ctx, px, "taken, so it", beside, 392);
  say(ctx, px, "gets bent.", beside, 410);
  say(ctx, px, `Drawn ${BIGGER} times`, beside, 442, { colour: DIM });
  say(ctx, px, "too big", beside, 460, { colour: DIM });
}

function album(ctx, props, px) {
  const left = 20, top = 556, wide = (WIDE - 40) / YAWS, high = 13;
  say(ctx, px, "Each treasure has 216 pictures: 36 directions across, 6 heights up. Lit: the ones on the watch now", left, 542);
  ctx.fillStyle = "#ffffff14";
  for (let row = 0; row < ROWS; row++) for (let i = 0; i < YAWS; i++) ctx.fillRect(left + i * wide, top + row * high, wide - 2, high - 2);
  const lit = new Map();
  for (const { mShown, kind } of props) if (mShown >= 0) lit.set(mShown, (lit.get(mShown) ?? new Set()).add(kind.mKind));
  for (const [shown, kinds] of lit) [...kinds].forEach((kind, n) => {
    const slot = (wide - 2) / kinds.size;
    ctx.fillStyle = KINDS[kind][1];
    ctx.fillRect(left + shown % YAWS * wide + n * slot, top + (ROWS - 1 - Math.floor(shown / YAWS)) * high, slot, high - 2);
  });
}

export default [{
  name: "Table",
  size: ({ views: [view] }) => (view.mReady ? [WIDE, TALL] : null),
  draw(ctx, { views: [view] }, px) {
    const scene = view.mScene, props = scene.props;
    ctx.fillStyle = "#141014";
    ctx.fillRect(0, 0, WIDE, TALL);
    say(ctx, px, "Nothing here is 3D: every treasure is a flat picture, taken from your side", 20, 30, { big: true });
    table(ctx, view, scene, props, px);
    const shown = view.mChosen ?? scene.mStanding[0];
    if (shown.mTable) steps(ctx, shown, scene.peeled === PEEL_NUMBERS, px);
    album(ctx, props, px);
  },
}];

const IVORY = "#f2e8d2", GILT = "#c8a050", SIGNAL_RED = "#d8261c", QUIET = "#8b97b5";
const SLEEP_IVORY = "#b8ac96", SLEEP_GILT = "#8a6a30", SLEEP_INWARDS = 0.12;
// From drawSleep, as shares of the dial's radius.
const MINUTE_TIP = 0.86, MARK = [0.87, 0.93], MARK_HALF = 0.01, DATE_Y = 0.34;
// From drawSeconds.
const DISC = 0.058;
const SIDE = 440, PAD = 20, TALL = 580;

const hex = (colour) => `#${colour.toString(16).padStart(6, "0")}`;
const middle = ([ax, ay], [bx, by]) => [(ax + bx) / 2, (ay + by) / 2];

function shape(ctx, points) {
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.closePath();
}

function dots(ctx, points, r) {
  for (const [x, y] of points) ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
}

function write(ctx, text, x, y, colour = "#fff", size = 17, align = "left") {
  ctx.fillStyle = colour;
  ctx.font = `${size}px sans-serif`;
  ctx.textAlign = align;
  ctx.fillText(text, x, y);
}

function circle(ctx, x, y, r, colour, wide = 1) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = wide;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.stroke();
}

// The app keeps a hand's four corners, so its angle and its length come back out of them.
function measure(points, cx, cy) {
  const from = middle(points[0], points[3]), to = middle(points[1], points[2]);
  const angle = Math.atan2(to[0] - from[0], from[1] - to[1]), s = Math.sin(angle), c = Math.cos(angle);
  const upright = points.map(([x, y]) => [(x - cx) * c + (y - cy) * s, (x - cx) * s - (y - cy) * c]);
  return { angle: (angle + 2 * Math.PI) % (2 * Math.PI), upright, back: upright[0][1], tip: upright[1][1] };
}

function turned(ctx, cx, cy, r, angle, colour) {
  ctx.setLineDash([5, 5]);
  ctx.strokeStyle = colour;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx, cy - r - 8);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.arc(cx, cy, r, -Math.PI / 2, angle - Math.PI / 2);
  ctx.stroke();
}

function fourPoints(ctx, x, y, hand, points, colour, name) {
  const { angle, upright, back, tip } = hand, scale = 290 / (tip - back), foot = y + 88 + tip * scale, left = x + 60;
  const at = upright.map(([across, along]) => [left + across * scale, foot - along * scale]);
  write(ctx, `A hand is 4 points: the ${name} hand now`, x, y, "#fff", 19);
  write(ctx, "Upright", left, y + 62, QUIET, 15, "center");
  ctx.fillStyle = colour;
  shape(ctx, at);
  ctx.fill();
  ctx.strokeStyle = colour;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#fff";
  dots(ctx, at, 3);
  circle(ctx, left, foot, 5, "#fff", 2);
  write(ctx, "centre", left + 14, foot + 5, QUIET, 15);
  write(ctx, `turned ${Math.round(angle * 180 / Math.PI)}°`, x + 150, y + 118, colour, 22);
  write(ctx, "from 12 o'clock", x + 150, y + 142, QUIET, 15);
  points.forEach(([px, py], i) => write(ctx, `${Math.round(px)}, ${Math.round(py)}`, x + 150, y + 184 + i * 25, "#fff", 17));
  write(ctx, "its corners on the screen", x + 150, y + 288, QUIET, 15);
}

function awake(ctx, view) {
  const { mCx: cx, mCy: cy, mR: r, mTicks: ticks, mFacets: facets, mFacetColors: colours, mHand: points } = view, hand = measure(points, cx, cy);
  circle(ctx, cx, cy, r - 4, GILT, 2);
  ctx.lineWidth = 1;
  for (const [i, polygon] of [...ticks, ...facets].entries()) {
    ctx.fillStyle = i < ticks.length ? "#f2e8d270" : hex(colours[i - ticks.length]);
    shape(ctx, polygon);
    ctx.fill();
    ctx.fillStyle = "#5ab0ff";
    dots(ctx, polygon, 1.4);
  }
  turned(ctx, cx, cy, r * 0.62, hand.angle, SIGNAL_RED);
  ctx.fillStyle = SIGNAL_RED;
  shape(ctx, points);
  ctx.fill();
  ctx.fillStyle = "#fff";
  dots(ctx, points, 3);
  ctx.fillStyle = SIGNAL_RED;
  ctx.beginPath();
  ctx.arc(...middle(points[1], points[2]), DISC * r, 0, 2 * Math.PI);
  ctx.fill();

  return (side) => {
    write(ctx, "Built once, when the face opens", side, 42, "#fff", 19);
    write(ctx, `${ticks.length} ticks and ${facets.length} facets. Blue dots are their corners.`, side, 68, QUIET, 16);
    fourPoints(ctx, side, 118, hand, points, SIGNAL_RED, "seconds");
    write(ctx, "The hour and minute hands use the same 4 points", side, 530, QUIET, 16);
    write(ctx, "just before it, so nothing new is made each second.", side, 554, QUIET, 16);
  };
}

function marks(ctx, cx, cy, r) {
  for (let i = 0; i < 12; i++) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(i * Math.PI / 6);
    ctx.fillRect(-MARK_HALF * r, -MARK[1] * r, 2 * MARK_HALF * r, (MARK[1] - MARK[0]) * r);
    ctx.restore();
  }
}

function asleep(ctx, view) {
  const { mCx: cx, mCy: cy, mR: full, mHand: points, mBurnsIn: guarded } = view, hand = measure(points, cx, cy);
  const r = hand.tip / MINUTE_TIP, most = Math.trunc(full * SLEEP_INWARDS), inwards = Math.round(full - r);
  const minute = Math.floor(hand.angle / (2 * Math.PI) * 60 + 0.001), below = !guarded || minute < 15 || minute >= 45;
  const dark = (most + inwards) % 2;

  if (guarded) {
    ctx.fillStyle = "#8a6a3018";
    for (let by = 0; by <= most; by++) marks(ctx, cx, cy, full - by);
    circle(ctx, cx, cy, full - most, "#3a4664");
  }
  circle(ctx, cx, cy, full, "#3a4664");
  circle(ctx, cx, cy, r, GILT, 2);
  ctx.fillStyle = SLEEP_GILT;
  marks(ctx, cx, cy, r);
  turned(ctx, cx, cy, r * 0.62, hand.angle, "#5a6a8c");
  shape(ctx, points);
  ctx.strokeStyle = SLEEP_IVORY;
  ctx.lineWidth = 2;
  ctx.stroke();
  write(ctx, `${minute} min`, cx + r * 0.16, cy - r * 0.64, QUIET, 16);
  ctx.fillStyle = "#1b2540";
  for (const way of guarded ? [1, -1] : [1]) {
    const now = way === (below ? 1 : -1);
    ctx.strokeStyle = now ? SLEEP_IVORY : "#3a4664";
    ctx.setLineDash(now ? [] : [4, 5]);
    ctx.strokeRect(cx - 48, cy + way * DATE_Y * r - 15, 96, 30);
    write(ctx, now ? "date" : "later", cx, cy + way * DATE_Y * r + 6, now ? SLEEP_IVORY : "#5a6a8c", 17, "center");
  }
  ctx.setLineDash([]);

  return (side) => {
    if (!guarded) {
      write(ctx, "Asleep: dim, and no seconds hand", side, 42, "#fff", 19);
      write(ctx, "This screen can't burn in, so nothing moves.", side, 68, QUIET, 16);
      return;
    }
    write(ctx, "Asleep: no pixel may stay lit", side, 42, "#fff", 22);

    write(ctx, "1. The dial shrinks a pixel a minute, then grows", side, 92, "#fff", 18);
    const step = 380 / most;
    for (let by = 0; by <= most; by++) {
      ctx.fillStyle = by === inwards ? GILT : "#26314e";
      ctx.fillRect(side + by * step, 108, step - 3, 26);
    }
    write(ctx, "full size", side, 156, QUIET, 15);
    write(ctx, `${most} px smaller`, side + 380 + step, 156, QUIET, 15, "right");
    write(ctx, inwards === 0 ? "now full size" : `now ${inwards} px`, side + 190, 156, GILT, 16, "center");

    write(ctx, "2. Every other row is off, and they swap each minute", side, 236, "#fff", 18);
    for (let row = 0; row < 8; row++) {
      const off = row % 2 === dark;
      ctx.fillStyle = off ? "#141d33" : SLEEP_IVORY;
      ctx.fillRect(side, 252 + row * 17, 190, 14);
      write(ctx, `row ${row}${off ? " off" : ""}`, side + 204, 264 + row * 17, off ? QUIET : IVORY, 14);
    }

    write(ctx, "3. The date keeps away from the minute hand", side, 436, "#fff", 18);
    write(ctx, `At ${minute} minutes past it is ${below ? "below" : "above"} the centre.`, side, 462, QUIET, 16);
    write(ctx, "The hour hand is drawn too, but the app keeps", side, 530, QUIET, 16);
    write(ctx, "only the last hand, so it can't be shown here.", side, 554, QUIET, 16);
  };
}

export default [{
  name: "Dial",
  size: ({ view }) => (view.mR > 0 ? [2 * view.mCx + SIDE + 2 * PAD, Math.max(TALL, 2 * view.mCy) + 2 * PAD] : null),
  draw(ctx, { view }) {
    ctx.translate(PAD, PAD);
    ctx.save();
    ctx.translate(0, Math.max(0, TALL / 2 - view.mCy));
    const words = (view.mSleep ? asleep : awake)(ctx, view);
    ctx.restore();
    words(2 * view.mCx + PAD);
  },
}];

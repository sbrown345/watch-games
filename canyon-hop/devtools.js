// Two tabs: the canyon from above, and the pictures the app holds.
const LENS = 330, SCREEN = 466, LINE_STEP = 16;
const ORIGIN = 2048, PITCH = [96, 128], CELLS = 32;
const COLUMNS = 48, COLUMNS_PER_RADIAN = COLUMNS / (2 * Math.PI);
const BANDS = ["Near the ground", "From the air"], VEHICLES = ["Car", "Wingsuit", "Plane"];
const INK = "#1c0f14", PAPER = "#fff3dc", ROAD = "#8b7d78", AMBER = "#ffa028", TEAL = "#28c8e0", RED = "#ff5a3c";
const SIDE = Math.atan(SCREEN / 2 / LENS);

const bandOf = (id) => id >> 10;
const centre = (id) => {
  const pitch = PITCH[bandOf(id)] ?? PITCH[0];
  return [ORIGIN + ((id & 31) - 16) * pitch, ORIGIN + (((id >> 5) & 31) - 16) * pitch, pitch];
};
const known = (cells, id) => (cells[id >> 5] & (1 << (id & 31))) !== 0;

function bounds(race) {
  let [left, right, low, high] = [Infinity, -Infinity, Infinity, -Infinity];
  for (let i = 0; i < race.line.length; i += 2) {
    left = Math.min(left, race.line[i]); right = Math.max(right, race.line[i]);
    low = Math.min(low, race.line[i + 1]); high = Math.max(high, race.line[i + 1]);
  }
  return { left: left - 200, top: high + 200, wide: right - left + 400, tall: high - low + 400 };
}

function onRoad(race, along, off) {
  const t = Math.max(0, along / LINE_STEP), i = Math.min(race.line.length / 2 - 2, Math.floor(t)), u = t - i;
  const at = (k) => race.line[2 * i + k] + (race.line[2 * i + 2 + k] - race.line[2 * i + k]) * u;
  return [at(0) + race.ways[2 * i + 1] * off, at(1) - race.ways[2 * i] * off];
}

function write(ctx, lines, x, y, px, size = 13) {
  ctx.font = `${size * px}px system-ui, sans-serif`;
  ctx.textBaseline = "top";
  const wide = Math.max(...lines.map((line) => ctx.measureText(line).width));
  ctx.fillStyle = "rgba(28, 15, 20, 0.82)";
  ctx.fillRect(x, y, wide + 16 * px, (lines.length * size * 1.45 + 12) * px);
  ctx.fillStyle = PAPER;
  lines.forEach((line, i) => ctx.fillText(line, x + 8 * px, y + (7 + i * size * 1.45) * px));
}

const loading = (scenery) => scenery.next.id >= 0 && !scenery.next.ready;
const swaps = ({ view }) => VEHICLES.map((name, i) => ({ name, run: `view.race.swap(${i - view.race.vehicle})`, on: view.race.vehicle === i }))
  .filter((_, i) => Math.abs(i - view.race.vehicle) <= 1);

const map = {
  name: "Canyon map",
  buttons: swaps,
  size: ({ view }) => { const b = bounds(view.race); return [b.wide, b.tall]; },
  draw(ctx, { view }, px) {
    const { race, scenery } = view, b = bounds(race), camera = race.camera, band = bandOf(scenery.here.id);
    const X = (x) => x - b.left, Y = (y) => b.top - y;
    ctx.fillStyle = "#5b3423";
    ctx.fillRect(0, 0, b.wide, b.tall);

    for (let id = band << 10; id < (band + 1) << 10; id++) if (known(race.cells, id)) {
      const [x, y, pitch] = centre(id);
      ctx.strokeStyle = "rgba(255, 243, 220, 0.16)";
      ctx.lineWidth = px;
      ctx.strokeRect(X(x - pitch / 2), Y(y + pitch / 2), pitch, pitch);
      ctx.fillStyle = "rgba(255, 243, 220, 0.5)";
      ctx.beginPath(); ctx.arc(X(x), Y(y), 2 * px, 0, 7); ctx.fill();
    }
    const mark = (chart, colour) => {
      if (chart.id < 0) return;
      const [x, y, pitch] = centre(chart.id);
      ctx.globalAlpha = 0.35; ctx.fillStyle = colour; ctx.fillRect(X(x - pitch / 2), Y(y + pitch / 2), pitch, pitch); ctx.globalAlpha = 1;
      ctx.strokeStyle = colour; ctx.lineWidth = 2 * px; ctx.strokeRect(X(x - pitch / 2), Y(y + pitch / 2), pitch, pitch);
    };
    mark(scenery.here, TEAL);
    if (scenery.fade || loading(scenery)) mark(scenery.next, AMBER);

    ctx.beginPath();
    for (let i = 0; i < race.line.length; i += 2) ctx.lineTo(X(race.line[i]), Y(race.line[i + 1]));
    ctx.strokeStyle = ROAD; ctx.lineWidth = Math.max(11, 3 * px); ctx.lineJoin = "round"; ctx.stroke();
    const end = onRoad(race, race.finish, 0);
    ctx.fillStyle = PAPER; ctx.fillRect(X(end[0]) - 5 * px, Y(end[1]) - 5 * px, 10 * px, 10 * px);

    const x = X(camera.x), y = Y(camera.y), far = 420, edge = (way) => [x + Math.sin(way) * far, y - Math.cos(way) * far];
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(...edge(camera.way - SIDE)); ctx.lineTo(...edge(camera.way + SIDE)); ctx.closePath();
    ctx.fillStyle = "rgba(255, 243, 220, 0.2)"; ctx.fill();
    for (const rival of race.rivals) {
      const [rx, ry] = onRoad(race, rival.along, rival.off);
      ctx.fillStyle = rival.kind ? "#ffd23c" : RED;
      ctx.beginPath(); ctx.arc(X(rx), Y(ry), 4 * px, 0, 7); ctx.fill();
    }
    ctx.save(); ctx.translate(x, y); ctx.rotate(camera.way);
    ctx.beginPath(); ctx.moveTo(0, -11 * px); ctx.lineTo(7 * px, 8 * px); ctx.lineTo(-7 * px, 8 * px); ctx.closePath();
    ctx.fillStyle = TEAL; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2 * px; ctx.stroke(); ctx.restore();

    write(ctx, [
      `${VEHICLES[race.vehicle]}, ${race.height.toFixed(0)} m up, ${(camera.speed * 3.6).toFixed(0)} km/h`,
      `Each square has one picture taken all the way round from its middle.`,
      `Shown now: ${BANDS[band]} (blue)`,
      loading(scenery) ? "Loading the next one (orange)" : scenery.fade ? "Blending into the next one (orange)" : "The next one isn't needed yet",
    ], b.wide * 0.25, b.tall * 0.45, px);
  },
};

// Where the middle of the screen looks in a picture, in its own pixels.
function lookingAt(chart, way) {
  const column = ((way * COLUMNS_PER_RADIAN + COLUMNS) * chart.unit + chart.strip) % chart.wide;
  return chart.pad + column;
}

const GAP = 70;
const pictures = {
  name: "Pictures",
  buttons: swaps,
  size: ({ view }) => { const { width, height } = view.scenery.here.image; return [width, height * 2 + GAP * 2]; },
  draw(ctx, { view }, px) {
    const { scenery, race } = view, { width, height } = scenery.here.image;
    ctx.fillStyle = INK;
    ctx.fillRect(0, 0, width, height * 2 + GAP * 2);
    const show = (chart, top, title, colour) => {
      ctx.fillStyle = PAPER; ctx.font = "30px system-ui, sans-serif"; ctx.textBaseline = "middle";
      ctx.fillText(title, 12, top + GAP / 2);
      if (chart.id < 0) return;
      ctx.drawImage(chart.image, 0, top + GAP);
      // The ends repeat each other, so that a view across the join needs no second draw.
      ctx.fillStyle = "rgba(28, 15, 20, 0.45)";
      ctx.fillRect(0, top + GAP, chart.pad, height); ctx.fillRect(chart.pad + chart.wide, top + GAP, width - chart.pad - chart.wide, height);
      const half = SIDE * chart.wide / (2 * Math.PI), middle = lookingAt(chart, race.camera.way);
      ctx.strokeStyle = colour; ctx.lineWidth = Math.max(4, 2 * px);
      for (const shift of [-chart.wide, 0, chart.wide]) {
        const from = Math.max(chart.pad, middle + shift - half), to = Math.min(chart.pad + chart.wide, middle + shift + half);
        if (to > from) ctx.strokeRect(from, top + GAP + 3, to - from, height - 6);
      }
    };
    const { here, next } = scenery;
    show(here, 0, `On the screen: picture ${here.id}, ${BANDS[bandOf(here.id)].toLowerCase()}. The box is what you see of it.`, TEAL);
    const rows = Array.isArray(next.rows) ? next.rows.length : 0;
    show(next, height + GAP, next.id < 0 ? "The next picture isn't loaded yet"
      : next.ready ? (scenery.fade ? `Blending in: picture ${next.id}` : `Waiting: picture ${next.id}`)
      : `Being painted: picture ${next.id}, ${next.done < 0 ? "colours first" : `fine marks, strip ${next.row} of ${rows}`}`, AMBER);
  },
};

export default [map, pictures];

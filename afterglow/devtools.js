const [HORIZON, MEDUSA, MERCURY] = [0, 1, 2];
const WIDE = 800, TALL = 640;
const PALE = "#aebdcc", GOLD = "#ffd24a", BACK = "#0f1520", PANEL = "#1b2736";
const PHASES = 16, LEVELS = 16;
const GATES = 15, NEAR_GATES = 6;
const BOOST_MS = 1700;
const SHAPES = ["Knot", "Heart", "Figure eight", "Star"];

const { sin, cos, PI, trunc } = Math;
const hex = (c) => `#${(c & 0xffffff).toString(16).padStart(6, "0")}`;
const low16 = (p) => p << 16 >> 16;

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
  ctx.fillStyle = BACK;
  ctx.fillRect(0, 0, WIDE, TALL);
  write(ctx, name, 0, 18, px, { size: 16 });
  write(ctx, about, 0, 42, px, { colour: PALE });
}

function panel(ctx, [x, y, wide, tall], draw) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, wide, tall);
  ctx.clip();
  ctx.fillStyle = PANEL;
  ctx.fillRect(x, y, wide, tall);
  ctx.translate(x, y);
  draw();
  ctx.restore();
}

function circle(ctx, x, y, r, colour, width) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * PI);
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.stroke();
}

const coloursIn = ({ data }) => Array.from({ length: data.length / 4 }, (_, i) => data[4 * i] << 16 | data[4 * i + 1] << 8 | data[4 * i + 2]);

// The app keeps no number for the palette now on the disk. A corner pixel is always phase 0, which gives the turn,
// but fire and ice share their three darkest colours, so telling them apart takes a row across the disk.
function paletteOf(disk, FIRE, ICE) {
  const ctx = disk.getContext("2d"), fire = new Set(FIRE), ice = new Set(ICE);
  const blue = coloursIn(ctx.getImageData(0, disk.height >> 1, disk.width, 1)).some((c) => ice.has(c) && !fire.has(c));
  const [corner] = coloursIn(ctx.getImageData(0, 0, 1, 1)), colours = blue ? ICE : FIRE;
  return { blue, colours, shift: colours.indexOf(corner) >> 4 };
}

const taken = new WeakMap();
function numbersIn(disk, colours, shift) {
  if (taken.has(disk)) return taken.get(disk);
  const { width, height } = disk, pixels = coloursIn(disk.getContext("2d").getImageData(0, 0, width, height));
  const entries = new Map(colours.map((c, i) => [c, i])), light = new ImageData(width, height), phase = new ImageData(width, height);
  const hues = Array.from({ length: PHASES }, (_, p) => hueOf(p));
  pixels.forEach((colour, i) => {
    const entry = entries.get(colour), level = entry & 15, grey = level * 17;
    light.data.set([grey, grey, grey, 255], 4 * i);
    phase.data.set(level < 3 ? [20, 28, 40, 255] : hues[((entry >> 4) - shift) & 15], 4 * i);
  });
  const [lightPicture, phasePicture] = [light, phase].map((image) => {
    const canvas = new OffscreenCanvas(width, height);
    canvas.getContext("2d").putImageData(image, 0, 0);
    return canvas;
  });
  const made = { lightPicture, phasePicture };
  taken.set(disk, made);
  return made;
}

function hueOf(phase) {
  const wave = (offset) => Math.round(150 + 105 * cos(2 * PI * (phase / PHASES - offset)));
  return [wave(0), wave(1 / 3), wave(2 / 3), 255];
}

function drawWheel(ctx, x, y, r, colours, shift, on, px) {
  const inner = 0.12 * r, step = (r - inner) / LEVELS, slice = 2 * PI / PHASES;
  ctx.globalAlpha = on ? 1 : 0.25;
  for (let phase = 0; phase < PHASES; phase++) for (let level = 0; level < LEVELS; level++) {
    ctx.beginPath();
    ctx.arc(x, y, inner + (level + 1) * step, phase * slice, (phase + 1) * slice + 0.01);
    ctx.arc(x, y, inner + level * step, (phase + 1) * slice + 0.01, phase * slice, true);
    ctx.fillStyle = hex(colours[(phase + shift) % PHASES * LEVELS + level]);
    ctx.fill();
  }
  for (let phase = 0; phase < PHASES; phase++) {
    ctx.beginPath();
    ctx.arc(x, y, r + 7 * px, phase * slice, (phase + 1) * slice);
    ctx.strokeStyle = `rgb(${hueOf(phase).slice(0, 3)})`;
    ctx.lineWidth = 6 * px;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function sunEater(ctx, scene, { FIRE, ICE }, px) {
  const { disk, azimuth, strikes } = scene, { blue, colours, shift } = paletteOf(disk, FIRE, ICE);
  const { lightPicture, phasePicture } = numbersIn(disk, colours, shift), side = 250, gap = 25;
  title(ctx, "Sun Eater", "The disk is one picture that never moves. Each pixel holds two numbers, and only the 256 colours they stand for turn.", px);
  [["Brightness, 0 to 15", lightPicture], ["Phase, 0 to 15", phasePicture], ["Looked up in the colour wheel", disk]].forEach(([name, image], i) => {
    const x = i * (side + gap);
    write(ctx, name, x, 74, px);
    ctx.drawImage(image, x, 84, side, side);
    if (i) write(ctx, i === 1 ? "+" : "=", x - gap / 2, 84 + side / 2, px, { size: 22, align: "center" });
  });
  const top = 372, y = 512, r = 105;
  write(ctx, blue ? "Fire" : "Fire, in use now", 125, top, px, { align: "center" });
  write(ctx, blue ? "Ice, in use now" : "Ice", 400, top, px, { align: "center" });
  drawWheel(ctx, 125, y, r, FIRE, shift, !blue, px);
  drawWheel(ctx, 400, y, r, ICE, shift, blue, px);
  write(ctx, "Around: phase. Outwards: brightness.", 262, TALL - 3, px, { align: "center", colour: PALE });

  write(ctx, strikes ? "The last star's way in" : "Tap the watch to drop a star", 675, top, px, { align: "center" });
  const k = 118 / 233;
  ctx.save();
  ctx.beginPath();
  ctx.arc(675, y, 118, 0, 2 * PI);
  ctx.clip();
  ctx.globalAlpha = 0.45;
  ctx.drawImage(disk, 675 - 118, y - 118, 236, 236);
  ctx.globalAlpha = 1;
  ctx.restore();
  if (!strikes) return;
  ctx.beginPath();
  for (let f = 0; f <= 1; f += 0.01) ctx.lineTo(675 + (1 - f) * 200 * k * cos(azimuth + f * f * 7), y + (1 - f) * 200 * k * sin(azimuth + f * f * 7));
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2.5 * px;
  ctx.stroke();
  ctx.drawImage(scene.flare, 675 + 200 * k * cos(azimuth) - 20, y + 200 * k * sin(azimuth) - 20, 40, 40);
}

function drawTails(ctx, silk, beat, cut, px) {
  const STRIPS = 14, HIGH = 18;
  let prev = 0;
  for (let i = 0; i < STRIPS; i++) {
    const next = (i + 1) * 3.2 * sin(beat - i * 0.45), slope = (next - prev) / HIGH, y = i * (HIGH + cut);
    ctx.save();
    ctx.beginPath();
    ctx.rect(-200, y, 400, HIGH);
    ctx.clip();
    ctx.transform(1, 0, slope, 1, prev - 96 - slope * i * HIGH, y - i * HIGH);
    ctx.drawImage(silk, 0, 0);
    ctx.restore();
    if (cut) {
      ctx.strokeStyle = `hsl(${180 + i * 12} 90% 70%)`;
      ctx.lineWidth = 1.5 * px;
      ctx.strokeRect(prev - 92, y, 184, HIGH);
    }
    prev = next;
  }
}

function medusa(ctx, { silk, bell, targetX, strikes }, px) {
  title(ctx, "Medusa", "A jellyfish is two still pictures. The tentacles are cut into 14 strips, and each leans from where the last one ended.", px);
  write(ctx, "The two pictures", 0, 74, px);
  panel(ctx, [0, 84, 220, 380], () => {
    ctx.drawImage(bell, 35, 16, 150, 98);
    ctx.drawImage(silk, 14, 120, silk.width, silk.height);
  });
  write(ctx, "Leaning strips, pulled apart", 245, 74, px);
  panel(ctx, [245, 84, 260, 380], () => {
    ctx.translate(134, 12);
    drawTails(ctx, silk, PI / 2 + 3, 8, px);
  });
  write(ctx, "Together", 530, 74, px);
  panel(ctx, [530, 84, 270, 380], () => {
    ctx.translate(135, 125);
    drawTails(ctx, silk, PI / 2 + 3, 0, px);
    ctx.drawImage(bell, -130, -122, 261, 168);
  });
  write(ctx, "One beat. The wave runs down the strips. The app keeps no clock a tab can read, so these are examples.", 0, 492, px);
  const FRAMES = 7, wide = WIDE / FRAMES;
  for (let i = 0; i < FRAMES; i++) panel(ctx, [i * wide, 502, wide - 6, 102], () => {
    ctx.translate(wide / 2 - 3, 34);
    ctx.scale(0.27, 0.27);
    drawTails(ctx, silk, i * 2 * PI / FRAMES, 0, px);
    ctx.drawImage(bell, -130, -122, 261, 168);
  });
  const way = targetX < 233 ? "to the left" : targetX > 233 ? "to the right" : "straight up";
  write(ctx, strikes ? `Taps: ${strikes}. The last one sent it ${way}.` : "Tap a side of the watch to send it that way.", 0, TALL - 8, px, { colour: GOLD });
}

function drawCurve(ctx, curve, radii, pearl, k, px, joined) {
  curve.forEach((p, i) => {
    const r = radii[i] * k;
    ctx.drawImage(pearl, (p >> 16) * k - r, low16(p) * k - r, 2 * r, 2 * r);
  });
  if (joined) curve.forEach((p, i) => {
    ctx.fillStyle = depthColour(i, curve.length);
    ctx.beginPath();
    ctx.arc((p >> 16) * k, low16(p) * k, 5 * px, 0, 2 * PI);
    ctx.fill();
  });
}

const depthColour = (i, count) => `hsl(${220 - 190 * i / (count - 1)} 95% 62%)`;

function quicksilver(ctx, { pearl, strikes }, { CURVES, RADII }, px) {
  const shape = strikes & 3, from = CURVES[(shape + 3) & 3], to = CURVES[shape], count = RADII.length;
  title(ctx, "Quicksilver", `There is no 3D model, only ${count} pearls drawn from back to front. Later ones are bigger and cover the earlier ones.`, px);
  write(ctx, SHAPES[shape], 0, 74, px, { size: 14 });
  panel(ctx, [0, 84, 460, 460], () => { ctx.translate(230, 230); drawCurve(ctx, to, RADII, pearl, 1, px, true); });
  write(ctx, "Back, drawn first", 0, 566, px);
  write(ctx, "Front, drawn last", 460, 566, px, { align: "right" });
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = depthColour(i, count);
    ctx.beginPath();
    ctx.arc(10 + i * 440 / (count - 1), 590, 3 + RADII[i] / 8, 0, 2 * PI);
    ctx.fill();
  }

  write(ctx, `Same order throughout: ${SHAPES[(shape + 3) & 3]} to ${SHAPES[shape]}`, 490, 74, px);
  panel(ctx, [490, 84, 310, 270], () => {
    ctx.translate(155, 135);
    from.forEach((p, i) => {
      const k = 0.72, [x, y, toX, toY] = [p >> 16, low16(p), to[i] >> 16, low16(to[i])].map((v) => v * k);
      ctx.strokeStyle = ctx.fillStyle = depthColour(i, count);
      ctx.lineWidth = 1.5 * px;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(toX, toY);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(toX, toY, 4 * px, 0, 2 * PI);
      ctx.fill();
    });
  });
  write(ctx, "Tap the watch for the next shape", 490, 384, px);
  CURVES.forEach((curve, i) => {
    const x = 490 + i % 2 * 160, y = 394 + (i >> 1) * 116;
    panel(ctx, [x, y, 150, 108], () => { ctx.translate(75, 54); drawCurve(ctx, curve, RADII, pearl, 0.23, px, false); });
    if (i === shape) {
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 2.5 * px;
      ctx.strokeRect(x, y, 150, 108);
    }
    write(ctx, SHAPES[i], x + 6, y + 6 + 10 * px, px);
  });
}

function slipstream(ctx, scene, { GATE_RAMP }, px) {
  const { last, travel, bank, skyPhase } = scene, time = last * 0.001, passed = trunc(travel), phase = travel - passed;
  const age = last - scene.fired, boost = age < BOOST_MS ? 1 - age / BOOST_MS : 0, front = trunc((1 - boost) ** 2 * 18);
  const colour = (passed * 2 + trunc(time * 5)) & 31, nearest = phase > 0.6 ? 1 : 0;
  const tint = (i) => (i === front ? "#fff6ce" : i === front + 1 ? "#ffb737" : hex(GATE_RAMP[(colour + i * 2) & 31]));
  title(ctx, "Slipstream", `The tunnel is ${GATES} hoops ahead of you. When one goes by, it comes back at the far end.`, px);

  write(ctx, "From above", 0, 74, px);
  panel(ctx, [0, 84, 480, 546], () => {
    const bottom = 470, step = 29, k = 0.15, RADIUS = 124 * 3.6;
    const spot = (i) => {
      const z = i - phase + 1, curve = time * 0.91 + z * 0.117, x = (92 * sin(curve) - bank * 78) * z / (z + 2);
      return [240 + x * (z + 0.35) * k, bottom - z * step];
    };
    ctx.beginPath();
    ctx.moveTo(240, bottom);
    for (const side of [-1, 1]) ctx.lineTo(240 + side * 233 * (GATES + 0.35) * k, bottom - GATES * step);
    ctx.fillStyle = "#ffffff10";
    ctx.fill();
    for (let i = GATES - 1; i >= nearest; i--) {
      const [x, y] = spot(i);
      ctx.beginPath();
      ctx.ellipse(x, y, RADIUS * k, 9, 0, 0, 2 * PI);
      ctx.strokeStyle = tint(i);
      ctx.lineWidth = i < NEAR_GATES ? 5 : 2.5;
      ctx.stroke();
    }
    const edge = bottom - (NEAR_GATES - phase + 0.5) * step;
    ctx.strokeStyle = "#ffffff70";
    ctx.lineWidth = px;
    ctx.setLineDash([5 * px, 5 * px]);
    ctx.beginPath();
    ctx.moveTo(0, edge);
    ctx.lineTo(480, edge);
    ctx.stroke();
    ctx.setLineDash([]);
    write(ctx, `Far: ${scene.farGate.width}-pixel picture`, 8, edge - 8 * px, px, { colour: PALE });
    write(ctx, `Near: ${scene.gate.width}-pixel picture`, 8, edge + 16 * px, px, { colour: PALE });
    ctx.save();
    ctx.translate(240 + bank * 64, bottom + 30);
    ctx.rotate(bank * 0.51);
    ctx.scale(0.8, 0.8);
    ctx.drawImage(scene.ship, -scene.ship.width / 2, -scene.ship.height / 2);
    ctx.restore();
    if (boost) write(ctx, "Boost: a gold wave runs away from you", 472, 20, px, { align: "right", colour: GOLD });
  });

  const x = 660, y = 196, r = 88;
  write(ctx, "Every hoop takes a colour from this wheel", 510, 74, px);
  GATE_RAMP.forEach((c, i) => {
    ctx.beginPath();
    ctx.arc(x, y, r, i * PI / 16 - PI / 2, (i + 1) * PI / 16 - PI / 2 + 0.01);
    ctx.strokeStyle = hex(c);
    ctx.lineWidth = 20;
    ctx.stroke();
  });
  for (let i = nearest; i < GATES; i++) {
    const a = (((colour + i * 2) & 31) + 0.5) * PI / 16 - PI / 2, size = i < NEAR_GATES ? 6 : 3.5;
    ctx.beginPath();
    ctx.arc(x + (r - 22) * cos(a), y + (r - 22) * sin(a), size, 0, 2 * PI);
    ctx.fillStyle = "#fff";
    ctx.fill();
  }
  write(ctx, "Dots: the hoops", x, y + 4, px, { align: "center" });

  write(ctx, "The sky is one picture with 8 palettes", 510, 332, px);
  ctx.drawImage(scene.sky, 565, 342, 190, 190);
  scene.skies.forEach((colours, i) => {
    const top = 546 + i * 10;
    for (let j = 0; j < 64; j++) {
      ctx.fillStyle = hex(colours[j]);
      ctx.fillRect(520 + j * 4.375, top, 4.6, 9);
    }
    if (i === skyPhase) {
      ctx.fillStyle = GOLD;
      ctx.beginPath();
      ctx.moveTo(508, top);
      ctx.lineTo(518, top + 4.5);
      ctx.lineTo(508, top + 9);
      ctx.fill();
    }
  });
}

export default [{
  name: "How it works",
  size: () => [WIDE, TALL],
  draw(ctx, { view, module }, px) {
    const { page, scene } = view, tables = module("globals");
    if (page === HORIZON) sunEater(ctx, scene, tables, px);
    else if (page === MEDUSA) medusa(ctx, scene, px);
    else if (page === MERCURY) quicksilver(ctx, scene, tables, px);
    else slipstream(ctx, scene, tables, px);
  },
}];

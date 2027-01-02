const WIDE = 800, TALL = 650;
const SIDE = 480, MARGIN = 7, STRIPS_A_LAYER = 16, ROWS = 80;
const INK = "#fff3da", DIM = "#a89cba", GOLD = "#ffdc90";
const BIGGER = 4;
const DEPTHS = ["1  far away", "2  just behind", "3  the pagoda", "4  tree and gate"];

function say(ctx, px, words, x, y, { colour = INK, align = "left", big = false } = {}) {
  ctx.font = `${big ? "bold " : ""}${Math.max(big ? 18 : 14, 11 * px)}px sans-serif`;
  ctx.textAlign = align;
  ctx.fillStyle = colour;
  ctx.fillText(words, x, y);
}

function pagoda(ctx, { layers, loaded, shift }, px) {
  say(ctx, px, "Four cut-outs slide at different speeds, so a flat picture looks deep", 20, 30, { big: true });
  for (let i = 0; i < 4; i++) {
    const slide = shift * (i * 6 - 6), left = 20 + i * 154, top = 60 + i * 12;
    ctx.save();
    ctx.transform(0.61, 0.13, 0, 0.8, left, top);
    ctx.fillStyle = i ? "#8f7bd01c" : "#120d20";
    ctx.fillRect(0, 0, SIDE, SIDE);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, SIDE, SIDE);
    ctx.clip();
    ctx.drawImage(layers[i], slide * BIGGER, 0);
    ctx.restore();
    ctx.lineWidth = 1.5 * px;
    ctx.strokeStyle = "#a89cba90";
    ctx.strokeRect(0, 0, SIDE, SIDE);
    ctx.strokeStyle = GOLD;
    ctx.beginPath();
    ctx.arc(SIDE / 2, SIDE / 2, SIDE / 2 - MARGIN, 0, 2 * Math.PI);
    ctx.stroke();
    ctx.restore();

    const middle = 110 + i * 193, y = 590;
    say(ctx, px, DEPTHS[i], middle, y - 22, { align: "center" });
    ctx.fillStyle = "#3a3050";
    ctx.fillRect(middle - 12 * BIGGER, y - 2, 24 * BIGGER, 4);
    ctx.fillRect(middle - 1, y - 8, 2, 16);
    ctx.fillStyle = GOLD;
    ctx.beginPath();
    ctx.arc(middle + slide * BIGGER, y, 7, 0, 2 * Math.PI);
    ctx.fill();
    say(ctx, px, `${Math.abs(slide).toFixed(1)} px ${slide < 0 ? "left" : "right"}`, middle, y + 28, { align: "center", colour: GOLD });
  }
  const strips = layers.length * STRIPS_A_LAYER;
  say(ctx, px, loaded < strips ? `Loading strip ${loaded} of ${strips}` : `The slides are drawn ${BIGGER} times too big. The ring is the edge of the watch.`, 20, 642, { colour: DIM });
}

const GROUPS = [[255, 90, 80], [255, 190, 60], [170, 240, 70], [60, 220, 110], [70, 230, 230], [80, 140, 255], [160, 100, 255], [255, 90, 210]];

// Each ink's low bits hold its group number, which keeps the palette's entries apart when two are equally bright.
const groupOf = (green, blue) => (green & 1) << 3 | blue & 7;

function closeUp(relief, x, y, w, h) {
  const copy = new OffscreenCanvas(w, h), pen = copy.getContext("2d", { willReadFrequently: true });
  pen.drawImage(relief, -x, -y);
  const pixels = pen.getImageData(0, 0, w, h), { data } = pixels;
  for (let i = 0; i < data.length; i += 4) {
    const group = data[i + 3] ? groupOf(data[i + 1], data[i + 2]) : 0, light = data[i];
    if (group) data.set(GROUPS[group - 1], i);
    data[i + 3] = group ? 50 + Math.min(205, light * 2.4) : 0;
  }
  pen.putImageData(pixels, 0, 0);
  return copy;
}

function paint(ctx, { layers, relief, ink, rows, split, isolated }, px) {
  const pigment = layers[5], small = 232, top = 74;
  say(ctx, px, "6,400 brush strokes, but only 8 colours ever change", 20, 30, { big: true });
  const pictures = [[20, "The painted picture", [pigment]], [284, "+  light on the strokes", [relief]], [548, "=  oil paint", [pigment, relief]]];
  for (const [x, name, stack] of pictures) {
    say(ctx, px, name, x, top - 10);
    ctx.save();
    ctx.beginPath();
    ctx.arc(x + small / 2, top + small / 2, small / 2, 0, 2 * Math.PI);
    ctx.fillStyle = "#000";
    ctx.fill();
    ctx.clip();
    ctx.globalCompositeOperation = "lighter";
    ctx.imageSmoothingEnabled = true;
    for (const picture of stack) ctx.drawImage(picture, MARGIN, MARGIN, 466, 466, x, top, small, small);
    ctx.restore();
  }
  const cut = 548 + split / 466 * small;
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2 * px;
  ctx.beginPath();
  ctx.moveTo(cut, top);
  ctx.lineTo(cut, top + small);
  ctx.stroke();
  say(ctx, px, isolated ? "The watch shows the strokes alone, right of the line" : "The watch shows this right of the line", WIDE - 20, top + small + 22, { align: "right", colour: GOLD });

  const cx = 150, cy = 482, lit = ink.slice(1).map((colour) => (colour >> 16 & 255) / 255), most = Math.max(...lit);
  say(ctx, px, "8 directions, one colour each", 20, 356);
  lit.forEach((light, group) => {
    const angle = (group * 2 + 0.5) * Math.PI / 16, x = Math.cos(angle), y = Math.sin(angle);
    ctx.lineCap = "round";
    ctx.lineWidth = 5 + 13 * light / most;
    ctx.strokeStyle = `rgb(${GROUPS[group].join(" ")} / ${0.25 + 0.75 * light / most})`;
    for (const end of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + end * x * 42, cy + end * y * 42);
      ctx.lineTo(cx + end * x * 100, cy + end * y * 100);
      ctx.stroke();
    }
  });
  say(ctx, px, "The light turns, the strokes stay", cx, cy + 134, { align: "center", colour: DIM });

  const [x, y, w, h] = [262, 278, 146, 82], left = 300, zoom = 480 / w;
  say(ctx, px, "Close up: strokes of one direction light up together", left, 356);
  ctx.imageSmoothingEnabled = false;
  ctx.globalAlpha = 0.35;
  ctx.drawImage(pigment, x, y, w, h, left, 370, w * zoom, h * zoom);
  ctx.globalAlpha = 1;
  ctx.drawImage(closeUp(relief, x, y, w, h), left, 370, w * zoom, h * zoom);
  if (rows < ROWS) say(ctx, px, `Stamping strokes: row ${rows} of ${ROWS}`, 20, 642, { colour: DIM });
}

export default [{
  name: "How it works",
  size: () => [WIDE, TALL],
  draw(ctx, { view }, px) {
    ctx.fillStyle = "#0d0917";
    ctx.fillRect(0, 0, WIDE, TALL);
    const fields = { layers: view.layers, loaded: view.loaded };
    const { shift, relief, ink, rows, split, isolated } = view;
    if (view.paint && fields.loaded >= fields.layers.length * STRIPS_A_LAYER) paint(ctx, { ...fields, relief, ink, rows, split, isolated }, px);
    else pagoda(ctx, { ...fields, shift }, px);
  },
}];

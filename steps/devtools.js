const ACCENT = "#3fd08a", TRACK = "#2a3a33", QUIET = "#8b97b5", LINE = "#5a6a8c", OFF = "#38435f";
const WIDTH = 900, HEIGHT = 720;
const FLOOR = 660, TALLEST = 160;

function write(ctx, text, x, y, colour = "#fff", size = 17, align = "center") {
  ctx.fillStyle = colour;
  ctx.font = `${size}px sans-serif`;
  ctx.textAlign = align;
  ctx.fillText(text, x, y);
}

function box(ctx, x, y, wide, tall, colour, title, ...lines) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, wide, tall, 10);
  ctx.stroke();
  write(ctx, title, x + wide / 2, y + 30, "#fff", 19);
  lines.forEach((line, i) => write(ctx, line, x + wide / 2, y + 56 + i * 22, QUIET, 16));
}

function arrow(ctx, points, colour) {
  const [[ax, ay], [bx, by]] = points.slice(-2), a = Math.atan2(by - ay, bx - ax);
  ctx.strokeStyle = ctx.fillStyle = colour;
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(bx + 4 * Math.cos(a), by + 4 * Math.sin(a));
  for (const side of [2.6, -2.6]) ctx.lineTo(bx + 12 * Math.cos(a + side), by + 12 * Math.sin(a + side));
  ctx.fill();
}

function today(ctx, glancing) {
  const app = glancing ? OFF : ACCENT, glance = glancing ? ACCENT : OFF;
  box(ctx, 20, 130, 190, 100, LINE, "The watch", "today's steps", "and your goal");
  arrow(ctx, [[210, 180], [338, 180]], ACCENT);
  write(ctx, "asked again", 272, 146);
  write(ctx, "every second", 272, 168);
  box(ctx, 345, 120, 215, 124, LINE, "Today", "share = steps ÷ goal,", "never more than 1.", "Gone after each frame");

  arrow(ctx, [[560, 160], [605, 160], [605, 110], [645, 110]], app);
  ctx.globalAlpha = glancing ? 0.35 : 1;
  ctx.strokeStyle = TRACK;
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(745, 110, 80, 0, 2 * Math.PI);
  ctx.stroke();
  write(ctx, "The app", 745, 92, "#fff", 19);
  write(ctx, "ring: 360°", 745, 118, ACCENT);
  write(ctx, "× share", 745, 140, ACCENT);
  ctx.globalAlpha = 1;

  arrow(ctx, [[560, 204], [605, 204], [605, 285], [645, 285]], glance);
  ctx.globalAlpha = glancing ? 1 : 0.35;
  box(ctx, 652, 235, 228, 100, LINE, "The glance");
  ctx.fillStyle = TRACK;
  ctx.fillRect(670, 282, 192, 10);
  write(ctx, "bar: its width × share", 766, 318, ACCENT);
  ctx.globalAlpha = 1;
  write(ctx, `Running now: the ${glancing ? "glance. The app is a program of its own" : "app. The glance is a program of its own"}.`, 20, 36, ACCENT, 17, "left");
}

function week(ctx, past) {
  box(ctx, 20, 480, 190, 100, LINE, "The watch", "steps of each", "past day");
  arrow(ctx, [[210, 530], [338, 530]], past ? ACCENT : OFF);
  write(ctx, "asked once,", 272, 496);
  write(ctx, "on opening", 272, 518);
  if (!past) {
    write(ctx, "Only the app asks for the week.", 370, 520, "#fff", 19, "left");
    write(ctx, "Open it to see each day here.", 370, 546, QUIET, 16, "left");
    return;
  }
  write(ctx, "The week, with the numbers the watch leaves out", 350, 400, "#fff", 19, "left");
  const most = Math.max(...past, 1), step = 76;
  past.forEach((steps, i) => {
    const x = 350 + i * step, tall = TALLEST * steps / most, ago = past.length - i;
    ctx.fillStyle = "#8b97b5";
    ctx.fillRect(x, FLOOR - tall, 50, tall);
    write(ctx, steps.toLocaleString("en"), x + 25, FLOOR - tall - 9);
    write(ctx, ago === 1 ? "yesterday" : `${ago} days ago`, x + 25, FLOOR + 24, QUIET, 13);
  });
  const x = 350 + past.length * step;
  ctx.setLineDash([5, 5]);
  ctx.strokeStyle = ACCENT;
  ctx.lineWidth = 2;
  ctx.strokeRect(x, FLOOR - 90, 50, 90);
  ctx.setLineDash([]);
  write(ctx, "?", x + 25, FLOOR - 38, ACCENT, 24);
  write(ctx, "today", x + 25, FLOOR + 24, ACCENT, 15);
}

export default [{
  name: "Path",
  size: () => [WIDTH, HEIGHT],
  draw(ctx, { view }) {
    const glancing = !("mPast" in view);
    today(ctx, glancing);
    week(ctx, glancing ? null : view.mPast);
  },
}];

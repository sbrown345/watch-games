const WIDE = 640, HIGH = 470, LEFT = 60, SPAN = 560, GRAPH = 150, TALL = 120, TAPS = 40, FIELD = 330;
const INK = "#dbe4f2", FAINT = "#8494ad", GOOD = "#40e0d0", FAIR = "#e0c040", POOR = "#e05030";
const LAYERS = ["stadium", "track and cue", "runners", "words"], AFTER_LEVEL = 0.92, BEFORE_LEVEL = 1.12;
const KITS = ["#f4660f", "#0f9a8c", "#7434b8", "#1f55d8", "#d8202c", "#f8c414", "#ee4f93", "#f1f1ec"];
const seen = { sums: [0, 0, 0, 0], frames: 0 };

const text = (ctx, px, words, x, y, colour = INK, size = 12, align = "left") => {
  ctx.fillStyle = colour;
  ctx.font = `${size * px}px sans-serif`;
  ctx.textAlign = align;
  ctx.fillText(words, x, y);
};
const worthColour = (worth) => (worth > 0.85 ? GOOD : worth > 0.6 ? FAIR : POOR);
const level = (ratio) => GRAPH + TALL * (1 - Math.min(2, ratio) / 2);

export default [{
  name: "Rhythm",
  size: () => [WIDE, HIGH],
  draw(ctx, { view }, px) {
    const { own, rivals, taps } = view, many = taps.length / 4;
    const most = Math.max(10_000, own.clock), at = (ms) => LEFT + (SPAN * ms) / most;

    text(ctx, px, "Each tap: left above, right below. The number under the last ones is ms since the tap before.", 10, 18, FAINT);
    ctx.fillStyle = "#2b3850";
    ctx.fillRect(LEFT, TAPS + 25, SPAN, px);
    text(ctx, px, "Left", 10, TAPS + 14, FAINT);
    text(ctx, px, "Right", 10, TAPS + 46, FAINT);

    text(ctx, px, "Pace tapped against the pace the runner can take (green band)", 10, GRAPH - 16, FAINT);
    ctx.fillStyle = "rgba(60, 200, 110, 0.25)";
    ctx.fillRect(LEFT, level(BEFORE_LEVEL), SPAN, level(AFTER_LEVEL) - level(BEFORE_LEVEL));
    for (const [ratio, name] of [[0.5, "half"], [1, "right"], [1.5, "1.5 x"], [2, "twice"]]) text(ctx, px, name, 10, level(ratio) + 4, FAINT);
    for (let i = 0; i < many; i++) {
      const [ms, side, worth, ratio] = taps.slice(4 * i, 4 * i + 4), x = at(ms);
      ctx.fillStyle = worthColour(worth);
      ctx.fillRect(x - 1.5, side ? TAPS + 27 : TAPS + 23 - 22 * worth, 3, 22 * worth);
      if (i > 0) ctx.fillRect(x - 2, level(ratio) - 2, 4, 4);
      if (i > 0 && i >= many - 3) text(ctx, px, String(ms - taps[4 * i - 4]), 470 + 45 * (i - many + 3), TAPS + 66, INK, 12);
    }

    const last = taps.slice(-4);
    text(ctx, px, `Speed ${own.speed.toFixed(1)} m/s    Steps ${own.steps}    Worth together ${own.power.toFixed(2)}    Last ${last.length ? last[2].toFixed(2) : "-"}`, 10, 300);

    text(ctx, px, "All eight in the colours of their kits. The player is first.", 10, FIELD - 8, FAINT);
    for (let i = 0; i < 8; i++) {
      const metres = i === 0 ? own.at : rivals.at[i];
      ctx.fillStyle = KITS[i];
      ctx.fillRect(LEFT, FIELD + i * 8, (SPAN * Math.min(110, metres)) / 110, 5);
    }
    ctx.fillStyle = INK;
    ctx.fillRect(LEFT + (SPAN * 100) / 110, FIELD - 2, 2 * px, 66);

    const layers = view.mScene?.layers;
    if (!layers || view.at !== 3) return;
    layers.forEach((ms, i) => { seen.sums[i] += ms ?? 0; });
    seen.frames++;
    text(ctx, px, `Milliseconds of the app's time on each layer, mean of ${seen.frames} race pictures. The screen's own painting comes on top.`, 10, 418, FAINT);
    LAYERS.forEach((name, i) => text(ctx, px, `${name} ${(seen.sums[i] / seen.frames).toFixed(1)}`, 10 + i * 155, 440));
  },
}];

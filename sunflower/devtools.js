const DIRECTIONS = 16, SLOPES = 16;
const GAP = 40, CAPTION = 84;
// Painting.illuminate moves the 776 pixel pool of light by this much and puts the lamp this far out.
const SPOT = -155, SPOT_REACH = 128, LAMP_REACH = 213;

const rgb = (colour) => (colour === null ? "#222" : `#${(colour & 0xffffff).toString(16).padStart(6, "0")}`);

function lamp(ctx, size, angle, reach) {
  const x = size / 2 + Math.cos(angle) * reach, y = size / 2 + Math.sin(angle) * reach;
  for (const [r, colour] of [[20, "#102035"], [16, "#ffba32"], [9, "#fff7cb"]]) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 2 * Math.PI);
    ctx.fill();
  }
}

// The generator numbers the groups by the way a patch of paint faces, then by how steep it is.
function wheel(ctx, size, colours) {
  const c = size / 2, ring = (c - 48) / SLOPES, turn = 2 * Math.PI / DIRECTIONS;
  ctx.fillStyle = rgb(colours[0]);
  ctx.beginPath();
  ctx.arc(c, c, 2 * ring, 0, 2 * Math.PI);
  ctx.fill();
  for (let slope = SLOPES - 1; slope > 0; slope--) for (let direction = 0; direction < DIRECTIONS; direction++) {
    ctx.fillStyle = rgb(colours[slope * DIRECTIONS + direction]);
    ctx.beginPath();
    ctx.arc(c, c, ring * (slope + 1), (direction - 0.54) * turn, (direction + 0.54) * turn);
    ctx.arc(c, c, ring * slope - 4, (direction + 0.54) * turn, (direction - 0.54) * turn, true);
    ctx.fill();
  }
  ctx.strokeStyle = "#5a6a8c";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(c, c, ring * SLOPES + 1, 0, 2 * Math.PI);
  ctx.stroke();
}

function round(ctx, size, paint) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size / 2, 0, 2 * Math.PI);
  ctx.clip();
  paint();
  ctx.restore();
}

function caption(ctx, size, title, detail) {
  ctx.textAlign = "center";
  ctx.fillStyle = "#fff";
  ctx.font = "600 28px sans-serif";
  ctx.fillText(title, size / 2, size + 34);
  ctx.fillStyle = "#a9b8d6";
  ctx.font = "25px sans-serif";
  ctx.fillText(detail, size / 2, size + 66);
}

export default [{
  name: "Light",
  size: ({ view }) => [3 * view.base.width + 4 * GAP, 2 * (view.base.height + CAPTION + GAP / 2)],
  draw(ctx, { view }) {
    const { base, shade, shine, spot, angle, flat, diffuse, spec } = view, size = base.width;
    const cells = [
      [0, 0, "1. The paint", "This picture never changes", () => round(ctx, size, () => ctx.drawImage(base, 0, 0)), 0],
      [1, 0, "2. Multiply", "Slopes facing away go dark", () => round(ctx, size, () => ctx.drawImage(shade, 0, 0)), LAMP_REACH],
      [2, 0, "3. Add", "Slopes facing the lamp glint", () => round(ctx, size, () => ctx.drawImage(shine, 0, 0)), LAMP_REACH],
      [0, 1, "4. Multiply", "A pool of light, darker far away", () => round(ctx, size, () => {
        ctx.drawImage(spot, SPOT + Math.cos(angle) * SPOT_REACH, SPOT + Math.sin(angle) * SPOT_REACH);
      }), LAMP_REACH],
      [1, 1, "↑ Its 256 colours", "By the way the paint faces", () => wheel(ctx, size, diffuse), size / 2 - 22],
      [2, 1, "↑ Its 256 colours", "Middle: flat paint. Rim: steep", () => wheel(ctx, size, spec), size / 2 - 22],
    ];
    ctx.imageSmoothingEnabled = true;
    for (const [column, line, title, detail, paint, reach] of cells) {
      ctx.save();
      ctx.translate(GAP + column * (size + GAP), GAP / 2 + line * (size + CAPTION + GAP / 2));
      if (flat && reach) ctx.globalAlpha = 0.25;
      paint();
      if (reach && !flat) lamp(ctx, size, angle, reach);
      ctx.globalAlpha = 1;
      caption(ctx, size, title, flat && reach ? "Off: the lamp is out" : detail);
      ctx.restore();
    }
  },
}];

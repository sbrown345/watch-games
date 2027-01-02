const MW = 16;
const SCR = 466;
const WALLS = ["#ff7a5c", "#c9ced6", "#e0a052", "#6fb7e8"];
const PICKED = "#fff27a";
const VIEW = { x: 17, y: 0.8, side: 10 };
const PICTURE = { x: 17, y: 12, side: 4 };

// The same walk through the grid as RayView.onUpdate.
function cast({ map, px, py, dx, dy, plx, ply, texSide }, cam) {
  const rdx = dx + plx * cam, rdy = dy + ply * cam;
  const ddx = Math.abs(1 / rdx), ddy = Math.abs(1 / rdy);
  const stepX = rdx < 0 ? -1 : 1, stepY = rdy < 0 ? -1 : 1;
  let mx = Math.trunc(px), my = Math.trunc(py), hit = 0, side = 0;
  let sdx = (rdx < 0 ? px - mx : mx + 1 - px) * ddx, sdy = (rdy < 0 ? py - my : my + 1 - py) * ddy;
  while (!hit) {
    if (sdx < sdy) { sdx += ddx; mx += stepX; side = 0; } else { sdy += ddy; my += stepY; side = 1; }
    hit = map[my * MW + mx];
  }
  const far = Math.max(0.05, side ? sdy - ddy : sdx - ddx), x = px + far * rdx, y = py + far * rdy;
  let slice = Math.trunc((side ? x - Math.trunc(x) : y - Math.trunc(y)) * texSide);
  if (side ? rdy < 0 : rdx > 0) slice = texSide - 1 - slice;
  return { hit, side, far, x, y, slice };
}

function label(ctx, px, text, x, y, colour = "#c9d4e8", align = "left") {
  ctx.fillStyle = colour;
  ctx.font = `${12 * px}px sans-serif`;
  ctx.textAlign = align;
  ctx.fillText(text, x, y);
}

function line(ctx, colour, width, points) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.stroke();
}

function drawMap(ctx, px, eye, rays, picked, textures) {
  ctx.fillStyle = "#11151f";
  ctx.fillRect(0, 0, MW, MW);
  eye.map.forEach((wall, i) => { if (wall) ctx.drawImage(textures[wall - 1], i % MW, Math.floor(i / MW), 1, 1); });
  ctx.globalAlpha = 0.45;
  for (const { hit, x, y } of rays) line(ctx, WALLS[hit - 1], px, [[eye.px, eye.py], [x, y]]);
  ctx.globalAlpha = 1;
  for (const { hit, x, y } of rays) {
    ctx.fillStyle = WALLS[hit - 1];
    ctx.fillRect(x - 2 * px, y - 2 * px, 4 * px, 4 * px);
  }
  line(ctx, PICKED, 3 * px, [[eye.px, eye.py], [picked.x, picked.y]]);
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(eye.px, eye.py, 5 * px, 0, 2 * Math.PI);
  ctx.fill();
}

function drawColumns(ctx, px, rays, at, colW, textures, dark, texSide) {
  const { x, y, side } = VIEW, unit = side / SCR, one = colW * unit, wide = one > 4 * px ? one * 0.8 : one;
  ctx.save();
  ctx.beginPath();
  ctx.arc(x + side / 2, y + side / 2, side / 2, 0, 2 * Math.PI);
  ctx.fillStyle = "#11151f";
  ctx.fill();
  ctx.clip();
  rays.forEach(({ hit, side: face, far, slice }, c) => {
    const tall = side / far;
    ctx.drawImage((face ? dark : textures)[hit - 1], slice, 0, 1, texSide, x + c * one, y + (side - tall) / 2, wide, tall);
  });
  ctx.fillStyle = PICKED;
  ctx.fillRect(x + at * one, y, one, side);
  ctx.restore();
}

function drawPicture(ctx, px, { slice, far, hit, side: face }, textures, dark, texSide) {
  const { x, y, side } = PICTURE, one = side / texSide;
  ctx.drawImage((face ? dark : textures)[hit - 1], x, y, side, side);
  ctx.strokeStyle = PICKED;
  ctx.lineWidth = 2 * px;
  ctx.strokeRect(x + slice * one, y, one, side);
  const text = x + side + 0.5;
  label(ctx, px, "The yellow ray hits", text, y + 0.8, PICKED);
  label(ctx, px, `${far.toFixed(1)} cells ahead, so its`, text, y + 1.5);
  label(ctx, px, `column is ${Math.round(SCR / far)} pixels tall`, text, y + 2.2);
  label(ctx, px, `and shows slice ${slice} of ${texSide}`, text, y + 2.9);
}

export default [{
  name: "Rays",
  size: () => [28, MW],
  draw(ctx, { view }, px) {
    const textures = view.mTex, dark = view.mTexDark, cams = view.mCam, colW = view.mColW, texSide = textures[0].width;
    const eye = { map: view.mMap, px: view.mPx, py: view.mPy, dx: view.mDx, dy: view.mDy, plx: view.mPlx, ply: view.mPly, texSide };
    const rays = cams.map((cam) => cast(eye, cam)), at = view.mFrame % rays.length;
    drawMap(ctx, px, eye, rays, rays[at], textures);
    label(ctx, px, `${rays.length} rays, ${rays.length} columns`, VIEW.x + VIEW.side / 2, 0.5, "#c9d4e8", "center");
    drawColumns(ctx, px, rays, at, colW, textures, dark, texSide);
    drawPicture(ctx, px, rays[at], textures, dark, texSide);
  },
}];

// Foes appear past the right edge and are dropped past the left one, so this is wider than the screen.
const LEFT = 120, RIGHT = 160;
const TILE = 128;
const [SOLDIER, BARREL, CRATE, HELI] = [1, 2, 3, 4];
const FROM_FOE = 3;

function foe(ctx, scene, i) {
  const x = scene.mEx[i], y = scene.mEy[i], kind = scene.mEkind[i];
  if (kind === SOLDIER) ctx.drawImage(scene.mSoldierStand, x - 30, y - 58);
  if (kind === BARREL) ctx.drawImage(scene.mBarrel, x - 18, y - 46);
  if (kind === CRATE) ctx.drawImage(scene.mCrate, x - 22, y - 43);
  if (kind === HELI) ctx.drawImage(scene.mHeli, x - 56, y - 38, 112, 77);
  ctx.fillStyle = "#fff";
  ctx.font = "14px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(`${scene.mEhp[i]} hp`, x, y + (kind === HELI ? 54 : 18));
  ctx.strokeStyle = "#ffffff80";
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + scene.mEvx[i] / 2, y);
  ctx.stroke();
}

function boss(ctx, { mBossX: x, mBossHp, mBossMaxHp, mDeckY }) {
  ctx.fillStyle = "#ff5b4f55";
  ctx.fillRect(x - 72, mDeckY - 132, 146, 132);
  ctx.fillStyle = "#fff";
  ctx.font = "14px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(`Boss ${mBossHp} of ${mBossMaxHp}`, x, mDeckY - 140);
}

export default [{
  name: "Wide view",
  size: ({ view }) => (view.mScene ? [LEFT + view.mScene.mW + RIGHT, view.mScene.mH] : null),
  draw(ctx, { view }, px) {
    const scene = view.mScene, { mW: w, mH: h, mDeckY: deck } = scene;
    ctx.translate(LEFT, 0);
    ctx.fillStyle = "#2a1c26";
    ctx.fillRect(-LEFT, 0, LEFT + w + RIGHT, h);
    for (let x = -Math.floor(scene.mScroll) - TILE; x < w + RIGHT; x += TILE) ctx.drawImage(scene.mBridge, x, deck, TILE, 96);
    ctx.lineWidth = 2 * px;
    for (let i = 0; i < scene.mEnemyN; i++) foe(ctx, scene, i);
    if (scene.mBossState > 0) boss(ctx, scene);
    for (let i = 0; i < scene.mBulletN; i++) {
      ctx.fillStyle = scene.mBkind[i] === FROM_FOE ? "#ff5b4f" : "#fff27a";
      ctx.fillRect(scene.mBx[i] - 4, scene.mBy[i] - 4, 8, 8);
    }
    ctx.drawImage(scene.mHeroRun0, scene.mHeroX - 32, scene.mHeroY - 62);
    ctx.strokeStyle = "#a8c7fa";
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, w / 2, 0, 2 * Math.PI);
    ctx.stroke();
  },
}];

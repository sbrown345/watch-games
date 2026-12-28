import { NIGHT, SLIME } from "./theme.ts";

type Point = [number, number];
type Curve = [Point, Point, Point, Point];
/** An eye's centre, where its pupil sits from there, how far down the eyelid comes and how many degrees it tilts. */
interface Eye { at: Point; look: Point; lid: number; tilt: number }
interface Pose { body: string; mouth: string; eyes: [Eye, Eye]; extra?: string }

const EYE = 4.2, PUPIL = 2.3, EYELID = "#86bd1c", TONGUE = "#fb7185";
const OPEN = -4.7;
const eye = (at: Point, look: Point, lid: number, tilt: number): Eye => ({ at, look, lid, tilt });
const blob = (x: number, y: number, rx: number, ry: number) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${SLIME}"/>`;

/** The three drawn by hand: the slime from the logo, one starting to go and a puddle. The scores between are mixed from them. */
const DRAWN: Record<number, Pose> = {
  0: {
    body: "M-14 5C-14 -7 -8 -11.5 0 -11.5S14 -7 14 5C14 11.5 -14 11.5 -14 5Z",
    mouth: "M-2.5 4.5Q1 8 4.5 4.5",
    eyes: [eye([-4.5, -1.5], [1, 0.5], OPEN, -6), eye([6, -1.5], [1, 0.5], OPEN, 10)],
  },
  5: {
    body: "M-19.5 8.2C-19 5.6 -15.8 5.8 -14.6 3C-13.4 -.5 -13.2 -7.6 -4 -8.6C3.5 -9.4 10.6 -7.4 12.4 -1.6C13.2 1 13.4 3.4 15.6 4.4C18.4 5.4 21.4 6 21.2 8.4C21 10.6 16.5 10 12.5 10C8 10 6 10.6 1 10.3C-4 10 -7 10.6 -11.5 10.2C-15.5 9.9 -20 10.6 -19.5 8.2Z",
    mouth: "M-4 6.4Q-2 4.9 0 6.3T4 7.2",
    eyes: [eye([-5, -1], [1, 1], -1.2, -6), eye([6, 1], [0.8, 1.1], -0.2, 10)],
  },
  10: {
    body: "M-27 8.2C-27.4 5.4 -21 6 -17.4 4.8C-14.5 3.8 -14 1 -9.5 .6C-5 .2 -3.6 2.8 .5 3C5 3.2 7 1.8 11 2.8C14.5 3.8 15 5.6 19 5.8C23.5 6 27.6 5.8 27 8.4C26.4 10.8 20 9.9 15 10.2C9 10.6 5 9.9 -1 10.2C-7 10.6 -11 9.8 -16 10.2C-21 10.6 -26.4 10.8 -27 8.2Z",
    mouth: "M-3.4 6.6Q-1.4 5.2 .4 6.4T3.8 6.2",
    eyes: [eye([-9, 0.8], [-0.9, -1.3], OPEN, -6), eye([10.5, 4], [1.5, 1.1], -0.6, 14)],
    extra: `${blob(31.5, 9, 2.4, 1.2)}${blob(-31, 9.2, 1.6, 0.9)}<path d="M.6 6.6Q.5 9.7 2.1 9.6T3.3 6.5Z" fill="${TONGUE}"/><circle cx="19" cy="1.8" r="1.5" fill="none" stroke="${SLIME}" stroke-width=".9"/><circle cx="22.4" cy="-2.4" r=".9" fill="${SLIME}"/>`,
  },
};

const mix = (a: number, b: number, share: number) => a + (b - a) * share;
const between = (a: Point, b: Point, share: number): Point => [mix(a[0], b[0], share), mix(a[1], b[1], share)];
const written = (points: Point[]) => points.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`);

function curvesOf(path: string): Curve[] {
  const curves: Curve[] = [];
  let here: Point = [0, 0], bend: Point = here;
  const mirrored = (): Point => [2 * here[0] - bend[0], 2 * here[1] - bend[1]];
  for (const [, command, rest] of path.matchAll(/([MCSQT])([^A-Z]*)/g)) {
    const n = rest!.match(/-?\d*\.?\d+/g)!.map(Number), points = Array.from({ length: n.length / 2 }, (_, i): Point => [n[2 * i]!, n[2 * i + 1]!]), end = points.at(-1)!;
    if (command === "C" || command === "S") {
      const first = command === "C" ? points[0]! : mirrored();
      bend = points.at(-2)!;
      curves.push([here, first, bend, end]);
    } else if (command !== "M") {
      bend = command === "Q" ? points[0]! : mirrored();
      curves.push([here, between(here, bend, 2 / 3), between(end, bend, 2 / 3), end]);
    }
    here = end;
  }
  return curves;
}

function along([a, b, c, d]: Curve, share: number): Point {
  const ab = between(a, b, share), bc = between(b, c, share), cd = between(c, d, share);
  return between(between(ab, bc, share), between(bc, cd, share), share);
}

const FINE = 60;
const finely = (path: string): Point[] => {
  const curves = curvesOf(path);
  return [...curves.flatMap((c) => Array.from({ length: FINE }, (_, i) => along(c, i / FINE))), curves.at(-1)![3]];
};

function evenly(points: Point[], steps: number): Point[] {
  const travelled = [0];
  for (let i = 1; i < points.length; i++) travelled.push(travelled[i - 1]! + Math.hypot(points[i]![0] - points[i - 1]![0], points[i]![1] - points[i - 1]![1]));
  return Array.from({ length: steps + 1 }, (_, i) => {
    const want = (travelled.at(-1)! * i) / steps, after = Math.max(1, travelled.findIndex((t) => t >= want));
    return between(points[after - 1]!, points[after]!, (want - travelled[after - 1]!) / (travelled[after]! - travelled[after - 1]!));
  });
}

/** Points in the same order for every body, from its left tip over the top to its right tip and back underneath. */
function outline(body: string): Point[] {
  const points = finely(body), right = points.reduce((best, p, i) => (p[0] > points[best]![0] ? i : best), 0);
  return [...evenly(points.slice(0, right + 1), 34).slice(0, -1), ...evenly(points.slice(right), 18).slice(0, -1)];
}

function drawEye({ at: [x, y], look, lid, tilt }: Eye): string {
  const open = `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${EYE}" fill="#fff"/><circle cx="${(x + look[0]).toFixed(2)}" cy="${(y + look[1]).toFixed(2)}" r="${PUPIL}" fill="${NIGHT}"/>`;
  if (lid <= -EYE) return open;
  const r = EYE + 0.15, half = Math.sqrt(r * r - lid * lid), turn = (tilt * Math.PI) / 180;
  const [from, to] = written([-half, half].map((u): Point => [x + u * Math.cos(turn) - lid * Math.sin(turn), y + u * Math.sin(turn) + lid * Math.cos(turn)]));
  return `${open}<path d="M${from}A${r} ${r} 0 ${lid > 0 ? 1 : 0} 1 ${to}Z" fill="${EYELID}"/>`;
}

const draw = ({ body, mouth, eyes, extra = "" }: Pose) => `<path d="${body}" fill="${SLIME}"/>${eyes.map(drawEye).join("")}<path d="${mouth}" fill="none" stroke="${NIGHT}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>${extra}`;

function pose(score: number): Pose {
  if (DRAWN[score]) return DRAWN[score];
  const low = score < 5 ? 0 : 5, a = DRAWN[low]!, b = DRAWN[low + 5]!, melted = (score - low) / 5;
  // The face changes later than the body, or 2/10 already looks miserable.
  const tired = low === 0 ? melted ** 2.2 : melted;
  const theirs = outline(b.body), body = outline(a.body).map((p, i) => between(p, theirs[i]!, melted));
  const corners = written(body), middles = written(body.map((p, i) => between(p, body[(i + 1) % body.length]!, 0.5)));
  const smile = evenly(finely(b.mouth), 10);
  return {
    body: `M${middles.at(-1)}${corners.map((c, i) => `Q${c} ${middles[i]}`).join("")}Z`,
    mouth: `M${written(evenly(finely(a.mouth), 10).map((p, i) => between(p, smile[i]!, tired))).join("L")}`,
    eyes: a.eyes.map((e, i) => { const f = b.eyes[i]!; return eye(between(e.at, f.at, tired), between(e.look, f.look, tired), mix(e.lid, f.lid, tired), mix(e.tilt, f.tilt, tired)); }) as [Eye, Eye],
    extra: score === 8 ? blob(29.4, 9.1, 1, 0.9) : score === 9 ? `${blob(29.9, 9.1, 1.5, 0.9)}<circle cx="20" cy="1.6" r="1.1" fill="${SLIME}"/>` : "",
  };
}

export const SCORES = Array.from({ length: 11 }, (_, score) => score);
export const monsters = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${SCORES.map((n) => `<g id="slop${n}">${draw(pose(n))}</g>`).join("")}</defs></svg>`;
export const monster = (score: number) => `<svg class="monster" viewBox="-34 -14 68 26" aria-hidden="true"><use href="#slop${score}"/></svg>`;

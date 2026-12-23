// What a person does in the exported page: the debug page's tour, and the page on a phone with a bug report.
import { mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { QUICK } from "../src/timing.ts";
import { Film } from "./browser.ts";
import { GENERATED, WORK, at, builtGame, mj, note, run } from "./kit.ts";

const button = (text: string) => `[...document.querySelectorAll("button")].find((b) => b.offsetParent && b.textContent.trim() === ${JSON.stringify(text)})`;
const row = (text: string) => `[...document.querySelectorAll(".elements .node")].find((n) => n.textContent.includes(${JSON.stringify(text)}))`;
const onWatch = (x: number, y: number) => `(() => { const c = [...document.querySelectorAll("canvas")].filter((c) => c.offsetParent).sort((a, b) => b.clientWidth - a.clientWidth)[0], r = c.getBoundingClientRect(); return { getBoundingClientRect: () => ({ x: r.x + r.width * ${x}, y: r.y + r.height * ${y}, width: 0, height: 0 }) }; })()`;
const DESK = { width: 1440, height: 810, scale: 2 };

const PHONE = { width: 390, height: 844 };

/** `debug` has DevTools and holds the source. `players` has neither. */
const FLAGS = { debug: ["--debug"], players: ["--build", "--release"] };
async function page(kind: keyof typeof FLAGS) {
  const out = join(WORK, `${kind}.html`);
  await mj("web", join(await builtGame(), "../.."), out, ...FLAGS[kind]);
  return `file://${out}`;
}

/** The game's own demo, this far in. DOWN on the title screen starts it. */
async function demo(film: Film, seconds: number) {
  await Bun.sleep(2500);
  await film.play(4.5);
  await film.key("ArrowDown", "ArrowDown", 40);
  await film.play(seconds);
}

const TALLEST = `(() => {
  const c = document.querySelector("canvas.near"), r = c.getBoundingClientRect(), { data } = c.getContext("2d").getImageData(0, 0, c.width, c.height);
  let best = { x: 0, y: c.height };
  for (let x = Math.round(c.width * 0.1); x < c.width * 0.9; x++) for (let y = Math.round(c.height * 0.12); y < best.y; y++) {
    const i = 4 * (y * c.width + x);
    if (data[i + 3] > 200 && Math.max(data[i], data[i + 1], data[i + 2]) - Math.min(data[i], data[i + 1], data[i + 2]) > 90) { best = { x, y }; break; }
  }
  return { getBoundingClientRect: () => ({ x: r.x + (best.x + 1) * r.width / c.width, y: r.y + r.height * 0.8, width: 0, height: 0 }) };
})()`;

/** The debug page's tour in four parts. Each has a browser of its own, which goes through the parts before it unfilmed. */
export async function devtools() {
  const url = await page("debug"), marks: Record<string, Record<string, number>> = {};
  await Promise.all(["open", "draws", "layers", "slowest"].map((part) => tour(url, part, marks)));
  await run("ffmpeg", "-v", "error", "-y", "-i", at("dev-layers.mp4"), "-vf", `setpts=PTS/${QUICK},fps=30`, "-crf", "14", "-g", "15", at("dev-layers-quick.mp4"));
  writeFileSync(join(GENERATED, "devtools.json"), JSON.stringify(marks, null, 1) + "\n");
}

async function tour(url: string, wanted: string, marks: Record<string, Record<string, number>>) {
  const film = await Film.open(url, DESK);
  let done = false;
  const shoot = async (name: string, act: () => Promise<unknown>) => {
    if (done) return;
    if (name === wanted) film.start(at(`dev-${name}.mp4`));
    await act();
    if (name !== wanted) return;
    await film.stop();
    marks[name] = { ...film.marks, end: film.frames / 30 };
    done = true;
  };
  await demo(film, 14);
  await film.show(true);
  await film.move({ x: 700, y: 420 }, 0.1);
  await shoot("open", async () => {
    await film.play(1);
    await film.click("document.getElementById('debug')", 0.8);
    film.mark("open");
    await film.play(3.2);
  });
  await film.key("F8", "F8", 119);
  await shoot("draws", async () => {
    await film.play(0.3);
    for (const name of ["Stage.draw", "Hud.draw", "World.draw"]) {
      await film.move(row(name), 0.55);
      film.mark(name);
      await film.play(0.45);
    }
    await film.click("[...document.querySelectorAll('button')].find((b) => b.offsetParent && /point/i.test(b.title + b.ariaLabel))", 0.7);
    await film.move(onWatch(0.62, 0.72), 0.7);
    await film.move(onWatch(0.33, 0.6), 0.9);
    film.mark("point");
    await film.play(0.5);
    await film.press(); await film.play(0.06); await film.release();
    film.mark("found");
    await film.play(3);
  });
  await shoot("layers", async () => {
    await film.click(button("Layers"), 0.5);
    film.mark("layers");
    await film.play(0.8);
    await film.click(button("Build it up"), 0.6);
    film.mark("build");
    await film.play(6.6);
    film.mark("built");
    await film.move({ x: 1000, y: 330 }, 0.4);
    await film.press();
    await film.move({ x: 1150, y: 290 }, 1.3);
    await film.move({ x: 900, y: 350 }, 1.6);
    await film.release();
    await film.play(0.4);
  });
  await shoot("slowest", async () => {
    await film.click(button("Performance"), 0.6);
    film.mark("timeline");
    await film.play(1);
    await film.click(TALLEST, 0.7);
    film.mark("picked");
    await film.play(0.9);
    await film.click(button("Go back to this frame"), 0.7);
    // The page plays its recording again in slices, so its clock has to be moved by hand until it is there.
    film.mark("back");
    await film.play(3);
  });
  await film.close();
}

/** Somebody plays the page on a phone, reports a problem, and `mj replay` goes back to where they were. */
export async function phone() {
  const downloads = join(WORK, "report"), taps: { at: number; x: number; y: number }[] = [];
  rmSync(downloads, { recursive: true, force: true });
  mkdirSync(downloads, { recursive: true });
  const film = await Film.open(await page("players"), { ...PHONE, scale: 2, touch: true });
  await film.send("Browser.setDownloadBehavior", { behavior: "allow", downloadPath: downloads });
  const tap = async (id: string) => {
    await film.move(`document.querySelector(${JSON.stringify(id)})`, 0.1);
    taps.push({ at: film.frames / 30, ...film.pointer });
    await film.play(0.15);
    await film.press(); await film.play(0.06); await film.release();
  };
  await demo(film, 24);
  film.start(at("phone.mp4"));
  await film.play(9);
  film.mark("menu");
  await tap("#menu");
  await film.play(0.7);
  await tap("#problem");
  await film.play(0.6);
  await film.type("The smoke should clear sooner", 1.6);
  await film.play(0.3);
  await tap("#report div button:last-child");
  for (let i = 0; i < 100 && await film.run("document.querySelector('#report').open"); i++) await Bun.sleep(50);
  film.mark("saved");
  await film.keep();
  await film.play(1);
  await film.stop();
  let zip: string | undefined;
  for (let i = 0; i < 60 && !zip; i++) { await Bun.sleep(250); zip = readdirSync(downloads).find((f) => f.endsWith(".zip")); }
  await film.close();
  if (!zip) throw new Error("the page saved no report");
  const said = await mj("replay", join(downloads, zip), `shot ${at("replayed.png")}`);
  note({ phone: { ...film.marks, taps }, replay: said.split("\n").filter((l) => /^(replayed|the screen matched)/.test(l)) });
}

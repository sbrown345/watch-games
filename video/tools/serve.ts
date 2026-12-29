// What a person does in an `mj serve` page: tells the agent what is wrong, and plays with buttons.
import { cpSync, existsSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { Film } from "./browser.ts";
import { APPS, HERE, MJ, WORK, at, mj, note, run } from "./kit.ts";

const DESK = { width: 1280, height: 720, scale: 1.5 };
const onWatch = (x: number, y: number) => `(() => { const r = document.querySelector("canvas").getBoundingClientRect(); return { getBoundingClientRect: () => ({ x: r.x + r.width * ${x}, y: r.y + r.height * ${y}, width: 0, height: 0 }) }; })()`;

/** A demo of its own to break: a copy with one of the patches in footage/ on it. */
export async function broken(demo: string, patch: string) {
  const app = join(WORK, `${demo}-broken`), change = (...how: string[]) => run("patch", "-d", app, "-p1", ...how, "-i", join(HERE, "footage", patch));
  rmSync(app, { recursive: true, force: true });
  cpSync(join(MJ, "demos", demo), app, { recursive: true, filter: (from) => !/\/(bin|node_modules)$/.test(from) });
  await change();
  return { app, mend: () => change("-R") };
}

async function served(app: string, film: (page: string, port: string) => Promise<unknown>) {
  const server = Bun.spawn(["bun", join(MJ, "src/cli.ts"), "serve", app, "--port", "0"], { cwd: MJ, stdout: "pipe", stderr: "inherit" });
  try {
    let said = "", url: RegExpExecArray | null = null;
    for await (const part of server.stdout.pipeThrough(new TextDecoderStream())) if ((url = /http:\/\/127\.0\.0\.1:(\d+)\//.exec(said += part))) break;
    if (!url) throw new Error(`mj serve gave no address: ${said}`);
    for (let up = false; !up; await Bun.sleep(200)) up = await fetch(`${url[0]}status`).then(async (r) => !(await r.json() as { building: boolean }).building, () => false);
    await film(url[0], url[1]!);
  } finally {
    server.kill();
    await server.exited;
  }
}

/** The fox floats. The player points at it, the bug is taken out again, and the page loads the build where they were. */
export async function told() {
  const { app, mend } = await broken("bellwake", "floating-fox.patch"), notes = join(homedir(), ".monkeyjump/notes");
  // The page would show the notes of the last filming.
  if (existsSync(notes)) for (const old of readdirSync(notes)) if (old.startsWith("bellwake-broken-")) rmSync(join(notes, old), { recursive: true });
  await served(app, async (url, port) => {
    const heard = mj("notes", "wait", "--for", "3m", "--port", port), film = await Film.open(url, { ...DESK, scale: 2.5 });
    await Bun.sleep(2500);
    await film.play(1);
    await film.click(onWatch(0.5, 0.74), 0.1);
    await film.play(1.5);
    await film.show(true);
    await film.move(onWatch(0.68, 0.72), 0.1);
    film.start(at("serve-note.mp4"));
    await film.play(1.4);
    film.mark("say");
    await film.key("n", "KeyN", 78);
    await film.play(0.3);
    await film.click(onWatch(0.5, 0.6), 0.6);
    film.mark("pointed");
    await film.play(0.6);
    await film.type("The fox is floating", 1.2);
    film.mark("written");
    await film.play(2);
    film.mark("sent");
    await film.key("Enter", "Enter", 13);
    const words = await heard, id = /mj notes reply (\d+)/.exec(words)![1]!, answer = "The fox stands on the path now";
    await film.play(0.8);
    await mend();
    await mj("notes", "reply", id, answer, "--port", port);
    for (let i = 0; i < 1200 && !await film.run(`document.body.innerText.includes(${JSON.stringify(answer)})`).catch(() => false); i++) await Bun.sleep(50);
    // The page's notice about the new build goes away by itself after 6 seconds.
    await Bun.sleep(7500);
    await film.show(true);
    await film.move(onWatch(0.68, 0.72), 0.04);
    film.mark("mended");
    await film.play(4.5);
    film.mark("walks");
    await film.click(onWatch(0.5, 0.45), 0.5);
    await film.play(2);
    await film.stop();
    await film.close();
    note({ told: film.marks });
  });
}

const KEYS = { up: { key: "ArrowUp", vk: 38 }, enter: { key: "Enter", vk: 13 } };
const PRESSES = [{ button: "up", tick: 2 }, { button: "enter", tick: 5 }, { button: "up", tick: 8 }] as const;
const TICK_MS = 500, HELD_MS = 300, FILMED_MS = 8000;
/** What mj adds to the length of a press before the next step, and where the script is when the wait after the first press ends. */
const SETTLES_MS = 50, READY_MS = 5177, FROM_MS = 5200;

/** Rift Runner in the page, and the same presses in MJ Link, the app that makes a watch the controller. The simulated computer takes them. */
export async function pressed() {
  const computer = join(WORK, "computer.json"), link = join(MJ, "controller");
  await Bun.write(computer, JSON.stringify({ devices: [{ name: "mj", services: [{ uuid: "6d6a0001-6c69-4e6b-8000-00805f9b34fb", characteristics: [{ uuid: "6d6a0002-6c69-4e6b-8000-00805f9b34fb" }] }] }] }));
  await mj("build", link, "--device", "fenix9pro51mm");
  const filmed = async (script: string) => {
    await mj("record", link, at("link.mp4"), `press enter; wait 5s; ${script}`, "--ble", computer, "--from", `${FROM_MS}ms`, "--fps", "30", "--layers", join(WORK, "link"), "--values", "view.mRadio.mLast");
    return (JSON.parse(readFileSync(join(WORK, "link/layers.json"), "utf8")) as { images: { watchMs: number; values: Record<string, string> }[] }).images.map((image) => ({ ms: image.watchMs - FROM_MS, says: JSON.parse(image.values["view.mRadio.mLast"] ?? '""') as string }));
  };
  // MJ Link draws twice a second, so each press comes just before it draws: then its text agrees with the button.
  const first = (await filmed(`wait ${FILMED_MS}ms`)).find((image) => image.ms >= 0)!.ms % TICK_MS;
  const presses = PRESSES.map(({ button, tick }) => ({ button, ms: Math.round(first + tick * TICK_MS - 40) }));
  let clock = READY_MS - FROM_MS;
  const script = presses.map(({ button, ms }) => { const wait = ms - clock; clock = ms + HELD_MS + SETTLES_MS; return `wait ${wait}ms; press ${button} ${HELD_MS}`; }).join("; ");
  const images = await filmed(`${script}; wait ${FILMED_MS - clock}ms`);
  // When the watch says each button is down, and when it says it is up again.
  const says = images.flatMap(({ ms, says }, i) => (/ pressed$/.test(says) && images[i - 1]?.says !== says ? [{ at: ms / 1000, until: (images.slice(i).find((image) => image.says !== says)?.ms ?? FILMED_MS) / 1000, button: says.replace(" pressed", "") }] : []));
  if (says.length !== presses.length) throw new Error(`the watch showed ${says.length} of ${presses.length} presses`);

  await served(join(APPS, "rift-runner"), async (url) => {
    const film = await Film.open(url, DESK);
    await Bun.sleep(2500);
    await film.play(2);
    await film.key("Enter", "Enter", 13);
    await film.play(1);
    film.start(at("serve-play.mp4"));
    const until = (ms: number) => film.play(Math.max(1 / 30, ms / 1000 - film.frames / 30));
    for (const { button, ms } of presses) {
      const { key, vk } = KEYS[button];
      await until(ms);
      await film.hold(key, vk);
      await until(ms + HELD_MS);
      await film.letGo(key, vk);
    }
    await until(FILMED_MS);
    await film.stop();
    await film.close();
  });
  note({ pressed: says });
}

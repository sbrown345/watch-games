// What a person does in an `mj serve` page: tells the agent what is wrong, and plays with buttons.
import { cpSync, existsSync, readdirSync, rmSync } from "node:fs";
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

/** The fox floats. The player points at it, an agent mends it, and the page loads the build where they were. */
export async function told() {
  const { app, mend } = await broken("bellwake", "floating-fox.patch"), notes = join(homedir(), ".monkeyjump/notes");
  // The page would show the notes of the last filming.
  if (existsSync(notes)) for (const old of readdirSync(notes)) if (old.startsWith("bellwake-broken-")) rmSync(join(notes, old), { recursive: true });
  await served(app, async (url, port) => {
    const heard = mj("notes", "wait", "--for", "3m", "--port", port), film = await Film.open(url, DESK);
    await Bun.sleep(2500);
    await film.play(1);
    await film.show(true);
    await film.move(onWatch(0.62, 0.9), 0.1);
    film.start(at("serve-note.mp4"));
    await film.play(0.5);
    await film.click(onWatch(0.5, 0.74), 0.4);
    await film.play(1);
    film.mark("say");
    await film.key("n", "KeyN", 78);
    await film.play(0.5);
    await film.click(onWatch(0.5, 0.6), 0.6);
    film.mark("pointed");
    await film.play(0.3);
    await film.type("The fox is floating", 1);
    await film.play(0.4);
    film.mark("sent");
    await film.key("Enter", "Enter", 13);
    const words = await heard, id = /mj notes reply (\d+)/.exec(words)![1]!, answer = "The fox stands on the path now";
    await film.play(1.3);
    await mend();
    await mj("notes", "reply", id, answer, "--port", port);
    for (let i = 0; i < 400 && !await film.run(`document.body.innerText.includes(${JSON.stringify(answer)})`).catch(() => false); i++) await Bun.sleep(50);
    await Bun.sleep(1500);
    await film.show(true);
    await film.move(onWatch(0.62, 0.9), 0.04);
    film.mark("mended");
    await film.play(2);
    await film.click(onWatch(0.5, 0.4), 0.5);
    await film.play(3);
    await film.stop();
    await film.close();
    note({ told: film.marks });
  });
}

/** Rift Runner in the page, flown with the buttons at known times. */
export async function pressed() {
  const app = join(APPS, "rift-runner"), keys: { at: number; key: string }[] = [];
  await served(app, async (url) => {
    const film = await Film.open(url, DESK);
    await Bun.sleep(2500);
    await film.play(2);
    film.start(at("serve-play.mp4"));
    for (const [key, wait] of [["Enter", 1.6], ["ArrowDown", 0.7], ["ArrowDown", 0.7], ["ArrowUp", 0.7], ["ArrowUp", 0.7], ["ArrowUp", 0.8], ["ArrowDown", 0.8], ["Enter", 1.2], ["ArrowDown", 0.7], ["ArrowDown", 0.7], ["ArrowUp", 0.8], ["ArrowUp", 2]] as const) {
      keys.push({ at: film.frames / 30, key });
      await film.key(key, key, { Enter: 13, ArrowUp: 38, ArrowDown: 40 }[key]);
      await film.play(wait);
    }
    await film.stop();
    await film.close();
  });
  // The same presses in MJ Link, the app that makes a watch the controller. The simulated computer takes them.
  const computer = join(WORK, "computer.json"), [first, ...rest] = keys, name = { Enter: "enter", ArrowUp: "up", ArrowDown: "down" };
  await Bun.write(computer, JSON.stringify({ devices: [{ name: "mj", services: [{ uuid: "6d6a0001-6c69-4e6b-8000-00805f9b34fb", characteristics: [{ uuid: "6d6a0002-6c69-4e6b-8000-00805f9b34fb" }] }] }] }));
  await mj("build", join(MJ, "controller"), "--device", "fenix9pro51mm");
  const script = [first!, ...rest].map(({ key, at: when }, i, all) => `press ${name[key as keyof typeof name]}; wait ${Math.round(((all[i + 1]?.at ?? when + 3) - when) * 1000)}ms`).join("; ");
  await mj("record", join(MJ, "controller"), at("link.mp4"), `press enter; wait 5s; ${script}`, "--ble", computer, "--from", "5s", "--fps", "30");
  note({ pressed: keys });
}

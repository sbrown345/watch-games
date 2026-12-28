// Films everything the two films show, with monkeyjump and Chromium.
//
//   bun tools/footage.ts              everything that is missing
//   bun tools/footage.ts pier chest   these, again
//
// MJ is a monkeyjump checkout and APPS the folder that holds a clone of sorry-we-missed-you.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { APPS, GAME, GENERATED, HERE, MJ, SKYLINE, WORK, at, builtGame, facts, mj, note, run } from "./kit.ts";
import { devtools, phone } from "./pages.ts";
import { broken, pressed, told } from "./serve.ts";

const RENDER = join(HERE, "out/render");
const X264 = ["-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-crf", "13", "-g", "15"];

const PIER = "wait 5s; press down;";
const FREEZE_S = 23.62; // two explosions, a drone and a still camera
const WATCHES = ["fenix9pro51mm", "fenix843mm", "venu3s", "vivoactive6", "fenix7x", "venux1"];

const upToTheFreeze = async (name: string) => ["record", await builtGame(), at(`${name}.mp4`), `${PIER} wait 18900ms`, "--from", "21s", "--frames", "9000", "--fps", "30", "--layers", at(name)];

const shots: Record<string, () => Promise<unknown>> = {
  async pier() {
    await mj("record", await builtGame(), at("pier.mp4"), `${PIER} wait 62s`, "--from", "12s", "--frames", "9000", "--fps", "30");
  },
  // The frames before the freeze, in layers. `picture` is the frozen one.
  async layers() {
    await mj(...await upToTheFreeze("layers"));
    const { images } = JSON.parse(readFileSync(at("layers/layers.json"), "utf8")) as { images: { watchMs: number }[] };
    note({ freeze: images.findIndex((image) => image.watchMs > FREEZE_S * 1000) - 1 });
    cpSync(at("layers/layers.json"), join(GENERATED, "layers.json"));
  },
  // The same frames for Blender: whole sprites, and each blast apart from its glow.
  async cast() {
    await mj(...await upToTheFreeze("cast"), "--margin", "160", "--by", "line", "--values", "view.flow.world.camX,view.flow.world.mShake");
  },
  async draws() {
    await mj("record", await builtGame(), at("draws.mp4"), `${PIER} wait 18700ms`, "--from", `${FREEZE_S}s`, "--frames", "9000", "--fps", "30", "--layers", at("draws"), "--by", "draw");
    cpSync(at("draws/layers.json"), join(GENERATED, "draws.json"));
  },
  async watches() {
    const screens = await Promise.all(WATCHES.map(async (id) => {
      const prg = join(WORK, `skyline-${id}.prg`);
      await mj("build", SKYLINE, "--device", id, "--out", prg);
      await mj("record", prg, at(`watch-${id}.mp4`), "wait 12s", "--frames", "2000", "--fps", "30");
      const about = JSON.parse(readFileSync(join(process.env.HOME!, ".Garmin/ConnectIQ/Devices", id, "compiler.json"), "utf8"));
      return { id, name: about.displayName as string, width: about.resolution.width as number, height: about.resolution.height as number, round: about.displayType !== "RECTANGLE" && !/venux1/.test(id) };
    }));
    writeFileSync(join(GENERATED, "watches.json"), JSON.stringify(screens, null, 1) + "\n");
  },
  async skyline() {
    const [before, after] = await Promise.all((["slow", "fast"] as const).map(async (name) => {
      const prg = join(WORK, `skyline-${name}.prg`);
      await mj("build", SKYLINE, "--jungle", join(SKYLINE, name === "slow" ? "slow.jungle" : "monkey.jungle"), "--out", prg);
      await mj("record", prg, at(`skyline-${name}.mp4`), "wait 16s", "--frames", "2000", "--fps", "60");
      const perf = JSON.parse((await mj("perf", prg, "wait 6s", "--json")).replace(/^[^{]*/, "").replace(/[^}]*$/, ""));
      return { prg, fps: perf.perf.fps as number, ms: perf.perf.frameMs.p50 as number };
    }));
    const prof = (await mj("prof", before!.prg, "wait 3s", "--by", "line", "--top", "3")).split("\n");
    const rows = prof.flatMap((l) => { const m = /^\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+.*\/(\w+\.mc):(\d+)/.exec(l); return m ? [{ ms: Number(m[1]), file: m[4], line: Number(m[5]) }] : []; });
    const source = readFileSync(join(SKYLINE, "source/SkylineView.mc"), "utf8").split("\n");
    note({ beforeFps: Math.round(before!.fps), afterFps: Math.round(after!.fps), beforeMs: before!.ms, afterMs: after!.ms, prof: rows.map((r) => ({ ...r, code: source[r.line - 1]!.trim() })) });
  },
  // Three drags, and where the finger was, so the film can show it.
  async chest() {
    const app = join(MJ, "demos/vitrine2"), from = 4000, seconds = 21;
    const drags = [{ wait: 700, path: [370, 300, 110, 235], ms: 1900 }, { wait: 500, path: [110, 170, 360, 330], ms: 2300 }, { wait: 500, path: [380, 330, 90, 250], ms: 2100 }];
    const script = drags.map((d) => `wait ${d.wait}ms; drag ${d.path.join(" ")} ${d.ms}`).join("; ");
    await mj("build", app);
    await mj("record", app, at("chest.mp4"), `wait ${from}ms; ${script}; wait ${seconds}s`, "--from", `${from}ms`, "--frames", "3000", "--fps", "30", "--layers", at("chest"), "--values", "view.mYaw,view.mPitch");
    const { images } = JSON.parse(readFileSync(at("chest/layers.json"), "utf8")) as { images: { watchMs: number; values: Record<string, number> }[] };
    const poses = images.slice(0, seconds * 30).map((i) => [i.values["view.mYaw"], i.values["view.mPitch"]]);
    let start = from - images[0]!.watchMs;
    const touches = drags.map((d) => { const at = start + d.wait; start = at + d.ms; return { atMs: at, ms: d.ms, path: d.path }; });
    writeFileSync(join(GENERATED, "chest.json"), JSON.stringify({ poses, touches }) + "\n");
    rmSync(at("chest"), { recursive: true });
  },
  async wall() {
    await mj("build", join(MJ, "demos/raycrawl"));
    const keys = ["up", "down", "enter"];
    await Promise.all(Array.from({ length: 24 }, (_, i) => mj("record", join(MJ, "demos/raycrawl"), join(WORK, `ray-${i}.mp4`), Array.from({ length: 9 }, (_, k) => `wait ${400 + ((i * 7 + k * 5) % 9) * 130}ms; press ${keys[(i + k * k) % 3]}`).join("; ") + "; wait 8s", "--from", "1s", "--frames", "2000", "--fps", "30")));
    const inputs = Array.from({ length: 24 }, (_, i) => ["-i", join(WORK, `ray-${i}.mp4`)]).flat();
    const small = Array.from({ length: 24 }, (_, i) => `[${i}:v]trim=0:9,setpts=PTS-STARTPTS,scale=232:232,pad=240:240:4:4[v${i}]`).join(";");
    const grid = Array.from({ length: 24 }, (_, i) => `${(i % 8) * 240}_${Math.floor(i / 8) * 240}`).join("|");
    const film = Bun.spawnSync(["ffmpeg", "-v", "error", "-y", ...inputs, "-filter_complex", `${small};${Array.from({ length: 24 }, (_, i) => `[v${i}]`).join("")}xstack=inputs=24:layout=${grid}[out]`, "-map", "[out]", "-an", "-crf", "17", "-pix_fmt", "yuv420p", at("wall.mp4")]);
    if (film.exitCode !== 0) throw new Error(String(film.stderr));
  },
  async verify() {
    await mj("build", join(MJ, "demos/firebridge"));
    const text = await mj("verify", join(MJ, "demos/firebridge"), "--secs", "30");
    const paths = /over (\d+) paths/.exec(text)![1]!;
    note({ ways: (Math.floor(Number(paths) / 100) * 100).toLocaleString("en-GB"), verify: text.split("\n").filter((l) => /^(search|walks|code|no crash)/.test(l)).map((l) => l.replace(/;? ?out\/verify.*$/, "")) });
  },
  // Every cost that was measured on the watch's current firmware.
  async costs() {
    const rows = [...(await mj("profile")).matchAll(/^ +(\S+) +([\d.]+)(?: \+\S+)? +watch +(?!\[)/gm)].map((m) => [m[1], Number(m[2]).toLocaleString("en-GB", { maximumFractionDigits: 0 })]).filter(([, us]) => us !== "0");
    writeFileSync(join(GENERATED, "costs.json"), JSON.stringify(rows) + "\n");
  },
  async lightTrick() {
    const from = join(GAME, "assets/relight.webp"), to = at("relight");
    mkdirSync(to, { recursive: true });
    const cut = Bun.spawnSync(["magick", from, "-coalesce", join(to, "%d.png")]);
    if (cut.exitCode !== 0) throw new Error(String(cut.stderr));
  },
  // The boxing game's session was recorded once, with a real agent, and is kept in agent/.
  async agent() {
    for (const name of readdirSync(join(HERE, "agent"))) if (/png|mp4/.test(name)) cpSync(join(HERE, "agent", name), at(`agent-${name}`));
    cpSync(join(HERE, "agent/steps.json"), join(GENERATED, "steps.json"));
  },
  async pier3d() {
    const model = join(GAME, "out/raw/pier.blend"), pictures = join(RENDER, "pier");
    if (!existsSync(model)) throw new Error("make the pier's model first: blender -b --factory-startup --python art/levels/pier.py in the game's folder");
    await run("blender", "-b", model, "--python", join(HERE, "blender/pier.py"), "--", at("cast"), String(facts().freeze), pictures);
    await run("ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", "gradients=s=1920x1080:c0=0x101a3c:c1=0x33406e:x0=0:y0=0:x1=0:y1=800:r=30:speed=0.00001", "-framerate", "30", "-i", join(pictures, "%05d.png"), "-filter_complex", "[0][1]overlay=shortest=1,scale=out_color_matrix=bt709,format=yuv420p", ...X264, at("pier3d.mp4"));
  },
  async chest3d() {
    const model = join(MJ, "out/vitrine2/chest.blend"), orbit = join(MJ, "demos/vitrine2/art"), poses = join(GENERATED, "chest.json");
    if (!existsSync(model)) await run("blender", "-b", "--factory-startup", "--python", join(orbit, "props.py"), "--", "save", "chest");
    for (const [name, task] of [["chest", "turn"], ["chest-views", "views"]] as const) await run("blender", "-b", model, "--python", join(HERE, "blender/chest.py"), "--", orbit, poses, join(RENDER, name), task);
    await run("ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", "color=0x0f172a:s=840x840:r=30", "-framerate", "30", "-i", join(RENDER, "chest/%05d.png"), "-filter_complex", "[0][1]overlay=shortest=1,scale=out_color_matrix=bt709,format=yuv420p", ...X264, at("chest3d.mp4"));
    await run("magick", "montage", join(RENDER, "chest-views/*.png"), "-background", "none", "-geometry", "120x120+0+0", "-tile", "36x6", "-quality", "86", at("views.webp"));
  },
  async clips() {
    for (const name of ["missed-you", "tilewind-3d", "starwake", "polarity", "rooklight", "astra", "vitrine2", "firebridge", "duat", "mirage2", "afterglow"]) cpSync(join(MJ, `assets/${name}.mp4`), at(`clip-${name}.mp4`));
    cpSync(join(APPS, "rift-runner/docs/flight.mp4"), at("clip-rift-runner.mp4"));
    await run("ffmpeg", "-v", "error", "-y", "-i", at("clip-rift-runner.mp4"), "-vf", "fps=11,fps=30", "-an", ...X264, at("clip-rift-runner-11fps.mp4"));
    for (const name of ["music_title.ogg", "music_story.ogg", "music_scores.ogg"]) cpSync(join(GAME, "resources/audio", name), at(name));
  },
  devtools,
  phone,
  told,
  pressed,
  // A watch face and two small apps, so the film isn't all games.
  async apps() {
    const play = { station: "wait 8s", steps: "wait 8s", tinker: "wait 1500ms; press down; wait 700ms; press down; wait 700ms; press enter; wait 5s" };
    await Promise.all(Object.entries(play).map(async ([name, script]) => {
      await mj("build", join(MJ, "demos", name));
      await mj("record", join(MJ, "demos", name), at(`app-${name}.mp4`), script, "--fps", "30", ...(name === "steps" ? ["--state", "steps=7240"] : []));
    }));
  },
  // Firebridge with a bug planted in it: `mj verify` finds the crash, and 24 runs play side by side. The last one crashes.
  async crash() {
    const { app } = await broken("firebridge", "third-grenade.patch");
    await mj("build", app);
    const search = Bun.spawnSync(["bun", join(MJ, "src/cli.ts"), "verify", "."], { cwd: app }), said = search.stdout.toString();
    if (search.exitCode !== 1) throw new Error(`mj verify was meant to find a crash: ${said}`);
    const keys = ["enter", "up", "tap 330 280", "enter", "tap 330 130"], play = (i: number) => Array.from({ length: 14 }, (_, k) => `${(keys[(i * 3 + k * k) % 5]!).replace(/^(enter|up)$/, "press $1")}; wait ${300 + ((i * 7 + k * 5) % 9) * 90}ms`).join("; ");
    await Promise.all(Array.from({ length: 24 }, (_, i) => mj("record", app, at(`crash/${i}.mp4`), `wait ${500 + (i % 7) * 60}ms; ${play(i)}`, "--frames", "400", "--fps", "30")));
    const last = Bun.spawnSync(["bun", join(MJ, "src/cli.ts"), "record", app, at("crash/crashed.mp4"), "wait 900ms; press enter; wait 700ms; press up; wait 1s; press down; wait 120ms; press down; wait 120ms; press down; wait 1s", "--fps", "30"]);
    if (last.exitCode !== 2) throw new Error(`the last run was meant to crash: ${last.stderr}`);
    // The wall holds them all. The one that crashes stops on its last frame.
    const crashed = 11, films = Array.from({ length: 24 }, (_, i) => at(i === crashed ? "crash/crashed.mp4" : `crash/${i}.mp4`));
    const cells = films.map((_, i) => `[${i}:v]fps=30,scale=240:240,tpad=stop_mode=clone:stop_duration=9,trim=0:9,setpts=PTS-STARTPTS[v${i}]`).join(";");
    await run("ffmpeg", "-v", "error", "-y", ...films.flatMap((f) => ["-i", f]), "-filter_complex", `${cells};${films.map((_, i) => `[v${i}]`).join("")}xstack=inputs=24:layout=${films.map((_, i) => `${(i % 8) * 240}_${Math.floor(i / 8) * 240}`).join("|")}[out]`, "-map", "[out]", "-an", "-pix_fmt", "yuv420p", ...X264, at("crash-wall.mp4"));
    note({ crash: said.split("\n").filter((l) => /^(search|walks|crash|FAILED)|^  (at|mj run|seen)/.test(l)).map((l) => l.trim().replace(/; out\/verify.*$/, "")) });
  },
};

if (import.meta.main) {
  const made = join(HERE, "out/made"), wanted = process.argv.slice(2);
  mkdirSync(made, { recursive: true });
  const unknown = wanted.filter((name) => !shots[name]);
  if (unknown.length) throw new Error(`no shot is called ${unknown.join(", ")}. There are ${Object.keys(shots).join(", ")}`);
  const todo = wanted.length ? wanted : Object.keys(shots).filter((name) => !existsSync(join(made, name)));
  let failed = false;
  await Promise.all(todo.map(async (name) => {
    try {
      const from = Date.now();
      await shots[name]!();
      writeFileSync(join(made, name), "");
      console.log(`${name} ${((Date.now() - from) / 1000).toFixed(0)} s`);
    } catch (e) {
      failed = true;
      console.error(`${name} FAILED: ${e instanceof Error ? e.message : e}`);
    }
  }));
  process.exit(failed ? 1 : 0);
}

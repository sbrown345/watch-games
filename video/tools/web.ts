// Makes the live films: out/web holds the player, each film's sound in one file, and its footage made small.
//
//   bun tools/web.ts            all of it
//   bun tools/web.ts --quiet    leaves the sound as it is, when only the pictures changed
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync } from "node:fs";
import { availableParallelism } from "node:os";
import { basename, dirname, join } from "node:path";
import facts from "../src/generated/facts.json";
import { FOOTAGE, HERE } from "./kit.ts";
import { LOUDNESS, NAMES, bundle, newer, out, poster, run, writeSubtitles } from "./parts.ts";

const web = (...path: string[]) => out("web", ...path), quiet = process.argv.includes("--quiet");
const source = readdirSync(join(HERE, "src")).filter((f) => f.endsWith(".tsx")).map((f) => readFileSync(join(HERE, "src", f), "utf8")).join("\n");
const frozen = `${String(facts.freeze).padStart(5, "0")}.png`;
/** Footage a scene names, or builds the name of. */
const used = (file: string) => source.includes(`"${file}"`) || /^(watch-\w+\.mp4|relight\/\d+\.png|draws\/.*\/00000\.png)$/.test(file) || (file.startsWith("layers/") && file.endsWith(`/${frozen}`));
const files = (readdirSync(FOOTAGE, { recursive: true }) as string[]).filter((f) => used(f) && statSync(join(FOOTAGE, f)).isFile());

/** No bigger than a scene shows it. The debug page keeps more, for the camera to move in on. */
const SMALLER: [RegExp, string][] = [[/^clip-(?!rift-runner)/, "scale=320:-2:flags=lanczos,"], [/^dev-/, "scale=2208:-2:flags=lanczos,"], [/^phone/, "scale=640:-2:flags=lanczos,"]];
async function shrink(file: string) {
  const from = join(FOOTAGE, file), to = web("footage", file);
  if (newer(to, from)) return;
  mkdirSync(dirname(to), { recursive: true });
  if (!file.endsWith(".mp4")) return copyFileSync(from, to);
  const scale = SMALLER.find(([name]) => name.test(file))?.[1] ?? "";
  await run("ffmpeg", "-v", "error", "-y", "-i", from, "-an", "-vf", `${scale}fps=30`, "-crf", "24", "-preset", "slow", "-g", "30", "-pix_fmt", "yuv420p", "-movflags", "+faststart", `${to}.part.mp4`);
  renameSync(`${to}.part.mp4`, to);
}

mkdirSync(web("fonts"), { recursive: true });
if (existsSync(web("footage"))) for (const old of readdirSync(web("footage"), { recursive: true }) as string[]) if (statSync(web("footage", old)).isFile() && !files.includes(old)) rmSync(web("footage", old));
for (const font of readdirSync(join(HERE, "public/fonts"))) copyFileSync(join(HERE, "public/fonts", font), web("fonts", font));

const queue = [...files], work = async () => { for (let file = queue.shift(); file; file = queue.shift()) await shrink(file); };
const player = Bun.build({ entrypoints: [join(HERE, "src/web.tsx")], outdir: web(), naming: "film.js", target: "browser", minify: true, define: { "process.env.NODE_ENV": '"production"' } });
await Promise.all([player, bundle(), ...Array.from({ length: Math.max(1, Math.floor(availableParallelism() / 6)) }, work)]);
await Promise.all(NAMES.map(async (name) => {
  writeSubtitles(name, web(`${name}.vtt`));
  await poster(name, web(`${name}.webp`));
  if (quiet && existsSync(web(`${name}.m4a`))) return;
  await run("bunx", "remotion", "render", "out/bundle", name, out(`${name}.wav`), "--codec=wav", "--log=error");
  await run("ffmpeg", "-v", "error", "-y", "-i", out(`${name}.wav`), "-af", LOUDNESS, "-ar", "48000", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", web(`${name}.m4a`));
}));
const size = (readdirSync(web(), { recursive: true }) as string[]).map((f) => ({ name: basename(f), bytes: statSync(web(f)).isFile() ? statSync(web(f)).size : 0 }));
console.log(`${web()}  ${size.length} files, ${(size.reduce((sum, f) => sum + f.bytes, 0) / 1e6).toFixed(1)} MB. film.js is ${(statSync(web("film.js")).size / 1e3).toFixed(0)} kB`);

// Renders the films as video files, for places that can't play them live, with subtitles and a poster for each.
//
//   bun tools/render.ts            both
//   bun tools/render.ts what       one
//   bun tools/render.ts --draft    half size, quickly, with a contact sheet
import { availableParallelism } from "node:os";
import type { FilmName } from "../src/timing.ts";
import { LOUDNESS, NAMES, bundle, out, poster, run, writeSubtitles } from "./parts.ts";

const args = process.argv.slice(2), draft = args.includes("--draft"), wanted = args.filter((a) => !a.startsWith("--"));
const names = (wanted.length ? wanted : NAMES) as FilmName[];

await bundle();
const share = String(Math.max(2, Math.floor((availableParallelism() * 0.7) / names.length)));
await Promise.all(names.map(async (name) => {
  const from = Date.now(), raw = out(`${name}-raw.mp4`), film = out(draft ? `${name}-draft.mp4` : `${name}.mp4`);
  await run("bunx", "remotion", "render", "out/bundle", name, raw, "--concurrency", share, "--log=error", "--timeout=180000", ...(draft ? ["--scale", "0.5"] : ["--crf", "18", "--x264-preset", "slow"]));
  await run("ffmpeg", "-v", "error", "-y", "-i", raw, "-c:v", "copy", "-af", LOUDNESS, "-ar", "48000", "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", film);
  await poster(name, out(`${name}.webp`));
  if (draft) await run("ffmpeg", "-v", "error", "-y", "-i", film, "-vf", "fps=1,scale=480:-1,tile=6x8", out(`${name}-sheet%d.png`));
  writeSubtitles(name, out(`${name}.vtt`));
  console.log(`${film}  ${(Bun.file(film).size / 1e6).toFixed(1)} MB  ${((Date.now() - from) / 1000).toFixed(0)} s`);
}));

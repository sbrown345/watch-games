// Renders the films, evens out their sound, and writes subtitles and a poster for each.
//
//   bun tools/render.ts            both
//   bun tools/render.ts what       one
//   bun tools/render.ts --draft    half size, quickly, with a contact sheet
import { writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { join } from "node:path";
import voice from "../src/generated/voice.json";
import { HERE } from "./kit.ts";

type Name = keyof typeof voice;
/** Seconds into each film for the picture shown before it plays. */
const POSTER: Record<Name, number> = { what: 24.5, fast: 14 };
const LOUDNESS = "loudnorm=I=-16:TP=-1.5:LRA=11";
const args = process.argv.slice(2), draft = args.includes("--draft"), wanted = args.filter((a) => !a.startsWith("--"));
const names = (wanted.length ? wanted : Object.keys(voice)) as Name[];
const out = (file: string) => join(HERE, "out", file);

async function run(...command: string[]) {
  const child = Bun.spawn(command, { cwd: HERE, stdout: "ignore", stderr: "pipe" }), err = await new Response(child.stderr).text();
  if (await child.exited !== 0) throw new Error(`${command.slice(0, 6).join(" ")}\n${err.slice(-2000)}`);
  return err;
}

const stamp = (s: number) => new Date(s * 1000).toISOString().slice(11, 23);
function subtitles(name: Name) {
  let at = 0;
  const cues = voice[name].flatMap((line) => {
    const sentences = line.text.match(/[^.?!]+[.?!]+(?:\d+)?[^.?!\s]*/g)?.map((s) => s.trim()) ?? [line.text], all = sentences.join("").length;
    at += line.card;
    let from = at + line.lead;
    const cut = sentences.map((text) => { const to = from + (line.seconds * text.length) / all, cue = `${stamp(from)} --> ${stamp(to)}\n${text}`; from = to; return cue; });
    at += line.lead + line.seconds + line.gap;
    return cut;
  });
  writeFileSync(out(`${name}.vtt`), `WEBVTT\n\n${cues.join("\n\n")}\n`);
}

await run("bunx", "remotion", "bundle", "src/index.tsx", "--out-dir", "out/bundle");
const share = String(Math.max(2, Math.floor((availableParallelism() * 0.7) / names.length)));
await Promise.all(names.map(async (name) => {
  const from = Date.now(), raw = out(`${name}-raw.mp4`), film = out(draft ? `${name}-draft.mp4` : `${name}.mp4`);
  await run("bunx", "remotion", "render", "out/bundle", name, raw, "--concurrency", share, "--log=error", ...(draft ? ["--scale", "0.5"] : ["--crf", "18", "--x264-preset", "slow"]));
  await run("ffmpeg", "-v", "error", "-y", "-i", raw, "-c:v", "copy", "-af", LOUDNESS, "-ar", "48000", "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", film);
  await run("ffmpeg", "-v", "error", "-y", "-ss", String(POSTER[name]), "-i", film, "-frames:v", "1", "-quality", "82", out(`${name}.webp`));
  if (draft) await run("ffmpeg", "-v", "error", "-y", "-i", film, "-vf", "fps=1,scale=480:-1,tile=6x8", out(`${name}-sheet%d.png`));
  subtitles(name);
  console.log(`${film}  ${(Bun.file(film).size / 1e6).toFixed(1)} MB  ${((Date.now() - from) / 1000).toFixed(0)} s`);
}));

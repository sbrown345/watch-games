// What a rendered film and a live one have in common: the bundle, the posters, the loudness and the subtitles.
import { existsSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { FPS, type FilmName, subtitles } from "../src/timing.ts";
import { HERE } from "./kit.ts";

export const NAMES: FilmName[] = ["what", "fast", "loop"];
export const LOUDNESS = "loudnorm=I=-16:TP=-1.5:LRA=11";
/** Seconds into each film for the picture shown before it plays. */
const POSTER: Record<FilmName, number> = { what: 25, fast: 14, loop: 22 };

export async function run(...command: string[]) {
  const child = Bun.spawn(command, { cwd: HERE, stdout: "ignore", stderr: "pipe" }), err = await new Response(child.stderr).text();
  if (await child.exited !== 0) throw new Error(`${command.slice(0, 6).join(" ")}\n${err.slice(-2000)}`);
}
export const bundle = () => run("bunx", "remotion", "bundle", "src/index.tsx", "--out-dir", "out/bundle");
export const poster = (name: FilmName, to: string) => run("bunx", "remotion", "still", "out/bundle", name, to, `--frame=${POSTER[name] * FPS}`, "--image-format=webp", "--scale=0.6667", "--log=error");

const stamp = (s: number) => new Date(s * 1000).toISOString().slice(11, 23);
export const writeSubtitles = (name: FilmName, to: string) => writeFileSync(to, `WEBVTT\n\n${subtitles(name).map((c) => `${stamp(c.from)} --> ${stamp(c.to)}\n${c.text}`).join("\n\n")}\n`);
export const newer = (made: string, ...from: string[]) => existsSync(made) && from.every((f) => statSync(f).mtimeMs <= statSync(made).mtimeMs);
export const out = (...path: string[]) => join(HERE, "out", ...path);

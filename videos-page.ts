import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { DIST, site } from "./games.ts";
import { FONT, NIGHT, SLIME, slime, tabIcon } from "./theme.ts";

export const VIDEOS = [
  { file: "loop", title: "What it helps with", about: "Six things that get in the way of making a watch app, and the monkeyjump command that helps with each." },
  { file: "what", title: "What monkeyjump does", about: "The simulator these games run in: a frame taken apart, the 3D model behind it, and an agent building a game." },
  { file: "fast", title: "Making watch graphics fast", about: "How much time a frame has, what it costs to draw, and one fix that goes from 14 to 46 frames a second." },
];
export const FOLDER = "videos";
export const haveVideos = () => existsSync(join(DIST, FOLDER, "film.js"));

const words = (file: string) => readFileSync(join(DIST, FOLDER, `${file}.vtt`), "utf8").split("\n").filter((line) => line && !/-->|^WEBVTT/.test(line)).join(" ");

/** The films, played live by video/'s own code, each with its words to read. */
export function videosPage(): string {
  const url = `${site.site}${FOLDER}/`, [first] = VIDEOS;
  return `<!DOCTYPE html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>How the watch games work</title>
<meta name="description" content="Three short films about monkeyjump, the simulator these watch games run in.">
<meta property="og:title" content="${first!.title}">
<meta property="og:description" content="${first!.about}">
<meta property="og:type" content="website">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${url}${first!.file}.webp">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="${NIGHT}">
<link rel="icon" href="${tabIcon}">
<link rel="preload" href="../${FONT}" as="font" type="font/woff2" crossorigin>
<style>
@font-face { font-family: Fredoka; src: url(../${FONT}) format("woff2"); font-weight: 300 700; font-display: swap; }
:root { color-scheme: dark; --slime: ${SLIME}; --quiet: #97a5bd; --raised: #18223a; --line: #2b3854; --round: Fredoka, ui-rounded, system-ui, sans-serif; }
* { box-sizing: border-box; }
body { margin: 0; background: ${NIGHT}; color: #eef2f8; font: 17px/1.55 system-ui, sans-serif; }
main { width: min(1080px, 100% - 40px); margin: 36px auto 80px; }
a { color: var(--slime); }
.back { display: inline-flex; gap: 10px; align-items: center; font-family: var(--round); font-weight: 500; text-decoration: none; }
.back svg { width: 30px; }
section { margin-top: 56px; }
h1 { font: 600 34px/1.15 var(--round); color: var(--slime); margin: 0 0 6px; }
p { margin: 0 0 18px; color: var(--quiet); max-width: 70ch; }
.film { aspect-ratio: 16 / 9; border-radius: 18px; overflow: hidden; background: #0a101f; }
.film > img { display: block; width: 100%; height: 100%; }
.film:has(nav) { aspect-ratio: auto; border-radius: 0; background: none; }
.player { border-radius: 18px; overflow: hidden; }
.words { padding-bottom: 44px; transition: padding-bottom .2s; }
.player:is(.paused, :hover) .words { padding-bottom: var(--controls); }
.poster { position: relative; width: 100%; height: 100%; cursor: pointer; }
.poster img { display: block; width: 100%; height: 100%; }
.poster svg { position: absolute; inset: 0; margin: auto; width: clamp(56px, 11%, 110px); transition: scale .25s cubic-bezier(.3, 2.2, .5, 1); }
.poster circle { fill: var(--slime); }
.poster path { fill: ${NIGHT}; stroke: ${NIGHT}; stroke-width: 6; stroke-linejoin: round; }
.poster:hover svg { scale: 1.08 .94; }
.cc { border: 0; background: none; color: #fff; font: 700 14px/1 system-ui, sans-serif; padding: 5px 6px; border-radius: 5px; cursor: pointer; }
.cc[aria-pressed="true"] { background: var(--slime); color: ${NIGHT}; }
nav { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 14px; }
nav button { border: 0; border-radius: 99px; padding: 8px 16px; background: var(--raised); color: inherit; font: 500 16px/1.3 var(--round); cursor: pointer; }
nav button:hover { background: var(--line); }
:focus-visible { outline: 2px solid var(--slime); outline-offset: 3px; }
summary { margin-top: 14px; color: var(--quiet); cursor: pointer; }
details p { margin-top: 10px; }
.broken { padding: 20px; }
@media (orientation: landscape) and (max-height: 520px) { main { width: min(100%, 100vh * 16 / 9); } main > :not(section), section > :not(.film) { margin-inline: 20px; } .film, .player { border-radius: 0; } nav { padding-inline: 20px; } }
</style>
<main>
<a class="back" href="../"><svg viewBox="-14 -11.5 28 21.5" aria-hidden="true">${slime}</svg>All the watch games</a>
${VIDEOS.map((v) => `<section id="${v.file}">
<h1>${v.title}</h1>
<p>${v.about}</p>
<div class="film" data-film="${v.file}"><img src="${v.file}.webp" alt=""></div>
<details><summary>Read the words</summary><p>${words(v.file)}</p></details>
</section>`).join("\n")}
<section><p>The voice is made by a computer. These aren't video files: the page draws them as they play, from <a href="https://github.com/sbrown345/watch-games/tree/main/video">this code</a>. Get <a href="https://github.com/sbrown345/monkeyjump">monkeyjump</a>.</p></section>
</main>
<script type="module" src="film.js"></script>
</html>
`;
}

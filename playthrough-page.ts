import { cpSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { DIST, HERE, site } from "./games.ts";
import { FONT, NIGHT, SLIME, slime, tabIcon } from "./theme.ts";

export const PLAYTHROUGH = "playthrough";
const TITLE = "Tern, from start to end";
const ABOUT = "All twelve levels and the ending, played in monkeyjump at the speed it predicts for the watch.";
const NAMES: Record<string, string> = { title: "Title", stores: "Stores", garden: "Garden", drain: "Drain", waterworks: "Waterworks", tram: "Tram", loop: "The Loop", stardeck: "Star Deck", breach: "The Breach", hullwalk: "Outside", coldstore: "Cold Store", coolant: "Coolant", reactor: "Reactor", ending: "The ending" };

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

function page(marks: { name: string; s: number }[]): string {
  const url = `${site.site}${PLAYTHROUGH}/`;
  return `<!DOCTYPE html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${TITLE}</title>
<meta name="description" content="${ABOUT}">
<meta property="og:title" content="${TITLE}">
<meta property="og:description" content="${ABOUT}">
<meta property="og:type" content="video.other">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${url}tern.webp">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="${NIGHT}">
<link rel="icon" href="${tabIcon}">
<style>
@font-face { font-family: Fredoka; src: url(../${FONT}) format("woff2"); font-weight: 300 700; font-display: swap; }
:root { color-scheme: dark; --round: Fredoka, ui-rounded, system-ui, sans-serif; }
* { box-sizing: border-box; }
body { margin: 0; background: ${NIGHT}; color: #eef2f8; font: 17px/1.55 system-ui, sans-serif; }
main { width: min(1040px, 100% - 40px); margin: 36px auto 80px; }
a { color: ${SLIME}; }
.back { display: inline-flex; gap: 10px; align-items: center; font-family: var(--round); font-weight: 500; text-decoration: none; }
.back svg { width: 30px; }
h1 { font: 600 clamp(32px, 6vw, 50px)/1.15 var(--round); color: ${SLIME}; margin: 36px 0 10px; }
p { margin: 0 0 12px; color: #c5cfdf; max-width: 68ch; }
.film { display: grid; grid-template-columns: minmax(0, 620px) 1fr; gap: 32px; margin-top: 28px; align-items: start; }
video { display: block; width: 100%; aspect-ratio: 1; background: #000; border-radius: 16px; }
ol { list-style: none; margin: 0; padding: 0; }
button { width: 100%; display: flex; justify-content: space-between; gap: 16px; padding: 7px 14px; border: 0; border-radius: 10px; background: none; color: inherit; font: 500 17px/1.5 var(--round); text-align: left; cursor: pointer; }
button:hover, button[aria-current=true] { background: #18223a; color: ${SLIME}; }
button span { color: #97a5bd; font-variant-numeric: tabular-nums; }
@media (max-width: 760px) { .film { grid-template-columns: 1fr; } }
</style>
<main>
<a class="back" href="../"><svg viewBox="-16 -14 32 26" aria-hidden="true">${slime}</svg>All the watch games</a>
<h1>${TITLE}</h1>
<p>${ABOUT} A script plays it, so it walks straight to where it's going. It gives away the whole story.</p>
<p><a href="../tern/">Play it yourself</a> or <a href="https://github.com/sbrown345/tern">see how it's made</a>.</p>
<div class="film">
<video src="tern.mp4" poster="tern.webp" controls playsinline preload="metadata"></video>
<ol>${marks.map(({ name, s }) => `<li><button data-at="${s.toFixed(1)}">${NAMES[name]}<span>${clock(s)}</span></button></li>`).join("\n")}</ol>
</div>
</main>
<script>
const film = document.querySelector("video"), parts = [...document.querySelectorAll("button")];
for (const part of parts) part.onclick = () => { film.currentTime = +part.dataset.at; film.play(); };
film.ontimeupdate = () => { const now = parts.findLast((part) => +part.dataset.at <= film.currentTime + 0.1); for (const part of parts) part.setAttribute("aria-current", part === now); };
</script>
</html>
`;
}

/** The film is too big for Git: tern.mp4, tern.webp and marks.json go in out/playthrough. Without them there, the site keeps the ones it has. */
export function writePlaythrough() {
  const made = join(HERE, "out", PLAYTHROUGH), to = join(DIST, PLAYTHROUGH);
  if (existsSync(made)) cpSync(made, to, { recursive: true });
  if (existsSync(join(to, "tern.mp4"))) writeFileSync(join(to, "index.html"), page(JSON.parse(readFileSync(join(to, "marks.json"), "utf8"))));
}

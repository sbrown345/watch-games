import { FOLDER, haveVideos, VIDEOS } from "./videos-page.ts";
import type { App, PageSettings, site as Site } from "./games.ts";

const MEGABYTE = 1024 * 1024;
const WORTH_WARNING_MB = 12;
const NIGHT = "#0f172a";
const SLIME = "#a6e22e";
export const FONT = "fredoka.woff2";

// The slime from monkeyjump's logo.
const slime = `<path d="M-14 5C-14 -7 -8 -11.5 0 -11.5S14 -7 14 5C14 11.5 -14 11.5 -14 5Z" fill="${SLIME}"/><circle cx="-4.5" cy="-1.5" r="4.2" fill="#fff"/><circle cx="6" cy="-1.5" r="4.2" fill="#fff"/><g class="pupils" fill="${NIGHT}"><circle cx="-3.5" cy="-1" r="2.3"/><circle cx="7" cy="-1" r="2.3"/></g><path d="M-2.5 4.5Q1 8 4.5 4.5" fill="none" stroke="${NIGHT}" stroke-width="1.8" stroke-linecap="round"/>`;
const trail = [["6%", 34, 3.5], ["15%", 18, 4.5], ["28%", 7, 5.5]].map(([x, y, r], i) => `<circle class="trail" style="--at: ${(i + 1) * 0.12}s" cx="${x}" cy="${y}" r="${r}"/>`).join("");
const tabIcon = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="${NIGHT}"/><g transform="translate(16 16.5) rotate(8)">${slime}</g></svg>`)}`;

type Card = PageSettings & { bytes: number };

const escape = (text: string) => text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const linked = (text: string) => escape(text).replace(/\[([^\]]+)\]\(((?:https:|[\w-]+\/)[^)\s]*)\)/g, '<a href="$2">$1</a>');

const watch = (app: App) => `<span class="watch"><video muted loop playsinline preload="none" poster="${app.slug}/still.webp" data-src="${app.slug}/clip.mp4" aria-hidden="true" tabindex="-1"></video></span>`;

function card(app: App, { title, about, accent = SLIME, bytes }: Card): string {
  const mb = Math.round(bytes / MEGABYTE);
  return `<li><a class="card" href="${app.slug}/" style="--accent:${accent}">${watch(app)}<strong>${escape(title)}</strong><span class="about">${escape(about)}</span>${mb >= WORTH_WARNING_MB ? `<small>${mb} MB to load</small>` : ""}</a></li>`;
}

function banner(app: App, { title, about, accent = SLIME }: Card): string {
  const { top } = app;
  return `<a class="lead" href="${app.slug}/" style="--accent:${accent}">
<span>${top ? `<span class="label">${escape(top.label)}</span>` : ""}<h2>${escape(title)}</h2>${top ? `<span class="subtitle">${escape(top.subtitle)}</span>` : ""}<p>${escape(top?.about ?? about)}</p><span class="play">Play</span></span>
${watch(app)}
</a>`;
}

export function indexPage(site: typeof Site, read: (app: App) => Card): string {
  const first = site.sections[0]!.apps[0]!;
  const featured = site.sections.flatMap((s) => s.apps).filter((a) => a === first || a.top);
  const credits = site.sections.flatMap((s) => s.apps).flatMap((a) => a.credit ?? []);
  return `<!DOCTYPE html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(site.title)}</title>
<meta name="description" content="${escape(site.about)}">
<meta property="og:title" content="${escape(site.title)}">
<meta property="og:description" content="${escape(site.about)}">
<meta property="og:type" content="website">
<meta property="og:url" content="${site.site}">
<meta property="og:image" content="${site.site}${first.slug}/index.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="${NIGHT}">
<link rel="icon" href="${tabIcon}">
<link rel="preload" href="${FONT}" as="font" type="font/woff2" crossorigin>
<style>
@font-face { font-family: Fredoka; src: url(${FONT}) format("woff2"); font-weight: 300 700; font-display: swap; }
:root { color-scheme: dark; --ink: ${NIGHT}; --paper: #eef2f8; --soft: #c5cfdf; --quiet: #97a5bd; --raised: #18223a; --line: #2b3854; --accent: ${SLIME}; --peak: -82px; --round: Fredoka, ui-rounded, system-ui, sans-serif; }
* { box-sizing: border-box; }
body { margin: 0; background: var(--ink); color: var(--paper); font: 16px/1.5 system-ui, sans-serif; }
main, header, footer { width: min(1180px, 100% - 40px); margin-inline: auto; }
a { color: inherit; }
header { padding-top: 52px; }
h1, h2, .play, .label, .subtitle, .card strong { font-family: var(--round); }
h1 { position: relative; width: fit-content; font-size: clamp(46px, 7vw, 64px); font-weight: 600; line-height: 1; margin: 0; padding: 46px 84px 0 0; color: var(--accent); }
.hop { position: absolute; left: 0; top: 0; width: 100%; height: 100%; overflow: visible; pointer-events: none; }
.trail { fill: var(--accent); }
.slime { position: absolute; right: 0; bottom: 8px; width: 72px; overflow: visible; transform-origin: 50% 100%; }
header p { margin: 12px 0 0; color: var(--quiet); max-width: 60ch; }
h2 { font-size: 27px; font-weight: 600; margin: 72px 0 24px; }
.watch { display: block; aspect-ratio: 1; border-radius: 50%; background: #000; padding: 3.2%; box-shadow: inset 0 0 0 1px var(--line), inset 0 0 0 6px var(--raised), 0 18px 40px -22px #000; transition: box-shadow .2s; }
video { display: block; width: 100%; height: 100%; border-radius: 50%; object-fit: cover; }
.lead { display: grid; grid-template-columns: 1fr minmax(0, 460px); gap: 56px; align-items: center; margin-top: 40px; text-decoration: none; }
.lead + .lead { grid-template-columns: minmax(0, 460px) 1fr; margin-top: 72px; }
.lead + .lead .watch { order: -1; }
.lead h2 { font-size: clamp(42px, 6.4vw, 78px); line-height: .98; letter-spacing: -.01em; margin: 0 0 20px; text-wrap: balance; }
.label { display: block; margin-bottom: 14px; color: var(--accent); font-size: 17px; font-weight: 600; }
.subtitle { display: block; margin: -6px 0 18px; font-size: clamp(22px, 2.6vw, 30px); font-weight: 500; line-height: 1.2; }
.lead p { font-size: 19px; color: var(--soft); max-width: 38ch; margin: 0 0 28px; }
.play { display: inline-block; background: var(--accent); color: var(--ink); font-size: 19px; font-weight: 600; padding: 11px 30px; border-radius: 999px; transition: scale .25s cubic-bezier(.3, 2.2, .5, 1); }
.lead:hover .play { scale: 1.05 .94; }
.lead:active .play { scale: 1.1 .84; }
ul { list-style: none; padding: 0; margin: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(210px, 1fr)); gap: 40px 32px; }
.films { grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); }
.films img { display: block; width: 100%; aspect-ratio: 16 / 9; border-radius: 12px; }
.card { display: block; text-decoration: none; }
.card strong { display: block; margin-top: 16px; font-size: 19px; font-weight: 500; line-height: 1.25; }
.about { display: block; color: var(--quiet); font-size: 14.5px; line-height: 1.45; margin-top: 2px; }
.card small { color: var(--quiet); font-size: 13px; display: block; margin-top: 4px; }
a:hover .watch, a:focus-visible .watch { box-shadow: inset 0 0 0 6px var(--accent), 0 18px 44px -18px var(--accent); }
.card:hover strong { color: var(--accent); }
a:focus-visible { outline: 2px solid var(--accent); outline-offset: 8px; border-radius: 12px; }
aside { margin-top: 64px; padding: 24px 28px; border-radius: 24px; background: var(--raised); }
aside h2 { margin: 0 0 6px; font-size: 21px; }
aside p { margin: 0; max-width: 72ch; color: var(--soft); }
footer { margin-top: 88px; padding: 28px 0 56px; border-top: 1px solid var(--line); color: var(--quiet); font-size: 14px; }
footer p { max-width: 80ch; margin: 0 0 12px; }
footer h2 { font-size: 17px; margin: 24px 0 8px; color: var(--paper); }
@media (prefers-reduced-motion: no-preference) {
  .slime { animation: hop 1.1s both; }
  .trail { animation: trail .25s both; animation-delay: var(--at); }
  h1:hover .slime { animation: boing .7s both; }
}
@keyframes hop {
  0% { right: calc(100% - 72px); translate: 0 -54px; scale: 1.2 .7; animation-timing-function: cubic-bezier(.2, .6, .5, 1); }
  12% { right: calc(100% - 72px); translate: 0 -54px; scale: 1.2 .7; animation-timing-function: linear; }
  42% { right: calc(45% - 36px); translate: 0 var(--peak); scale: .9 1.12; animation-timing-function: ease-in; }
  70% { right: 0; translate: 0 0; scale: .94 1.1; }
  78% { right: 0; translate: 0 0; scale: 1.25 .68; }
  90% { translate: 0 0; scale: .95 1.07; }
  100% { translate: 0 0; scale: 1; }
}
@keyframes boing { 0%, 100% { translate: 0 0; scale: 1; } 20% { scale: 1.2 .72; } 50% { translate: 0 -26px; scale: .92 1.12; } 75% { translate: 0 0; scale: 1.18 .76; } }
@keyframes trail { from { opacity: 0; } }
@media (max-width: 760px) {
  :root { --peak: -62px; }
  header { padding-top: 28px; }
  h1 { font-size: min(46px, 10.4vw); padding-right: 66px; }
  .slime { width: 56px; bottom: 5px; }
  .lead, .lead + .lead { grid-template-columns: 1fr; gap: 28px; }
  .lead { margin-top: 28px; }
  .lead .watch { order: -1; width: min(100%, 340px); margin-inline: auto; }
  h2 { margin-top: 56px; }
  ul { grid-template-columns: repeat(2, 1fr); gap: 32px 18px; }
  .films { grid-template-columns: 1fr; }
}
</style>
<header>
<h1>${escape(site.title)}<svg class="hop" aria-hidden="true">${trail}</svg><svg class="slime" viewBox="-14 -11.5 28 21.5" aria-hidden="true">${slime}</svg></h1>
<p>${escape(site.about)}</p>
</header>
<main>
${featured.map((a) => banner(a, read(a))).join("\n")}
${site.note ? `<aside><h2>${escape(site.note.title)}</h2><p>${linked(site.note.text)}</p></aside>` : ""}
${haveVideos() ? `<section><h2>How they work</h2>
<ul class="films">
${VIDEOS.map((v) => `<li><a class="card" href="${FOLDER}/#${v.file}"><img src="${FOLDER}/${v.file}.webp" alt="" loading="lazy"><strong>${escape(v.title)}</strong><span class="about">${escape(v.about)}</span></a></li>`).join("\n")}
</ul></section>` : ""}
${site.sections.map((s, i) => `<section><h2>${escape(i === 0 ? `More ${s.title.toLowerCase()}` : s.title)}</h2>
<ul>
${s.apps.filter((a) => !featured.includes(a)).map((a) => card(a, read(a))).join("\n")}
</ul></section>`).join("\n")}
</main>
<footer>
<p>These are the real watch apps, running in <a href="https://github.com/sbrown345/monkeyjump">monkeyjump</a>, a simulator of the fēnix 9 Pro. They play at the speed it estimates for the watch.</p>
<p>An independent project, not affiliated with or endorsed by Garmin.</p>
<h2 id="credits">Credits</h2>
${credits.map((c) => `<p>${linked(c)}</p>`).join("\n")}
<p>The headings are set in <a href="https://github.com/hafontia/Fredoka-One">Fredoka</a>, under the SIL Open Font License.</p>
</footer>
<script type="speculationrules">{ "prefetch": [{ "where": { "selector_matches": ".lead, .card" }, "eagerness": "moderate" }] }</script>
<script>
const still = matchMedia("(prefers-reduced-motion: reduce)");
const seen = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) {
    if (!isIntersecting || still.matches || navigator.connection?.saveData) { target.pause(); continue; }
    target.src ||= target.dataset.src;
    target.play().catch(() => {});
  }
}, { threshold: .5 });
for (const video of document.querySelectorAll("video")) seen.observe(video);
</script>
</html>
`;
}

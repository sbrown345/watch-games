import { monster, monsters, SCORES } from "./monsters.ts";
import { EFFECTS, EFFECTS_ABOUT, EFFECTS_TITLE } from "./effects-page.ts";
import { FONT, NIGHT, SLIME, slime, tabIcon } from "./theme.ts";
import { FOLDER, haveVideos, VIDEOS } from "./videos-page.ts";
import { type App, appsIn, isDemo, type PageSettings, type Section, type site as Site } from "./games.ts";

const MEGABYTE = 1024 * 1024;
const WORTH_WARNING_MB = 12;
const trail = [["6%", 34, 3.5], ["15%", 18, 4.5], ["28%", 7, 5.5]].map(([x, y, r], i) => `<circle class="trail" style="--at: ${(i + 1) * 0.12}s" cx="${x}" cy="${y}" r="${r}"/>`).join("");
type Card = PageSettings & { bytes: number };

const escape = (text: string) => text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const linked = (text: string) => escape(text).replace(/\[([^\]]+)\]\(((?:https:|[\w-]+\/)[^)\s]*)\)/g, '<a href="$2">$1</a>');

const watch = (app: App) => `<span class="watch"><video muted loop playsinline preload="none" poster="${app.slug}/still.webp" data-src="${app.slug}/clip.mp4" aria-hidden="true" tabindex="-1"></video>${monster(app.slop.score)}</span>`;

const meter = ({ score, why }: App["slop"]) => `<span class="meter"><b role="img" aria-label="Slop-o-meter: ${score} out of 10.">${score}<i>/10 slop</i></b><span class="why">${escape(why)}</span></span>`;

const purposeOf = (app: App) => app.purpose ? `<span class="purpose"><b>Purpose:</b> ${escape(app.purpose)}</span>` : "";

// A demo's own page has to say what it is. Here the mark on the card does.
const unmarked = (about: string) => about.replace(/^(?:game \/ )?tech demo: (.)/i, (_, first: string) => first.toUpperCase());

function card(app: App, kind: string, { title, about, accent = SLIME, bytes }: Card): string {
  const mb = Math.round(bytes / MEGABYTE), described = kind !== "Tech demo" || !app.purpose;
  return `<li><a class="card" href="${app.slug}/" style="--accent:${accent}">${watch(app)}<span class="name">${isDemo(kind) ? `<span class="mark">${escape(kind)}</span> ` : ""}<strong>${escape(title)}</strong></span> <span class="about">${described ? `<span>${escape(unmarked(about))}</span>` : ""}${purposeOf(app)}${mb >= WORTH_WARNING_MB ? ` <small>${mb} MB to load</small>` : ""}</span> ${meter(app.slop)}</a></li>`;
}

function banner(app: App, { title, about, accent = SLIME }: Card): string {
  const { top } = app;
  return `<a class="lead" href="${app.slug}/" style="--accent:${accent}">
<span>${top ? `<span class="label">${escape(top.label)}</span>` : ""}<h2>${escape(title)}</h2>${top ? `<span class="subtitle">${escape(top.subtitle)}</span>` : ""}<p>${escape(top?.about ?? unmarked(about))}${purposeOf(app)}</p><span class="play">Play</span>${meter(app.slop)}</span>
${watch(app)}
</a>`;
}

function section({ title, kind, about, groups }: Section, featured: App[], read: (app: App) => Card): string {
  return `<section><h2>${escape(title)}</h2>
${about ? `<p class="intro">${escape(about)}</p>` : ""}
${groups.map((g) => `${g.title ? `<h3>${escape(g.title)}</h3>` : ""}
<ul class="apps">
${g.apps.filter((a) => !featured.includes(a)).map((a) => card(a, kind, read(a))).join("\n")}
</ul>`).join("\n")}</section>`;
}

export function indexPage(site: typeof Site, read: (app: App) => Card): string {
  const apps = site.sections.flatMap(appsIn), first = apps[0]!;
  const featured = apps.filter((a) => a === first || a.top);
  const credits = apps.flatMap((a) => a.credit ?? []);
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
header { padding-top: 44px; }
h1, h2, h3, .play, .label, .subtitle, .mark, .meter b, .scale b, .card strong { font-family: var(--round); }
h1 { position: relative; width: fit-content; font-size: clamp(46px, 7vw, 64px); font-weight: 600; line-height: 1; margin: 0; padding: 46px 84px 0 0; color: var(--accent); }
.hop { position: absolute; left: 0; top: 0; width: 100%; height: 100%; overflow: visible; pointer-events: none; }
.trail { fill: var(--accent); }
.slime { position: absolute; right: 0; bottom: 8px; width: 72px; overflow: visible; transform-origin: 50% 100%; }
header p { margin: 12px 0 0; color: var(--quiet); max-width: 60ch; }
.scale { margin-top: 30px; }
.scale ol { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(11, 1fr); border-bottom: 3px solid var(--line); }
.scale li { position: relative; text-align: center; }
.scale .monster { width: 118%; margin: 0 -9% -5px; }
.scale b { position: absolute; left: 0; right: 0; top: calc(100% + 9px); font-size: 17px; font-weight: 600; line-height: 1; color: var(--quiet); }
.scale p { margin-top: 42px; max-width: 78ch; }
.monster { display: block; overflow: visible; transform-origin: 50% 88%; }
h2 { font-size: 40px; font-weight: 600; line-height: 1.1; margin: 96px 0 28px; }
h3 { font-size: 24px; font-weight: 500; margin: 60px 0 24px; }
.intro { margin: -16px 0 24px; color: var(--quiet); font-size: 18px; max-width: 60ch; }
.watch { position: relative; display: block; aspect-ratio: 1; border-radius: 50%; background: #000; padding: 3.2%; box-shadow: inset 0 0 0 1px var(--line), inset 0 0 0 6px var(--raised), 0 18px 40px -22px #000; transition: box-shadow .2s; }
.watch .monster { position: absolute; right: -7%; bottom: -2%; width: 54%; }
video { display: block; width: 100%; height: 100%; border-radius: 50%; object-fit: cover; }
.lead { display: grid; grid-template-columns: 1fr minmax(0, 460px); gap: 56px; align-items: center; margin-top: 56px; text-decoration: none; }
.lead + .lead { grid-template-columns: minmax(0, 460px) 1fr; margin-top: 72px; }
.lead + .lead .watch { order: -1; }
.lead .watch .monster { right: -5%; width: 46%; }
.lead + .lead .watch .monster { right: auto; left: -5%; }
.lead h2 { font-size: clamp(42px, 6.4vw, 78px); line-height: .98; letter-spacing: -.01em; margin: 0 0 20px; text-wrap: balance; }
.label { display: block; margin-bottom: 14px; color: var(--accent); font-size: 17px; font-weight: 600; }
.subtitle { display: block; margin: -6px 0 18px; font-size: clamp(22px, 2.6vw, 30px); font-weight: 500; line-height: 1.2; }
.lead p { font-size: 19px; color: var(--soft); max-width: 38ch; margin: 0 0 28px; }
.play { display: inline-block; background: var(--accent); color: var(--ink); font-size: 19px; font-weight: 600; padding: 11px 30px; border-radius: 999px; }
ul { list-style: none; padding: 0; margin: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(210px, 1fr)); gap: 40px 32px; }
.films { grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); }
.films img { display: block; width: 100%; aspect-ratio: 16 / 9; border-radius: 12px; }
.apps { row-gap: 0; margin-bottom: -44px; }
.apps li, .apps .card { display: grid; grid-row: span 4; grid-template-rows: subgrid; }
.apps li { margin-bottom: 44px; }
.card { display: block; text-decoration: none; }
.name { margin-top: 16px; }
.mark { display: inline-block; margin-bottom: 6px; padding: 1px 10px; border: 1px solid var(--accent); border-radius: 999px; color: var(--accent); font-size: 13px; font-weight: 500; }
.purpose { display: block; }
span + .purpose, .lead .purpose { margin-top: 8px; }
.purpose b { font-weight: 600; color: var(--soft); }
.meter { display: block; max-width: 44ch; margin-top: 14px; }
.meter b { font-size: 20px; font-weight: 600; line-height: 1; color: ${SLIME}; }
.meter i { color: var(--quiet); font-size: 14px; font-style: normal; font-weight: 500; }
.why { display: block; margin-top: 5px; color: var(--soft); font-size: 14px; line-height: 1.4; }
.lead .meter { margin-top: 26px; }
.lead .meter b { font-size: 28px; }
.lead .why { font-size: 15px; }
.card strong { display: block; margin-top: 16px; font-size: 19px; font-weight: 500; line-height: 1.25; }
.name strong { margin-top: 0; }
.about { display: block; color: var(--quiet); font-size: 14.5px; line-height: 1.45; margin-top: 2px; }
.apps .about { margin-top: 4px; }
.card small { color: var(--quiet); font-size: 13px; display: block; margin-top: 4px; }
a:hover .watch, a:focus-visible .watch { box-shadow: inset 0 0 0 6px var(--accent), 0 18px 44px -18px var(--accent); }
.card:hover strong { color: var(--accent); }
a:focus-visible { outline: 2px solid var(--accent); outline-offset: 8px; border-radius: 12px; }
aside { margin-top: 64px; padding: 24px 28px; border-radius: 24px; background: var(--raised); }
aside h2 { margin: 0 0 6px; font-size: 21px; line-height: 1.5; }
aside p { margin: 0; max-width: 72ch; color: var(--soft); }
.end { width: min(1180px, 100% - 40px); margin: 72px auto 0; }
.end .monster { width: min(420px, 100%); margin: 0 auto -14px; }
footer { padding: 32px 0 56px; border-top: 3px solid var(--line); color: var(--quiet); font-size: 14px; }
footer p { max-width: 80ch; margin: 0 0 12px; }
footer h2 { font-size: 17px; line-height: 1.5; margin: 24px 0 8px; color: var(--paper); }
@media (prefers-reduced-motion: no-preference) {
  .play { transition: scale .25s cubic-bezier(.3, 2.2, .5, 1); }
  .lead:hover .play { scale: 1.05 .94; }
  .lead:active .play { scale: 1.1 .84; }
  .slime { animation: hop 1.1s both; }
  .trail { animation: trail .25s both; animation-delay: var(--at); }
  h1:hover .slime, a:hover .monster, .scale li:hover .monster { animation: boing .7s both; }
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
  .lead .watch .monster, .lead + .lead .watch .monster { right: -3%; left: auto; }
  .scale ol { grid-template-columns: repeat(6, 1fr); }
  .scale li:nth-child(even) { display: none; }
  h2 { font-size: 32px; margin-top: 72px; }
  ul { grid-template-columns: repeat(2, 1fr); gap: 32px 18px; }
  .films { grid-template-columns: 1fr; }
}
</style>
${monsters}
<header>
<h1>${escape(site.title)}<svg class="hop" aria-hidden="true">${trail}</svg><svg class="slime" viewBox="-14 -11.5 28 21.5" aria-hidden="true">${slime}</svg></h1>
<p>${escape(site.about)}</p>
<div class="scale"><ol aria-hidden="true">${SCORES.map((n) => `<li>${monster(n)}<b>${n}</b></li>`).join("")}</ol>
<p>${escape(site.meter).replace(/\*([^*]+)\*/g, "<em>$1</em>")}</p></div>
</header>
<main>
${featured.map((a) => banner(a, read(a))).join("\n")}
${site.note ? `<aside><h2>${escape(site.note.title)}</h2><p>${linked(site.note.text)}</p></aside>` : ""}
<section><h2>How I made them</h2>
<ul class="films">
${!haveVideos() ? "" : VIDEOS.map((v) => `<li><a class="card" href="${FOLDER}/#${v.file}"><img src="${FOLDER}/${v.file}.webp" alt="" loading="lazy"><strong>${escape(v.title)}</strong><span class="about">${escape(v.about)}</span></a></li>`).join("\n")}
<li><a class="card" href="${EFFECTS}/"><img src="${EFFECTS}/cover.webp" alt="" loading="lazy"><strong>${escape(EFFECTS_TITLE)}</strong><span class="about">${escape(EFFECTS_ABOUT)}</span></a></li>
</ul></section>
${site.sections.map((s, i) => section(i === 0 ? { ...s, title: `More ${s.title.toLowerCase()}` } : s, featured, read)).join("\n")}
</main>
<div class="end">${monster(10)}</div>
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

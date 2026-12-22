import type { App, PageSettings, site as Site } from "./games.ts";

const MEGABYTE = 1024 * 1024;
const WORTH_WARNING_MB = 12;

type Card = PageSettings & { bytes: number };

const escape = (text: string) => text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const linked = (text: string) => escape(text).replace(/\[([^\]]+)\]\(((?:https:|[\w-]+\/)[^)\s]*)\)/g, '<a href="$2">$1</a>');

const watch = (app: App) => `<span class="watch"><video muted loop playsinline preload="none" poster="${app.slug}/still.webp" data-src="${app.slug}/clip.mp4" aria-hidden="true" tabindex="-1"></video></span>`;

function card(app: App, { title, about, accent = "#ff9a6b", bytes }: Card): string {
  const mb = Math.round(bytes / MEGABYTE);
  return `<li><a class="card" href="${app.slug}/" style="--accent:${accent}">${watch(app)}<strong>${escape(title)}</strong><span class="about">${escape(about)}</span>${mb >= WORTH_WARNING_MB ? `<small>${mb} MB to load</small>` : ""}</a></li>`;
}

function banner(app: App, { title, about, accent }: Card): string {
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
<meta name="theme-color" content="#0c0e12">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Ccircle cx='16' cy='16' r='14' fill='%23181c24' stroke='%23268cff' stroke-width='3'/%3E%3Cpath d='M13 10l9 6-9 6z' fill='%23fff'/%3E%3C/svg%3E">
<style>
:root { color-scheme: dark; --ink: #0c0e12; --paper: #eef0f4; --quiet: #9aa3b2; --accent: #268cff; }
* { box-sizing: border-box; }
body { margin: 0; background: var(--ink); color: var(--paper); font: 16px/1.5 system-ui, sans-serif; }
main, header, footer { width: min(1180px, 100% - 40px); margin-inline: auto; }
a { color: inherit; }
header { padding-top: 40px; }
h1 { font-size: 34px; line-height: 1.15; margin: 0; letter-spacing: -.02em; }
header p { margin: 6px 0 0; color: var(--quiet); max-width: 60ch; }
h2 { font-size: 20px; margin: 72px 0 24px; letter-spacing: -.01em; }
.watch { display: block; aspect-ratio: 1; border-radius: 50%; background: #000; padding: 3.2%; box-shadow: inset 0 0 0 1px #2c323d, inset 0 0 0 6px #171b22, 0 18px 40px -22px #000; transition: box-shadow .2s; }
video { display: block; width: 100%; height: 100%; border-radius: 50%; object-fit: cover; }
.lead { display: grid; grid-template-columns: 1fr minmax(0, 460px); gap: 56px; align-items: center; margin-top: 40px; text-decoration: none; }
.lead + .lead { grid-template-columns: minmax(0, 460px) 1fr; margin-top: 72px; }
.lead + .lead .watch { order: -1; }
.lead h2 { font-size: clamp(40px, 6.4vw, 76px); line-height: .98; letter-spacing: -.035em; margin: 0 0 20px; text-wrap: balance; }
.label { display: block; margin-bottom: 14px; color: var(--accent); font-size: 15px; font-weight: 650; }
.subtitle { display: block; margin: -6px 0 18px; font-size: clamp(22px, 2.6vw, 30px); font-weight: 600; line-height: 1.2; letter-spacing: -.015em; }
.lead p { font-size: 19px; color: #c8ced9; max-width: 38ch; margin: 0 0 28px; }
.play { display: inline-block; background: var(--accent); color: #fff; font-weight: 650; padding: 12px 26px; border-radius: 999px; }
ul { list-style: none; padding: 0; margin: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(210px, 1fr)); gap: 40px 32px; }
.card { display: block; text-decoration: none; }
.card strong { display: block; margin-top: 16px; font-size: 17px; }
.about { display: block; color: var(--quiet); font-size: 14.5px; line-height: 1.45; margin-top: 2px; }
.card small { color: var(--quiet); font-size: 13px; display: block; margin-top: 4px; }
a:hover .watch, a:focus-visible .watch { box-shadow: inset 0 0 0 6px var(--accent), 0 18px 44px -18px var(--accent); }
.card:hover strong { color: var(--accent); }
a:focus-visible { outline: 2px solid var(--accent); outline-offset: 8px; border-radius: 12px; }
aside { margin-top: 64px; padding: 24px 28px; border-radius: 16px; background: #171b22; }
aside h2 { margin: 0 0 6px; font-size: 18px; }
aside p { margin: 0; max-width: 72ch; color: #c8ced9; }
footer { margin-top: 88px; padding: 28px 0 56px; border-top: 1px solid #222831; color: var(--quiet); font-size: 14px; }
footer p { max-width: 80ch; margin: 0 0 12px; }
footer h2 { font-size: 15px; margin: 24px 0 8px; color: var(--paper); }
@media (max-width: 760px) {
  header { padding-top: 24px; }
  .lead, .lead + .lead { grid-template-columns: 1fr; gap: 28px; }
  .lead { margin-top: 28px; }
  .lead .watch { order: -1; width: min(100%, 340px); margin-inline: auto; }
  h2 { margin-top: 56px; }
  ul { grid-template-columns: repeat(2, 1fr); gap: 32px 18px; }
}
</style>
<header>
<h1>${escape(site.title)}</h1>
<p>${escape(site.about)}</p>
</header>
<main>
${featured.map((a) => banner(a, read(a))).join("\n")}
${site.note ? `<aside><h2>${escape(site.note.title)}</h2><p>${linked(site.note.text)}</p></aside>` : ""}
${site.sections.map((s, i) => `<section><h2>${escape(i === 0 ? `More ${s.title.toLowerCase()}` : s.title)}</h2>
<ul>
${s.apps.filter((a) => !featured.includes(a)).map((a) => card(a, read(a))).join("\n")}
</ul></section>`).join("\n")}
</main>
<footer>
<p>These are the real watch apps, running in monkeyjump, a simulator of the fēnix 9 Pro. They play at the speed it estimates for the watch.</p>
<p>An independent project, not affiliated with or endorsed by Garmin.</p>
<h2 id="credits">Credits</h2>
${credits.map((c) => `<p>${linked(c)}</p>`).join("\n")}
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

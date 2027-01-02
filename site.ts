import { copyFileSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { basename, join, resolve } from "node:path";
import { $ } from "bun";
import { type App, apps, CLONES, devicesOf, DIST, faults, HERE, MJ, type PageSettings, pick, site } from "./games.ts";
import { compile } from "./compile.ts";
import { EFFECTS, writeEffects } from "./effects-page.ts";
import { indexPage } from "./index-page.ts";
import { PLAYTHROUGH, writePlaythrough } from "./playthrough-page.ts";
import { addNames, checkPage, isPublic, repoOf } from "./source.ts";
import { FONT } from "./theme.ts";
import { FOLDER, haveVideos, videosPage } from "./videos-page.ts";

const PAGES_BRANCH = "gh-pages";
const CLIP_SIZE = 466;
const CLIP_FPS = 30;

const readJson = (file: string) => JSON.parse(readFileSync(file, "utf8"));

const pulls = new Map<string, Promise<string>>();

function clone(owner: string, repo: string): Promise<string> {
  const key = `${owner}/${repo}`, dir = join(CLONES, repo);
  const pull = async () => {
    if (existsSync(dir)) {
      await $`git -C ${dir} fetch -q --depth 1 origin HEAD && git -C ${dir} reset -q --hard FETCH_HEAD`.quiet();
    } else await $`git clone -q --depth 1 https://github.com/${key}.git ${dir}`.quiet();
    return dir;
  };
  if (!pulls.has(key)) pulls.set(key, pull());
  return pulls.get(key)!;
}

// demo:name and mj:path are in monkeyjump, app:path in the app's own folder, github:owner/repo/path in a clone, and the rest beside this file.
async function locate(where: string, app = HERE): Promise<string> {
  const [, kind, path = ""] = /^(demo|mj|app|github):(.*)$/.exec(where) ?? [];
  if (kind === "demo") return join(MJ, "demos", path);
  if (kind === "mj") return join(MJ, path);
  if (kind === "app") return join(app, path);
  if (kind !== "github") return resolve(HERE, where);
  const [owner = "", repo = "", ...rest] = path.split("/");
  return join(await clone(owner, repo), ...rest);
}

function sourceOf(from: string): string {
  const [owner, repo, ...rest] = repoOf(from);
  // A game with its own repo is introduced on that repo's front page, wherever its code sits. Demos share one repo.
  const folder = from.startsWith("github:") ? "" : rest.join("/");
  return `https://github.com/${owner}/${repo}${folder && `/tree/main/${folder}`}`;
}

async function settingsOf(app: App, dir: string, out: string, open: boolean): Promise<PageSettings> {
  const own = join(dir, "web.json");
  const { devtools, ...page } = { ...(existsSync(own) && readJson(own)), ...app.page };
  if (devtools && (open || app.tabs)) {
    copyFileSync(join(dir, devtools), join(out, "devtools.js"));
    page.devtools = "devtools.js";
  }
  if (!page.title || !page.about) throw new Error(`${app.slug} needs a title and an about, in its web.json or in games.json`);
  if (page.icons) {
    // The page's settings are written somewhere else, so its pictures go along in them.
    const { pictureUrl } = await import(join(MJ, "src/web/settings.ts"));
    page.icons = Object.fromEntries(Object.entries(page.icons as Record<string, string>).map(([input, picture]) => [input, pictureUrl(own, picture)]));
  }
  if (page.cursor) {
    copyFileSync(join(dir, page.cursor), join(out, basename(page.cursor)));
    page.cursor = basename(page.cursor);
  }
  const links = [{ text: "More games", url: site.site }];
  if (open) links.unshift({ text: "Source", url: sourceOf(app.from) });
  if (app.watch) links.unshift({ text: "Watch it played", url: `${site.site}${app.watch}` });
  if (app.guide) links.unshift({ text: "How it works", url: `${site.site}${app.guide}` });
  if (app.links) links.push(...app.links);
  if (app.credit) links.push({ text: "Credits", url: `${site.site}#credits` });
  return { ...page, url: `${site.site}${app.slug}/`, links };
}

async function film(app: App, dir: string, prg: string, out: string) {
  const { script, video, from = 0, seconds = 60, crop } = app.clip;
  let source = video ? await locate(video, dir) : "", start = from;
  if (script) {
    source = join(out, "recording.mp4");
    start = 0;
    await $`bun ${MJ}/src/cli.ts record ${prg} ${source} ${script} --from ${from}s --frames ${Math.ceil(seconds * 60)} --fps 30`.quiet();
  }
  const cut = crop ? `crop=${crop}:${crop}:0:0,` : "";
  await $`ffmpeg -v error -y -ss ${start} -t ${seconds} -i ${source} -an -vf ${`${cut}scale=${CLIP_SIZE}:${CLIP_SIZE}:flags=lanczos`} -fpsmax ${CLIP_FPS} -c:v libx264 -crf 20 -preset slow -pix_fmt yuv420p -movflags +faststart ${join(out, "clip.mp4")}`.quiet();
  const still = Math.min(seconds, Number((await $`ffprobe -v error -show_entries format=duration -of csv=p=0 ${join(out, "clip.mp4")}`.text()).trim())) * (app.clip.still ?? 0.5);
  await $`ffmpeg -v error -y -ss ${still} -i ${join(out, "clip.mp4")} -frames:v 1 -quality 90 ${join(out, "still.webp")}`.quiet();
  await $`ffmpeg -v error -y -ss ${start + still} -i ${source} -vf ${`${cut}scale=466:466`} -frames:v 1 ${join(out, "index.png")}`.quiet();
  if (script) rmSync(source);
}

async function build(app: App) {
  const dir = await locate(app.from), out = join(CLONES, ".new", app.slug);
  if (!existsSync(dir)) throw new Error(`there is no ${dir}`);
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  // One after the other, because they share the game's folder.
  const compiled: { device: string; prg: string; reused: boolean }[] = [];
  for (const device of devicesOf(app)) compiled.push({ device, ...await compile(app, dir, device) });
  const open = await isPublic(app), settings = join(out, "page.json"), html = join(out, "index.html");
  writeFileSync(settings, JSON.stringify(await settingsOf(app, dir, out, open)));
  // Not the folder: mj would add the game's tests, a second copy of the app for every player to download.
  const source = open ? "source" : app.tabs ? "tabs" : "no-source";
  const named = source !== "no-source" ? await Promise.all(compiled.map(({ prg }) => addNames(prg))) : [];
  const from = compiled.map(({ device, prg }, i) => `${device}=${named[i] ?? prg}`);
  try {
    const page = await $`bun ${join(HERE, "web.ts")} ${html} ${settings} ${dir} ${source} ${from}`.quiet().json() as { sourceFiles: number; beside: string[] };
    if (open !== page.sourceFiles > 0) throw new Error(open ? "the page has no source code, though its repo is public" : "the page holds source code, and its repo isn't public");
    if (source !== "no-source") for (const zip of page.beside) await checkPage(app, dir, html, zip);
  } finally {
    for (const file of named.flatMap((prg) => [prg, `${prg}.debug.xml`])) rmSync(file);
  }
  await film(app, dir, compiled[0]!.prg, out);
  const live = join(DIST, app.slug);
  rmSync(live, { recursive: true, force: true });
  renameSync(out, live);
  return compiled.every(({ reused }) => reused);
}

async function restore() {
  if (existsSync(DIST)) return;
  const live = await $`git ls-remote --heads origin ${PAGES_BRANCH}`.cwd(HERE).nothrow().quiet();
  if (live.stdout.length === 0) return void mkdirSync(DIST);
  const origin = (await $`git remote get-url origin`.cwd(HERE).text()).trim();
  await $`git clone -q --depth 1 -b ${PAGES_BRANCH} ${origin} ${DIST}`;
  rmSync(join(DIST, ".git"), { recursive: true });
}

// `bun run web` in video/ makes the films. Without them there, the site keeps the ones it has.
function writeVideos() {
  const made = join(HERE, "video/out/web");
  if (existsSync(made)) {
    rmSync(join(DIST, FOLDER), { recursive: true, force: true });
    cpSync(made, join(DIST, FOLDER), { recursive: true });
  }
  if (haveVideos()) writeFileSync(join(DIST, FOLDER, "index.html"), videosPage());
}

function writeIndex() {
  writeVideos();
  writeEffects();
  writePlaythrough();
  const missing = apps.filter((a) => !existsSync(join(DIST, a.slug, "index.html")));
  if (missing.length) throw new Error(`not built yet: ${missing.map((a) => a.slug).join(" ")}`);
  for (const name of readdirSync(DIST, { withFileTypes: true })) if (name.isDirectory() && name.name !== FOLDER && name.name !== EFFECTS && name.name !== PLAYTHROUGH && !apps.some((a) => a.slug === name.name)) rmSync(join(DIST, name.name), { recursive: true });
  writeFileSync(join(DIST, "index.html"), indexPage(site, (app) => {
    const page = readJson(join(DIST, app.slug, "page.json"));
    // A visitor fetches the app for one watch.
    const files = ["index.html", `index-${devicesOf(app)[0]}.zip`];
    return { ...page, bytes: files.reduce((sum, name) => sum + statSync(join(DIST, app.slug, name)).size, 0) };
  }));
  copyFileSync(join(HERE, "node_modules/@fontsource-variable/fredoka/files/fredoka-latin-wght-normal.woff2"), join(DIST, FONT));
  writeFileSync(join(DIST, ".nojekyll"), "");
}

async function buildAll(slugs: string[]) {
  mkdirSync(CLONES, { recursive: true });
  if (!process.env.MJ) await $`bun install`.cwd(await clone("sbrown345", "monkeyjump")).quiet();
  await restore();
  const queue = [...pick(slugs)], failed: string[] = [];
  const work = async () => {
    for (let app = queue.shift(); app; app = queue.shift()) {
      const begun = Date.now();
      try {
        const reused = await build(app);
        console.log(`${app.slug}: ${((Date.now() - begun) / 1000).toFixed(0)} s${reused ? ", already compiled" : ""}`);
      } catch (e) {
        failed.push(app.slug);
        console.error(`${app.slug} FAILED: ${e instanceof $.ShellError ? e.stderr.toString() || e.stdout.toString() : e}`);
      }
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, Math.floor(availableParallelism() / 5)) }, work));
  if (failed.length) throw new Error(`failed: ${failed.join(" ")}. The rest are built, and nothing was published`);
  writeIndex();
}

function serve(port: number) {
  return Bun.serve({ port, async fetch(request) {
    const path = decodeURIComponent(new URL(request.url).pathname);
    const file = Bun.file(join(DIST, path.endsWith("/") ? `${path}index.html` : path));
    return (await file.exists()) ? new Response(file) : new Response("not here", { status: 404 });
  } });
}

async function publish() {
  const wrong = faults();
  if (wrong.length) throw new Error(`nothing was published. In games.json, ${wrong.join(", ")}`);
  await restore();
  writeIndex();
  const origin = (await $`git remote get-url origin`.cwd(HERE).text()).trim();
  const [name, email] = await Promise.all(["name", "email"].map(async (k) => (await $`git config user.${k}`.cwd(HERE).text()).trim()));
  // Inside this repo, so git signs in with the account it uses here.
  const work = join(CLONES, ".publish");
  mkdirSync(CLONES, { recursive: true });
  rmSync(work, { recursive: true, force: true });
  await $`cp -r ${DIST} ${work}`;
  const git = ["-C", work, "-c", `user.name=${name}`, "-c", `user.email=${email}`];
  await $`git ${git} init -q -b ${PAGES_BRANCH} && git ${git} add -A && git ${git} commit -qm "Publish" && git ${git} push -q --force ${origin} ${PAGES_BRANCH}`;
  rmSync(work, { recursive: true });
  console.log(`published to ${site.site} (GitHub takes a minute or so)`);
}

async function update(slugs: string[]) {
  await buildAll(slugs);
  const checked = await $`bun check.ts ${slugs}`.cwd(HERE).nothrow();
  if (checked.exitCode !== 0) throw new Error("a page is broken, so nothing was published");
  await publish();
}

const [command, ...rest] = process.argv.slice(2);
if (command === "update") await update(rest);
else if (command === "build") await buildAll(rest);
else if (command === "index") writeIndex();
else if (command === "publish") await publish();
else if (command === "serve") console.log(`http://localhost:${serve(Number(rest[0] ?? 8080)).port}/`);
else throw new Error("bun site.ts update [slug…] | build [slug…] | index | serve [port] | publish");

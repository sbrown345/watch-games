import { mkdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { devicesOf, DIST, faults, HERE, pick, site } from "./games.ts";

const TABS = 5;
const PLAY_MS = 6000;
const DRAW_MS = 25_000;
const MANY_COLOURS = 40;
const LOAD_MS = 25_000;

const live = process.argv.includes("--live");
const slugs = process.argv.slice(2).filter((a) => a !== "--live");
const browser = ["chromium", "google-chrome", "chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].map((n) => Bun.which(n)).find(Boolean);
if (!browser) throw new Error("the check needs Chromium or Chrome");

const server = Bun.serve({ port: 0, async fetch(request) {
  const path = decodeURIComponent(new URL(request.url).pathname);
  const file = Bun.file(join(DIST, path.endsWith("/") ? `${path}index.html` : path));
  return (await file.exists()) ? new Response(file) : new Response("not here", { status: 404 });
} });
const base = live ? site.site : `http://localhost:${server.port}/`;

const home = join(tmpdir(), `watch-games-check-${process.pid}`), shots = join(HERE, ".apps", "shots");
rmSync(shots, { recursive: true, force: true });
mkdirSync(shots, { recursive: true });
const chrome = Bun.spawn([browser, "--headless=new", "--remote-debugging-port=0", `--user-data-dir=${home}`, "--no-first-run", "--mute-audio", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding", "--window-size=1200,900", "about:blank"], { stdout: "ignore", stderr: "ignore" });
// Bun.file remembers a file's size, and the browser makes this one before it writes it.
const portLines = async () => (await Bun.file(join(home, "DevToolsActivePort")).text().catch(() => "")).split("\n");
while ((await portLines()).length < 2) await Bun.sleep(50);
const [port, controlPath] = await portLines();
const control = new WebSocket(`ws://127.0.0.1:${port}${controlPath}`);
await new Promise((r) => { control.onopen = r; });
let asked = 0;

// A page in a background tab doesn't draw, so each gets a window.
function openWindow(): Promise<string> {
  const id = ++asked;
  return new Promise((resolve) => {
    const hear = ({ data }: MessageEvent) => {
      const reply = JSON.parse(String(data));
      if (reply.id !== id) return;
      control.removeEventListener("message", hear);
      resolve(reply.result.targetId);
    };
    control.addEventListener("message", hear);
    control.send(JSON.stringify({ id, method: "Target.createTarget", params: { url: "about:blank", newWindow: true } }));
  });
}

async function open(url: string, shot: string, look: string): Promise<string[]> {
  const page = await openWindow();
  const ws = new WebSocket(`ws://127.0.0.1:${port}/devtools/page/${page}`), waiting = new Map<number, (v: any) => void>(), wrong: string[] = [];
  await new Promise((r) => { ws.onopen = r; });
  let id = 0;
  const send = (method: string, params = {}) => new Promise<any>((r) => { waiting.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  let loaded = () => {};
  const load = new Promise<void>((r) => { loaded = r; });
  ws.onmessage = ({ data }) => {
    const { id: reply, result, method, params } = JSON.parse(String(data));
    if (reply) waiting.get(reply)?.(result);
    else if (method === "Page.loadEventFired") loaded();
    else if (method === "Runtime.exceptionThrown") wrong.push(params.exceptionDetails.exception?.description ?? params.exceptionDetails.text);
    else if (method === "Network.responseReceived" && params.response.status >= 400) wrong.push(`${params.response.status} ${params.response.url}`);
  };
  await Promise.all(["Page", "Runtime", "Network"].map((d) => send(`${d}.enable`)));
  await send("Page.navigate", { url });
  if (!(await Promise.race([load.then(() => true), Bun.sleep(LOAD_MS)]))) wrong.push("never finished loading");
  const seen = await send("Runtime.evaluate", { expression: look, returnByValue: true, awaitPromise: true });
  if (seen.result?.value !== true) wrong.push(`${seen.exceptionDetails?.exception?.description ?? seen.result?.value}`);
  const { data } = await send("Page.captureScreenshot", { format: "png" });
  await Bun.write(join(shots, `${shot}.png`), Buffer.from(data, "base64"));
  ws.close();
  await fetch(`http://127.0.0.1:${port}/json/close/${page}`);
  return wrong;
}

const DRAWS = `(async () => {
  const copy = Object.assign(document.createElement("canvas"), { width: 60, height: 60 }).getContext("2d", { willReadFrequently: true });
  for (const end = performance.now() + ${DRAW_MS}; performance.now() < end; await new Promise((r) => setTimeout(r, 250))) {
    const message = [...document.querySelectorAll("body *")].find((e) => e.children.length === 0 && e.checkVisibility() && /crashed/.test(e.textContent));
    if (message) return message.textContent.replaceAll("\\n", " ");
    const screen = document.querySelector("canvas.screen");
    if (!screen) continue;
    copy.drawImage(screen, 0, 0, 60, 60);
    if (performance.now() > ${PLAY_MS} && new Set(new Uint32Array(copy.getImageData(0, 0, 60, 60).data.buffer)).size > ${MANY_COLOURS}) return true;
  }
  return "the screen stays blank";
})()`;
const LISTS = `new Promise((r) => setTimeout(r, 2000)).then(() => document.querySelectorAll(".lead, .apps .card").length === ${pick([]).length} && document.querySelectorAll(".meter").length === ${pick([]).length} && [...document.querySelectorAll("video")].some((v) => v.currentTime > 0) || "the list is short, a slop-o-meter is missing, or no preview plays")`;

const jobs = [...(slugs.length ? [] : [{ slug: "", look: LISTS }]), ...pick(slugs).flatMap((a) => devicesOf(a).map((device, i) => ({ slug: `${a.slug}/${i ? `#watch=${device}` : ""}`, look: DRAWS })))];
let failed = 0;
for (const fault of faults()) {
  failed++;
  console.log(`games.json WRONG: ${fault}`);
}
await Promise.all(Array.from({ length: TABS }, async () => {
  for (let job = jobs.shift(); job; job = jobs.shift()) {
    const name = job.slug.replace("/#watch=", "-").replace("/", "") || "index", wrong = await open(base + job.slug, name, job.look);
    if (wrong.length) failed++;
    console.log(wrong.length ? `${name} WRONG: ${wrong.join("; ")}` : `${name} ok`);
  }
}));
chrome.kill();
await chrome.exited;
rmSync(home, { recursive: true, force: true });
server.stop(true);
console.log(`${failed ? `${failed} wrong` : "all fine"}. Pictures are in ${shots}`);
process.exit(failed ? 1 : 0);

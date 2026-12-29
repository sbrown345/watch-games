// A Chromium whose clock only moves when it is told to, so a page films smoothly however long each picture takes.
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const FPS = 30;
const CLOCK = `(() => {
  let now = 0, next = 1, queue = new Map();
  const start = Date.now();
  performance.now = () => now;
  Date.now = () => start + now;
  requestAnimationFrame = (f) => { queue.set(next, f); return next++; };
  cancelAnimationFrame = (id) => queue.delete(id);
  window.filmStep = (ms) => { now += ms; const due = queue; queue = new Map(); for (const f of due.values()) f(now); };
  addEventListener("DOMContentLoaded", () => {
    const at = document.createElement("div");
    at.id = "film-pointer";
    at.style.cssText = "position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;display:none;width:22px;height:22px";
    at.innerHTML = '<svg width="22" height="22" viewBox="0 0 22 22"><path d="M2 1v17l4.6-4.2 3 6.6 3-1.4-3-6.4h6.2z" fill="#fff" stroke="#111" stroke-width="1.4"/></svg>';
    document.body.append(at);
    addEventListener("pointermove", (e) => { at.style.transform = "translate(" + (e.clientX - 2) + "px," + (e.clientY - 1) + "px)"; }, true);
  });
})()`;

interface View { width: number; height: number; scale: number; touch?: boolean }
type Spot = string | { x: number; y: number };
const ease = (t: number) => t * t * (3 - 2 * t);

export class Film {
  private ws!: WebSocket;
  private id = 0;
  private waiting = new Map<number, (m: { result?: any; error?: { message: string } }) => void>();
  private chrome!: ReturnType<typeof Bun.spawn>;
  private profile = mkdtempSync(join(tmpdir(), "film-"));
  private encoder: ReturnType<typeof Bun.spawn> | null = null;
  private at = { x: 0, y: 0 };
  get pointer() { return this.at; }
  private held = false;
  frames = 0;
  /** When each named moment happened, in seconds of film. */
  marks: Record<string, number> = {};

  static async open(url: string, view: View) {
    const film = new Film();
    film.chrome = Bun.spawn(["chromium", "--headless=new", "--remote-debugging-port=0", `--user-data-dir=${film.profile}`, "--no-first-run", "--mute-audio", "--hide-scrollbars", "about:blank"], { stdout: "ignore", stderr: "ignore" });
    let port = "";
    for (let i = 0; i < 200 && !port; i++) { await Bun.sleep(100); port = (await Bun.file(join(film.profile, "DevToolsActivePort")).text().catch(() => "")).split("\n")[0]!; }
    const pages = await (await fetch(`http://127.0.0.1:${port}/json`)).json() as { type: string; webSocketDebuggerUrl: string }[];
    film.ws = new WebSocket(pages.find((p) => p.type === "page")!.webSocketDebuggerUrl);
    await new Promise((done) => { film.ws.onopen = done; });
    film.ws.onmessage = ({ data }) => { const m = JSON.parse(String(data)); film.waiting.get(m.id)?.(m); film.waiting.delete(m.id); };
    await film.send("Page.enable");
    await film.send("Emulation.setDeviceMetricsOverride", { width: view.width, height: view.height, deviceScaleFactor: view.scale, mobile: !!view.touch });
    if (view.touch) await film.send("Emulation.setTouchEmulationEnabled", { enabled: true });
    await film.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "dark" }] });
    await film.send("Page.addScriptToEvaluateOnNewDocument", { source: CLOCK });
    await film.send("Page.navigate", { url });
    return film;
  }

  async send(method: string, params = {}): Promise<any> {
    const id = ++this.id;
    const reply = new Promise<{ result?: any; error?: { message: string } }>((done) => this.waiting.set(id, done));
    this.ws.send(JSON.stringify({ id, method, params }));
    const { result, error } = await reply;
    if (error) throw new Error(`${method}: ${error.message}`);
    return result;
  }

  async run<T = unknown>(expression: string): Promise<T> {
    const { result, exceptionDetails } = await this.send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (exceptionDetails) throw new Error(`${expression.slice(0, 120)}: ${exceptionDetails.exception?.description ?? exceptionDetails.text}`);
    return result.value;
  }

  /** Lets the page run for some of its own time, filmed or not. */
  async play(seconds: number, each?: (t: number) => Promise<unknown>) {
    const count = Math.max(1, Math.round(seconds * FPS));
    for (let i = 1; i <= count; i++) {
      await each?.(ease(i / count));
      await this.run(`filmStep(${1000 / FPS}); new Promise((done) => setTimeout(done))`);
      if (this.encoder) await this.keep();
    }
  }

  /** Films the page as it is, without letting its clock move. */
  async keep() {
    const { data } = await this.send("Page.captureScreenshot", { format: "jpeg", quality: 97, optimizeForSpeed: true });
    const pipe = this.encoder!.stdin as import("bun").FileSink;
    pipe.write(Buffer.from(data, "base64"));
    await pipe.flush();
    this.frames++;
  }

  start(out: string) {
    this.encoder = Bun.spawn(["ffmpeg", "-v", "error", "-y", "-f", "image2pipe", "-c:v", "mjpeg", "-r", String(FPS), "-i", "-", "-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2:out_color_matrix=bt709,format=yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-crf", "14", "-g", "15", out], { stdin: "pipe", stdout: "ignore", stderr: "inherit" });
  }

  async stop() {
    await (this.encoder!.stdin as import("bun").FileSink).end();
    if (await this.encoder!.exited !== 0) throw new Error("ffmpeg couldn't write the film");
    this.encoder = null;
  }

  mark(name: string) { if (this.encoder) this.marks[name] = this.frames / FPS; }

  private async find(spot: Spot): Promise<{ x: number; y: number }> {
    if (typeof spot !== "string") return spot;
    return this.run(`(() => { const e = ${spot}; if (!e) throw new Error("nothing to point at"); const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
  }

  async show(pointer: boolean) { await this.run(`document.getElementById("film-pointer").style.display = "${pointer ? "block" : "none"}"`); }

  /** Moves the pointer there. A spot is a point, or JavaScript that finds an element. */
  async move(spot: Spot, seconds = 0.6) {
    const from = this.at, to = await this.find(spot);
    await this.play(seconds, async (t) => {
      this.at = { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t };
      await this.send("Input.dispatchMouseEvent", { type: "mouseMoved", ...this.at, buttons: this.held ? 1 : 0, button: this.held ? "left" : "none", pointerType: "mouse" });
    });
  }

  async press() { this.held = true; await this.send("Input.dispatchMouseEvent", { type: "mousePressed", ...this.at, button: "left", buttons: 1, clickCount: 1 }); }
  async release() { this.held = false; await this.send("Input.dispatchMouseEvent", { type: "mouseReleased", ...this.at, button: "left", buttons: 0, clickCount: 1 }); }
  async click(spot: Spot, seconds = 0.6) { await this.move(spot, seconds); await this.press(); await this.play(0.06); await this.release(); }

  async key(key: string, code = key, vk = 0) {
    for (const type of ["keyDown", "keyUp"]) await this.send("Input.dispatchKeyEvent", { type, key, code, windowsVirtualKeyCode: vk });
  }
  async hold(key: string, vk: number) { await this.send("Input.dispatchKeyEvent", { type: "keyDown", key, code: key, windowsVirtualKeyCode: vk }); }
  async letGo(key: string, vk: number) { await this.send("Input.dispatchKeyEvent", { type: "keyUp", key, code: key, windowsVirtualKeyCode: vk }); }

  async type(text: string, seconds: number) {
    for (const letter of text) { await this.send("Input.insertText", { text: letter }); await this.play(seconds / text.length); }
  }

  async picture(out: string) {
    const { data } = await this.send("Page.captureScreenshot", { format: "png" });
    await Bun.write(out, Buffer.from(data, "base64"));
  }

  async close() {
    this.ws.close();
    this.chrome.kill();
    await this.chrome.exited;
    rmSync(this.profile, { recursive: true, force: true });
  }
}

// Steps through every half second of each film on a videos page, and fails if one stops or asks for a file that isn't there.
//
//   bun tools/watch.ts https://sbrown345.github.io/watch-games/videos/
import { FPS } from "../src/timing.ts";
import { Film } from "./browser.ts";
import { NAMES } from "./parts.ts";

const [url] = process.argv.slice(2);
if (!url) throw new Error("bun tools/watch.ts <address of the videos page>");

async function watch(name: string): Promise<string[]> {
  const page = await Film.open(url!, { width: 1100, height: 850, scale: 1 });
  try {
    const player = `window.films?.${name}`;
    for (let i = 0; !(await page.run<boolean>(`document.getElementById("${name}")?.scrollIntoView(), !!${player}`)); i++) {
      if (i === 100) return [`${name}: its player never loaded`];
      await Bun.sleep(100);
      await page.play(0.1);
    }
    const seconds = Number(await page.run(`performance.setResourceTimingBufferSize(5000), ${player}.play(), document.querySelector("#${name} .player").innerText.match(/\\/ (\\d+):(\\d+)/).slice(1).reduce((m, s) => m * 60 + +s, 0)`));
    for (let t = 0; t <= seconds; t += 0.5) {
      await page.run(`${player}.seekTo(${Math.round(t * FPS)})`);
      await page.play(0.07);
      await Bun.sleep(150);
      const stopped = await page.run<string>(`document.querySelector("#${name} .broken")?.innerText ?? ""`);
      if (stopped) return [`${name} at ${t} s: ${stopped}`];
    }
    await Bun.sleep(1000);
    const missing = await page.run<string[]>(`performance.getEntriesByType("resource").filter((r) => r.responseStatus >= 400).map((r) => r.name)`);
    if (missing.length === 0) console.log(`${name}: ${seconds} s, nothing missing`);
    return [...new Set(missing)].map((file) => `${name}: missing ${file}`);
  } finally {
    await page.close();
  }
}

const faults = (await Promise.all(NAMES.map(watch))).flat();
if (faults.length) throw new Error(faults.join("\n"));

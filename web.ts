import { join } from "node:path";
import { MJ } from "./games.ts";

// `mj web` takes one PRG, or the game's folder, which adds the game's tests: a second copy of the app for every player to download.
// This makes the same page from a PRG for each watch. It runs on its own, as `mj web` does, so games can be made side by side.
const [html, settings, dir, source, ...built] = process.argv.slice(2) as [string, string, string, string, ...string[]];
const { Session } = await import(join(MJ, "src/session.ts"));
const { exportWeb } = await import(join(MJ, "src/web/export.ts"));
const { readSettings } = await import(join(MJ, "src/web/settings.ts"));

const sims = built.map((each) => {
  const [deviceId, prg] = each.split("=") as [string, string];
  const session = new Session(prg, { deviceId }).start();
  session.run("wait 1s");
  if (session.sim.crash) throw new Error(`it crashed on ${deviceId}: ${session.sim.crash.kind}: ${session.sim.crash.detail}`);
  return session.sim;
});
const page = readSettings(settings);
// "tabs" is for a private repo: no folder to take code from, so the page gets the game's own DevTools tabs and nothing else.
const made = await exportWeb(sims[0], html, { title: page.title, page, debug: true, noSource: source === "no-source", split: true, sourceDir: source === "tabs" ? null : dir }, sims.slice(1).map((sim) => ({ sim })));
console.log(JSON.stringify(made));

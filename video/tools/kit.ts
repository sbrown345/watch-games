import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

export const HERE = resolve(import.meta.dir, "..");
export const MJ = resolve(process.env.MJ ?? join(HERE, "../.apps/monkeyjump"));
export const APPS = resolve(process.env.APPS ?? join(HERE, "../.apps"));
export const GAME = join(APPS, "sorry-we-missed-you"), SKYLINE = join(HERE, "apps/skyline");
export const FOOTAGE = join(HERE, "public/footage"), WORK = join(HERE, "out/apps"), GENERATED = join(HERE, "src/generated");
for (const dir of [FOOTAGE, WORK, GENERATED]) mkdirSync(dir, { recursive: true });
export const at = (name: string) => join(FOOTAGE, name);

/** Runs a program in monkeyjump's folder and gives what it printed. */
export async function run(...command: string[]) {
  const child = Bun.spawn(command, { cwd: MJ, stdout: "pipe", stderr: "pipe" });
  const [out, err, code] = await Promise.all([new Response(child.stdout).text(), new Response(child.stderr).text(), child.exited]);
  if (code !== 0) throw new Error(`${command.join(" ")}\n${(err || out).slice(-1500)}`);
  return out + err;
}
export const mj = (...args: string[]) => run("bun", join(MJ, "src/cli.ts"), ...args);

const factsFile = join(GENERATED, "facts.json");
export const facts = (): Record<string, any> => (existsSync(factsFile) ? JSON.parse(readFileSync(factsFile, "utf8")) : {});
/** Keeps numbers for the scripts and the scenes to use. */
export function note(found: Record<string, unknown>) {
  writeFileSync(factsFile, JSON.stringify({ ...facts(), ...found }, null, 1) + "\n");
}

let game: Promise<string> | undefined;
/** The game, built once from its clone with one patch: no DEMO caption over the autopilot. */
export function builtGame() {
  return game ??= (async () => {
    const flow = readFileSync(join(GAME, "source/Flow.mc"), "utf8");
    if (!flow.includes("filmed without the demo caption")) {
      const patch = Bun.spawnSync(["git", "apply", join(HERE, "footage/no-demo-caption.patch")], { cwd: GAME });
      if (patch.exitCode !== 0) throw new Error(`the demo caption's patch no longer fits Flow.mc: ${patch.stderr}`);
    }
    await mj("build", GAME);
    return join(GAME, "bin/MissedYou.prg");
  })();
}

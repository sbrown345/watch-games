import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { $ } from "bun";
import { type App, CLONES, DEVICE, MJ } from "./games.ts";

const STAMPS = join(CLONES, ".built");
const NOT_COMPILED = /[/\t](web\.json|devtools\.js|[^/\t]+\.md)$/;

interface Stamp { key: string; prg: string; sha256: string }

const sha256 = (...parts: (string | Uint8Array)[]) => {
  const hash = new Bun.CryptoHasher("sha256");
  for (const part of parts) hash.update(part);
  return hash.digest("hex");
};

// A committed file's line holds its hash. Anything uncommitted gives null, because its hash isn't known.
async function committed(cwd: string, paths: string[]): Promise<string | null> {
  if ((await $`git status --porcelain -- ${paths}`.cwd(cwd).text()).trim()) return null;
  const files = (await $`git ls-tree -r HEAD -- ${paths}`.cwd(cwd).text()).split("\n");
  return files.filter((line) => !NOT_COMPILED.test(line)).join("\n");
}

async function everythingItReads(app: App, dir: string, device: string): Promise<string | null> {
  const { ciqHome, sdkPath } = await import(join(MJ, "src/sim/profile.ts"));
  const watch = ["compiler.json", "simulator.json"].map((file) => readFileSync(join(ciqHome(), "Devices", device, file)));
  const jungles = readdirSync(dir).filter((file) => file.endsWith(".jungle")).map((file) => readFileSync(join(dir, file), "utf8"));
  // The demos share a repo that changes every day, so only the folders a demo names count.
  const paths = app.from.startsWith("github:") ? [":/"] : [".", ...new Set(jungles.join("\n").match(/\.\.\/[^;\s]+/g))];
  const sources = await committed(dir, paths);
  // A prepare command can use any of mj's code.
  const tools = await committed(MJ, [app.prepare ? "src" : "src/build"]);
  return sources === null || tools === null ? null : sha256(sources, tools, app.prepare ?? "", sdkPath(), ...watch);
}

export async function compile(app: App, dir: string, device: string): Promise<{ prg: string; reused: boolean }> {
  const name = device === DEVICE ? app.slug : `${app.slug}-${device}`;
  const stamp = join(STAMPS, `${name}.json`), key = await everythingItReads(app, dir, device);
  if (key && existsSync(stamp)) {
    const last: Stamp = JSON.parse(readFileSync(stamp, "utf8"));
    if (last.key === key && existsSync(last.prg) && existsSync(`${last.prg}.debug.xml`) && sha256(readFileSync(last.prg)) === last.sha256) return { prg: last.prg, reused: true };
  }
  if (app.prepare) await $`sh -c ${app.prepare}`.cwd(dir).env({ ...process.env, MJ }).quiet();
  // A game can have a build of its own for the browser.
  const web = join(dir, "web.jungle"), jungle = existsSync(web) ? ["--jungle", web] : [];
  const out = device === DEVICE ? [] : ["--out", join(STAMPS, name, "app.prg")];
  mkdirSync(STAMPS, { recursive: true });
  const { prg } = await $`bun ${MJ}/src/cli.ts build ${dir} --release --device ${device} ${out} ${jungle} --json`.quiet().json() as { prg: string };
  if (key) writeFileSync(stamp, JSON.stringify({ key, prg, sha256: sha256(readFileSync(prg)) } satisfies Stamp));
  return { prg, reused: false };
}

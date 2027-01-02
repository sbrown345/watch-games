import { copyFileSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { basename, dirname, join } from "node:path";
import { $ } from "bun";
import { type App, MJ } from "./games.ts";

export function repoOf(from: string): [owner: string, repo: string, ...path: string[]] {
  const [, kind, path = ""] = /^(demo|github):(.*)$/.exec(from) ?? [];
  if (kind === "demo") return ["sbrown345", "monkeyjump", "demos", path];
  const [owner, repo, ...rest] = path.split("/");
  if (!owner || !repo) throw new Error(`no repo is known for ${from}`);
  return [owner, repo, ...rest];
}

const answers = new Map<string, Promise<boolean>>();

// Asked without signing in, so the answer is what a visitor would get.
export function isPublic(app: App): Promise<boolean> {
  const [owner, repo] = repoOf(app.from), url = `https://github.com/${owner}/${repo}`;
  const ask = async () => {
    const { ok, status } = await fetch(url, { method: "HEAD" });
    if (!ok && status !== 404) throw new Error(`can't tell whether ${url} is public: GitHub answered ${status}`);
    return ok;
  };
  if (!answers.has(url)) answers.set(url, ask());
  return answers.get(url)!;
}

const STRING = 1;

// DevTools and a game's own tabs find fields by name. A release build has no names, but plays exactly as the game does,
// and a debug build can print to the screen and has another app's saves. So this is the release build with its names added.
export async function addNames(prg: string): Promise<string> {
  const { SECTION } = await import(join(MJ, "src/prg/reader.ts"));
  const { harvestedApiSymbols, readSymbolTable } = await import(join(MJ, "src/prg/debugxml.ts"));
  const own: Map<number, string> = readSymbolTable(readFileSync(`${prg}.debug.xml`, "utf8"));
  if (!own.size) throw new Error(`${prg}.debug.xml has no names`);
  // mj takes a build with names for a debug build, and those name every Garmin symbol they use.
  const names: [id: number, name: string][] = [...new Map<number, string>([...harvestedApiSymbols(), ...own])];
  const index = Buffer.alloc(2 + 8 * names.length), strings: Buffer[] = [];
  index.writeUInt16BE(names.length);
  let end = index.length;
  names.forEach(([id, name], i) => {
    const text = Buffer.from(`\0\0\0${name}\0`);
    text.writeUInt8(STRING);
    text.writeUInt16BE(text.length - 4, 1);
    index.writeUInt32BE(id, 2 + 8 * i);
    index.writeUInt32BE(end, 6 + 8 * i);
    strings.push(text);
    end += text.length;
  });
  const head = Buffer.alloc(8);
  head.writeUInt32BE(SECTION.SYMBOLS);
  head.writeUInt32BE(end, 4);
  const named = join(dirname(prg), `named-${basename(prg)}`);
  writeFileSync(named, Buffer.concat([head, index, ...strings, readFileSync(prg)]));
  copyFileSync(`${prg}.debug.xml`, `${named}.debug.xml`);
  return named;
}

const gitHash = (text: string | Uint8Array) => {
  const bytes = Buffer.from(text as string);
  return new Bun.CryptoHasher("sha1").update(`blob ${bytes.length}\0`).update(bytes).digest("hex");
};

const lines = (text: string) => text.split("\n").filter(Boolean);

export async function checkPage(app: App, dir: string, html: string, zip: string) {
  const { unpackAppBytes } = await import(join(MJ, "src/web/bundle.ts"));
  const { info, prg, tests = "" } = unpackAppBytes(readFileSync(zip));
  const known = new Set(lines(await $`git ls-tree -r --full-tree --format=${"%(objectname)"} HEAD`.cwd(dir).text()));
  // What prepare writes isn't in the repo, but anyone can make it from there.
  const made = app.prepare ? lines(await $`git ls-files --others --ignored --exclude-standard -- ${"*.mc"}`.cwd(dir).text()) : [];
  for (const file of made) known.add(gitHash(readFileSync(join(dir, file))));
  const { files, tabs } = info.debug as { files: Record<string, string>; tabs?: string };
  const strange = Object.entries({ ...files, ...(tabs !== undefined && { "its DevTools tabs": tabs }) }).filter(([, text]) => !known.has(gitHash(text))).map(([name]) => name);
  if (strange.length) throw new Error(`the page holds source that isn't in the public repo: ${strange.join(", ")}`);
  const home = homedir();
  if ([JSON.stringify(info), prg, tests, readFileSync(html)].some((part) => Buffer.from(part).includes(home))) throw new Error(`the page holds a path on this computer, under ${home}`);
}

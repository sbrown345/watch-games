import { join, resolve } from "node:path";
import games from "./games.json";

export interface Clip {
  script?: string;
  video?: string;
  from?: number;
  seconds?: number;
  still?: number;
  crop?: number;
}

export interface PageSettings {
  title: string;
  about: string;
  background?: string;
  accent?: string;
  icons?: Record<string, string>;
  links?: { text: string; url: string }[];
}

export interface App {
  slug: string;
  from: string;
  prepare?: string;
  clip: Clip;
  page?: Partial<PageSettings>;
  credit?: string;
  // Gives it a banner at the top of the page, with these words.
  top?: { label: string; subtitle: string; about: string };
}

export const site: { title: string; about: string; note?: { title: string; text: string }; site: string; sections: { title: string; apps: App[] }[] } = games;
export const apps = site.sections.flatMap((s) => s.apps);

export const HERE = import.meta.dir;
export const DIST = join(HERE, "dist");
export const CLONES = join(HERE, ".apps");
export const MJ = process.env.MJ ? resolve(HERE, process.env.MJ) : join(CLONES, "monkeyjump");

export function pick(slugs: string[]): App[] {
  const unknown = slugs.filter((s) => !apps.some((a) => a.slug === s));
  if (unknown.length) throw new Error(`not in games.json: ${unknown.join(", ")}`);
  return slugs.length ? apps.filter((a) => slugs.includes(a.slug)) : apps;
}

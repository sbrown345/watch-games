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
  devtools?: string;
  cursor?: string;
}

export interface App {
  slug: string;
  from: string;
  // The watches its page can switch between, first the one it opens on.
  devices?: string[];
  prepare?: string;
  purpose?: string;
  slop: { score: number; why: string };
  clip: Clip;
  page?: Partial<PageSettings>;
  credit?: string;
  // Its own DevTools tabs go on the page though its repo is private. They come with the names of its fields, never its code.
  tabs?: boolean;
  // More links for its page.
  links?: { text: string; url: string }[];
  // A page of this site that explains it.
  guide?: string;
  // A page of this site with a film of it played.
  watch?: string;
  // Gives it a banner at the top of the page, with these words.
  top?: { label: string; subtitle: string; about: string };
}

export interface Section {
  title: string;
  kind: string;
  about?: string;
  groups: { title?: string; apps: App[] }[];
}

export const site: { title: string; about: string; meter: string; note?: { title: string; text: string }; site: string; sections: Section[] } = games;
export const appsIn = (section: Section) => section.groups.flatMap((g) => g.apps);
export const apps = site.sections.flatMap(appsIn);

export const DEVICE = "fenix9pro51mm";
export const devicesOf = (app: App) => app.devices ?? [DEVICE];

export const isDemo = (kind: string) => /tech demo$/i.test(kind);

export function faults(): string[] {
  return site.sections.flatMap((section) => appsIn(section).flatMap(({ slug, purpose, slop }) => [
    ...(isDemo(section.kind) && !purpose ? [`${slug} is a tech demo and needs a purpose`] : []),
    ...(typeof slop?.score === "number" && slop.score >= 0 && slop.score <= 10 ? [] : [`${slug} needs a slop score from 0 to 10`]),
    ...(slop?.why ? [] : [`${slug} needs a line on why it has its slop score`]),
  ]));
}

export const HERE = import.meta.dir;
export const DIST = join(HERE, "dist");
export const CLONES = join(HERE, ".apps");
export const MJ = process.env.MJ ? resolve(HERE, process.env.MJ) : join(CLONES, "monkeyjump");

export function pick(slugs: string[]): App[] {
  const unknown = slugs.filter((s) => !apps.some((a) => a.slug === s));
  if (unknown.length) throw new Error(`not in games.json: ${unknown.join(", ")}`);
  return slugs.length ? apps.filter((a) => slugs.includes(a.slug)) : apps;
}

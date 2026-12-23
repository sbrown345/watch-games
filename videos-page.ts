import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { DIST, site } from "./games.ts";

export const VIDEOS = [
  { file: "what", title: "What monkeyjump does", about: "The simulator these games run in: a frame taken apart, the 3D model behind it, and an agent building a game." },
  { file: "fast", title: "Making watch graphics fast", about: "How much time a frame has, what it costs to draw, and one fix that goes from 14 to 46 frames a second." },
];
export const FOLDER = "videos";
export const haveVideos = () => VIDEOS.every((v) => existsSync(join(DIST, FOLDER, `${v.file}.mp4`)));

const words = (file: string) => readFileSync(join(DIST, FOLDER, `${file}.vtt`), "utf8").split("\n").filter((line) => line && !/-->|^WEBVTT/.test(line)).join(" ");

/** Both films, each with its subtitles and its words to read. */
export function videosPage(): string {
  const url = `${site.site}${FOLDER}/`, [first] = VIDEOS;
  return `<!DOCTYPE html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>How the watch games work</title>
<meta name="description" content="Two short films about monkeyjump, the simulator these watch games run in.">
<meta property="og:title" content="${first!.title}">
<meta property="og:description" content="${first!.about}">
<meta property="og:type" content="video.other">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${url}${first!.file}.webp">
<meta property="og:video" content="${url}${first!.file}.mp4">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0c0e12">
<style>
:root { color-scheme: dark; }
body { margin: 0; background: #0c0e12; color: #eef0f4; font: 17px/1.55 system-ui, sans-serif; }
main { width: min(1080px, 100% - 40px); margin: 40px auto 80px; }
a { color: #5eead4; }
section { margin-top: 56px; }
h1 { font-size: 30px; line-height: 1.2; margin: 0 0 6px; letter-spacing: -.02em; }
p { margin: 0 0 18px; color: #9aa3b2; max-width: 70ch; }
video { display: block; width: 100%; aspect-ratio: 16 / 9; border-radius: 14px; background: #000; }
summary { margin-top: 14px; color: #9aa3b2; cursor: pointer; }
details p { margin-top: 10px; }
</style>
<main>
<a href="../">All the watch games</a>
${VIDEOS.map((v) => `<section id="${v.file}">
<h1>${v.title}</h1>
<p>${v.about}</p>
<video controls playsinline preload="metadata" poster="${v.file}.webp" src="${v.file}.mp4"><track kind="subtitles" srclang="en" label="English" src="${v.file}.vtt"></video>
<details><summary>Read the words</summary><p>${words(v.file)}</p></details>
</section>`).join("\n")}
<section><p>The voice is made by a computer. The films are <a href="https://github.com/sbrown345/watch-games/tree/main/video">made from code</a>, and so are the pictures in them. Get <a href="https://github.com/sbrown345/monkeyjump">monkeyjump</a>.</p></section>
</main>
</html>
`;
}

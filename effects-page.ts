import { cpSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { DIST, HERE, site } from "./games.ts";
import { FONT, NIGHT, SLIME, slime, tabIcon } from "./theme.ts";

export const EFFECTS = "effects";
export const EFFECTS_TITLE = "How the effects in Whiteout work";
export const EFFECTS_ABOUT = "Water, fire, frost, snow and northern lights, each from one still picture. See the stored picture, slide its colours yourself, and watch it in the game.";

interface Walked { id: string; title: string; holds: string; how: string; use: string; map?: boolean }
const places: { title: string; about: string; effects: Walked[] }[] = [
  { title: "On the floor and ceiling", about: "The game draws a floor by turning and stretching one flat plan of it, strip by strip. An effect is painted on to that plan first, so it lies flat and turns with the room.", effects: [
    { id: "flood", title: "Rising water", holds: "when the water arrives there, and how deep it looks", how: "The list starts see-through. As it slides, each number turns to water when its time comes. Once the floor is covered, the last part of the list goes round and round as ripples.", use: "A timer you can see. Acid, oil or blood with another list." },
    { id: "river", title: "Burning fuel", holds: "where in a swirl it is, and how thick the flame is there", how: "The list is a loop from black through red to white. The game also adds a real light beside the player, so the walls glow.", use: "Lava, molten metal, a moat you mustn't fall in." },
    { id: "fuse", title: "A fuse that runs ahead", holds: "how far along the line it is", how: "All of the list is ash, but for a few bright colours. Those run along the line, and a light goes with them.", use: "A race against a spark, or a way to lead the player through the dark." },
    { id: "beam", title: "Searchlight", holds: "the compass direction from the tower", how: "A few bright colours go round, so the light sweeps the snow and leaves the hut's shadow dark. The beam in the air is drawn on top, from the lamp to the ground. The game knows which way it points, and guards wake if it finds you. Hide behind the hut.", use: "Sneaking past a tower, a lighthouse, a sentry's torch." },
    { id: "prints", title: "Footprints that lead the way", holds: "which step of the walk it belongs to", how: "The colours are hot at one step and cool down behind it, so the trail seems to be walked again and again.", use: "Following someone, or showing which way to go without an arrow." },
    { id: "cable", title: "Live cable", holds: "how far along the cable it is, and how round it looks there", how: "Short pulses slide along the list.", use: "Finding which cable feeds a door. Pipes and conveyor belts work the same way." },
    { id: "chevrons", title: "Arrows on the floor", holds: "which arrow it belongs to", how: "One arrow after another lights up.", use: "Runways, exits, boost strips." },
    { id: "frost", title: "Frost over a floor", holds: "when it freezes, with crystals that run ahead", how: "It is the rising water with an icy list. It starts when you walk in.", use: "A room you shouldn't stay in." },
    { id: "reactor", title: "Reactor", holds: "where it is in a spiral, and how near the middle", how: "A loop of blues slides through three arms, so the still spiral turns.", use: "Portals, whirlpools, a boss's weak spot." },
    { id: "ripples", title: "Light off the water", holds: "where in a net of ripples it is", how: "The bright threads move because the list goes round. It is drawn on the ceiling, over the flooded room.", use: "Any room with water in it. It makes the water look real for very little." },
  ] },
  { title: "On the walls", about: "The game keeps 21 pictures of each piece of wall, from square on to nearly side on. The numbers were worked out for every one, so the effect leans with the wall. Here are seven of them.", effects: [
    { id: "tank", title: "Tanks", holds: "its height in the tank, or a colour that never changes", how: "Some of the list stays put and paints the steel. The rest moves and paints the liquid.", use: "Coolant, aquariums, growing things." },
    { id: "screens", title: "Radar and traces", holds: "its angle on the radar, or how far along the trace it is", how: "A bright line goes round and leaves a tail, because the colours behind it are darker.", use: "Control rooms. Every screen of the kind costs one list." },
    { id: "vein", title: "Glowing ice", holds: "how high up the vein it is, and how near the middle", how: "Light climbs the veins. They keep their glow in the dark, where only your lantern lights the rest.", use: "Finding your way in a cave. Runes, circuits, something alive in the wall." },
  ] },
  { title: "In the sky and over the screen", about: "The sky turns with you, but has no depth. Snow and ice lie over the finished picture.", effects: [
    { id: "aurora", title: "Northern lights", holds: "how far along the curtain it is, or a colour of the mountains", how: "Green and violet slide along the curtain. The mountains below use the part of the list that stays.", use: "Skies, sunsets, storms on the horizon." },
    { id: "snow", title: "Blizzard", holds: "where on its flake's path it is", how: "No flake is drawn. Each path is there already, and a bright spot slides down all of them at once. The same picture with an orange list is the embers of the meltdown.", use: "Rain, sparks, ash, dust, bubbles." },
    { id: "visor", title: "Ice on your visor", holds: "how long it takes to freeze", how: "The list slides one way while you are in the cold, and back when you leave.", use: "Cold, heat, lack of air, poison. You see how long you have left without a number." },
  ] },
  { title: "Everything at once", about: "Changing all the lists changes the place.", effects: [
    { id: "meltdown", title: "Meltdown", holds: "the same as before", how: "Every blue list is swapped for a red one: the reactor, the runes, the windows and the arrows. No new pictures are loaded.", use: "Alarm, night, the past, the level after something went wrong." },
    { id: "thermal", title: "Thermal sight", holds: "nothing new", map: false, how: "The lights go out and the room is tinted deep blue. The machines are drawn from a second set of pictures, white where they are hot. This one isn't a sliding list.", use: "Hunting, or being hunted, in the dark." },
    { id: "mirror", title: "Water that mirrors the room", holds: "nothing new", map: false, how: "The walls are drawn a second time, upside down, through a hole in the floor. It comes from the engine and isn't a sliding list either.", use: "Lakes, wet streets, polished floors." },
  ] },
];

const still: [id: string, title: string, holds: string, about: string][] = [
  ["torch", "Torch", "which way it faces", "A beam that catches every brick and rivet as it passes."],
  ["searchlight", "Searchlight from a tower", "when the beam crosses it, and how brightly", "The beam lies over huts and snow as it would for real."],
  ["heat", "Still warm", "how warm it is, and the order of the footprints", "One picture gives thermal, white hot and night vision."],
  ["blizzard", "Lost in the blizzard", "how far away it is", "The mountain goes first, then the tower. Lit windows get through."],
  ["flare", "Flare", "how its light changes as the flare falls", "Shadows stretch, swing round and close in."],
  ["swing", "Swinging lamp", "how its light changes over one swing", "Every shadow in the hall moves with the lamp."],
  ["day", "Wait for dark", "how much sun and how much sky it sees", "Noon, sunset, night and dawn from one picture."],
  ["aurora", "Northern lights", "how far along the curtain it is", "The snow below lights up with the sky."],
  ["sonar", "Sonar", "how far away it is", "It's pitch dark. A sound goes out and draws the room."],
  ["patrol", "Behind things", "how deep in the room it is", "A guard walks behind the crates of a flat picture."],
  ["power", "Power back on", "how far along the wire it is, and which lamp lights it", "The current runs down the cable, and the lamps come on as it gets there."],
  ["cut", "Cutting in", "where along the cut it is", "Someone burns through the door while you wait."],
  ["shield", "Force field", "how far it is from the hit", "You see the shield only where something strikes it."],
  ["fire", "Fire", "how it flickers over 48 moments", "A whole recorded fire, with its light on the walls."],
  ["creep", "The cold gets in", "when the frost reaches it", "Frost crawls from a cracked pipe over all you see."],
  ["flood", "Burst pipe", "when the water arrives", "It finds its way round the crates to your feet."],
  ["film", "Spilled fuel", "how thick the film is", "Rainbows slide over a puddle that mirrors the crates."],
  ["coolant", "Living pipes", "how far along the pipe it is", "The colour and speed show how the reactor is doing."],
  ["caustics", "Underwater", "its place in two sets of ripples", "Two pictures are multiplied, so the light never repeats."],
  ["weather", "1,500 flakes", "where on its flake's path it is", "None of them is drawn one by one."],
];

const video = (file: string, label: string) => `<video muted loop playsinline preload="none" data-src="${file}.mp4" aria-label="${label}"></video>`;

const walked = (e: Walked) => `<article id="${e.id}"${e.map === false ? "" : ` data-effect="${e.id}"`}>
<div class="game">${video(`walk/${e.id}`, `${e.title}, in the game`)}</div>
<div class="words"><h3>${e.title}</h3>
<p>${e.map === false ? "" : `<b>Each pixel stores</b> ${e.holds}. `}${e.how}</p>
<p class="use"><b>Good for:</b> ${e.use}</p></div>
${e.map === false ? "" : `<div class="works">
<figure><canvas class="numbers"></canvas><figcaption>The stored picture<span class="pick"></span></figcaption></figure>
<figure><canvas class="coloured"></canvas><figcaption>With its colours now</figcaption></figure>
<div class="slide"><div class="list"><canvas></canvas><i></i></div>
<label>Slide the list <input type="range" min="0" value="0"></label></div>
</div>`}
</article>`;

export function effectsPage(): string {
  const url = `${site.site}${EFFECTS}/`;
  return `<!DOCTYPE html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${EFFECTS_TITLE}</title>
<meta name="description" content="${EFFECTS_ABOUT}">
<meta property="og:title" content="${EFFECTS_TITLE}">
<meta property="og:description" content="${EFFECTS_ABOUT}">
<meta property="og:type" content="website">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${url}cover.webp">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="${NIGHT}">
<link rel="icon" href="${tabIcon}">
<link rel="preload" href="../${FONT}" as="font" type="font/woff2" crossorigin>
<style>
@font-face { font-family: Fredoka; src: url(../${FONT}) format("woff2"); font-weight: 300 700; font-display: swap; }
:root { color-scheme: dark; --slime: ${SLIME}; --soft: #c5cfdf; --quiet: #97a5bd; --raised: #18223a; --line: #2b3854; --round: Fredoka, ui-rounded, system-ui, sans-serif; }
* { box-sizing: border-box; }
html { scroll-behavior: smooth; scroll-padding-top: 24px; }
body { margin: 0; background: ${NIGHT}; color: #eef2f8; font: 17px/1.55 system-ui, sans-serif; }
main { width: min(1080px, 100% - 40px); margin: 36px auto 80px; }
a { color: var(--slime); }
.back { display: inline-flex; gap: 10px; align-items: center; font-family: var(--round); font-weight: 500; text-decoration: none; }
.back svg { width: 30px; }
h1, h2, h3 { font-family: var(--round); line-height: 1.15; text-wrap: balance; }
h1 { font-size: clamp(34px, 6vw, 56px); font-weight: 600; color: var(--slime); margin: 40px 0 14px; }
h2 { font-size: 34px; font-weight: 600; margin: 88px 0 8px; }
h3 { font-size: 25px; font-weight: 500; margin: 0 0 8px; }
p { margin: 0 0 12px; color: var(--soft); max-width: 68ch; }
b { color: #eef2f8; font-weight: 600; }
.play { display: inline-block; margin: 10px 0 0; background: var(--slime); color: ${NIGHT}; font: 600 19px/1.5 var(--round); padding: 9px 28px; border-radius: 99px; text-decoration: none; }
ol { padding-left: 1.2em; color: var(--soft); max-width: 68ch; }
article { display: grid; grid-template-columns: 300px 1fr; gap: 20px 32px; padding: 32px 0; border-top: 1px solid var(--line); }
h2 + p + article { margin-top: 20px; }
video { display: block; width: 100%; aspect-ratio: 1; border-radius: 50%; background: #000; }
.game { grid-row: span 2; }
.use { color: var(--quiet); margin: 0; }
.works { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; align-content: start; }
figure { margin: 0; min-width: 0; }
figure canvas { display: block; width: 100%; height: 190px; object-fit: contain; image-rendering: pixelated; background: #0a101f; border-radius: 12px; }
figcaption { display: flex; justify-content: space-between; gap: 8px; margin-top: 5px; font-size: 14px; color: var(--quiet); }
.pick { font-variant-numeric: tabular-nums; color: var(--slime); }
.slide { grid-column: 1 / -1; }
.list { position: relative; }
.list canvas { display: block; width: 100%; height: 22px; image-rendering: pixelated; border-radius: 5px; background: #0a101f; }
.list i { position: absolute; top: -3px; bottom: -3px; border: 2px solid #fff; border-radius: 6px; }
label { display: flex; align-items: center; gap: 12px; margin-top: 10px; font-size: 14px; color: var(--quiet); }
input { flex: 1; accent-color: var(--slime); }
.stills { list-style: none; margin: 28px 0 0; padding: 0; max-width: none; display: grid; grid-template-columns: repeat(auto-fill, minmax(210px, 1fr)); gap: 32px 24px; }
.stills h3 { font-size: 19px; margin: 12px 0 2px; color: #eef2f8; }
.stills p { font-size: 14.5px; line-height: 1.45; margin: 0 0 4px; }
.stills .holds { color: var(--quiet); }
.wide { overflow-x: auto; }
table { border-collapse: collapse; margin: 18px 0; }
th, td { text-align: left; padding: 8px 22px 8px 0; border-bottom: 1px solid var(--line); font-variant-numeric: tabular-nums; }
td { white-space: nowrap; }
th { color: var(--quiet); font-weight: 500; font-size: 14.5px; }
ul.plain { color: var(--soft); max-width: 68ch; padding-left: 1.2em; }
li { margin-bottom: 6px; }
:focus-visible { outline: 2px solid var(--slime); outline-offset: 3px; }
@media (max-width: 760px) { article { grid-template-columns: 1fr; } .game { grid-row: auto; width: min(100%, 300px); margin-inline: auto; } figure canvas { height: 140px; } .stills { grid-template-columns: 1fr 1fr; gap: 24px 16px; } h2 { font-size: 29px; } }
</style>
<main>
<a class="back" href="../"><svg viewBox="-14 -11.5 28 21.5" aria-hidden="true">${slime}</svg>All the watch games</a>
<h1>${EFFECTS_TITLE}</h1>
<p>Whiteout is a small shooter for a fēnix 9 Pro watch, set in a snowed-in base. Its water runs, its fire burns and its sky glows, and none of that is a film.</p>
<a class="play" href="../whiteout/">Play Whiteout</a>
<h2>The trick</h2>
<ol>
<li>A picture on the watch can store a <b>number</b> from 0 to 255 in each pixel, and keep a separate <b>list</b> that says which colour each number is.</li>
<li>So we don't store what colour a pixel is. We store something about it: when the water gets there, or how far along the cable it is.</li>
<li>Then we slide the list. Every pixel with the same number changes at once, and the still picture moves.</li>
</ol>
<p>Try it on each effect below. The white frame shows which part of the list is in use. Point at a stored picture to read its numbers. These are the game's own pictures and lists.</p>
${places.map((p) => `<h2>${p.title}</h2>\n<p>${p.about}</p>\n${p.effects.map(walked).join("\n")}`).join("\n")}
<h2>What it costs</h2>
<p>One step of an effect is one new list and one drawing. Only one patch of floor or ceiling is redrawn in each frame, and the rest wait their turn. These times come from the engine's own bot walking each level for 12 seconds.</p>
<div class="wide"><table><tr><th>Level</th><th>Effects held still</th><th>Effects running</th><th>Frames a second</th></tr>
<tr><td>Whiteout</td><td>67.8 ms</td><td>82.6 ms</td><td>12.3</td></tr>
<tr><td>Ice Mine</td><td>52.9 ms</td><td>65.4 ms</td><td>15.0</td></tr>
<tr><td>The Core</td><td>58.3 ms</td><td>75.7 ms</td><td>13.3</td></tr></table></div>
<p>They are the middle frame of each run, as <a href="https://github.com/sbrown345/monkeyjump">monkeyjump</a> predicts it for firmware 8.26. Whiteout hasn't run on a real watch yet.</p>
<h2>Twenty more, for views that stay still</h2>
<p>When the camera doesn't move, each pixel can store more: its distance, the way it faces, how the light on it changes. These suit scopes, security cameras and cutscenes. In a room you walk through they would need new numbers for every step. They run at 46 frames a second in monkeyjump.</p>
<ul class="stills">
${still.map(([id, title, holds, about]) => `<li>${video(`still/${id}`, title)}<h3>${title}</h3><p>${about}</p><p class="holds"><b>Stores</b> ${holds}.</p></li>`).join("\n")}
</ul>
<h2>What to watch out for</h2>
<ul class="plain">
<li><b>It's paint.</b> The water has no depth and the fire doesn't stand up. The rooms, stairs and doors are what is really in 3D.</li>
<li><b>Memory runs out first.</b> A list of 700 colours takes about 3.5 KB, and the game has 764 KB for everything. Whiteout loads a floor's numbers and colours only when you come near.</li>
<li><b>It can't be stretched directly.</b> The watch's call that turns and stretches pictures refuses one with its own list, so each is first painted on to an ordinary picture.</li>
</ul>
<h2>Not in the game yet</h2>
<p>Ideas for a snowy mission that haven't been built as places to walk through: climbing the watchtower, a sniper scope, night vision, huts to search, sonar in the mine, a door being cut open, and mountains you can walk towards.</p>
</main>
<script type="module">
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, CODES = 256;
const lists = await (await fetch("walk/lists.json")).json();

async function numbersOf(name) {
  const picture = new Image();
  picture.src = "walk/" + name + ".png";
  await picture.decode();
  const { width, height } = picture, pen = Object.assign(document.createElement("canvas"), { width, height }).getContext("2d");
  pen.drawImage(picture, 0, 0);
  const { data } = pen.getImageData(0, 0, width, height), numbers = new Uint8Array(width * height);
  for (let i = 0; i < numbers.length; i++) numbers[i] = (data[i * 4] >> 5) << 5 | (data[i * 4 + 1] >> 5) << 2 | data[i * 4 + 2] >> 6;
  return { width, height, numbers };
}

function paint(canvas, { width, height, numbers }, colourOf) {
  if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
  const pen = canvas.getContext("2d"), image = pen.createImageData(width, height), colours = Uint32Array.from({ length: CODES }, (_, n) => {
    const c = colourOf(n);
    return c < 0 ? 0 : 0xff000000 | (c & 255) << 16 | c & 0xff00 | c >> 16;
  });
  const out = new Uint32Array(image.data.buffer);
  for (let i = 0; i < numbers.length; i++) out[i] = colours[numbers[i]];
  pen.putImageData(image, 0, 0);
}

async function start(article) {
  const { map, head, list, from, ms } = lists[article.dataset.effect], stored = await numbersOf(map);
  const [numbers, coloured, strip] = article.querySelectorAll("canvas"), frame = article.querySelector(".list i"), slider = article.querySelector("input"), pick = article.querySelector(".pick");
  paint(numbers, stored, (n) => n === 0 ? -1 : (40 + n * 215 / 255 | 0) * 0x010101);
  paint(strip, { width: list.length, height: 1, numbers: Uint8Array.from({ length: list.length }, (_, i) => i & 255) }, () => -1);
  const pen = strip.getContext("2d");
  list.forEach((c, i) => { if (c >= 0) { pen.fillStyle = "#" + c.toString(16).padStart(6, "0"); pen.fillRect(i, 0, 1, 1); } });
  frame.style.width = (CODES - head.length) / list.length * 100 + "%";
  slider.max = from.length - 1;
  const at = (n, step) => n < head.length ? head[n] : list[from[step] + n - head.length];
  const show = (step) => {
    paint(coloured, stored, (n) => at(n, step));
    frame.style.left = from[step] / list.length * 100 + "%";
  };
  numbers.addEventListener("pointermove", (e) => {
    const box = numbers.getBoundingClientRect(), scale = Math.min(box.width / stored.width, box.height / stored.height);
    const x = Math.floor((e.clientX - box.left - (box.width - stored.width * scale) / 2) / scale), y = Math.floor((e.clientY - box.top - (box.height - stored.height * scale) / 2) / scale);
    pick.textContent = x >= 0 && y >= 0 && x < stored.width && y < stored.height ? stored.numbers[y * stored.width + x] || "nothing" : "";
  });
  numbers.addEventListener("pointerleave", () => { pick.textContent = ""; });
  let held = calm, seen = false, step = 0, last = 0;
  slider.addEventListener("input", () => { held = true; step = +slider.value; show(step); });
  slider.addEventListener("change", () => { if (!calm) setTimeout(() => { held = false; }, 2500); });
  const tick = (now) => {
    if (!seen) return;
    if (!held && now - last >= ms) {
      last = now;
      step = (step + 1) % from.length;
      slider.value = step;
      show(step);
    }
    requestAnimationFrame(tick);
  };
  show(calm ? from.length >> 1 : 0);
  new IntersectionObserver(([entry]) => { const was = seen; seen = entry.isIntersecting; if (seen && !was) requestAnimationFrame(tick); }).observe(article);
}

const near = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) if (isIntersecting) { near.unobserve(target); start(target); }
}, { rootMargin: "400px" });
for (const article of document.querySelectorAll("[data-effect]")) near.observe(article);

const playing = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) {
    if (!isIntersecting) { target.pause(); continue; }
    target.src ||= target.dataset.src;
    if (calm) target.controls = true; else target.play().catch(() => {});
  }
}, { threshold: .2 });
for (const video of document.querySelectorAll("video")) playing.observe(video);
</script>
</html>
`;
}

export function writeEffects() {
  rmSync(join(DIST, EFFECTS), { recursive: true, force: true });
  cpSync(join(HERE, EFFECTS), join(DIST, EFFECTS), { recursive: true });
  writeFileSync(join(DIST, EFFECTS, "index.html"), effectsPage());
}

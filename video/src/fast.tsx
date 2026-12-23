// Film 2: making watch graphics fast.
import type { ReactNode } from "react";
import { AbsoluteFill } from "remotion";
import chest from "./generated/chest.json";
import draws from "./generated/draws.json";
import facts from "./generated/facts.json";
import layers from "./generated/layers.json";
import { type SceneOf, useScene } from "./film.tsx";
import { At, Backdrop, Bar, C, Card, Clip, MONO, Mark, Picture, SANS, Still, Terminal, Text, Turns, Watch, during, mix, rise } from "./look.tsx";
import { GAMES, LIGHTS } from "./what.tsx";

const CHEST_FROM = 0.3;

function Finger({ t }: { t: number }) {
  const ms = t * 1000, touch = chest.touches.find((d) => ms > d.atMs - 200 && ms < d.atMs + d.ms + 250);
  if (!touch) return null;
  const k = Math.min(1, Math.max(0, (ms - touch.atMs) / touch.ms)), [x0, y0, x1, y1] = touch.path as [number, number, number, number], on = during(ms, touch.atMs - 200, touch.atMs + touch.ms + 250, 180);
  return <div style={{ position: "absolute", left: `${(mix(x0, x1, k) / 466) * 100}%`, top: `${(mix(y0, y1, k) / 466) * 100}%`, width: 78, height: 78, margin: -39, borderRadius: 99, background: "#ffffff38", border: "3px solid #ffffffc0", opacity: on, transform: `scale(${mix(1.4, 1, on)})` }} />;
}

/** The view the watch picks for this turn and tilt: the nearest of 36 by 6. */
function view(t: number) {
  const [yaw, pitch] = chest.poses[Math.min(chest.poses.length - 1, Math.max(0, Math.round(t * 30)))] as [number, number];
  const row = Math.min(5, Math.max(0, Math.round((pitch - 0.1047) / 0.2094))), column = ((Math.round((yaw / (Math.PI * 2)) * 36) % 36) + 36) % 36;
  return { row, column };
}

function Chest() {
  const { t, line, beat } = useScene(), clip = t + CHEST_FROM, real = line("real").at - 0.15, grid = beat("real", 2) - 0.1;
  const half = rise(t, real, 0.9), all = rise(t, grid, 0.9), now = view(clip), cell = 26, wide = 36;
  return (
    <>
      <Backdrop tint="#4a3216" />
      <Watch x={mix(960, 490, half)} y={mix(540, 540, half)} size={mix(780, 620, half)}><Clip src="chest.mp4" crisp cuts={[{ at: 0, from: CHEST_FROM }]} /><Finger t={clip} /></Watch>
      <At x={mix(1500, 1080, half)} y={mix(170, 40, all)} w={mix(740, 470, all)} h={mix(740, 470, all)} style={{ opacity: half, marginLeft: 83 * all }}><Clip src="chest3d.mp4" cuts={[{ at: 0, from: CHEST_FROM }]} style={{ mixBlendMode: "lighten" }} /></At>
      <Text x={490} y={905} size={32} weight={400} colour={C.dim} align="center" show={half}>On the watch</Text>
      <Text x={mix(1450, 1398, all)} y={mix(905, 505, all)} size={32} weight={400} colour={C.dim} align="center" show={half}>In Blender</Text>
      <At x={930} y={575} w={cell * wide} h={cell * 6} style={{ opacity: all, transform: `scale(${mix(0.8, 1, all)})` }}>
        <Picture src="views.webp" style={{ width: cell * wide }} />
        <div style={{ position: "absolute", left: now.column * cell - 2, top: now.row * cell - 2, width: cell, height: cell, border: `3px solid ${C.slime}`, borderRadius: 6 }} />
      </At>
      <Text x={1398} y={775} size={76} weight={800} align="center" show={all}>216 pictures</Text>
      <Text x={1398} y={872} size={32} weight={400} colour={C.dim} align="center" show={rise(t, grid + 0.6)}>36 directions × 6 heights, made on a computer</Text>
      <Text x={1398} y={920} size={32} weight={400} colour={C.slime} align="center" show={rise(t, beat("once", 2) - 0.1)}>The watch shows the nearest one</Text>
    </>
  );
}

const PX = 48.5, LEFT = 152, ROW = 610;
const Tick = ({ ms, show, label, colour = C.dim }: { ms: number; show: number; label: string; colour?: string }) => (
  <div style={{ opacity: show }}><div style={{ position: "absolute", left: LEFT + ms * PX - 1.5, top: ROW - 34, width: 3, height: 250, background: colour }} /><Text x={LEFT + ms * PX} y={ROW - 88} size={36} align="center" colour={colour}>{label}</Text></div>
);
function Budget() {
  const { t, line, beat } = useScene(), thirty = beat("thirty", 1), floor = line("floor").at, left = line("left").at, yours = beat("left", 1);
  const seven = 7.4, sweep = Math.min(33.3, Math.max(0, (t - thirty - 0.3) * 24)), wait = rise(t, beat("floor", 1), 0.6), up = rise(t, thirty - 0.6, 0.9), inside = { y: ROW + 1, h: 178 };
  return (
    <>
      <Backdrop tint="#2f5a1c" />
      <Watch x={960} y={mix(540, 262, up)} size={mix(760, 390, up)}><Clip src="pier.mp4" crisp volume={0.08} cuts={[{ at: 0, from: 23 }]} /></Watch>
      <Card x={LEFT} y={ROW} w={33.3 * PX} h={180} show={up} style={{ borderRadius: 12 }} />
      <Bar x={LEFT} {...inside} w={sweep * PX} colour="#24344d" />
      <Tick ms={33.3} show={rise(t, thirty + 1)} label="33.3 ms" />
      <Tick ms={21.7} show={rise(t, floor + 1.4)} label="21.7 ms" colour={C.text} />
      <Text x={LEFT + 16.6 * PX} y={ROW + 62} size={42} align="center" show={rise(t, thirty + 0.5) * (1 - rise(t, floor + 1, 0.4))}>One frame at 30 fps</Text>
      <Text x={LEFT + 21.7 * PX} y={ROW + 228} size={32} weight={400} align="center" colour={C.text} show={rise(t, floor + 1.7)}>46 fps, the fastest it goes</Text>
      <AbsoluteFill style={{ opacity: wait * (1 - rise(t, left, 0.4)) }}>
        <Bar x={LEFT} {...inside} w={11 * PX} colour={C.app} /><Text x={LEFT + 5.5 * PX} y={ROW + 64} size={38} align="center" colour={C.back}>Your work</Text>
        <At x={LEFT + 11 * PX} y={inside.y} w={10.7 * PX} h={inside.h} style={{ background: `repeating-linear-gradient(-45deg, #2a3a52 0 14px, #1a2638 14px 28px)` }} /><Text x={LEFT + 16.4 * PX} y={ROW + 64} size={38} align="center">Waiting</Text>
      </AbsoluteFill>
      <Bar x={LEFT} {...inside} w={seven * PX} colour={C.screen} show={rise(t, left + 0.3, 0.9)} />
      <Text x={LEFT + (seven / 2) * PX} y={ROW + 48} size={34} align="center" colour={C.back} show={rise(t, left + 1)}>{"Clear and show\n7 ms"}</Text>
      <Bar x={LEFT + seven * PX + 3} {...inside} w={14.3 * PX - 4} colour={C.slime} show={rise(t, yours, 1)} />
      <Text x={LEFT + 14.5 * PX} y={ROW + 32} size={46} weight={800} align="center" colour={C.back} show={rise(t, beat("left", 2) - 0.2)}>{"Everything else\n14 ms"}</Text>
      <Text x={LEFT + 27.5 * PX} y={ROW + 68} size={32} weight={400} align="center" colour={C.dim} show={rise(t, beat("left", 2) + 0.7)}>12 more at 30 fps</Text>
      <Text x={LEFT} y={950} size={26} weight={400} colour={C.dim} show={rise(t, thirty)}>Measured on a fēnix 9 Pro, firmware 8.26</Text>
    </>
  );
}

const JOBS = [
  { name: "Sky and far buildings", of: ["Stage.drawFar"] }, { name: "Level", of: ["Stage.draw"] }, { name: "Dots that wake the screen chip", of: ["Stage.submit"] },
  { name: "Soldiers", of: ["Foes."] }, { name: "Hero and shots", of: ["Hero.", "Shots.", "Items."] }, { name: "Fire and smoke", of: ["Fx."] }, { name: "Score and words", of: ["Words.", "Hud."] },
];
const ORDER = draws.layers.flatMap((l) => {
  const drawn = l.images[0], name = l.name.replace(/^\d+\./, "");
  return drawn ? [{ folder: l.folder, app: drawn.cpuMs, screen: drawn.gpuMs, job: JOBS.findIndex((j) => j.of.some((s) => (s.endsWith(".") ? name.startsWith(s) : name === s))) }] : [];
});

function Frame() {
  const { t, line, beat } = useScene(), from = line("busy").at + 1.4, to = line("sum").at - 0.7, sum = line("sum").at, soldiers = beat("sum", 1);
  const shown = Math.floor(Math.min(1, Math.max(0, (t - from) / (to - from))) * ORDER.length), drawn = ORDER.slice(0, shown), px = 128;
  const jobs = JOBS.map((job, i) => ({ ...job, i, calls: drawn.filter((d) => d.job === i).length, app: drawn.filter((d) => d.job === i).reduce((s, d) => s + d.app, 0), screen: drawn.filter((d) => d.job === i).reduce((s, d) => s + d.screen, 0) }));
  return (
    <>
      <Backdrop />
      <Watch x={490} y={510} size={720}>{ORDER.map((d, i) => <Picture key={d.folder} crisp src={`draws/${d.folder}/00000.png`} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", visibility: t < from || i < shown ? "visible" : "hidden" }} />)}</Watch>
      <Text x={490} y={935} size={36} align="center" mono colour={C.slime} show={rise(t, from - 0.2)}>{`${shown} of ${ORDER.length} drawing calls`}</Text>
      {jobs.map((job) => {
        const dim = t < soldiers - 0.2 ? (t > sum && job.i > 1 && job.i !== 5 ? rise(t, sum, 0.3) : 0) : job.i === 0 || job.i === 3 ? 0 : 1;
        return (
          <div key={job.name} style={{ opacity: mix(1, 0.25, dim) * rise(t, 0.5 + job.i * 0.06) }}>
            <Text x={1000} y={118 + job.i * 113} size={29}>{job.name}<span style={{ color: C.dim, fontWeight: 400 }}>{job.calls ? `  ${job.calls} call${job.calls > 1 ? "s" : ""}` : ""}</span></Text>
            <Bar x={1000} y={162 + job.i * 113} w={job.app * px} colour={C.app} /><Bar x={1000 + job.app * px} y={162 + job.i * 113} w={job.screen * px} colour={C.screen} />
            {job.calls > 0 && <Text x={1016 + (job.app + job.screen) * px} y={158 + job.i * 113} size={29} colour={C.text}>{`${(job.app + job.screen).toFixed(1)} ms`}</Text>}
          </div>
        );
      })}
      <div style={{ position: "absolute", left: 1000, top: 935, display: "flex", gap: 36, fontFamily: SANS, fontSize: 26, color: C.dim, alignItems: "center", opacity: rise(t, 1) }}>
        {[[C.app, "Your code"], [C.screen, "The screen chip (GPU)"]].map(([c, n]) => <span key={n} style={{ display: "flex", gap: 12, alignItems: "center" }}><i style={{ width: 24, height: 24, borderRadius: 6, background: c }} />{n}</span>)}
      </div>
    </>
  );
}

function Rows({ w, h, scale, k, x, y }: { w: number; h: number; scale: number; k: number; x: number; y: number }) {
  return <>{Array.from({ length: Math.floor(h * k) }, (_, i) => { const half = (w / 2) * Math.sqrt(Math.max(0, 1 - ((i + 0.5 - h / 2) / (h / 2)) ** 2)); return <div key={i} style={{ position: "absolute", left: x - half * scale, top: y - (h / 2) * scale + i * scale, width: half * 2 * scale, height: scale - (scale > 3 ? 0.6 : 0.4), background: C.slime }} />; })}</>;
}

function Costs() {
  const { t, line, beat } = useScene(), wide = line("wide").at - 0.1, text = line("text").at - 0.1, fill = beat("pixel", 1), twelve = beat("pixel", 2);
  const page = (from: number, to: number, children: ReactNode) => (t > from - 0.1 && t < to + 0.4 ? <AbsoluteFill style={{ opacity: Math.min(from ? rise(t, from, 0.4) : 1, 1 - rise(t, to, 0.35)) }}>{children}</AbsoluteFill> : null);
  const cost = (x: number, y: number, ms: number, label: string, on: number, colour: string = C.app, px = 420) => <><Bar x={x} y={y} w={ms * px} h={46} colour={colour} show={on} /><Text x={x + ms * px + 18} y={y - 3} size={40} show={on}>{label}</Text></>;
  return (
    <>
      <Backdrop tint="#2b2360" />
      {page(0, wide, <>
        <Watch x={440} y={400} size={440}><div style={{ position: "absolute", inset: 0, background: "#0a0f18" }} /><div style={{ position: "absolute", left: "49%", top: "49%", width: 7, height: 7, background: C.slime, boxShadow: `0 0 ${30 * rise(t, 0.5)}px ${C.slime}` }} /></Watch>
        <Watch x={440 + 1040} y={400} size={440}><div style={{ position: "absolute", inset: 0, background: "#0a0f18" }} /><div style={{ position: "absolute", left: 0, right: 0, top: 0, height: `${100 * rise(t, fill + 0.2, 0.9)}%`, background: C.slime }} /></Watch>
        <Text x={440} y={680} size={36} weight={400} align="center" colour={C.dim}>One pixel</Text><Text x={1480} y={680} size={36} weight={400} align="center" colour={C.dim} show={rise(t, fill)}>The whole screen, 217,156 pixels</Text>
        {cost(290, 760, 0.105, "0.1 ms", rise(t, 1.3), C.app, 380)}{cost(1210, 760, 1.2, "1.2 ms", rise(t, twelve - 0.2, 0.8), C.app, 380)}
        <Text x={960} y={900} size={28} weight={400} align="center" colour={C.dim} show={rise(t, twelve + 1)}>Your code's time. The screen chip fills the pixels while your code carries on.</Text>
      </>)}
      {page(wide, text, <>
        <Rows w={200} h={8} scale={3.2} x={500} y={410} k={rise(t, wide + 0.5, 0.35)} /><Rows w={8} h={200} scale={3.2} x={1420} y={410} k={Math.min(1, Math.max(0, (t - beat("wide", 1)) / 1.5))} />
        <Text x={500} y={760} size={34} weight={400} align="center" colour={C.dim} show={rise(t, wide + 0.4)}>200 wide, 8 rows</Text><Text x={1420} y={760} size={34} weight={400} align="center" colour={C.dim} show={rise(t, beat("wide", 1))}>8 wide, 200 rows</Text>
        {cost(300, 830, 0.225, "0.2 ms", rise(t, wide + 0.8))}{cost(1180, 830, 0.941, "0.9 ms", rise(t, beat("wide", 1) + 0.2, 1.3), C.bad)}
      </>)}
      {page(text, 99, <>
        <div style={{ position: "absolute", left: 0, right: 0, top: 260, display: "flex", justifyContent: "center", gap: 20, fontFamily: SANS, fontWeight: 600, fontSize: 210, color: C.text }}>
          {[..."Score 99"].map((letter, i) => { const on = rise(t, text + 0.4 + i * 0.2, 0.25); return <span key={i} style={{ minWidth: 70, opacity: mix(0.12, 1, on), transform: `translateY(${(1 - on) * 14}px)` }}>{letter === " " ? "\u00a0" : letter}</span>; })}
        </div>
        {Array.from({ length: 7 }, (_, i) => <Bar key={i} x={593 + i * 105} y={620} w={99} h={52} colour={C.app} show={rise(t, text + 0.45 + i * 0.2, 0.25)} />)}
        <Text x={960} y={715} size={64} weight={800} align="center" show={rise(t, beat("text", 1) + 0.3)}>1.7 ms</Text>
      </>)}
    </>
  );
}

const hero = layers.layers.find((l) => l.name === "Hero.draw")!, HERO = hero.images[facts.freeze]!.box as [number, number, number, number];
function Tricks() {
  const { t, line, beat } = useScene(), crop = line("crop").at - 0.1, palette = line("palette").at - 0.1, copy = beat("buffer", 1);
  const page = (from: number, to: number, children: ReactNode) => (t > from - 0.1 && t < to + 0.4 ? <AbsoluteFill style={{ opacity: Math.min(from ? rise(t, from, 0.4) : 1, 1 - rise(t, to, 0.35)) }}>{children}</AbsoluteFill> : null);
  const heading = (n: string, title: string) => <Text x={960} y={80} size={66} weight={800} align="center">{title}<span style={{ color: C.slime }}>{n}</span></Text>;
  const [bx, by, bw, bh] = HERO, tight = { x: 114, y: 233, w: 86, h: 83 }, pad = 160, zoom = 3.6, shrink = rise(t, beat("crop", 0) + 0.5, 0.9);
  const box = { w: mix(pad, tight.w, shrink), h: mix(pad, tight.h, shrink) }, swing = Math.floor(Math.max(0, t - palette) * 7) % 9;
  const copies = Math.max(0, Math.floor((t - copy - 0.8) * 5));
  return (
    <>
      <Backdrop tint="#2f5a1c" />
      {page(0, crop, <>
        {heading("", "Draw it once")}
        <Card x={190} y={336} w={560} h={446}><Still src="skyline-fast.mp4" at={7} style={{ height: 560 }} /><AbsoluteFill style={{ background: C.card, clipPath: `inset(${100 * rise(t, 0.4, 1.3)}% 0 0 0)` }} /></Card>
        <Text x={470} y={812} size={34} align="center">A buffer</Text><Text x={470} y={858} size={28} weight={400} align="center" colour={C.dim}>Painted once</Text>
        <Text x={960} y={480} size={120} align="center" colour={C.slime} show={rise(t, copy)}>→</Text>
        <Text x={960} y={625} size={40} weight={800} align="center" show={rise(t, copy + 0.8)}>{`Copy ${copies}`}</Text><Text x={960} y={680} size={30} weight={400} align="center" colour={C.dim} show={rise(t, copy + 0.8)}>one call a frame</Text>
        <Watch x={1450} y={560} size={520}>{t > copy + 0.5 && <Clip src="skyline-fast.mp4" cuts={[{ at: copy + 0.5, from: 8.9 }]} />}</Watch>
      </>)}
      {page(crop, palette, <>
        {heading("", "Crop your sprites")}
        <At x={960 - (box.w * zoom) / 2} y={540 - (box.h * zoom) / 2} w={box.w * zoom} h={box.h * zoom} style={{ overflow: "hidden", outline: `4px solid ${shrink > 0.95 ? C.slime : C.bad}`, background: "repeating-conic-gradient(#1a2435 0 25%, #131b29 0 50%) 0 0 / 28px 28px" }}>
          <Picture crisp src={`layers/${hero.folder}/${String(facts.freeze).padStart(5, "0")}.png`} style={{ position: "absolute", width: 466 * zoom, left: (box.w / 2 - bx - bw / 2) * zoom, top: (box.h / 2 - by - bh / 2) * zoom }} />
        </At>
        <Text x={960} y={870} size={64} weight={800} align="center" colour={shrink > 0.95 ? C.slime : C.text}>{`${Math.round(box.w * box.h).toLocaleString("en-GB")} pixels`}</Text>
        <Text x={960} y={955} size={30} weight={400} align="center" colour={C.dim} show={rise(t, beat("crop", 1))}>Every pixel in the box is paid for, seen or not</Text>
      </>)}
      {page(palette, 99, <>
        {heading("", "Change colours, not pictures")}
        <Card x={96} y={250} w={1728} h={442}><div style={{ position: "absolute", inset: 0, overflow: "hidden" }}><Turns crisp srcs={LIGHTS} now={swing} style={{ position: "absolute", width: 1728 }} /></div></Card>
        <Text x={420} y={740} size={34} align="center">The picture never changes</Text><Text x={960} y={740} size={34} align="center" colour={C.slime}>Its colours do</Text><Text x={1510} y={740} size={34} align="center">So the light moves</Text>
        <Text x={960} y={850} size={92} weight={800} align="center" colour={C.slime} show={rise(t, beat("palette", 1))}>0.026 ms</Text>
      </>)}
    </>
  );
}

function Code({ x, y, w, lines, mark, show }: { x: number; y: number; w: number; lines: string[]; mark: number[]; show: number }) {
  return <Card x={x} y={y} w={w} h={lines.length * 39 + 44} show={show} style={{ background: C.well }}><div style={{ padding: "22px 0", fontFamily: MONO, fontSize: 23, lineHeight: "39px", color: C.dim, whiteSpace: "pre" }}>{lines.map((l, i) => <div key={i} style={{ padding: "0 26px", height: 39, color: mark.includes(i) ? C.text : C.dim, background: mark.includes(i) ? `${C.slime}22` : "none" }}>{l}</div>)}</div></Card>;
}

function Fix() {
  const { t, line, beat } = useScene(), prof = line("line").at - 0.1, after = line("after").at - 0.1, measured = beat("slow", 2) - 0.2, top = facts.prof[0]!;
  const both = rise(t, after, 0.8);
  return (
    <>
      <Backdrop tint="#13315c" />
      <Watch x={mix(400, 480, both)} y={mix(470, 430, both)} size={mix(560, 600, both)}><Clip src="skyline-slow.mp4" cuts={[{ at: 0, from: 0.4 }, { at: after, from: 8.9 }]} /></Watch>
      <Text x={mix(400, 480, both)} y={mix(800, 790, both)} size={92} weight={800} align="center" colour={C.bad} show={rise(t, measured + 0.7)}>{facts.beforeFps}<span style={{ fontSize: 38, fontWeight: 400, color: C.dim }}> fps</span></Text>
      <AbsoluteFill style={{ opacity: 1 - both }}>
        <Text x={1305} y={330} size={190} weight={800} align="center" show={rise(t, beat("slow", 1) - 0.1) * (1 - rise(t, measured - 0.5, 0.3))}>406</Text>
        <Text x={1305} y={570} size={44} weight={400} align="center" colour={C.dim} show={rise(t, beat("slow", 1) + 0.3) * (1 - rise(t, measured - 0.5, 0.3))}>windows, painted again in every frame</Text>
        <Terminal x={800} y={130} w={1010} h={236} t={t} size={29} show={rise(t, measured - 0.3)} title="Skyline" lines={[
          { text: "mj perf .", at: measured, type: true }, { text: `${facts.beforeMs.toFixed(1)} ms a frame, ${facts.beforeFps} fps`, at: measured + 0.6, colour: C.bad, bold: true },
        ]} />
        <Terminal x={800} y={400} w={1010} h={236} t={t} size={29} show={rise(t, prof - 0.2)} title="Skyline" lines={[
          { text: "mj prof . --by line", at: prof, type: true }, { text: `${top.ms.toFixed(1)} ms  ${top.file}:${top.line}`, at: prof + 0.8, colour: C.bad, bold: true },
        ]} />
        <Code x={800} y={670} w={1010} show={rise(t, prof + 1)} mark={[1]} lines={["if ((tower * 7 + row * 5 + col * 3) % 4 != 0) {", "    dc.fillRectangle(x + …, y + …, size, size);", "}"]} />
      </AbsoluteFill>
      {both > 0 && <AbsoluteFill style={{ opacity: both }}>
        <Watch x={1440} y={430} size={600}><Clip src="skyline-fast.mp4" cuts={[{ at: after, from: 8.9 }]} /></Watch>
        <Text x={1440} y={790} size={92} weight={800} align="center" colour={C.slime} show={rise(t, beat("after", 1))}>{facts.afterFps}<span style={{ fontSize: 38, fontWeight: 400, color: C.dim }}> fps</span></Text>
        <Text x={960} y={945} size={30} mono align="center" colour={C.text} show={rise(t, after + 0.7)}>dc.drawBitmap(0, 0, city);</Text>
        <Text x={960} y={995} size={26} weight={400} align="center" colour={C.dim} show={rise(t, after + 1)}>Times are mj's, for a fēnix 9 Pro</Text>
      </AbsoluteFill>}
    </>
  );
}

function Recap() {
  const { t, beat } = useScene(), end = beat("recap", 1);
  return (
    <>
      <Backdrop />
      {["Fewer calls", "Fewer pixels", "Slow work done early"].map((words, i) => <Text key={words} x={960} y={mix(270, 70, rise(t, end, 0.8)) + i * mix(170, 84, rise(t, end, 0.8))} size={mix(130, 62, rise(t, end, 0.8))} weight={800} align="center" colour={i === 2 ? C.slime : C.text} show={rise(t, 0.05 + i * 0.85, 0.35)}>{words}</Text>)}
      {GAMES.slice(0, 6).map(([src, from], i) => <div key={src} style={{ opacity: rise(t, end + 0.3 + i * 0.08) }}><Watch x={210 + i * 300} y={540} size={236} body={0}><Clip src={src} cuts={[{ at: end, from }]} style={{ height: src.includes("starwake") ? "111.6%" : "100%" }} /></Watch></div>)}
      <Text x={960} y={735} size={72} weight={800} align="center" show={rise(t, end + 0.8)}><Mark size={72} t={t - end - 1.1} /></Text>
      <Text x={960} y={860} size={32} mono align="center" colour={C.slime} show={rise(t, end + 1.2)}>github.com/sbrown345/monkeyjump</Text>
      <Text x={960} y={912} size={27} mono align="center" colour={C.dim} show={rise(t, end + 1.5)}>skills/monkeyjump/perf.md   demos/</Text>
    </>
  );
}

export const FAST: Record<string, SceneOf> = { chest: { scene: Chest }, budget: { scene: Budget }, frame: { scene: Frame }, costs: { scene: Costs }, tricks: { scene: Tricks }, fix: { scene: Fix }, recap: { scene: Recap, joins: "after" } };

// Film 1: what monkeyjump does.
import type { ReactNode } from "react";
import { AbsoluteFill, interpolate } from "remotion";
import devtools from "./generated/devtools.json";
import costs from "./generated/costs.json";
import facts from "./generated/facts.json";
import steps from "./generated/steps.json";
import watches from "./generated/watches.json";
import { type SceneOf, useScene } from "./film.tsx";
import { At, Backdrop, C, Camera, Card, Clip, MONO, Mark, Picture, SANS, Still, Terminal, Text, Turns, Watch, during, mix, rise, smooth } from "./look.tsx";
import { QUICK } from "./timing.ts";
import { FROZEN_AT, GROUPS, Group, Whole } from "./parcel.tsx";

const MIDDLE = { x: 960, y: 540, size: 860 };

function Open() {
  const { t, seconds, line, beat } = useScene();
  const back = rise(t, line("watch").at - 0.15, 1.5), aside = rise(t, beat("sim", 1) - 0.2, 0.9) - rise(t, seconds - 1.1, 0.9);
  // The name waits for the watch to clear its place, and leaves before the watch comes back.
  const name = rise(t, beat("sim", 1) + 0.4, 0.4) - rise(t, seconds - 1.4, 0.3);
  const zoom = Math.exp(mix(Math.log(2.62), 0, back));
  return (
    <>
      <Backdrop />
      <div style={{ position: "absolute", inset: 0, transform: `translateX(${-400 * aside}px) scale(${zoom * mix(1, 0.93, aside)})` }}>
        <Watch {...MIDDLE}><Clip src="pier.mp4" crisp volume={(f) => mix(0.4, 0.13, rise(f / 30, line("console").at - 0.3, 0.4))} cuts={[{ at: 0, from: FROZEN_AT - seconds }]} /></Watch>
      </div>
      <Text x={1090} y={400} size={86} weight={800} show={name}><Mark size={86} t={t - beat("sim", 1) - 0.5} /></Text>
      <Text x={1094} y={540} size={38} colour={C.dim} weight={400} show={rise(t, beat("sim", 2), 0.6) - rise(t, seconds - 1.4, 0.3)} width={680}>Runs the real app. Shows you everything it does.</Text>
    </>
  );
}

function Apart() {
  const { t, seconds, line, beat } = useScene();
  const open = rise(t, line("stop").at + 0.5, 1.5) * (1 - rise(t, seconds - 1.05, 1)), named = (i: number) => beat("stop", 1 + i);
  return (
    <>
      <Backdrop />
      <Watch {...MIDDLE} style={{ opacity: 1 - Math.min(1, open * 4) }}><Whole /></Watch>
      {open > 0 && (
        <AbsoluteFill style={{ perspective: 3000, perspectiveOrigin: "50% 45%" }}>
          <div style={{ position: "absolute", left: 530, top: 110, width: 860, height: 860, transformStyle: "preserve-3d", transform: `translateY(${-78 * open}px) scale(${mix(1, 0.78, open)}) rotateX(${-9 * open}deg) rotateY(${mix(0, -52, open) - 5 * open * smooth(t / seconds)}deg)` }}>
            {GROUPS.map((group, i) => {
              const lit = rise(t, named(i) - 0.05, 0.2) * (1 - rise(t, i === 4 ? seconds - 1.3 : named(i + 1) - 0.1, 0.3));
              return (
                <div key={group.name} style={{ position: "absolute", inset: 0, transform: `translateZ(${(i - 1.9) * 430 * open}px)` }}>
                  <div style={{ position: "absolute", inset: 0, borderRadius: "50%", overflow: "hidden", boxShadow: `0 0 0 ${2 + 5 * lit}px ${lit > 0.1 ? C.slime : "#5a6b85"}${open > 0.05 ? "" : "00"}` }}><Group index={i} /></div>
                </div>
              );
            })}
          </div>
          {GROUPS.map((group, i) => {
            const turn = (52 + 5 * smooth(t / seconds)) * (Math.PI / 180), z = (i - 1.9) * 430 * 0.78, near = 3000 / (3000 - z * Math.cos(turn));
            return <Text key={group.name} x={960 - z * Math.sin(turn) * near} y={918} size={50} weight={800} align="center" show={rise(t, named(i) - 0.05, 0.2) * rise(open, 0.75, 0.25)}>{group.name}</Text>;
          })}
        </AbsoluteFill>
      )}
    </>
  );
}

export const LIGHTS = Array.from({ length: 9 }, (_, i) => `relight/${i}.png`);
function Panel({ index, title, about, show }: { index: 0 | 1 | 2; title: string; about: string; show: number }) {
  const { t, line } = useScene(), crop = [{ x: 0, w: 480 }, { x: 497, w: 338 }, { x: 852, w: 480 }][index]!, high = 216, scale = high / 340;
  const swing = t > line("light").at ? Math.floor((t - line("light").at) * 7) % 9 : 0;
  return (
    <div style={{ opacity: show, transform: `translateY(${(1 - show) * 40}px)`, background: `${C.back}e8`, border: `1px solid ${C.edge}`, borderRadius: 16, padding: 14, boxShadow: "0 20px 60px #000a" }}>
      <div style={{ width: crop.w * scale, height: high, overflow: "hidden", borderRadius: 6, position: "relative" }}><Turns crisp srcs={LIGHTS} now={swing} style={{ position: "absolute", left: -crop.x * scale, top: 0, width: 1332 * scale }} /></div>
      <div style={{ fontFamily: SANS, fontSize: 30, fontWeight: 600, color: C.text, marginTop: 12 }}>{title}</div>
      <div style={{ fontFamily: SANS, fontSize: 22, color: C.dim }}>{about}</div>
    </div>
  );
}

function Model() {
  const { t, line, beat } = useScene();
  const open = Math.min(rise(t, 0.35, 1.8), 1 - rise(t, 18.6, 1)), home = rise(t, 19.1, 0.4);
  const cards = 1 - rise(t, line("light").end + 0.4, 0.5);
  return (
    <>
      <Backdrop />
      <Watch {...MIDDLE} body={1 - rise(t, 0.1, 0.5) + rise(t, 19.1, 0.5)}><span /></Watch>
      <AbsoluteFill style={{ clipPath: `circle(${mix(430, 1130, open)}px at 960px 540px)` }}>
        {/* Without a graphics card, Chromium draws white round an opaque video that is cut to a shape. */}
        <Clip src="pier3d.mp4" style={{ opacity: 0.999 }} />
        <At x={530} y={110} w={860} h={860} style={{ borderRadius: "50%", overflow: "hidden", opacity: t < 5 ? 1 - rise(t, 0.05, 0.7) : home }}>
          {t < 5 ? <Whole /> : <Clip src="pier.mp4" crisp volume={0.45} cuts={[{ at: 19.1, from: FROZEN_AT }]} />}
        </At>
      </AbsoluteFill>
      <div style={{ position: "absolute", left: 60, bottom: 54, display: "flex", gap: 22, alignItems: "flex-end" }}>
        <Panel index={0} title="The picture" about="Which way each pixel faced" show={rise(t, beat("model", 2) - 0.1, 0.6) * cards} />
        <Panel index={1} title="Its colours" about="Swapped as the light moves" show={rise(t, line("light").at + 0.9, 0.5) * cards} />
        <Panel index={2} title="On the watch" about="The same pixels, lit" show={rise(t, beat("light", 1) - 0.1, 0.5) * cards} />
      </div>
    </>
  );
}

/** Footage of the debug page, in a window. */
const Window = ({ show = 1, children }: { show?: number; children: ReactNode }) => (
  <div style={{ position: "absolute", inset: 0, transform: `scale(0.93) translateY(${(1 - show) * 1200}px)`, borderRadius: 22, overflow: "hidden", boxShadow: `0 40px 120px #000, 0 0 0 2px ${C.edge}` }}>{children}</div>
);

function DevTools() {
  const { t, line, beat } = useScene(), up = beat("debug", 2) - 0.35, draws = line("draws").at - 0.1, layers = line("layers").at - 0.15, slow = line("slow").at - 0.1;
  const opened = beat("debug", 2) + 0.1 - devtools.open.open, fast = 1.35, found = draws + devtools.draws.found / fast;
  return (
    <>
      <Backdrop />
      <Terminal x={260} y={400} w={1400} h={230} t={t} size={46} show={1 - rise(t, up + 0.2, 0.4)} title="Any Garmin app" lines={[{ text: "mj web . game.html --build --debug", at: beat("debug", 1) - 1.8, type: true }]} />
      <Text x={264} y={670} size={40} colour={C.screen} show={rise(t, beat("debug", 1) + 0.7, 0.4) - rise(t, up + 0.1, 0.3)}>This page holds your source code. To share it, add --no-source.</Text>
      <Camera t={t} over={0.75} shots={[
        { at: 0, x: 0.5, y: 0.5, zoom: 1 },
        { at: draws + 0.1, x: 0.36, y: 0.25, zoom: 1.75 },
        { at: found - 1.2, x: 0.3, y: 0.42, zoom: 1.6 },
        { at: found + 0.25, x: 0.75, y: 0.3, zoom: 1.75 },
        { at: layers, x: 0.62, y: 0.45, zoom: 1.35 },
        { at: slow, x: 0.75, y: 0.3, zoom: 1.5 },
        { at: slow + 2.4, x: 0.5, y: 0.5, zoom: 1 },
      ]}>
        <Window show={rise(t, up, 0.7)}>
          <Clip src="dev-open.mp4" cuts={[{ at: 0, from: 0, until: Math.max(0.04, opened) }]} style={{ visibility: "hidden" }} />
          <Clip src="dev-open.mp4" cuts={[{ at: opened, from: 0, until: draws }]} />
          {t < opened && <Still src="dev-open.mp4" at={0} />}
          <Clip src="dev-draws.mp4" cuts={[{ at: draws, from: 0, rate: fast, until: layers }]} />
          <Clip src="dev-layers-quick.mp4" cuts={[{ at: layers, from: devtools.layers.build / QUICK, until: layers + 2.1 }]} />
          <Clip src="dev-layers.mp4" cuts={[{ at: layers + 2.1, from: devtools.layers.built + 0.3, rate: 1.7, until: slow }]} />
          <Clip src="dev-slowest.mp4" cuts={[{ at: slow, from: 0.45, rate: 1.65 }]} />
        </Window>
      </Camera>
    </>
  );
}

function Accurate() {
  const { t, line, beat } = useScene(), wrist = line("eleven").at - 0.1, intro = 1 - rise(t, beat("forty", 1) - 0.3, 0.5), aside = rise(t, wrist, 0.6), said = beat("eleven", 1);
  const side = (x: number, on: number, name: string, fps: string, colour: string, picture: ReactNode) => (
    <div style={{ opacity: on, transform: `translateY(${(1 - on) * 30}px)` }}>
      <Watch x={x} y={400} size={520}>{picture}</Watch>
      <Text x={x} y={720} size={34} colour={C.dim} weight={400} align="center">{name}</Text>
      <Text x={x} y={762} size={104} weight={800} colour={colour} align="center">{fps}<span style={{ fontSize: 42, color: C.dim, fontWeight: 400 }}> fps</span></Text>
    </div>
  );
  return (
    <>
      <Backdrop tint="#3b1d5e" />
      <AbsoluteFill style={{ opacity: intro }}>
        <div style={{ position: "absolute", inset: "150px 110px 0", height: 640, overflow: "hidden", maskImage: "linear-gradient(transparent, #000 25%, #000 75%, transparent)", columns: 3, columnGap: 60, fontFamily: MONO, fontSize: 25, lineHeight: "46px", color: C.dim }}>
          {costs.slice(0, 42).map(([name, us]) => <div key={name} style={{ display: "flex", justifyContent: "space-between", transform: `translateY(${-t * 22}px)` }}><span>{name}</span><span style={{ color: C.slime }}>{us} µs</span></div>)}
        </div>
      </AbsoluteFill>
      {side(mix(960, 500, aside), rise(t, beat("forty", 1) - 0.1, 0.5), "Garmin's simulator", "40", C.text, <Clip src="clip-rift-runner.mp4" cuts={[{ at: 0, from: 0.5 }]} />)}
      {side(1420, rise(t, wrist, 0.5), "On a wrist", "11", C.bad, <Clip src="clip-rift-runner-11fps.mp4" cuts={[{ at: 0, from: 0.5 }]} />)}
      <Text x={960} y={850} size={34} weight={400} align="center" show={intro}>Timings measured on a fēnix 9 Pro, firmware 8.26</Text>
      <Text x={960} y={720} size={34} weight={400} colour={C.slime} align="center" show={rise(t, said, 0.4)}>monkeyjump predicted</Text>
      <Text x={960} y={762} size={104} weight={800} colour={C.slime} align="center" show={rise(t, said + 0.1, 0.4)}>11.6<span style={{ fontSize: 42, color: C.dim, fontWeight: 400 }}> fps</span></Text>
      <Text x={960} y={975} size={24} weight={400} colour={C.dim} align="center" show={rise(t, said, 0.5)}>Rift Runner's first build. The same flight is shown here at each speed.</Text>
    </>
  );
}

function Many() {
  const { t, line, beat, seconds } = useScene(), wall = line("wall").at - 0.15, tests = line("tests").at - 0.1, search = beat("tests", 1) - 0.1;
  const names: Record<string, string> = { fenix9pro51mm: "fēnix 9 Pro", fenix843mm: "fēnix 8", venu3s: "Venu 3S", vivoactive6: "vívoactive 6", fenix7x: "fēnix 7X", venux1: "Venu X1" };
  return (
    <>
      <Backdrop />
      {t < wall + 0.5 && <AbsoluteFill style={{ opacity: 1 - rise(t, wall, 0.4) }}>
        {watches.map((w, i) => {
          const on = rise(t, 0.25 + i * 0.42, 0.5), x = 400 + (i % 3) * 560, y = 290 + Math.floor(i / 3) * 500, size = w.width * 0.72;
          return (
            <div key={w.id} style={{ opacity: on, transform: `scale(${mix(0.85, 1, on)})`, transformOrigin: `${x}px ${y}px` }}>
              <Watch x={x} y={y} size={size} square={!w.round} ratio={w.height / w.width}><Clip src={`watch-${w.id}.mp4`} cuts={[{ at: 0, from: 1 }]} /></Watch>
              <Text x={x} y={y + 203} size={27} weight={400} align="center" colour={C.dim}>{names[w.id] ?? w.name}<span style={{ fontFamily: MONO, fontSize: 21 }}>{`  ${w.width} × ${w.height}`}</span></Text>
            </div>
          );
        })}
      </AbsoluteFill>}
      {t > wall - 0.1 && t < tests + 0.5 && <AbsoluteFill style={{ opacity: rise(t, wall, 0.4) * (1 - rise(t, tests, 0.4)) }}>
        <At x={0} y={60} w={1920} h={720}><Clip src="wall.mp4" cuts={[{ at: wall - 0.2, from: 0, rate: 1.4 }]} /></At>
        {[["24", "simulators"], [`${Math.round(12 * smooth((t - beat("wall", 1) - 0.8) / 2.2))} min`, "of play"], [`${Math.round(32 * smooth((t - beat("wall", 1) - 0.8) / 2.6))} s`, "on a 10-core M4"]].map(([big, small], i) => (
          <div key={small}><Text x={390 + i * 570} y={815} size={104} weight={800} align="center" colour={i === 2 ? C.slime : C.text} show={rise(t, wall + 0.3 + i * 0.25, 0.4)}>{big}</Text><Text x={390 + i * 570} y={950} size={32} weight={400} align="center" colour={C.dim} show={rise(t, wall + 0.3 + i * 0.25, 0.4)}>{small}</Text></div>
        ))}
      </AbsoluteFill>}
      {t > tests - 0.1 && <AbsoluteFill style={{ opacity: rise(t, tests, 0.4) * (1 - rise(t, seconds - 0.2, 0.2)) }}>
        <Terminal x={150} y={90} w={1620} h={400} t={t} size={26} title="Brass Bout" lines={[
          { text: "mj test .", at: tests + 0.1, type: true },
          ...TESTS.map((text, i) => ({ text, at: tests + 0.55 + i * 0.07, colour: C.slime })),
          { text: "6 tests on 6 workers in 1.4 s", at: tests + 1.1, colour: C.text, bold: true },
        ]} />
        <Terminal x={150} y={530} w={1620} h={440} t={t} size={27} show={rise(t, search - 0.1, 0.4)} title="Firebridge" lines={[
          { text: "mj verify demos/firebridge --secs 30", at: search, type: true },
          ...facts.verify.map((text, i) => ({ text: wrap(text), at: search + 1.4 + i * 0.55, colour: i === facts.verify.length - 1 ? C.slime : C.text, bold: i === facts.verify.length - 1 })),
        ]} />
      </AbsoluteFill>}
    </>
  );
}
const TESTS = ["standingStillLosesAPoint", "promptCounterIsPerfect", "lateCounterIsClean", "earlyCounterDropsTheDuck", "counterJustBeforeThePunchPassesStillLands", "boutLastsTwentySecondsAndRestarts"].map((name) => `PASS  BoutTest.${name}`);
const wrap = (text: string) => text.replace("no crash, broken invariant or leak found: ", "no crash, broken invariant or leak found\n        ").replace(/, 0 frozen.*warning/, "");

const PROMPT = "Use the monkeyjump skill and mj new to build a 20-second Monkey C fighting game for a round fēnix 9 Pro. Draw two clockwork boxers on a rooftop. Give them brass fists, spring arms and a skyline that scrolls more slowly than the roof. Use original art.";
const SEEN = [{ ms: 221682, src: "agent-00221682-out_sprites.png" }, { ms: 361563, src: "agent-00361563-out_sheet.png" }, { ms: 456164, src: "agent-00456164-out_miss.png" }, { ms: 471492, src: "agent-00471492-out_perfect.png" }, { ms: 612300, src: "agent-00612300-out_perfect.png" }, { ms: 727141, src: "agent-00727141-out_checks.png" }];

function Agent() {
  const { t, line, beat, seconds } = useScene(), loop = line("loop").at - 0.2, bout = line("bout").at - 0.15;
  const typed = Math.floor(interpolate(t, [beat("prompt", 1) - 1, loop - 0.5], [0, PROMPT.length], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  const done = Math.min(1, Math.max(0, (t - loop) / (bout - loop - 0.4))) * (steps.length - 1), step = Math.floor(done);
  const ms = mix(steps[step]!.ms, steps[Math.min(step + 1, steps.length - 1)]!.ms, done - step), seen = SEEN.findLastIndex((s) => s.ms <= ms);
  const clock = `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, "0")}`;
  const colour: Record<string, string> = { say: C.text, run: C.app, write: C.slime, "look at": C.screen };
  return (
    <>
      <Backdrop tint="#4a1f5c" />
      {t < loop + 0.4 && <Card x={300} y={270} w={1320} h={500} show={rise(t, 0.3, 0.5) * (1 - rise(t, loop, 0.35))}>
        <div style={{ padding: "44px 54px", fontFamily: SANS, fontSize: 41, lineHeight: 1.5, color: C.text }}>
          <div style={{ fontSize: 25, color: C.dim, marginBottom: 18 }}>One prompt, from monkeyjump's README</div>
          {PROMPT.slice(0, typed)}<span style={{ background: C.slime }}>&nbsp;</span>
        </div>
      </Card>}
      {t > loop && t < bout + 0.4 && <AbsoluteFill style={{ opacity: rise(t, loop + 0.1, 0.4) * (1 - rise(t, bout, 0.35)) }}>
        <Card x={80} y={90} w={840} h={900}>
          <div style={{ position: "absolute", left: 38, right: 38, bottom: 34, display: "flex", flexDirection: "column", gap: 15, justifyContent: "flex-end" }}>
            {steps.slice(0, step + 1).slice(-16).map((s, i) => (
              <div key={`${s.ms}${i}`} style={{ display: "flex", gap: 20, fontFamily: SANS, fontSize: s.kind === "say" ? 27 : 25, lineHeight: 1.35, color: s.kind === "say" ? C.text : C.dim }}>
                <span style={{ flex: "0 0 92px", color: colour[s.kind], fontFamily: MONO, fontSize: 21, paddingTop: 3 }}>{s.kind === "say" ? "says" : s.kind === "look at" ? "looks" : s.kind === "write" ? "writes" : "runs"}</span><span>{s.text}</span>
              </div>
            ))}
          </div>
          <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 170, background: `linear-gradient(${C.card} 55%, transparent)` }} />
          <Text x={38} y={26} size={52} weight={800}>{clock}</Text><Text x={190} y={45} size={26} weight={400} colour={C.dim}>sped up. It took 14:41.</Text>
        </Card>
        <At x={970} y={90} w={870} h={900} style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Turns srcs={SEEN.map((s) => s.src)} now={seen} style={{ position: "absolute", maxWidth: 870, maxHeight: 900, borderRadius: 18, boxShadow: "0 24px 70px #0009" }} />
        </At>
      </AbsoluteFill>}
      {t > bout && <AbsoluteFill style={{ opacity: rise(t, bout, 0.4), transform: `scale(${mix(0.94, 1, rise(t, bout, 0.9))})` }}>
        <Watch {...MIDDLE} size={820}><Clip src="agent-brass-bout.mp4" volume={0.5} cuts={[{ at: bout, from: 3.3 }]} /></Watch>
        <Text x={70} y={930} size={44} weight={800} show={during(t, bout + 0.4, seconds + 1)}>Brass Bout</Text>
        <Text x={70} y={988} size={26} weight={400} colour={C.dim} show={during(t, bout + 0.4, seconds + 1)}>One prompt, 14:41</Text>
      </AbsoluteFill>}
    </>
  );
}

const PHONE = { x: 1279, y: 74, w: 416, h: 932, zoom: 932 / 844 };

function Share() {
  const { t, line, beat } = useScene(), report = line("report").at - 0.1, { phone } = facts, done = report + phone.saved - phone.menu, replay = done + 0.3;
  const said = facts.replay.map((l) => l.replace(" on the report's own build: ", "\n").replace(/, on \w+$/, ""));
  return (
    <>
      <Backdrop />
      {t < replay + 0.4 && <AbsoluteFill style={{ opacity: 1 - rise(t, replay, 0.35) }}>
        <Terminal x={110} y={330} w={1010} h={165} t={t} size={34} title="Any Garmin app" lines={[{ text: "mj web . game.html --build --release", at: 0.3, type: true }]} />
        <Text x={114} y={560} size={60} weight={800} show={during(t, beat("web", 1), report + 0.2, 0.4)}>One file. Any browser.</Text>
        <Text x={114} y={646} size={34} weight={400} colour={C.dim} show={during(t, beat("web", 1) + 0.5, report + 0.2, 0.4)}>Touch, keyboard and sound.</Text>
        <Text x={114} y={560} size={60} weight={800} show={rise(t, report + 0.4, 0.5)}>Every page can report a bug.</Text>
        <Text x={114} y={646} size={34} weight={400} colour={C.dim} show={rise(t, report + 1, 0.5)}>Nothing is sent until the player sends the file.</Text>
      </AbsoluteFill>}
      {t > replay && <>
        <Terminal x={110} y={110} w={1010} h={330} t={t} size={32} show={rise(t, replay + 0.1, 0.4)} title="Your agent" lines={[
          { text: "mj replay report.zip", at: replay + 0.2, type: true },
          ...said.map((text, i) => ({ text, at: replay + 1.2 + i * 0.7, colour: i ? C.slime : C.text, bold: !!i })),
        ]} />
        <div style={{ opacity: rise(t, replay + 1.2, 0.5) }}><Watch x={615} y={755} size={480}><Picture crisp src="replayed.png" style={{ width: "100%" }} /></Watch></div>
      </>}
      <At x={PHONE.x - 14} y={PHONE.y - 14 + 900 * (1 - rise(t, 1.1, 0.8))} w={PHONE.w + 28} h={PHONE.h + 28} style={{ borderRadius: 62, background: "#05070b", boxShadow: "0 0 0 3px #46536a, 0 40px 100px #000c", padding: 14, boxSizing: "border-box" }}>
        <div style={{ position: "relative", borderRadius: 50, overflow: "hidden", width: PHONE.w, height: PHONE.h }}>
          <Clip src="phone.mp4" style={{ objectFit: "cover", objectPosition: "50% 0" }} cuts={[{ at: 0, from: Math.max(0, phone.menu - report) }, { at: report, from: phone.menu, until: done }]} />
          {t >= done && <Still src="phone.mp4" at={phone.saved} style={{ objectFit: "cover", objectPosition: "50% 0" }} />}
          {phone.taps.map((tap) => {
            const since = t - report - tap.at + phone.menu, size = 60 + 60 * rise(since, 0.15, 0.4);
            return <div key={tap.at} style={{ position: "absolute", left: PHONE.w / 2 + (tap.x - 195) * PHONE.zoom - size / 2, top: tap.y * PHONE.zoom - size / 2, width: size, height: size, borderRadius: "50%", background: "#fff", opacity: since > -0.1 ? 0.55 * (1 - rise(since, 0.15, 0.4)) : 0 }} />;
          })}
        </div>
      </At>
    </>
  );
}

export const GAMES = [["clip-tilewind-3d.mp4", 2], ["clip-polarity.mp4", 3], ["clip-astra.mp4", 4], ["clip-starwake.mp4", 19], ["clip-afterglow.mp4", 1], ["clip-rooklight.mp4", 0], ["clip-vitrine2.mp4", 6], ["clip-missed-you.mp4", 5]] as const;

function End() {
  const { t } = useScene();
  return (
    <>
      <Backdrop />
      {GAMES.map(([src, from], i) => {
        const angle = (i / GAMES.length) * Math.PI * 2 - Math.PI / 2 + t * 0.045 + Math.PI / 8, on = rise(t, i * 0.06, 0.6), size = 262;
        return <div key={src} style={{ opacity: on }}><Watch x={960 + Math.cos(angle) * 735 * mix(1.3, 1, on)} y={540 + Math.sin(angle) * 372 * mix(1.3, 1, on)} size={size} body={0}><Clip src={src} cuts={[{ at: 0, from }]} style={{ height: src.includes("starwake") ? "111.6%" : "100%" }} /></Watch></div>;
      })}
      <Text x={960} y={410} size={104} weight={800} align="center" show={rise(t, 0.2, 0.5)}><Mark size={104} t={t - 0.6} /></Text>
      <Text x={960} y={572} size={34} mono align="center" colour={C.slime} show={rise(t, 1.2, 0.5)}>sbrown345.github.io/watch-games</Text>
      <Text x={960} y={626} size={28} mono align="center" colour={C.dim} show={rise(t, 2.2, 0.5)}>github.com/sbrown345/monkeyjump</Text>
    </>
  );
}

export const WHAT: Record<string, SceneOf> = {
  open: { scene: Open, joins: "after" }, apart: { scene: Apart, joins: "both" }, model: { scene: Model, joins: "before" },
  devtools: { scene: DevTools }, accurate: { scene: Accurate }, many: { scene: Many }, agent: { scene: Agent }, share: { scene: Share }, end: { scene: End, joins: "after" },
};

// Film 3: what gets in the way of making a watch app, and the command that helps with each.
import type { ReactNode } from "react";
import { AbsoluteFill } from "remotion";
import facts from "./generated/facts.json";
import { type SceneOf, useScene } from "./film.tsx";
import { At, Backdrop, C, Card, Clip, type Cut, MONO, Mark, Still, Text, Turns, Watch, during, mix, rise } from "./look.tsx";

const LETTERS_A_SECOND = 45, TYPED_AT = 1.1;

/** Every problem looks the same: the developer's words, then one command, then the result at `from`, below y = 285. The words that aren't needed now are dim. */
function Problem({ says, command, from, note, tint, children }: { says: string; command: string; from: number; note?: string; tint?: string; children: ReactNode }) {
  const { t } = useScene(), typed = Math.max(0, Math.floor((t - TYPED_AT) * LETTERS_A_SECOND));
  return (
    <>
      <Backdrop tint={tint} />
      <AbsoluteFill style={{ opacity: rise(t, from, 0.4) }}>{children}</AbsoluteFill>
      <Text x={960} y={34} size={64} weight={800} align="center" show={rise(t, 0, 0.3)} style={{ opacity: rise(t, 0, 0.3) * mix(1, 0.5, rise(t, from, 0.5)) }}>{`“${says}”`}</Text>
      <div style={{ position: "absolute", left: 0, right: 0, top: 138, display: "flex", justifyContent: "center", opacity: rise(t, TYPED_AT - 0.3, 0.25) }}>
        <div style={{ padding: "10px 34px", borderRadius: 16, background: C.well, border: `2px solid ${C.slime}`, fontFamily: MONO, fontWeight: 700, fontSize: 44, lineHeight: 1.3, whiteSpace: "pre", color: C.text }}>
          <span style={{ color: C.slime }}>$ </span>{command.slice(0, typed)}<span style={{ opacity: 0 }}>{command.slice(typed)}</span>
        </div>
      </div>
      {note && <Text x={960} y={226} size={40} weight={400} colour={C.dim} align="center" show={rise(t, from + 0.2, 0.4)}>{note}</Text>}
    </>
  );
}

const Tag = ({ x, y, colour, show, children }: { x: number; y: number; colour: string; show: number; children: ReactNode }) => (
  <Text x={x} y={y} size={46} weight={800} colour={C.back} show={show} style={{ background: colour, borderRadius: 14, padding: "4px 24px" }}>{children}</Text>
);

const APPS = [["app-station.mp4", 0], ["clip-tilewind-3d.mp4", 0], ["app-steps.mp4", 0], ["clip-polarity.mp4", 0], ["app-tinker.mp4", 0.5]] as const, APPS_AT = 2.2;
function Open() {
  const { t } = useScene();
  return (
    <>
      <Backdrop />
      <Text x={960} y={190} size={170} weight={800} align="center" show={rise(t, 0.1, 0.4)}><Mark size={170} t={t - 0.3} /></Text>
      <Text x={960} y={422} size={68} align="center" show={rise(t, 1.2, 0.4)}>A Garmin watch simulator</Text>
      {APPS.map(([src, from], i) => {
        const on = rise(t, APPS_AT + i * 0.1, 0.5);
        return <div key={src} style={{ opacity: on }}><Watch x={240 + i * 360} y={mix(780, 740, on)} size={270}><Clip src={src} cuts={[{ at: APPS_AT, from }]} /></Watch></div>;
      })}
    </>
  );
}

const PLAYED = ["agent-roof-flash.png", "agent-roof-duck.png", "agent-roof-swing.png", "agent-roof-before.png", "agent-roof-after.png"], FRAME = { x: 960, y: 610, size: 560 }, ZOOM = 2.3;
/** Where the gap is on the 466 px screen. */
const GAP = { x: 268, y: 430, w: 122, h: 48 };
function Run() {
  const { t, line } = useScene(), from = 3.1, looks = line("run-looks").at, mended = line("run-fixes").at + 1.1, in_ = rise(t, looks - 0.2, 0.9), zoom = mix(1, ZOOM, in_);
  const now = t >= mended ? 4 : Math.min(3, Math.max(0, Math.floor((t - from) / 0.95))), px = (FRAME.size / 466) * ZOOM, fixed = t >= mended, colour = fixed ? C.slime : C.bad;
  const middle = { x: mix(FRAME.x, 960 - ((GAP.x - 233) / 466) * FRAME.size * ZOOM, in_), y: mix(FRAME.y, 650 - ((GAP.y - 233) / 466) * FRAME.size * ZOOM, in_) };
  return (
    <Problem says="My agent can’t see the watch" command={'mj run . "press enter; wait 2s; shot look.png"'} from={from} note="A recorded agent session, shortened and replayed" tint="#4a1f5c">
      <AbsoluteFill style={{ mask: "linear-gradient(transparent 285px, #000 330px)" }}>
        <Watch x={middle.x} y={middle.y} size={FRAME.size * zoom}><Turns srcs={PLAYED} now={now} style={{ position: "absolute", width: "100%" }} /></Watch>
      </AbsoluteFill>
      <div style={{ position: "absolute", left: 960 - (GAP.w * px) / 2, top: 650 - (GAP.h * px) / 2, width: GAP.w * px, height: GAP.h * px, boxSizing: "border-box", borderRadius: 40, border: `9px solid ${colour}`, boxShadow: "0 0 0 4px #0009", opacity: rise(t, looks + 0.7, 0.25) }} />
      <Tag x={960 + (GAP.w * px) / 2 + 26} y={618} colour={colour} show={rise(t, looks + 0.8, 0.3)}>{fixed ? "Fixed" : "Black gap"}</Tag>
    </Problem>
  );
}

function Perf() {
  const { t } = useScene(), from = 2.3, predicts = 4, measured = 6;
  const row = (y: number, at: number, name: string, fps: string, colour: string, lit: number) => (
    <Card x={810} y={y} w={960} h={176} show={rise(t, at, 0.4)} style={{ opacity: rise(t, at, 0.4) * mix(0.35, 1, lit), borderColor: colour, borderWidth: 1 + lit * 2 }}>
      <Text x={40} y={54} size={52} colour={colour}>{name}</Text>
      <Text x={910} y={8} size={128} weight={800} colour={colour} align="right">{fps}<span style={{ fontSize: 48 }}> fps</span></Text>
    </Card>
  );
  return (
    <Problem says="It was smooth in the simulator, then slow on my wrist" command="mj perf ." from={from} note="Rift Runner’s first build, on a fēnix 9 Pro. The picture is an illustration." tint="#3b1d5e">
      <Watch x={440} y={600} size={460}><Clip src="clip-rift-runner.mp4" cuts={[{ at: 0, from: 0.5 }]} /></Watch>
      {row(310, from, "Garmin’s simulator", "40", C.text, 1 - rise(t, predicts, 0.4))}
      {row(510, predicts, "mj predicts", "11.6", C.slime, 1)}
      {row(710, measured, "On the watch", "11", C.text, 1)}
    </Problem>
  );
}

interface Look { at: number; x: number; y: number; wide: number }
/** A filmed browser page in a window. Each shot puts the point x, y of the page (0 to 1) in the middle, and `wide` is the part of it that fits. */
function Page({ x, y, w, h, t, shots, over = 0.7, children }: { x: number; y: number; w: number; h: number; t: number; shots: Look[]; over?: number; children: ReactNode }) {
  let now = shots[0]!;
  for (const shot of shots.slice(1)) { const k = rise(t, shot.at, over); now = { at: 0, x: mix(now.x, shot.x, k), y: mix(now.y, shot.y, k), wide: mix(now.wide, shot.wide, k) }; }
  const width = w / now.wide, height = (width * 9) / 16;
  return <Card x={x} y={y} w={w} h={h}><At x={w / 2 - now.x * width} y={h / 2 - now.y * height} w={width} h={height}>{children}</At></Card>;
}

/** Parts of the filmed page: the fox with its shadow, and the note in the corner. */
const FOX = { x: 0.5, y: 0.62, wide: 0.42 }, NOTE = { x: 0.195, y: 0.24, wide: 0.39 }, REPLY = { x: 0.16, y: 0.215, wide: 0.32 };
function Serve() {
  const { t } = useScene(), { told } = facts, from = 2.2, at = (moment: number) => from + moment, page = { x: 260, y: 290, w: 1400, h: 660 };
  const before = 11.4, after = 12.9, walks = 14.7, replied = at(told.mended), light = Math.min(rise(t, at(told.pointed) + 0.3, 0.6), 1 - rise(t, before - 0.15, 0.15)), card = mix(0.312, 0.24, rise(t, at(told.sent), 0.3));
  return (
    <Problem says="Explaining a bug takes longer than fixing it" command="mj serve ." from={from} note={t < replied ? "The bug is planted for this film" : t < before ? "The reply is scripted, and the wait is cut short" : "The bug is planted for this film"}>
      <Page {...page} t={t} shots={t < before ? [{ at: 0, ...FOX }, { at: at(told.pointed) + 0.25, ...NOTE }, { at: replied - 0.3, ...REPLY }] : [{ at: 0, ...FOX }, { at: walks, x: 0.5, y: 0.53, wide: 0.6 }]}>
        <Clip src="serve-note.mp4" cuts={[{ at: from, from: 0, until: before }, { at: after, from: told.walks + 0.56 - (walks - after) }]} />
        {t >= before && t < after && <Still src="serve-note.mp4" at={0.5} />}
        <div style={{ position: "absolute", left: "0.8%", top: "8.4%", width: "25.9%", height: `${card * 100}%`, borderRadius: 20, boxShadow: "0 0 0 4000px #050810b8", opacity: light }} />
      </Page>
      <Tag x={page.x + 28} y={page.y + 26} colour={C.bad} show={during(t, before + 0.05, after, 0.15)}>Before</Tag>
      <Tag x={page.x + 28} y={page.y + 26} colour={C.slime} show={rise(t, after, 0.15)}>After</Tag>
    </Problem>
  );
}

const BUTTONS: Record<string, { x: number; y: number }> = { START: { x: 1, y: -0.21 }, UP: { x: -1, y: 0.02 }, DOWN: { x: -1, y: 0.28 } };
/** How long a button's name stays once the watch says it is up again. */
const LINGERS = 0.45;
function Controller() {
  const { t } = useScene(), from = 2.2, watch = { x: 470, y: 585, size: 460 }, page = { x: 880, y: 290, w: 940, h: 590 };
  return (
    <Problem says="A mouse doesn’t feel like a watch" command="mj serve . --controller" from={from} note="The watch is simulated here" tint="#1d5a4a">
      <Watch {...watch}>
        <Clip src="link.mp4" cuts={[{ at: from, from: 0 }]} />
        {/* The link's speed and the count of what it sent are the simulation's, so they are covered. */}
        <div style={{ position: "absolute", left: "20%", width: "60%", top: "45%", height: "18%", background: "#071429" }} />
      </Watch>
      <Page {...page} t={t} shots={[{ at: 0, x: 0.5, y: 0.48, wide: 0.74 }]}><Clip src="serve-play.mp4" cuts={[{ at: from, from: 0 }]} /></Page>
      {facts.pressed.map((press) => {
        const since = t - from - press.at, down = press.until - press.at, on = since < 0 ? 0 : 1 - rise(since, down + LINGERS - 0.2, 0.2);
        if (on <= 0) return null;
        const { x, y } = BUTTONS[press.button]!, px = watch.x + x * Math.sqrt(0.25 - y * y) * watch.size * 1.18, py = watch.y + y * watch.size;
        return (
          <div key={press.at} style={{ opacity: on }}>
            <div style={{ position: "absolute", left: px - 36, top: py - 36, width: 72, height: 72, borderRadius: 40, background: since < down ? C.slime : "none", border: `6px solid ${C.slime}`, boxSizing: "border-box" }} />
            <Text x={px + x * 50} y={py - 32} size={50} weight={800} colour={C.slime} align={x < 0 ? "right" : "left"}>{press.button}</Text>
          </div>
        );
      })}
      <Text x={watch.x} y={892} size={42} weight={800} align="center">Your watch</Text>
      <Text x={page.x + page.w / 2} y={892} size={42} weight={800} align="center">Your browser</Text>
    </Problem>
  );
}

const WALL = { x: 140, y: 296, cell: 205 }, CRASHED = { column: 3, row: 1 }, CRASH_CLIP = { src: "crash/crashed.mp4", ends: 3.8 }, SKIPPED = 0.6;
function Verify() {
  const { t } = useScene(), begins = 2.1, crash = begins + CRASH_CLIP.ends - SKIPPED, out = rise(t, crash + 0.5, 0.6), size = mix(197, 480, out), found = crash + 1.1, where = 8.6, presses = 10.8;
  const search = facts.crash.find((l) => l.startsWith("search"))!, ways = Number(/over (\d+) paths/.exec(search)![1]).toLocaleString("en-GB");
  const [, what] = /^crash +(.*?):/.exec(facts.crash.find((l) => l.startsWith("crash"))!)!, place = /([^/]+:\d+)\)$/.exec(facts.crash.find((l) => l.startsWith("at "))!)![1]!, again = /"(.*)"/.exec(facts.crash.find((l) => l.startsWith("mj run"))!)![1]!;
  const cell = { x: WALL.x + (CRASHED.column + 0.5) * WALL.cell, y: WALL.y + (CRASHED.row + 0.5) * WALL.cell }, spot = { x: mix(cell.x, 420, out), y: mix(cell.y, 605, out) };
  return (
    <Problem says="I can’t test every button press" command="mj verify ." from={begins} note="The bug is planted in this demo game" tint="#5c1f2e">
      <At x={WALL.x} y={WALL.y} w={WALL.cell * 8} h={WALL.cell * 3} style={{ opacity: (1 - out) * mix(1, 0.4, rise(t, crash, 0.3)), mask: `radial-gradient(circle, #000 ${WALL.cell * 0.485}px, transparent ${WALL.cell * 0.49}px) 0 0 / ${WALL.cell}px ${WALL.cell}px` }}><Clip src="crash-wall.mp4" cuts={[{ at: begins, from: SKIPPED }]} /></At>
      {t >= crash && <>
        <Watch {...spot} size={size} body={out}><Still src={CRASH_CLIP.src} at={CRASH_CLIP.ends - 0.1} /></Watch>
        <div style={{ position: "absolute", left: spot.x - size / 2 - 5, top: spot.y - size / 2 - 5, width: size + 10, height: size + 10, boxSizing: "border-box", borderRadius: "50%", border: `10px solid ${C.bad}` }} />
      </>}
      <div style={{ opacity: during(t, found, where, 0.3) }}>
        <Text x={790} y={400} size={150} weight={800} colour={C.bad}>1 crash found</Text>
        <Text x={796} y={610} size={60}>{`${ways} ways tried in 30 seconds`}</Text>
        <Text x={796} y={700} size={44} weight={400} colour={C.dim}>on a 32-thread computer</Text>
      </div>
      <div style={{ opacity: during(t, where, presses, 0.3) }}>
        <Text x={790} y={400} size={56} weight={800}>Where it crashes</Text>
        <Text x={790} y={510} size={76} mono weight={800} colour={C.bad}>{place}</Text>
        <Text x={790} y={630} size={50} mono weight={400} colour={C.dim}>{what}</Text>
      </div>
      <div style={{ opacity: rise(t, presses, 0.3) }}>
        <Text x={790} y={340} size={56} weight={800}>The presses that cause it</Text>
        <Text x={790} y={440} size={76} mono weight={800} colour={C.slime} style={{ lineHeight: 1.4 }}>{again.split("; ").join("\n")}</Text>
      </div>
    </Problem>
  );
}

function Web() {
  const { t } = useScene(), from = 2.4, phone = { x: 740, y: 300, w: 440, h: 952 };
  return (
    <Problem says="Nobody I know has this watch" command="mj web . game.html --build --release" from={from}>
      <AbsoluteFill style={{ mask: "linear-gradient(#000 900px, transparent 975px)" }}>
        <At x={phone.x - 15} y={phone.y - 15 + 300 * (1 - rise(t, from, 0.6))} w={phone.w + 30} h={phone.h + 30} style={{ borderRadius: 64, background: "#05070b", boxShadow: "0 0 0 3px #46536a, 0 40px 100px #000c", padding: 15, boxSizing: "border-box" }}>
          <div style={{ position: "relative", borderRadius: 50, overflow: "hidden", width: phone.w, height: phone.h }}><Clip src="phone.mp4" cuts={[{ at: from, from: 3 }]} /></div>
        </At>
      </AbsoluteFill>
    </Problem>
  );
}

const COMMANDS = [["mj run", "Your agent sees the watch"], ["mj perf", "See how fast it should run"], ["mj serve", "Point at a bug"], ["mj serve --controller", "Play with your own watch"], ["mj verify", "Find a crash"], ["mj web", "Share it with anyone"]] as const;
function End() {
  const { t, line } = useScene(), each = 0.6, first = 0.8, all = first + COMMANDS.length * each, address = line("end-works").at - 0.4, list = 1 - rise(t, address - 0.3, 0.3);
  return (
    <>
      <Backdrop />
      <div style={{ opacity: list }}>
        <Text x={960} y={100} size={96} weight={800} align="center" show={rise(t, 0.1, 0.4)}>{line("end-any").text}</Text>
        {COMMANDS.map(([command, about], i) => {
          const at = first + i * each, on = rise(t, at, 0.35), lit = Math.max(1 - rise(t, at + each, 0.35), rise(t, all, 0.4));
          return (
            <Card key={command} x={110 + (i % 2) * 870} y={300 + Math.floor(i / 2) * 214} w={830} h={186} show={on} style={{ opacity: on * mix(0.45, 1, lit) }}>
              <Text x={40} y={20} size={56} mono colour={C.slime}>{command}</Text>
              <Text x={40} y={104} size={44} weight={400}>{about}</Text>
            </Card>
          );
        })}
      </div>
      <Text x={960} y={330} size={170} weight={800} align="center" show={rise(t, address, 0.4)}><Mark size={170} t={t - address - 0.2} /></Text>
      <Text x={960} y={580} size={64} mono align="center" show={rise(t, address + 0.4, 0.4)}>github.com/sbrown345/monkeyjump</Text>
      <Text x={960} y={720} size={52} weight={400} align="center" show={rise(t, address + 0.8, 0.4)}>{line("end-works").text}</Text>
    </>
  );
}

export const LOOP: Record<string, SceneOf> = {
  open: { scene: Open }, run: { scene: Run }, perf: { scene: Perf }, serve: { scene: Serve }, controller: { scene: Controller }, verify: { scene: Verify }, web: { scene: Web }, end: { scene: End, joins: "after", writes: true },
};

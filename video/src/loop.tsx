// Film 3: what gets in the way of making a watch app, and the command that helps with each.
import type { ReactNode } from "react";
import { AbsoluteFill } from "remotion";
import facts from "./generated/facts.json";
import { type SceneOf, useScene } from "./film.tsx";
import { At, Backdrop, C, Card, Clip, type Cut, MONO, Mark, Picture, SANS, Still, Text, Watch, mix, rise } from "./look.tsx";

const LETTERS_A_SECOND = 45, TYPED_AT = 0.45, RESULT_AT = 1;

/** Every problem looks the same: the developer's words, one command, and the result below y = 260. */
function Problem({ says, command, tint, children }: { says: string; command: string; tint?: string; children: ReactNode }) {
  const { t } = useScene(), typed = Math.max(0, Math.floor((t - TYPED_AT) * LETTERS_A_SECOND));
  return (
    <>
      <Backdrop tint={tint} />
      <Text x={960} y={34} size={64} weight={800} align="center" show={rise(t, 0, 0.3)}>{`“${says}”`}</Text>
      <div style={{ position: "absolute", left: 0, right: 0, top: 138, display: "flex", justifyContent: "center", opacity: rise(t, 0.2, 0.25) }}>
        <div style={{ padding: "13px 34px", borderRadius: 16, background: C.well, border: `2px solid ${C.slime}`, fontFamily: MONO, fontWeight: 700, fontSize: 42, lineHeight: 1.3, whiteSpace: "pre", color: C.text }}>
          <span style={{ color: C.slime }}>$ </span>{command.slice(0, typed)}<span style={{ opacity: 0 }}>{command.slice(typed)}</span>
        </div>
      </div>
      <AbsoluteFill style={{ opacity: rise(t, RESULT_AT, 0.35) }}>{children}</AbsoluteFill>
    </>
  );
}

/** Part of a filmed browser page, in a window. `left`, `top` and `wide` are parts of the page. */
function Page({ x, y, w, h, src, cuts, left, top, wide }: { x: number; y: number; w: number; h: number; src: string; cuts: Cut[]; left: number; top: number; wide: number }) {
  const width = w / wide, height = (width * 9) / 16;
  return <Card x={x} y={y} w={w} h={h}><At x={-left * width} y={-top * height} w={width} h={height}><Clip src={src} cuts={cuts} /></At></Card>;
}

const APPS = [["app-station.mp4", 1], ["clip-tilewind-3d.mp4", 2], ["app-steps.mp4", 1], ["clip-polarity.mp4", 3], ["app-tinker.mp4", 1]] as const;
function Open() {
  const { t, line, beat } = useScene(), helps = beat("open", 2) - 0.1;
  return (
    <>
      <Backdrop />
      <Text x={960} y={110} size={72} weight={800} align="center" show={rise(t, 0.1, 0.4)}>Making something for a Garmin watch?</Text>
      {APPS.map(([src, from], i) => {
        const on = rise(t, 0.2 + i * 0.12, 0.5);
        return <div key={src} style={{ opacity: on }}><Watch x={240 + i * 360} y={mix(500, 460, on)} size={280}><Clip src={src} cuts={[{ at: 0, from }]} /></Watch></div>;
      })}
      <Text x={960} y={690} size={104} weight={800} align="center" show={rise(t, helps, 0.4)}><Mark size={104} t={t - helps - 0.1} /></Text>
      <Text x={960} y={842} size={42} weight={400} colour={C.dim} align="center" show={rise(t, line("open").end - 0.2, 0.4)}>A Garmin watch simulator. Its command is mj.</Text>
    </>
  );
}

const PRESSES = ["00349193-out_s2-flash", "00358305-out_s5-duck", "00359541-out_s7-swing", "00359945-out_s8-perfect"].map((name) => `agent-${name}.png`), MENDED = "agent-00469030-out_b2-impact.png";
function Run() {
  const { t } = useScene(), looks = 4.1, fixes = 6.4, again = 7.7, watch = { x: 1400, y: 592, size: 560 };
  const shown = t >= again ? MENDED : PRESSES[Math.min(3, Math.max(0, Math.floor((t - 1.7) / 0.65)))]!;
  const step = (y: number, at: number, until: number, what: string, about: string) => {
    const on = rise(t, at, 0.35), now = 1 - 0.5 * rise(t, until, 0.35);
    return (
      <div style={{ opacity: on * now }}>
        <Text x={130} y={y} size={50} weight={800}>{what}</Text>
        <Text x={130} y={y + 66} size={33} weight={400} colour={C.dim}>{about}</Text>
      </div>
    );
  };
  return (
    <Problem says="My agent can’t see the watch" command={'mj run . "press enter; wait 2s; shot look.png"'} tint="#4a1f5c">
      {step(300, RESULT_AT, looks, "It presses the buttons", "Start, duck, hit back")}
      {step(476, looks, fixes, "It looks at the screen", "There’s a black gap in the roof")}
      {step(652, fixes, 99, "It fixes the bug", "And runs it again to check")}
      <Text x={130} y={858} size={28} weight={400} colour={C.dim}>From a recorded agent session, shortened</Text>
      <Watch {...watch}>{[...PRESSES, MENDED].map((src) => <Picture key={src} src={src} style={{ position: "absolute", width: "100%", visibility: src === shown ? "visible" : "hidden" }} />)}</Watch>
      <div style={{ position: "absolute", left: watch.x - 22, top: watch.y + 203, width: 220, height: 78, borderRadius: 50, border: `7px solid ${C.bad}`, boxShadow: "0 0 0 4px #0009", opacity: rise(t, looks + 0.2, 0.25) * (1 - rise(t, again - 0.1, 0.1)) }} />
    </Problem>
  );
}

function Perf() {
  const { t } = useScene();
  const side = (x: number, at: number, name: string, fps: string, colour: string, src: string) => (
    <div style={{ opacity: rise(t, at, 0.4) }}>
      <Watch x={x} y={468} size={360}><Clip src={src} cuts={[{ at: 0, from: 0.5 }]} /></Watch>
      <Text x={x} y={684} size={38} weight={600} colour={colour} align="center">{name}</Text>
      <Text x={x} y={724} size={116} weight={800} colour={colour} align="center">{fps}<span style={{ fontSize: 46, color: C.dim }}> fps</span></Text>
    </div>
  );
  return (
    <Problem says="It was smooth in the simulator, then slow on my wrist" command="mj perf ." tint="#3b1d5e">
      {side(380, RESULT_AT, "Garmin’s simulator", "40", C.text, "clip-rift-runner.mp4")}
      {side(960, 1.5, "mj predicts", "11.6", C.slime, "clip-rift-runner-11fps.mp4")}
      {side(1540, 3, "On the watch", "11", C.text, "clip-rift-runner-11fps.mp4")}
      <Text x={960} y={886} size={28} weight={400} colour={C.dim} align="center" show={rise(t, 3, 0.4)}>Rift Runner’s first build, on a fēnix 9 Pro</Text>
    </Problem>
  );
}

function Serve() {
  const { t } = useScene(), at = (moment: number) => RESULT_AT + moment, { told } = facts;
  const says = (y: number, from: number, until: number, words: string) => <Text x={1330} y={y} size={50} weight={800} width={520} show={rise(t, from, 0.35)} style={{ opacity: rise(t, from, 0.35) * (1 - 0.5 * rise(t, until, 0.35)) }}>{words}</Text>;
  return (
    <Problem says="Explaining a bug takes longer than fixing it" command="mj serve .">
      <Page x={80} y={262} w={1180} h={660} src="serve-note.mp4" cuts={[{ at: RESULT_AT, from: 0 }]} left={0} top={0} wide={0.93} />
      {says(290, RESULT_AT, at(told.sent), "Press N and point at what’s wrong")}
      {says(476, at(told.sent) - 0.1, at(told.mended), "Your agent gets that exact moment")}
      {says(662, at(told.mended), 99, "The fixed build arrives, right where you were")}
      <Text x={1330} y={872} size={28} weight={400} colour={C.dim} show={rise(t, at(told.mended), 0.4)}>The wait is cut short here</Text>
    </Problem>
  );
}

const BUTTONS: Record<string, { name: string; x: number; y: number }> = { Enter: { name: "START", x: 1, y: -0.21 }, ArrowUp: { name: "UP", x: -1, y: 0.02 }, ArrowDown: { name: "DOWN", x: -1, y: 0.28 } };
function Controller() {
  const { t } = useScene(), from = 1.4, watch = { x: 480, y: 560, size: 440 }, page = { x: 960, y: 262, w: 860, h: 596 };
  return (
    <Problem says="A mouse doesn’t feel like a watch" command="mj serve . --controller" tint="#1d5a4a">
      <Watch {...watch}><Clip src="link.mp4" cuts={[{ at: 0, from: 0, until: from }, { at: from, from: 0 }]} /></Watch>
      <Page {...page} src="serve-play.mp4" cuts={[{ at: 0, from: 0, until: from }, { at: from, from: 0 }]} left={0.165} top={0.082} wide={0.7} />
      {facts.pressed.map((press) => {
        const since = t - from - press.at, { name, x, y } = BUTTONS[press.key]!, on = rise(since, -0.08, 0.1) * (1 - rise(since, 0.3, 0.25));
        if (on <= 0) return null;
        const px = watch.x + x * Math.sqrt(0.25 - y * y) * watch.size * 1.18, py = watch.y + y * watch.size, along = rise(since, 0, 0.3);
        return (
          <div key={press.at} style={{ opacity: on }}>
            <div style={{ position: "absolute", left: px - 32, top: py - 32, width: 64, height: 64, borderRadius: 40, background: `${C.slime}66`, border: `5px solid ${C.slime}`, boxSizing: "border-box" }} />
            <Text x={px + x * 48} y={py - 27} size={40} weight={800} colour={C.slime} align={x < 0 ? "right" : "left"}>{name}</Text>
            <div style={{ position: "absolute", left: mix(watch.x + 290, page.x - 20, along), top: watch.y + 60, width: 24, height: 24, borderRadius: 20, background: C.slime }} />
          </div>
        );
      })}
      <Text x={watch.x} y={864} size={40} weight={800} align="center">Your watch</Text>
      <Text x={page.x + page.w / 2} y={864} size={40} weight={800} align="center">Your browser</Text>
    </Problem>
  );
}

const WALL = { x: 120, y: 268, cell: 210 }, CRASHED = { column: 3, row: 1 }, CRASH_CLIP = { src: "crash/crashed.mp4", ends: 3.8 };
function Verify() {
  const { t } = useScene(), crash = RESULT_AT + CRASH_CLIP.ends, out = rise(t, crash + 0.35, 0.6), size = mix(202, 520, out);
  const search = facts.crash.find((l) => l.startsWith("search"))!, ways = Number(/over (\d+) paths/.exec(search)![1]).toLocaleString("en-GB");
  const [, what] = /^crash +(.*?):/.exec(facts.crash.find((l) => l.startsWith("crash"))!)!, where = facts.crash.find((l) => l.startsWith("at "))!, again = /"(.*)"/.exec(facts.crash.find((l) => l.startsWith("mj run"))!)![1]!;
  const from = { x: WALL.x + (CRASHED.column + 0.5) * WALL.cell, y: WALL.y + (CRASHED.row + 0.5) * WALL.cell }, place = { x: mix(from.x, 400, out), y: mix(from.y, 592, out) };
  return (
    <Problem says="I can’t test every button press" command="mj verify ." tint="#5c1f2e">
      <At x={WALL.x} y={WALL.y} w={WALL.cell * 8} h={WALL.cell * 3} style={{ opacity: 1 - out, mask: `radial-gradient(circle, #000 ${WALL.cell * 0.485}px, transparent ${WALL.cell * 0.49}px) 0 0 / ${WALL.cell}px ${WALL.cell}px` }}><Clip src="crash-wall.mp4" cuts={[{ at: RESULT_AT, from: 0 }]} /></At>
      {t >= crash && <>
        <Watch {...place} size={size} body={out}><Still src={CRASH_CLIP.src} at={CRASH_CLIP.ends - 0.1} /></Watch>
        <div style={{ position: "absolute", left: place.x - size / 2 - 5, top: place.y - size / 2 - 5, width: size + 10, height: size + 10, boxSizing: "border-box", borderRadius: "50%", border: `9px solid ${C.bad}` }} />
      </>}
      <div style={{ opacity: rise(t, crash + 0.85, 0.4) }}>
        <Text x={780} y={296} size={76} weight={800} colour={C.bad}>1 crash found</Text>
        <Text x={780} y={400} size={40} weight={400}>{`${ways} ways tried in 30 seconds`}</Text>
        <Card x={780} y={490} w={1060} h={270} style={{ background: C.well, boxSizing: "border-box", padding: "26px 32px", fontFamily: MONO, fontSize: 30, lineHeight: 1.55, whiteSpace: "pre", color: C.dim }}>
          <div style={{ color: C.bad, fontWeight: 700 }}>{what}</div>
          <div>{where.replace(/^at .*\((.*)\)$/, "$1")}</div>
          <div style={{ fontFamily: SANS, color: C.text, marginTop: 26 }}>The presses that cause it:</div>
          <div style={{ color: C.slime, fontWeight: 700 }}>{again}</div>
        </Card>
        <Text x={780} y={790} size={28} weight={400} colour={C.dim}>A bug planted in the Firebridge demo, on a 32-thread computer</Text>
      </div>
    </Problem>
  );
}

function Web() {
  const { t } = useScene(), phone = { x: 1190, y: 268, w: 326, h: 650 };
  return (
    <Problem says="Nobody I know has this watch" command="mj web . game.html --build --release">
      <Text x={250} y={420} size={92} weight={800}>One web page.</Text>
      <Text x={250} y={536} size={92} weight={800} show={rise(t, 1.7, 0.4)}>Any phone.</Text>
      <Text x={254} y={680} size={38} weight={400} colour={C.dim} show={rise(t, 2.6, 0.4)}>Touch, keyboard and sound. Nothing to install.</Text>
      <At x={phone.x - 13} y={phone.y - 13 + 300 * (1 - rise(t, RESULT_AT, 0.6))} w={phone.w + 26} h={phone.h + 26} style={{ borderRadius: 54, background: "#05070b", boxShadow: "0 0 0 3px #46536a, 0 40px 100px #000c", padding: 13, boxSizing: "border-box" }}>
        <div style={{ position: "relative", borderRadius: 42, overflow: "hidden", width: phone.w, height: phone.h }}><Clip src="phone.mp4" style={{ objectFit: "cover", objectPosition: "50% 0" }} cuts={[{ at: 0, from: 0 }]} /></div>
      </At>
    </Problem>
  );
}

const COMMANDS = [["mj run", "Your agent sees the watch"], ["mj perf", "Real speed, before the wrist"], ["mj serve", "Point at a bug"], ["mj serve --controller", "Play with your own watch"], ["mj verify", "Find the crash"], ["mj web", "Share it with anyone"]] as const;
function End() {
  const { t, beat } = useScene();
  return (
    <>
      <Backdrop />
      <Text x={960} y={64} size={72} weight={800} align="center" show={rise(t, 0.1, 0.4)}>Use one, or all of them.</Text>
      {COMMANDS.map(([command, about], i) => (
        <Card key={command} x={150 + (i % 2) * 830} y={204 + Math.floor(i / 2) * 164} w={790} h={140} show={rise(t, 0.3 + i * 0.08, 0.4)}>
          <Text x={36} y={16} size={42} mono colour={C.slime}>{command}</Text>
          <Text x={36} y={78} size={33} weight={400}>{about}</Text>
        </Card>
      ))}
      <Text x={960} y={712} size={44} weight={600} align="center" show={rise(t, beat("end", 2) - 0.1, 0.4)}>It works with the app you already have.</Text>
      <Text x={960} y={796} size={62} weight={800} align="center" show={rise(t, beat("end", 2) + 0.5, 0.4)}><Mark size={62} t={t - beat("end", 2) - 0.7} /></Text>
      <Text x={960} y={886} size={38} mono align="center" show={rise(t, beat("end", 2) + 0.7, 0.4)}>github.com/sbrown345/monkeyjump</Text>
    </>
  );
}

export const LOOP: Record<string, SceneOf> = {
  open: { scene: Open }, run: { scene: Run }, perf: { scene: Perf }, serve: { scene: Serve }, controller: { scene: Controller }, verify: { scene: Verify }, web: { scene: Web }, end: { scene: End, joins: "after" },
};

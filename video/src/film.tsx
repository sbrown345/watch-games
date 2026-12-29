import { createContext, type ComponentType, useContext } from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { FPS, type FilmName, type Part, length, parts, subtitles } from "./timing.ts";
import { C, Face, Mixed, SANS, Text, mix, rise } from "./look.tsx";

const Playing = createContext<Part | null>(null);
/** Seconds into the scene, its length, and when each line and each pause in it falls. */
export function useScene() {
  const part = useContext(Playing)!, t = useCurrentFrame() / FPS;
  const line = (id: string) => {
    const found = part.lines[id];
    if (!found) throw new Error(`the scene ${part.name} has no line ${id}`);
    return found;
  };
  return { t, seconds: part.seconds, line, beat: (id: string, n: number) => line(id).beats[n] ?? line(id).at };
}

/** A scene that starts or ends on the same picture as its neighbour isn't faded on that side.
 *  `writes` is a scene that writes the words in its own picture, so a silent film doesn't show them again. */
export interface SceneOf { scene: ComponentType; joins?: "before" | "after" | "both"; writes?: boolean }

function Fade({ frames, joins, children }: { frames: number; joins?: SceneOf["joins"]; children: React.ReactNode }) {
  const f = useCurrentFrame(), before = joins === "before" || joins === "both", after = joins === "after" || joins === "both";
  const opacity = Math.min(before ? 1 : interpolate(f, [0, 9], [0, 1], { extrapolateRight: "clamp" }), after ? 1 : interpolate(f, [frames - 8, frames], [1, 0], { extrapolateLeft: "clamp" }));
  return <AbsoluteFill style={{ opacity }}>{children}</AbsoluteFill>;
}

export const CARD_IN = 0.35;
const OUT = 0.4, WIDE = 1920, TALL = 1080, WAVE = 46;
/** One side of the sheet of slime, from the top to the bottom. */
const side = (x: number, t: number, down: boolean) => Array.from({ length: 37 }, (_, i) => {
  const y = ((down ? i : 36 - i) / 36) * TALL;
  return `${(x + Math.sin(y / 74 + t * 5) * WAVE + Math.sin(y / 31 - t * 7) * WAVE * 0.35).toFixed(1)}px ${y}px`;
});
/** A chapter's title, on a slime that slides over the end of one scene and off the start of the next. */
function Card({ title, under, number, of, seconds }: { title: string; under: string; number: number; of: number; seconds: number }) {
  const t = useCurrentFrame() / FPS, past = WAVE * 1.4, head = mix(-past, WIDE + past, rise(t, 0, CARD_IN)), tail = mix(-past, WIDE + past, rise(t, seconds - OUT, OUT));
  const words = rise(t, CARD_IN * 0.6, 0.35), blink = 1 - Math.min(1, Math.abs(t - 1.25) / 0.09), land = Math.max(0, t - CARD_IN), wobble = Math.exp(-land * 5) * Math.sin(land * 22) * 0.09;
  return (
    <AbsoluteFill style={{ background: C.slime, clipPath: `polygon(${[...side(head, t, true), ...side(tail, t, false)].join(",")})` }}>
      <svg viewBox="-14 -11.5 28 21.5" style={{ position: "absolute", left: 1230, top: 560, width: 760, overflow: "visible", transformOrigin: "50% 100%", transform: `rotate(-6deg) scale(${1 + wobble}, ${1 - wobble})` }}><Face shut={Math.max(0, blink)} /></svg>
      <Text x={160} y={330} size={38} weight={800} colour={C.back} show={words} style={{ opacity: words * 0.7 }}>{`${number} of ${of}`}</Text>
      <Text x={154} y={376} size={150} weight={800} colour={C.back} show={words}>{title}</Text>
      <Text x={160} y={590} size={52} weight={800} colour={C.back} show={words} style={{ fontWeight: 500 }}>{under}</Text>
    </AbsoluteFill>
  );
}

/** The words that will be said now. They stay until the next ones, or the end of the scene. */
function Words({ film, scenes }: { film: FilmName; scenes: Record<string, SceneOf> }) {
  const f = useCurrentFrame(), t = f / FPS, part = parts(film).findLast((p) => f >= p.from)!;
  const now = scenes[part.name]!.writes ? undefined : subtitles(film).findLast((c) => t >= c.from && c.from >= part.from / FPS);
  if (!now) return null;
  const show = Math.min(rise(t, now.from, 0.25), 1 - rise(f, part.from + part.frames - 8, 8));
  return <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 28, opacity: show }}><span style={{ color: "#fff", font: `600 52px/1.35 ${SANS}`, textAlign: "center" }}>{now.text}</span></AbsoluteFill>;
}

/** `silent` is a film with no voice yet: it makes no sound and shows its words. `mixed` is a file with the whole film's sound in it, which a web page plays in place of the pieces. */
export function Film({ film, scenes, music, from = 0, mixed, silent }: { film: FilmName; scenes: Record<string, SceneOf>; music: string; from?: number; mixed?: string; silent?: boolean }) {
  const all = parts(film), total = length(film), f = useCurrentFrame();
  return (
    <Mixed.Provider value={!!mixed}><AbsoluteFill style={{ background: C.back }}>
      {all.map((part) => {
        const found = scenes[part.name];
        if (!found) throw new Error(`no scene is called ${part.name}`);
        const Scene = found.scene;
        return (
          <Sequence key={part.name} name={part.name} from={part.from} durationInFrames={part.frames}>
            <Playing.Provider value={part}><Fade frames={part.frames} joins={found.joins}><Scene /></Fade></Playing.Provider>
            {!mixed && !silent && Object.entries(part.lines).map(([id, line]) => (
              <Sequence key={id} name={id} from={Math.round(line.at * FPS)}><Audio src={staticFile(`voice/${film}/${id}.wav`)} volume={1.5} /></Sequence>
            ))}
          </Sequence>
        );
      })}
      {all.map(({ chapter, from: start }) => {
        if (!chapter) return null;
        const seconds = CARD_IN + chapter.card + OUT;
        return <Sequence key={chapter.title} name={chapter.title} from={start - Math.round((CARD_IN + chapter.card) * FPS)} durationInFrames={Math.round(seconds * FPS)}><Card {...chapter} of={all.filter((p) => p.chapter).length} seconds={seconds} /></Sequence>;
      })}
      {silent ? <Words film={film} scenes={scenes} /> : mixed ? <Audio src={staticFile(mixed)} pauseWhenBuffering /> : <Sequence from={Math.round(from * FPS)} name="music">
        <Audio loop src={staticFile(`footage/${music}`)} volume={() => 0.1 * interpolate(f, [from * FPS, from * FPS + 60, total - 75, total - 5], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} />
      </Sequence>}
    </AbsoluteFill></Mixed.Provider>
  );
}

// A film is a script: each line is spoken in turn, and a scene lasts as long as its lines.
import { createContext, type ComponentType, useContext } from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import voice from "./generated/voice.json";
import { C, Text, rise } from "./look.tsx";

export const FPS = 30;
export type FilmName = keyof typeof voice;
interface Line { at: number; end: number; beats: number[]; text: string }
interface Part { name: string; chapter?: { title: string; under: string; card: number; number: number }; from: number; frames: number; seconds: number; lines: Record<string, Line> }

export function parts(film: FilmName): Part[] {
  const out: Part[] = [];
  let clock = 0, number = 0;
  for (const line of voice[film]) {
    let part = out.at(-1);
    clock += line.card;
    if (part?.name !== line.scene) out.push(part = { name: line.scene, chapter: line.chapter ? { title: line.chapter, under: line.under, card: line.card, number: ++number } : undefined, from: Math.round(clock * FPS), frames: 0, seconds: 0, lines: {} });
    const at = part.seconds + line.lead;
    part.lines[line.id] = { at, end: at + line.seconds, beats: line.beats.map((b) => at + b), text: line.text };
    part.seconds = at + line.seconds + line.gap;
    clock += line.lead + line.seconds + line.gap;
    part.frames = Math.round(clock * FPS) - part.from;
  }
  return out;
}
export const length = (film: FilmName) => { const last = parts(film).at(-1)!; return last.from + last.frames; };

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

/** A scene that starts or ends on the same picture as its neighbour isn't faded on that side. */
export interface SceneOf { scene: ComponentType; joins?: "before" | "after" | "both" }

function Fade({ frames, joins, children }: { frames: number; joins?: SceneOf["joins"]; children: React.ReactNode }) {
  const f = useCurrentFrame(), before = joins === "before" || joins === "both", after = joins === "after" || joins === "both";
  const opacity = Math.min(before ? 1 : interpolate(f, [0, 9], [0, 1], { extrapolateRight: "clamp" }), after ? 1 : interpolate(f, [frames - 8, frames], [1, 0], { extrapolateLeft: "clamp" }));
  return <AbsoluteFill style={{ opacity }}>{children}</AbsoluteFill>;
}

const IN = 0.35, OUT = 0.4;
/** A chapter's title, on a sheet of colour that slides over the end of one scene and off the start of the next. */
function Card({ title, under, number, of, seconds }: { title: string; under: string; number: number; of: number; seconds: number }) {
  const t = useCurrentFrame() / FPS, left = 1 - rise(t, 0, IN), right = rise(t, seconds - OUT, OUT), words = rise(t, IN * 0.6, 0.35);
  return (
    <AbsoluteFill style={{ background: "linear-gradient(120deg, #0f8f83, #0b5f6b)", clipPath: `inset(0 ${left * 100}% 0 ${right * 100}%)` }}>
      <Text x={160} y={350} size={34} weight={600} colour="#a7f3e8" show={words}>{`${number} of ${of}`}</Text>
      <Text x={156} y={400} size={138} weight={800} colour="#fff" show={words}>{title}</Text>
      <Text x={160} y={600} size={50} weight={400} colour="#d5fbf5" show={words}>{under}</Text>
    </AbsoluteFill>
  );
}

export function Film({ film, scenes, music, from = 0 }: { film: FilmName; scenes: Record<string, SceneOf>; music: string; from?: number }) {
  const all = parts(film), total = length(film), f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: C.back }}>
      {all.map((part) => {
        const found = scenes[part.name];
        if (!found) throw new Error(`no scene is called ${part.name}`);
        const Scene = found.scene;
        return (
          <Sequence key={part.name} name={part.name} from={part.from} durationInFrames={part.frames}>
            <Playing.Provider value={part}><Fade frames={part.frames} joins={found.joins}><Scene /></Fade></Playing.Provider>
            {Object.entries(part.lines).map(([id, line]) => (
              <Sequence key={id} name={id} from={Math.round(line.at * FPS)}><Audio src={staticFile(`voice/${film}/${id}.wav`)} volume={1.5} /></Sequence>
            ))}
          </Sequence>
        );
      })}
      {all.map(({ chapter, from: start }) => {
        if (!chapter) return null;
        const seconds = IN + chapter.card + OUT;
        return <Sequence key={chapter.title} name={chapter.title} from={start - Math.round((IN + chapter.card) * FPS)} durationInFrames={Math.round(seconds * FPS)}><Card {...chapter} of={all.filter((p) => p.chapter).length} seconds={seconds} /></Sequence>;
      })}
      <Sequence from={Math.round(from * FPS)} name="music">
        <Audio loop src={staticFile(`footage/${music}`)} volume={() => 0.1 * interpolate(f, [from * FPS, from * FPS + 60, total - 75, total - 5], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} />
      </Sequence>
    </AbsoluteFill>
  );
}

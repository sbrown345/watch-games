// A film is a script: each line is spoken in turn, and a scene lasts as long as its lines.
import { createContext, type ComponentType, useContext } from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import voice from "./generated/voice.json";
import { C } from "./look.tsx";

export const FPS = 30;
export type FilmName = keyof typeof voice;
interface Line { at: number; end: number; beats: number[]; text: string }
interface Part { name: string; from: number; frames: number; seconds: number; lines: Record<string, Line> }

export function parts(film: FilmName): Part[] {
  const out: Part[] = [];
  let clock = 0;
  for (const line of voice[film]) {
    let part = out.at(-1);
    if (part?.name !== line.scene) out.push(part = { name: line.scene, from: Math.round(clock * FPS), frames: 0, seconds: 0, lines: {} });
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
      <Sequence from={Math.round(from * FPS)} name="music">
        <Audio loop src={staticFile(`footage/${music}`)} volume={() => 0.1 * interpolate(f, [from * FPS, from * FPS + 60, total - 75, total - 5], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} />
      </Sequence>
    </AbsoluteFill>
  );
}

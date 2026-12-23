// A film is a script: each line is spoken in turn, and a scene lasts as long as its lines.
import voice from "./generated/voice.json";

export const FPS = 30;
/** How much faster dev-layers-quick.mp4 runs. A browser stutters if it has to speed up a film this big by itself. */
export const QUICK = 3.2;
export type FilmName = keyof typeof voice;
interface Line { at: number; end: number; beats: number[]; text: string }
export interface Part { name: string; chapter?: { title: string; under: string; card: number; number: number }; from: number; frames: number; seconds: number; lines: Record<string, Line> }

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

/** The words as subtitles, a sentence at a time, in seconds. */
export function subtitles(film: FilmName) {
  return parts(film).flatMap((part) => Object.values(part.lines).flatMap((line) => {
    const sentences = line.text.match(/[^.?!]+[.?!]+(?:\d+)?[^.?!\s]*/g)?.map((s) => s.trim()) ?? [line.text], all = sentences.join("").length;
    let from = part.from / FPS + line.at;
    return sentences.map((text) => { const to = from + ((line.end - line.at) * text.length) / all, cue = { from, to, text }; from = to; return cue; });
  }));
}

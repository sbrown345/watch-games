// What everything in the films is made of: colours, type, watches, windows, terminals and cards.
import { loadFont as loadMono } from "@remotion/google-fonts/JetBrainsMono";
import { loadFont as loadSans } from "@remotion/google-fonts/Inter";
import type { CSSProperties, ReactNode } from "react";
import { AbsoluteFill, Freeze, Img, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";

export const SANS = loadSans("normal", { weights: ["400", "600", "800"], subsets: ["latin", "latin-ext"] }).fontFamily;
export const MONO = loadMono("normal", { weights: ["400", "700"], subsets: ["latin"] }).fontFamily;
export const C = { back: "#080c14", card: "#101826", edge: "#223046", text: "#eaf0f8", dim: "#93a3b8", teal: "#2dd4bf", app: "#60a5fa", screen: "#fbbf24", bad: "#fb7185" };
const FPS = 30;

export const smooth = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * t * (t * (6 * t - 15) + 10); };
/** 0 before `at`, 1 after `at + over`, eased. */
export const rise = (t: number, at: number, over = 0.5) => smooth((t - at) / over);
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const during = (t: number, from: number, to: number, over = 0.35) => Math.min(rise(t, from, over), 1 - rise(t, to - over, over));

export interface Cut { at: number; from: number; rate?: number; until?: number }
/** Footage, cut up: at a second of the scene, play from a second of the clip. */
export function Clip({ src, cuts = [{ at: 0, from: 0 }], volume = 0, style, crisp }: { src: string; cuts?: Cut[]; volume?: number | ((frame: number) => number); style?: CSSProperties; crisp?: boolean }) {
  return <>{cuts.map((cut, i) => {
    const from = Math.round(cut.at * FPS), until = cut.until ?? cuts[i + 1]?.at;
    return (
      <Sequence key={i} from={from} durationInFrames={until === undefined ? undefined : Math.max(1, Math.round(until * FPS) - from)} layout="none">
        <OffthreadVideo src={staticFile(`footage/${src}`)} startFrom={Math.round(cut.from * FPS)} playbackRate={cut.rate ?? 1} muted={!volume} volume={volume} style={{ display: "block", width: "100%", height: "100%", imageRendering: crisp ? "pixelated" : undefined, ...style }} />
      </Sequence>
    );
  })}</>;
}
/** One still from a clip. */
export function Still({ src, at, style, crisp }: { src: string; at: number; style?: CSSProperties; crisp?: boolean }) {
  return <Freeze frame={Math.round(at * FPS)}><OffthreadVideo muted src={staticFile(`footage/${src}`)} style={{ display: "block", width: "100%", height: "100%", imageRendering: crisp ? "pixelated" : undefined, ...style }} /></Freeze>;
}
export const Picture = ({ src, style, crisp }: { src: string; style?: CSSProperties; crisp?: boolean }) => <Img src={staticFile(`footage/${src}`)} style={{ display: "block", imageRendering: crisp ? "pixelated" : undefined, ...style }} />;

const At = ({ x, y, w, h, style, children }: { x: number; y: number; w: number; h: number; style?: CSSProperties; children?: ReactNode }) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, height: h, ...style }}>{children}</div>
);
export { At };

/** A watch around whatever is put in it. x and y are its middle, size is the screen's width. `body` fades the case away. */
export function Watch({ x, y, size, body = 1, square, ratio = 1, children, style }: { x: number; y: number; size: number; body?: number; square?: boolean; ratio?: number; children?: ReactNode; style?: CSSProperties }) {
  const rim = size * 0.075, h = size * ratio, corner = square ? size * 0.2 : size, button = (top: number, left: boolean) => (
    <div key={`${top}${left}`} style={{ position: "absolute", top: `${top}%`, [left ? "left" : "right"]: -rim * 1.28, width: rim * 0.5, height: size * 0.1, borderRadius: rim * 0.14, transform: `rotate(${left ? (50 - top) * 0.75 : (top - 50) * 0.75}deg)`, background: "linear-gradient(90deg,#3a4454,#1b222e)" }} />
  );
  return (
    <div style={{ position: "absolute", left: x - size / 2, top: y - h / 2, width: size, height: h, ...style }}>
      <div style={{ position: "absolute", inset: 0, opacity: body }}>
        {!square && [button(21, true), button(47, true), button(73, true), button(24, false), button(70, false)]}
        <div style={{ position: "absolute", inset: -rim, borderRadius: corner + rim, background: "linear-gradient(145deg,#4a5566,#1c2430 45%,#0d121b)", boxShadow: "0 30px 80px #000a, inset 0 2px 3px #ffffff40, inset 0 -3px 6px #0009" }} />
        <div style={{ position: "absolute", inset: -rim * 0.42, borderRadius: corner + rim, background: "#05070b", boxShadow: "inset 0 0 12px #000" }} />
      </div>
      <div style={{ position: "absolute", inset: 0, borderRadius: square ? corner : "50%", overflow: "hidden", background: "#000" }}>{children}</div>
    </div>
  );
}

export function Text({ x, y, size = 44, weight = 600, colour = C.text, mono, align = "left", show = 1, width, children, style }: { x: number; y: number; size?: number; weight?: number; colour?: string; mono?: boolean; align?: "left" | "center" | "right"; show?: number; width?: number; children: ReactNode; style?: CSSProperties }) {
  const shift = align === "center" ? "-50%" : align === "right" ? "-100%" : "0";
  return <div style={{ position: "absolute", left: x, top: y, width, fontFamily: mono ? MONO : SANS, fontSize: size, fontWeight: mono ? (weight > 500 ? 700 : 400) : weight, color: colour, textAlign: align, whiteSpace: width ? "normal" : "pre", lineHeight: 1.25, opacity: show, transform: `translate(${shift}, ${(1 - show) * 16}px)`, letterSpacing: mono ? 0 : size > 60 ? "-0.03em" : "-0.01em", ...style }}>{children}</div>;
}

export function Card({ x, y, w, h, show = 1, children, style }: { x: number; y: number; w: number; h: number; show?: number; children?: ReactNode; style?: CSSProperties }) {
  return <div style={{ position: "absolute", left: x, top: y, width: w, height: h, opacity: show, transform: `translateY(${(1 - show) * 24}px)`, background: C.card, border: `1px solid ${C.edge}`, borderRadius: 18, boxShadow: "0 24px 70px #0008", overflow: "hidden", ...style }}>{children}</div>;
}

export interface Typed { text: string; at: number; type?: boolean; colour?: string; bold?: boolean }
/** A terminal. Lines marked `type` are typed after a prompt, the others appear whole. */
export function Terminal({ x, y, w, h, t, lines, size = 27, show = 1, title }: { x: number; y: number; w: number; h: number; t: number; lines: Typed[]; size?: number; show?: number; title?: string }) {
  return (
    <Card x={x} y={y} w={w} h={h} show={show} style={{ background: "#0a101a" }}>
      <div style={{ height: 44, display: "flex", alignItems: "center", gap: 9, padding: "0 18px", borderBottom: `1px solid ${C.edge}`, fontFamily: SANS, fontSize: 18, color: C.dim }}>
        {["#3b4a61", "#3b4a61", "#3b4a61"].map((c, i) => <i key={i} style={{ width: 13, height: 13, borderRadius: 9, background: c }} />)}<span style={{ marginLeft: 10 }}>{title}</span>
      </div>
      <div style={{ padding: "18px 24px", fontFamily: MONO, fontSize: size, lineHeight: 1.55, color: C.text, whiteSpace: "pre" }}>
        {lines.filter((l) => t >= l.at).map((l, i) => {
          const typed = Math.floor((t - l.at) * 34), whole = !l.type || typed >= l.text.length;
          return <div key={i} style={{ color: l.colour ?? (l.type ? C.text : C.dim), fontWeight: l.bold || l.type ? 700 : 400, minHeight: "1.55em" }}>{l.type && <span style={{ color: C.teal }}>$ </span>}{whole ? l.text : l.text.slice(0, typed)}{!whole && <span style={{ background: C.teal, color: C.back }}> </span>}</div>;
        })}
      </div>
    </Card>
  );
}

export interface Shot { at: number; x: number; y: number; zoom: number }
/** Moves over a 1920 x 1080 picture: each shot puts the point x, y of it (0 to 1) in the middle. */
export function Camera({ t, shots, over = 0.8, children }: { t: number; shots: Shot[]; over?: number; children: ReactNode }) {
  let now = { ...shots[0]! };
  for (const shot of shots.slice(1)) { const k = rise(t, shot.at, over); now = { at: 0, x: mix(now.x, shot.x, k), y: mix(now.y, shot.y, k), zoom: Math.exp(mix(Math.log(now.zoom), Math.log(shot.zoom), k)) }; }
  const { x, y, zoom } = now, edge = 0.5 / Math.max(1, zoom), cx = Math.min(1 - edge, Math.max(edge, x)), cy = Math.min(1 - edge, Math.max(edge, y));
  return <AbsoluteFill style={{ transform: `scale(${zoom}) translate(${(0.5 - (zoom < 1 ? 0.5 : cx)) * 100}%, ${(0.5 - (zoom < 1 ? 0.5 : cy)) * 100}%)` }}>{children}</AbsoluteFill>;
}

export function Bar({ x, y, w, h = 34, colour, show = 1 }: { x: number; y: number; w: number; h?: number; colour: string; show?: number }) {
  return <div style={{ position: "absolute", left: x, top: y, width: Math.max(0, w * show), height: h, borderRadius: Math.min(8, h / 2), background: colour }} />;
}

export const Backdrop = ({ tint = "#13315c" }: { tint?: string }) => <AbsoluteFill style={{ background: `radial-gradient(ellipse 75% 80% at 50% 42%, ${tint}66, transparent), ${C.back}` }} />;
export function Mark({ size = 60 }: { size?: number }) {
  return <span style={{ display: "inline-flex", alignItems: "center", gap: size * 0.3 }}><Img src={staticFile("icon.svg")} style={{ height: size * 1.15 }} />monkeyjump</span>;
}
export const useSeconds = () => useCurrentFrame() / FPS;
export { interpolate };

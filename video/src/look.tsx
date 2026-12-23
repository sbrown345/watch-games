// What everything in the films is made of: colours, type, watches, windows, terminals and cards.
import { loadFont } from "@remotion/fonts";
import { type CSSProperties, type ReactNode, createContext, useContext } from "react";
import { AbsoluteFill, Easing, Freeze, Img, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";

// tools/fonts.ts puts these files in public/fonts.
const LATIN = "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD", REST = "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+1E00-1E9F";
const face = (family: string, file: string, weight: string) => {
  for (const [part, unicodeRange] of [["latin", LATIN], ["latin-ext", REST]] as const) void loadFont({ family, url: staticFile(`fonts/${file}-${part}.woff2`), weight, unicodeRange });
  return family;
};
export const SANS = `${face("Inter", "inter", "100 900")}, system-ui, sans-serif`;
export const MONO = `${face("JetBrains Mono", "jetbrains-mono", "100 800")}, monospace`;
export const ROUND = `${face("Fredoka", "fredoka", "300 700")}, ${SANS}`;
// monkeyjump's own colours, from its logo, web page and DevTools.
export const C = { back: "#0f172a", well: "#0a101f", card: "#18223a", edge: "#2b3854", text: "#eef2f8", dim: "#97a5bd", slime: "#a6e22e", app: "#60a5fa", screen: "#fbbf24", bad: "#fb7185" };
const FPS = 30;

export const smooth = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * t * (t * (6 * t - 15) + 10); };
/** 0 before `at`, 1 after `at + over`, eased. */
export const rise = (t: number, at: number, over = 0.5) => smooth((t - at) / over);
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const during = (t: number, from: number, to: number, over = 0.35) => Math.min(rise(t, from, over), 1 - rise(t, to - over, over));

/** Whether the film's whole sound is playing from one file, so its footage has to be quiet. */
export const Mixed = createContext(false);
export interface Cut { at: number; from: number; rate?: number; until?: number }
/** Footage, cut up: at a second of the scene, play from a second of the clip. */
export function Clip({ src, cuts = [{ at: 0, from: 0 }], volume = 0, style, crisp }: { src: string; cuts?: Cut[]; volume?: number | ((frame: number) => number); style?: CSSProperties; crisp?: boolean }) {
  const loud = !useContext(Mixed) && volume;
  return <>{cuts.map((cut, i) => {
    const from = Math.round(cut.at * FPS), until = cut.until ?? cuts[i + 1]?.at;
    return (
      <Sequence key={i} from={from} durationInFrames={until === undefined ? undefined : Math.max(1, Math.round(until * FPS) - from)}>
        <OffthreadVideo src={staticFile(`footage/${src}`)} startFrom={Math.round(cut.from * FPS)} playbackRate={cut.rate ?? 1} muted={!loud} volume={loud || 0} pauseWhenBuffering style={{ display: "block", width: "100%", height: "100%", imageRendering: crisp ? "pixelated" : undefined, ...style }} />
      </Sequence>
    );
  })}</>;
}
/** One still from a clip. */
export function Still({ src, at, style, crisp }: { src: string; at: number; style?: CSSProperties; crisp?: boolean }) {
  return <Freeze frame={Math.round(at * FPS)}><OffthreadVideo muted pauseWhenBuffering src={staticFile(`footage/${src}`)} style={{ display: "block", width: "100%", height: "100%", imageRendering: crisp ? "pixelated" : undefined, ...style }} /></Freeze>;
}
export const Picture = ({ src, style, crisp }: { src: string; style?: CSSProperties; crisp?: boolean }) => <Img pauseWhenLoading src={staticFile(`footage/${src}`)} style={{ display: "block", imageRendering: crisp ? "pixelated" : undefined, ...style }} />;

/** Pictures that take turns. All of them are loaded first, so a turn never waits. */
export const Turns = ({ srcs, now, style, crisp }: { srcs: string[]; now: number; style?: CSSProperties; crisp?: boolean }) => <>{srcs.map((src, i) => <Picture key={src} src={src} crisp={crisp} style={{ ...style, visibility: i === now ? "visible" : "hidden" }} />)}</>;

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
  return <div style={{ position: "absolute", left: x, top: y, width, fontFamily: mono ? MONO : weight >= 800 ? ROUND : SANS, fontSize: size, fontWeight: mono ? (weight > 500 ? 700 : 400) : Math.min(weight, 600), color: colour, textAlign: align, whiteSpace: width ? "normal" : "pre", lineHeight: 1.25, opacity: show, transform: `translate(${shift}, ${(1 - show) * 16}px)`, letterSpacing: mono || weight >= 800 ? 0 : size > 60 ? "-0.03em" : "-0.01em", ...style }}>{children}</div>;
}

export function Card({ x, y, w, h, show = 1, children, style }: { x: number; y: number; w: number; h: number; show?: number; children?: ReactNode; style?: CSSProperties }) {
  return <div style={{ position: "absolute", left: x, top: y, width: w, height: h, opacity: show, transform: `translateY(${(1 - show) * 24}px)`, background: C.card, border: `1px solid ${C.edge}`, borderRadius: 18, boxShadow: "0 24px 70px #0008", overflow: "hidden", ...style }}>{children}</div>;
}

export interface Typed { text: string; at: number; type?: boolean; colour?: string; bold?: boolean }
/** A terminal. Lines marked `type` are typed after a prompt, the others appear whole. */
export function Terminal({ x, y, w, h, t, lines, size = 27, show = 1, title }: { x: number; y: number; w: number; h: number; t: number; lines: Typed[]; size?: number; show?: number; title?: string }) {
  return (
    <Card x={x} y={y} w={w} h={h} show={show} style={{ background: C.well }}>
      <div style={{ height: 44, display: "flex", alignItems: "center", gap: 9, padding: "0 18px", borderBottom: `1px solid ${C.edge}`, fontFamily: SANS, fontSize: 18, color: C.dim }}>
        {["#4a5a7c", "#4a5a7c", "#4a5a7c"].map((c, i) => <i key={i} style={{ width: 13, height: 13, borderRadius: 9, background: c }} />)}<span style={{ marginLeft: 10 }}>{title}</span>
      </div>
      <div style={{ padding: "18px 24px", fontFamily: MONO, fontSize: size, lineHeight: 1.55, color: C.text, whiteSpace: "pre" }}>
        {lines.filter((l) => t >= l.at).map((l, i) => {
          const typed = Math.floor((t - l.at) * 34), whole = !l.type || typed >= l.text.length;
          return <div key={i} style={{ color: l.colour ?? (l.type ? C.text : C.dim), fontWeight: l.bold || l.type ? 700 : 400, minHeight: "1.55em" }}>{l.type && <span style={{ color: C.slime }}>$ </span>}{whole ? l.text : l.text.slice(0, typed)}{!whole && <span style={{ background: C.slime, color: C.back }}> </span>}</div>;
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

export const Backdrop = ({ tint = "#1d4a78" }: { tint?: string }) => <AbsoluteFill style={{ background: `radial-gradient(ellipse 75% 80% at 50% 42%, ${tint}66, transparent), ${C.back}` }} />;

const HOP = [0, 0.12, 0.42, 0.7, 0.78, 0.9, 1], ease = [Easing.linear, Easing.bezier(0.2, 0.6, 0.5, 1), Easing.in(Easing.quad), Easing.linear, Easing.linear, Easing.linear];
const HOP_SECONDS = 1.1;
/** The hop on the games site's title: along a word from its start, and a wobble where it lands. */
function hop(t: number) {
  const at = Math.min(1, Math.max(0, t / HOP_SECONDS)), go = (stops: number[]) => interpolate(at, HOP, stops, { easing: ease });
  return { along: go([0, 0, 0.55, 1, 1, 1, 1]), up: go([0.62, 0.62, 1.15, 0, 0, 0, 0]), wide: go([1.2, 1.2, 0.9, 0.94, 1.25, 0.95, 1]), tall: go([0.7, 0.7, 1.12, 1.1, 0.68, 1.07, 1]) };
}
/** The face from monkeyjump's logo. */
export const Face = ({ smile = 1.8, shut = 0 }: { smile?: number; shut?: number }) => (
  <>
    <g transform={`translate(0 -1.5) scale(1 ${1 - shut * 0.92}) translate(0 1.5)`}>
      <circle cx="-4.5" cy="-1.5" r="4.2" fill="#fff" /><circle cx="6" cy="-1.5" r="4.2" fill="#fff" /><circle cx="-3.5" cy="-1" r="2.3" fill={C.back} /><circle cx="7" cy="-1" r="2.3" fill={C.back} />
    </g>
    <path d="M-2.5 4.5Q1 8 4.5 4.5" fill="none" stroke={C.back} strokeWidth={smile} strokeLinecap="round" />
  </>
);
/** The name, with the slime hopping along it. `t` is the seconds since it set off. */
export function Mark({ size = 60, t = HOP_SECONDS }: { size?: number; t?: number }) {
  const { along, up, wide, tall } = hop(t), w = size * 0.98;
  return (
    <span style={{ position: "relative", display: "inline-block", paddingRight: w * 1.16, color: C.slime }}>monkeyjump
      <svg viewBox="-14 -11.5 28 21.5" style={{ position: "absolute", left: `calc((100% - ${w}px) * ${along})`, bottom: size * 0.2, width: w, overflow: "visible", transformOrigin: "50% 100%", transform: `translateY(${-up * size}px) scale(${wide}, ${tall})` }}>
        <path d="M-14 5C-14 -7 -8 -11.5 0 -11.5S14 -7 14 5C14 11.5 -14 11.5 -14 5Z" fill={C.slime} /><Face />
      </svg>
    </span>
  );
}
export const useSeconds = () => useCurrentFrame() / FPS;
export { interpolate };

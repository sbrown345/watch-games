// Plays the films live on a web page: every element with a data-film becomes a player.
import "./base.ts";
import { Player, type PlayerRef } from "@remotion/player";
import { type CSSProperties, type ComponentProps, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { AbsoluteFill, staticFile, useCurrentFrame, useCurrentScale } from "remotion";
import { CARD_IN } from "./film.tsx";
import { FILMS, SIZE } from "./films.tsx";
import { SANS } from "./look.tsx";
import { FPS, type FilmName, length, parts, subtitles } from "./timing.ts";

const PREMOUNT_SECONDS = 4, SMALLEST_WORDS_PX = 15, CONTROLS_PX = 62;

function Words({ film }: { film: FilmName }) {
  const t = useCurrentFrame() / FPS, scale = useCurrentScale(), size = Math.max(42, SMALLEST_WORDS_PX / scale), now = subtitles(film).find((c) => t >= c.from && t < c.to);
  return now ? <AbsoluteFill className="words" style={{ justifyContent: "flex-end", alignItems: "center", "--controls": `${CONTROLS_PX / scale}px` } as CSSProperties}><span style={{ maxWidth: "88%", padding: "0.25em 0.7em", borderRadius: "0.5em", background: "#0a101fd9", color: "#fff", font: `500 ${size}px/1.35 ${SANS}`, textAlign: "center" }}>{now.text}</span></AbsoluteFill> : null;
}
const shown = (film: FilmName) => {
  const Film = FILMS[film];
  return ({ words }: { words: boolean }) => <><Film mixed={`${film}.m4a`} />{words && <Words film={film} />}</>;
};
const COMPONENTS: Record<FilmName, ReturnType<typeof shown>> = { what: shown("what"), fast: shown("fast"), loop: shown("loop") };

/** The players on the page, by name: `films.what.seekTo(900)` in the console moves one. */
const players: Partial<Record<FilmName, PlayerRef>> = {};
Object.assign(window, { films: players });
const poster = (film: FilmName): ComponentProps<typeof Player>["renderPoster"] => () => (
  <div className="poster"><img src={staticFile(`${film}.webp`)} alt="" /><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="48" /><path d="M40 29.5v41L73 50z" /></svg></div>
);

function Live({ film }: { film: FilmName }) {
  const player = useRef<PlayerRef>(null), [words, setWords] = useState(false), [playing, setPlaying] = useState(false), chapters = parts(film).filter((p) => p.chapter);
  useEffect(() => {
    const me = player.current!, play = () => { setPlaying(true); for (const other of Object.values(players)) if (other !== me) other.pause(); }, pause = () => setPlaying(false);
    players[film] = me;
    me.addEventListener("play", play);
    me.addEventListener("pause", pause);
    return () => { delete players[film]; me.removeEventListener("play", play); me.removeEventListener("pause", pause); };
  }, []);
  return (
    <>
      <Player ref={player} component={COMPONENTS[film]} inputProps={{ words }} durationInFrames={length(film)} fps={FPS} compositionWidth={SIZE.width} compositionHeight={SIZE.height}
        controls clickToPlay doubleClickToFullscreen showVolumeControls showPosterWhenUnplayed renderPoster={poster(film)} posterFillMode="player-size" defaultPremountInSeconds={PREMOUNT_SECONDS} acknowledgeRemotionLicense
        renderCustomControls={film === "loop" ? undefined : () => <button className="cc" aria-pressed={words} aria-label="Subtitles" title="Subtitles" onClick={() => setWords(!words)}>CC</button>}
        errorFallback={({ error }) => <p className="broken">The film stopped: {error.message}</p>} className={playing ? "player" : "player paused"} style={{ width: "100%", aspectRatio: "16 / 9" }} />
      {chapters.length > 0 && <nav aria-label="Chapters">{chapters.map(({ chapter, from }) => <button key={chapter!.title} onClick={(e) => { player.current!.seekTo(from - Math.round((chapter!.card + CARD_IN) * FPS)); player.current!.play(e); }}>{chapter!.title}</button>)}</nav>}
    </>
  );
}

for (const place of document.querySelectorAll<HTMLElement>("[data-film]")) {
  const near = new IntersectionObserver(([seen]) => {
    if (!seen!.isIntersecting) return;
    near.disconnect();
    createRoot(place).render(<Live film={place.dataset.film as FilmName} />);
  }, { rootMargin: "300px" });
  near.observe(place);
}

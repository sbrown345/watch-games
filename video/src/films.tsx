import { Film } from "./film.tsx";
import { FAST } from "./fast.tsx";
import { LOOP } from "./loop.tsx";
import type { FilmName } from "./timing.ts";
import { WHAT } from "./what.tsx";

export const SIZE = { width: 1920, height: 1080 };
export const FILMS: Record<FilmName, (props: { mixed?: string }) => React.ReactNode> = {
  what: ({ mixed }) => <Film film="what" scenes={WHAT} music="music_story.ogg" from={11} mixed={mixed} />,
  loop: ({ mixed }) => <Film film="loop" scenes={LOOP} music="music_title.ogg" mixed={mixed} silent />,
  fast: ({ mixed }) => <Film film="fast" scenes={FAST} music="music_scores.ogg" mixed={mixed} />,
};

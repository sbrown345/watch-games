import { Composition, registerRoot } from "remotion";
import { FILMS, SIZE } from "./films.tsx";
import { FPS, type FilmName, length } from "./timing.ts";

registerRoot(() => <>{(Object.keys(FILMS) as FilmName[]).map((name) => <Composition key={name} id={name} component={FILMS[name]} durationInFrames={length(name)} fps={FPS} {...SIZE} />)}</>);

import { Composition, registerRoot } from "remotion";
import { FPS, Film, length } from "./film.tsx";
import { FAST } from "./fast.tsx";
import { WHAT } from "./what.tsx";

const What = () => <Film film="what" scenes={WHAT} music="music_story.ogg" from={11} />;
const Fast = () => <Film film="fast" scenes={FAST} music="music_scores.ogg" />;
const SIZE = { fps: FPS, width: 1920, height: 1080 };
registerRoot(() => (
  <>
    <Composition id="what" component={What} durationInFrames={length("what")} {...SIZE} />
    <Composition id="fast" component={Fast} durationInFrames={length("fast")} {...SIZE} />
  </>
));

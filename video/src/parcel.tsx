// One frame of Sorry We Missed You, taken apart by `mj record --layers`. Both films use it.
import facts from "./generated/facts.json";
import layers from "./generated/layers.json";
import { Picture } from "./look.tsx";

/** Seconds into pier.mp4 at which the frame that comes apart is on the screen. */
export const FROZEN_AT = layers.images[facts.freeze]!.watchMs / 1000 - 12;
const file = (folder: string) => `layers/${folder}/${String(facts.freeze).padStart(5, "0")}.png`;

/** What each function drew, under the name a viewer would give it. */
export const GROUPS = [
  { name: "Sky", of: ["Stage.drawFar"] },
  { name: "Dockyard", of: ["Stage.draw"] },
  { name: "Soldiers", of: ["Foes.", "Items.", "Hero.", "Shots."] },
  { name: "Smoke", of: ["Fx."] },
  { name: "Score", of: ["Words.", "Hud."] },
];
const belongs = (name: string, of: string[]) => of.some((start) => (start.endsWith(".") ? name.startsWith(start) : name === start));
export function Group({ index }: { index: number }) {
  return <>{layers.layers.filter((l) => l.images[facts.freeze] && belongs(l.name, GROUPS[index]!.of)).map((l) => <Picture key={l.folder} crisp src={file(l.folder)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />)}</>;
}
export const Whole = () => <>{GROUPS.map((g, i) => <Group key={g.name} index={i} />)}</>;

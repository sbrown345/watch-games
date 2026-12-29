# The videos

Three short films about [monkeyjump](https://github.com/sbrown345/monkeyjump), made from code. [The videos page](https://sbrown345.github.io/watch-games/videos/) draws them live with React, so there is no video to render: change a line of the script or a scene, build the page, and the film is up to date.

| Film | What it shows |
| --- | --- |
| `what` | What monkeyjump does: a frame taken apart, the 3D model behind it, DevTools, real timings, many watches at once, an agent building a game, the web page and its bug reports |
| `fast` | How to draw fast: the time a frame has, what each call costs, three tricks and a fix from 14 to 46 fps |
| `loop` | Six things that get in the way of making a watch app, and the command that helps with each. Its words are always on the picture |

## Change something

| To change | Edit | Then |
| --- | --- | --- |
| The words, or the pauses | `script/what.json`, `script/fast.json`, `script/loop.json` | `bun run voice` |
| The pictures and text on the screen | `src/what.tsx`, `src/fast.tsx`, `src/loop.tsx` | nothing |
| The colours, type, slime and frames round things | `src/look.tsx` | nothing |
| The player on the page | `src/web.tsx`, and its styles in `../videos-page.ts` | nothing |
| The footage | `tools/footage.ts`, `tools/pages.ts`, `tools/serve.ts` | `bun run footage <shot>` |
| The 3D shots | `blender/` | `bun run footage pier3d chest3d` |

A scene lasts as long as its lines, and things on the screen wait for the words (`line("sum").at`, `beat("stop", 1)`), so a new sentence moves everything after it.

A `chapter` on a scene's first line puts a title card before it, with `under` as the smaller line. The cards number themselves.

```sh
bun install
bun run studio          # edit with a live preview
bun run web             # out/web: the player, the sound and the footage made small
```

`bun run web --quiet` keeps the sound it made last time, for when only the pictures changed. Then, in the folder above, `bun site.ts index` and `bun run serve` show the page here, and `bun run publish` puts it on the site. Before you publish, `bun tools/watch.ts http://localhost:8080/videos/` steps through every film and fails if one stops or a file is missing. `web` only copies footage whose whole name is written in `src/`.

The page plays each film's sound from one file, already mixed and evened out, and the footage without its sound. A browser speeds up footage badly, so a big clip that plays much faster than it was filmed gets a file of its own, like `dev-layers-quick.mp4`.

### As a video file

For a place that can't play a web page, such as a post on X:

```sh
bun run draft           # every film at half size, with contact sheets
bun run render          # out/<film>.mp4, with subtitles and posters
```

## A new version of monkeyjump

`bun run footage` films only what is missing. Name a shot to film it again, or delete `out/made` to film all of them:

```sh
MJ=~/monkeyjump APPS=~/apps bun run footage
```

`MJ` is a monkeyjump checkout, and `APPS` holds clones of `sorry-we-missed-you` and `rift-runner`. The filming also writes the numbers the films quote, such as the frame rates and the paths `mj verify` tried, to `src/generated`. Run `bun run voice` afterwards, because the script reads some of them out.

The pier's 3D shot stands on the `cast` shot, so film `cast` before `pier3d`. It needs a monkeyjump with `mj record --layers --margin`, and `phone` one whose pages have **Report a problem**.

Three things aren't filmed again:

- **The agent's session** was recorded once and is kept in `agent/`: its steps, the pictures it looked at and the game it made. It ran for 14 minutes 41 seconds.
- **Rift Runner's frame rates** (40 in Garmin's simulator, 11 on a watch, 11.6 from monkeyjump) and **24 simulators playing 12 minutes in 32 seconds** on a 10-core M4 are monkeyjump's README's. They are written in the scenes and the script.
- **The costs in `fast`** (a tenth of a millisecond a call, 21.7 ms a frame and so on) are from monkeyjump's WATCH-PERF.md, firmware 8.26. Check them there when the watch is measured again.

## The voice

George, from [ElevenLabs v4](https://fal.ai/models/elevenlabs/tts/eleven-v4), reads the script through fal.ai. His lines are kept in `voice/`, so only a line with new words is spoken again. That needs a key from [fal.ai](https://fal.ai/dashboard/keys) in `FAL_KEY` and costs less than a cent a line. `MODEL`, `VOICE` and `SPEED` at the top of `tools/voice.py` change who reads and how fast.

`bun run hear` listens to it and prints what it heard, to catch words it says wrongly. A line can have a `say` with another spelling for the voice, so when you change such a line, change both.

`beat("stop", 1)` in a scene is the line's second pause, and each reading pauses in its own places. After a line is spoken again, look at the scenes that use its beats.

To use your own voice, put a recording in `voice/<film>/<line id>.wav`. It replaces that line, and the scene takes its length from it.

### A film with no voice yet

`python3 tools/guess.py loop` times each line from its word count, at the pace of the lines already spoken. Render it like that to check the scenes, then run `bun run voice`. `words` on a film in `src/films.tsx` shows on the picture what is said, as `loop` does.

What in `loop` isn't what it seems:

- **Two bugs are planted**, by the patches in `footage/`: a fox that floats in Bellwake, and a third grenade that crashes Firebridge. The page and `mj verify` are real, but the agent's reply about the fox is written by `tools/serve.ts`. The film says so.
- **The black gap was a real bug** in the agent's recorded session. Its code from before the fix was built again, with and without its own fix (`agent/roof.patch`), so that `agent/roof-before.png` and `agent/roof-after.png` show the same frame.
- **No watch was connected.** The controller is drawn, its screen is MJ Link in monkeyjump, and the same presses went to the page as keys. The scene covers the simulated link's speed and count.

## What it needs

[Bun](https://bun.sh), [ffmpeg](https://ffmpeg.org), [ImageMagick](https://imagemagick.org), [uv](https://docs.astral.sh/uv/) and Chromium, and the Connect IQ SDK for filming. The 3D shots need [Blender](https://www.blender.org) 5.3 and a GPU. The pier takes about 25 minutes there, and frames that are already in `out/render` are kept. Build its model first, with `art/levels/pier.py` in Sorry We Missed You.

[Remotion](https://www.remotion.dev/docs/license) is free for people and for companies of up to three. Larger companies need a licence.

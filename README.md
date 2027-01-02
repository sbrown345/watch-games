# Watch Games

**[sbrown345.github.io/watch-games](https://sbrown345.github.io/watch-games/)**

Games, tech demos and watch faces made for a Garmin fēnix 9 Pro, playable in a browser. Each page holds the real watch app and runs it with [monkeyjump](https://github.com/sbrown345/monkeyjump), a simulator of the watch.

[![The top of the page, with Sorry We Missed You and its slop-o-meter](docs/page.jpg)](https://sbrown345.github.io/watch-games/)

## Update the site

```sh
bun install                    # once
bun run update                 # everything
bun run update rooklight duat  # only these
```

`update` fetches the newest commit of each game, builds it, films its preview, opens every page it built in a browser and publishes. If a build fails or a page is broken, nothing is published. A game that isn't named keeps the page it has.

A game is compiled again only when its code, Garmin's SDK or monkeyjump's build code has changed, so a new look for the pages takes a minute or two. Atelier Astra takes about 20 minutes to compile. To compile everything again, delete `.apps/.built`.

## Add a game

Add an entry to `apps` in a section of [games.json](games.json), then run `bun run update <slug>`. The first game in the file is the big one at the top.

```json
{
  "slug": "trail-timer",
  "from": "github:sbrown345/trail-timer",
  "slop": { "score": 6, "why": "It counts up. On a good day it also stops." },
  "clip": { "script": "wait 2s; press enter; wait 8s", "from": 2, "seconds": 8 },
  "page": {
    "title": "Trail Timer",
    "about": "A stopwatch for hill repeats.",
    "controls": { "start": "Start and stop", "back": "Exit" }
  }
}
```

| Field | What it does |
| --- | --- |
| `slug` | The folder in the site's address |
| `from` | `github:owner/repo`, with a path after it if the app isn't at the top, or `demo:name` for one of monkeyjump's demos |
| `purpose` | What a tech demo proves or teaches, in one short line. The card of a `Tech demo` shows this instead of its description, and the card of a `Game / tech demo` shows both |
| `slop` | The slop-o-meter. `score` goes from 0 (polished) to 10 (pure slop) and is your own overall verdict. `why` is one short, true line about it |
| `clip` | The moving preview. `script` plays the game with monkeyjump's script steps and films it. `video` uses a film you have (`app:` is the game's folder, `mj:` is monkeyjump's). `from` and `seconds` cut it, and `still` picks the picture shown before it plays, from 0 to 1 |
| `page` | Title, description, colours, button labels, the controls to point out (`highlight`), keyboard keys (`keys`) and button icons (files in the game's folder). Leave it out if the game has a `web.json` |
| `devices` | The watches its page can switch between, such as `["fenix9pro51mm", "fenix7x"]`. It opens on the first. Leave it out for the fēnix 9 Pro alone. The game's `manifest.xml` has to list each one |
| `prepare` | A shell command to run in the game's folder before building |
| `top` | Gives it a banner at the top of the page instead of a card: the label, subtitle and description it has there. Banners follow the order of the file |
| `credit` | A line for the credits at the foot of the page |
| `links` | More links for the game's page, each with a `text` and a `url` |
| `tabs` | `true` puts a private game's own DevTools tabs on its page. Its field names go with them, but not its code |
| `guide` | A page of this site that explains the app, such as `effects/`. Its page links to it |
| `watch` | A page of this site with a film of the app being played, such as `playthrough/`. Its page links to it |

A section's `kind` says what its apps are: `Game`, `Game / tech demo`, `Tech demo` or `Watch face`. The two tech demo kinds put a mark on each card, and each app in them needs a `purpose`. Start its `about` with "Tech demo: " or "Game / tech demo: " too, so that its own page says what it is. The cards leave those words out. A section's `groups` split it under smaller headings.

A missing `purpose`, or a `slop` without a line or a score from 0 to 10, fails `bun run check` and stops `publish`.

In the same file, `meter` explains the slop-o-meter at the top of the page and `note` is the note about controls under the banners.

To take a game off the site, delete its entry and run `bun run publish`.

## Before you publish a game

The site is public. Anyone can take the compiled app out of its page, with its pictures and sounds. Each game's app is a file beside its page, so the page opens at once and shows how far the app has loaded. Ports of other people's games don't belong here. Every page has monkeyjump's DevTools.

- **If the game's repo is public**, DevTools also shows its code and lint findings, and the game's own tabs (`"devtools"` in its `web.json`). `build` refuses a page with source that isn't in the repo, or with a path on your computer. The app is the release build, so it plays as it does on the watch. Its `(:test)` functions can be read but not run there, because they would double the download.
- **If the repo is private**, the page is made with `--no-source`, and `build` refuses it if it holds any code. File names, line numbers and local variable names can still be seen in it.

`build` asks GitHub each time whether a repo is public. Take a game's page down, or build it again, if you make its repo private.

## The videos

[video/](video/) makes the two films about monkeyjump on [the videos page](https://sbrown345.github.io/watch-games/videos/). They aren't video files: the page draws them as they play. `bun run web` there builds them, and the next `bun run update` or `bun run publish` here puts them on the site.

[effects-page.ts](effects-page.ts) makes [the page on Whiteout's effects](https://sbrown345.github.io/watch-games/effects/) from the clips, pictures and lists in [effects/](effects/). Whiteout's `clips.ts` and `shown.ts` make those.

[playthrough-page.ts](playthrough-page.ts) makes [the page with all of Tern played](https://sbrown345.github.io/watch-games/playthrough/). The film is too big for Git, so a new one goes in `out/playthrough` as `tern.mp4`, with `tern.webp` and `marks.json`. Without them there, `publish` keeps the film the site has.

## What it needs

- [Bun](https://bun.sh), [ffmpeg](https://ffmpeg.org) and Chromium or Chrome
- the [Connect IQ SDK](https://developer.garmin.com/connect-iq/sdk/) and the device files of the fēnix 9 Pro and of any other watch in `devices`

Run `bun .apps/monkeyjump/src/cli.ts doctor` in a game's folder if a build fails for no clear reason.

## Other commands

| Command | |
| --- | --- |
| `bun run build [slug…]` | Build into `dist/` without publishing |
| `bun run serve` | Look at `dist/` on `localhost:8080` |
| `bun run check [slug…]` | Open the pages and look for crashes. Add `--live` for the published site |
| `bun run publish` | Publish `dist/` as it is |

Set `MJ=../monkeyjump` to use your own copy of monkeyjump. Without it, `build` keeps the newest `main` in `.apps/`.

`dist/` goes to the `gh-pages` branch as one commit that replaces the last, so old builds don't pile up. On a new machine, `build` starts from what is published.

## Licence

The [MIT licence](LICENSE) covers the tools in this repo that build and check the site. Each game keeps the licence of its own repo.

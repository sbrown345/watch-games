# Watch Games

**[sbrown345.github.io/watch-games](https://sbrown345.github.io/watch-games/)**

Games, small worlds and watch faces made for a Garmin fēnix 9 Pro, playable in a browser. Each page holds the real watch app and runs it with [monkeyjump](https://github.com/sbrown345/monkeyjump), a simulator of the watch.

[![The page, with Sorry We Missed You at the top and more games below](docs/page.jpg)](https://sbrown345.github.io/watch-games/)

## Update the site

```sh
bun install                    # once
bun run update                 # everything
bun run update rooklight duat  # only these
```

`update` fetches the newest commit of each game, builds it, films its preview, opens every page it built in a browser and publishes. If a build fails or a page is broken, nothing is published. A game that isn't named keeps the page it has.

A game is compiled again only when its code, Garmin's SDK or monkeyjump's build code has changed, so a new look for the pages takes a minute or two. Atelier Astra takes about 20 minutes to compile. To compile everything again, delete `.apps/.built`.

## Add a game

Add an entry to a section of [games.json](games.json), then run `bun run update <slug>`. The first game in the file is the big one at the top.

```json
{
  "slug": "trail-timer",
  "from": "github:sbrown345/trail-timer",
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
| `clip` | The moving preview. `script` plays the game with monkeyjump's script steps and films it. `video` uses a film you have (`app:` is the game's folder, `mj:` is monkeyjump's). `from` and `seconds` cut it, and `still` picks the picture shown before it plays, from 0 to 1 |
| `page` | Title, description, colours, button labels, the controls to point out (`highlight`), keyboard keys (`keys`) and button icons (files in the game's folder). Leave it out if the game has a `web.json` |
| `prepare` | A shell command to run in the game's folder before building |
| `top` | Gives it a banner at the top of the page instead of a card: the label, subtitle and description it has there. Banners follow the order of the file |
| `credit` | A line for the credits at the foot of the page |

The note about controls under the banners is `note` in the same file.

To take a game off the site, delete its entry and run `bun run publish`.

## Before you publish a game

The site is public. Anyone can take the compiled app out of its page, with its pictures and sounds. Each game's app is a file beside its page, so the page opens at once and shows how far the app has loaded. Every page has monkeyjump's DevTools, made with `--debug --no-source`: the code stays out, and `build` refuses a page that holds any. File names, line numbers and local variable names can be seen in it. Ports of other people's games don't belong here.

## The videos

[video/](video/) makes the two films about monkeyjump on [the videos page](https://sbrown345.github.io/watch-games/videos/). They aren't video files: the page draws them as they play. `bun run web` there builds them, and the next `bun run update` or `bun run publish` here puts them on the site.

## What it needs

- [Bun](https://bun.sh), [ffmpeg](https://ffmpeg.org) and Chromium or Chrome
- the [Connect IQ SDK](https://developer.garmin.com/connect-iq/sdk/) and the fēnix 9 Pro device files
- read access to the games' repos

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

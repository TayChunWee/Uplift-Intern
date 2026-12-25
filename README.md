<p align="center">
  <img src="itch/banner-960.png" alt="Uplift Intern: a busy industrial town on a small green planet, with the line 'They will get it wrong. That is normal. Probably.'" width="960">
</p>

<h1 align="center">Uplift Intern / 银河援助局实习生</h1>

<p align="center">
  Drop gifts on a tiny planet. Watch its people misunderstand every single one.
</p>

<p align="center">
  <a href="https://itch.io/jam/honest-ai-jam/results"><img src="https://img.shields.io/badge/Honest%20AI%20Jam-3rd%20place%20overall-ffd166?style=for-the-badge" alt="Honest AI Jam: 3rd place overall"></a>
</p>

<p align="center">
  <b>3rd place overall</b> in the <a href="https://itch.io/jam/honest-ai-jam/results">Honest AI Jam</a>, out of 74 entries.
</p>

<p align="center">
  <a href="https://taychunwee.itch.io/uplift-intern"><b>Play in the browser on itch.io</b></a>
  &nbsp;·&nbsp;
  <a href="https://itch.io/jam/honest-ai-jam/rate/5581483">Honest AI Jam entry</a>
  &nbsp;·&nbsp;
  <a href="README.zh-CN.md">中文说明</a>
</p>

---

You are the new intern at the Galactic Aid Bureau. Below your ship is a small Stone Age planet, and your job is to uplift its people until they can answer our signal. The cargo bay is full of helpful gifts: rope, fire, a compass, a steam engine, a rubber duck. Drag one onto the planet, next to a village, and let go. A moment later the villagers decide what it is.

They will get it wrong. That is normal. Probably.

<p align="center">
  <img src="itch/drop.gif" alt="A compass is dropped next to a village; the villagers decide it is a holy relic" width="640">
</p>

Made for the [Honest AI Jam](https://itch.io/jam/honest-ai-jam) (theme: *We Come in Peace (Probably)*), a jam where you build a game with AI and then tell the truth about how. This repository is the whole record: the game, the design document, and a log of who did what, including where the AI got it wrong.

## Jam result

Uplift Intern placed **3rd overall out of 74 entries** in the [Honest AI Jam](https://itch.io/jam/honest-ai-jam) (December 2026). Entries were rated by the other participants on four criteria.

| Criterion | Rank | Score |
|---|---|---|
| **Overall** | **#3** | 4.40 |
| Theme | #2 | 4.60 |
| Honesty | #4 | 4.60 |
| Direction | #4 | 4.20 |
| Fun | #6 | 4.20 |

Ranked from 5 ratings. Sources: the [results page](https://itch.io/jam/honest-ai-jam/results) and the [entry page](https://itch.io/jam/honest-ai-jam/rate/5581483).

## The game

- **Every gift gets misread.** The same item can end up as a tool, a toy, a weapon or a holy relic, depending on who finds it. No two villages are quite alike.
- **It all happens live.** Time keeps moving unless you pause. A gift is judged the moment it lands, and you cannot take it back.
- **Three moods to keep out of the red.** Contentment, Faith and Aggression. Leave any one of them in the crisis zone for a minute and the mission is over.
- **Share the gifts around.** Keep spoiling one village and the others notice.
- **Miracles for emergencies.** Rain, a bountiful harvest, an eclipse, a well-aimed bolt of lightning. They all cost energy.
- **Build what the bay is missing.** Collect plant, animal and mineral samples from the planet to unlock new items.
- **24 gifts, 7 combos, 14 endings.** A full run, from the Stone Age to Radio, takes about ten minutes. Every run has a seed you can replay.

<table>
  <tr>
    <td><img src="itch/screenshot-3-town.png" alt="A town on the planet, close up"></td>
    <td><img src="itch/screenshot-1-misread.png" alt="A gift has just been misread by a village"></td>
  </tr>
  <tr>
    <td><img src="itch/screenshot-7-story.png" alt="A frame from the opening film"></td>
    <td><img src="itch/screenshot-5-review.png" alt="The Galactic Council's review at the end of a run"></td>
  </tr>
</table>

### Controls

| Input | What it does |
|---|---|
| Drag an item from the cargo bay, release over the planet | Drop it |
| Drag the planet | Spin it in any direction |
| Mouse wheel | Zoom in on wherever the mouse is pointing |
| Click a village name | Turn the planet to it |
| Arrow keys or `W` `A` `S` `D` | Turn the planet, also while you are holding something |
| `+` / `-` | Zoom in / out |
| Right click or `Esc` | Put down what you are holding |
| `Space` | Pause or resume |
| `1` / `2` | Normal speed / double speed |
| Hover over anything in the cargo bay | Details |
| Tab to the cargo bay, arrow keys to a gift or a tool, Enter to pick it up. Then Tab to choose where (a village, or for Collect a plant, an animal or a rock) and Enter | Play a whole run without the mouse |

Desktop browsers, with a mouse or just a keyboard. English, 简体中文 and 日本語; language and volume are under Settings.

## Run it locally

There is nothing to install or build. You need Python 3 only for the small local server.

```sh
git clone https://github.com/TayChunWee/Uplift-Intern.git
cd Uplift-Intern
python tools/serve.py
```

Then open <http://127.0.0.1:8123/>. On Windows you can double-click `play.bat` instead. Add `?debug=1` to the address (or use `play-debug.bat`) for a debug panel with seeds and auto-play.

Use `tools/serve.py` rather than `python -m http.server`: it tells the browser not to cache, so you never play a stale file.

## How it is built

Plain HTML, CSS and JavaScript as ES modules. No engine, no framework, no third-party libraries, no bundler. About 15,000 lines.

- **A WebGL renderer written by hand.** The planet is true 3D. Every model (villagers, animals, trees, rocks, buildings, all 24 items) is low-poly geometry generated in code; there are no model or texture files.
- **A deterministic engine.** The simulation advances in fixed steps and takes all its randomness from one seeded generator kept in the game state, so the same seed with the same moves at the same moments replays a run exactly. The engine never touches the DOM, which is how the balance was tested: bots played hundreds of seeded runs to compare strategies.
- **The picture never decides anything.** The planet layer only reads the game state. What you see is a performance of what the engine already resolved.
- **Three languages throughout.** Every piece of content is written as `{ en, zh, ja }`.
- **Sound that survives a missing file.** Most effects are short recordings, but each one has a synthesized stand-in written in WebAudio, and the music falls back to a generated drone.

```
index.html, style.css   entry point and all styling
src/                    the engine: state, resolution, interpretation, seeded RNG, auto-play bots
src/ui/                 the interface: main loop, HUD, cargo bay, phone, opening film, credits, audio
src/ui/planet/          the WebGL renderer, the procedural models, the villagers' behaviour
data/                   content: items, interpretations, combos, endings, eras, credits
locales/                interface strings: English, Chinese, Japanese
assets/                 the only media files: opening film and narration, 7 music tracks, 19 sound effects
tools/                  local server, automated tests, itch.io packaging, the audio and video pipelines
itch/                   everything on the itch.io page, and the scripts that captured it
```

## Who did what

This is an Honest AI Jam entry, so here it is plainly. The author is **ovob**; the AI is **Claude** (Anthropic), used through Claude Code.

| Part | Who | Notes |
|---|---|---|
| Direction, design decisions, play-testing | ovob | Set the design, played every build, said what was wrong, decided what to change and what to cut |
| Code | Claude | All of it. The author did not write or edit any code |
| 3D models, icons, interface | Claude | All written as code. The author chose the direction; Claude designed the shapes |
| In-game text | Claude drafted, ovob chose and corrected | English and Chinese. Japanese was added after the jam: translated by Claude, not yet checked by a native speaker |
| Opening film | Seedance 2.0 (AI video) | Asked for by the author after rejecting Claude's code-drawn version. Claude wrote the prompts, using real screenshots as reference |
| Narration | Seed Audio 1.5 (AI voice) | Claude wrote the lines; the author picked the two voices by ear |
| Music | Five human composers (seven tracks) | Existing CC0 tracks, picked by ear by the author |
| Sound effects | CC0 recordings, chosen by Claude | Claude cannot hear: it chose by file names, measurements and spectrograms. The author listened and sent batches back over six rounds. Five sounds are synthesized by code |
| itch.io page | Claude prepared, ovob reviewed | Every image is a real in-game capture |
| This README | Claude | Drafted from the logbook |

Three decisions were the author's, each against the AI's first answer. These are the author's own words, from the logbook submitted to the jam:

> 1. I threw out the AI's first interface. Claude built a dark control-panel UI straight from the design document. I played it and said a pure UI panel smelled too much of AI: I wanted a small planet with villagers walking around and farming on it. Later I pushed again, from a side-view 2D ball to a true 3D planet you can rotate and zoom.
>
> 2. I overruled the AI on the core loop. The game was turn-based: queue your drops, end the pass, read the report. I asked Claude for an objective opinion on going real-time. It recommended a compromise and advised against full real-time with a week left. I went real-time anyway, so every item is judged the moment it lands, and I added my own idea that new items are unlocked with samples gathered from the planet.
>
> 3. I refused to make failing easier. Claude's test bots showed that careless play fails in about three minutes, and it proposed a grace period. I kept it as it was: failing early is a good way to let the player experience failure. Instead I asked for a spoken line when you fail, "Oh my god. Would you believe me if I said that was not on purpose?", because that is the "probably" in the theme.

And two places the AI got it wrong, from the same logbook:

> Claude's first "drag and drop" was not drag and drop. Dragging an item onto a village only queued it and drew a marker; nothing actually fell until you ended the turn, and you had to hold the mouse down for a moment before the drag even started. I played it and said the drop felt bad. The fix: I had it rebuilt so the item hangs over the spot while you drag and lands the instant you let go.
>
> A second one, which Claude caught itself: after it added miracles and gathering, nothing in the game could lower Faith. Its own test bot died of too much Faith in 38 of 60 runs. It changed what mining near a village costs and re-ran 200 games to check.

The full record is in the repository:

| File | What it is |
|---|---|
| [`SUBMISSION_LOGBOOK.md`](SUBMISSION_LOGBOOK.md) | The five answers submitted to the jam (Tools, Code, Art, My three decisions, Where the AI got it wrong). English, with a Chinese translation |
| [`LOGBOOK.md`](LOGBOOK.md) | The running log kept during development: what the AI did, what the author decided, and the AI's mistakes, entry by entry. Chinese. Entries marked 草稿-待确认 ("draft, awaiting confirmation") have not yet been signed off by the author |
| [`GDD.md`](GDD.md) | The design document. Chinese |
| [`CLAUDE.md`](CLAUDE.md) | The standing rules the AI worked under. Chinese |

## Credits

**Music**, all CC0, from OpenGameArt:

| Where it plays | Track | By |
|---|---|---|
| Title screen | [Exploration Theme](https://opengameart.org/content/exploration-theme) | CleytonKauffman |
| Opening film | [Space Music: Out There](https://opengameart.org/content/space-music-out-there) | yd |
| In orbit, calm and crisis | [Gravity Turn](https://opengameart.org/content/gravity-turn) (two tracks) | vitalezzz |
| A successful review | [Calm Ambient 1 (Synthwave 4k)](https://opengameart.org/content/calm-ambient-1-synthwave-4k) | cynicmusic |
| A mission aborted | [Calm Ambient 3 (Lifewave 2k)](https://opengameart.org/content/calm-ambient-3-lifewave-2k) | cynicmusic |
| Credits | [Morning Sky](https://opengameart.org/content/morning-sky) | Centurion_of_war |

**Sound effects**, all CC0, from OpenGameArt:
[Interface Sounds](https://opengameart.org/content/interface-sounds),
[63 Digital sound effects](https://opengameart.org/content/63-digital-sound-effects-lasers-phasers-space-etc) and
[50 RPG sound effects](https://opengameart.org/content/50-rpg-sound-effects) by Kenney;
[75 CC0 breaking / falling / hit sfx](https://opengameart.org/content/75-cc0-breaking-falling-hit-sfx) by rubberduck;
[Metal Impact Sounds](https://opengameart.org/content/metal-impact-sounds) by BMacZero;
[Pop sounds](https://opengameart.org/content/pop-sounds) by cogitollc;
[Bell dings/chimes](https://opengameart.org/content/bell-dingschimes) by PWL;
[Win Jingle](https://opengameart.org/content/win-jingle) by Fupi;
[Classic fanfare lick](https://opengameart.org/content/classic-fanfare-lick) by fvcalderan;
[Swishes Sound Pack](https://opengameart.org/content/swishes-sound-pack) by artisticdude;
[Alert/Notification Sound](https://opengameart.org/content/alertnotification-sound) by frosty ham;
[Short alarm](https://opengameart.org/content/short-alarm) by yd.

**AI tools:** Claude (Anthropic) for code, models, text drafts and this repository's upkeep; Seedance 2.0 for the five clips of the opening film; Seed Audio 1.5 for its narration.

## Status

- The build judged in the jam is the one uploaded before the deadline (13 December 2026, 20:00 CET). In this repository it is the tag [`jam-build`](https://github.com/TayChunWee/Uplift-Intern/tree/jam-build).
- Voting ended on 20 December 2026. `main` has moved on since the jam build (the village name tags are clickable, and there is a Japanese translation); itch.io has had that newer build since 22 December 2026.
- Known gaps: no touch support, and progress is not saved between sessions.

## Licence

No licence has been chosen for the code yet, so for now it is all rights reserved: you are welcome to read it and run it, and please ask before reusing it. The music and sound effects are third-party CC0 works and stay CC0; see the links above.

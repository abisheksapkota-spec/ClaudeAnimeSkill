# Render, checks and problems

## Contents
- [Time](#time)
- [Change one shot later](#change-one-shot-later)
- [Checks before sending](#checks-before-sending)
- [Problems and fixes](#problems-and-fixes)
- [Where things are](#where-things-are)

## Time
Without a graphics card, 4 processors, flat look:

| Size | 1 minute of film |
|---|---|
| preview 960x540, 20 fps | about 3-5 min |
| 1920x1080, 30 fps | about 15 min |
| 1920x1080, 60 fps | about 30 min |
| 2560x1440, 60 fps (normal) | 40-60 min |

- `render` prints its own estimate. Tell it to the user and run it in the background; one command must not block for an hour.
- 1440p is worth it: YouTube gives larger uploads a better quality, also for people who watch in 1080p.
- The number of workers follows processors and memory. `--workers 2` when the computer has other work.
- A stopped render continues: finished shots stay. Start the same command again.
- In a cloud session the machine can disappear. Save the episode folder (without `out/`, `node_modules/`, `assets/`) in the user's repository or send it to them before a long render.

## Change one shot later
```bash
python3 studio.py render --redo clash,after
python3 studio.py finish
```
When the film changed, `render` lists the shots that come from the older version. If the change touches them (a new colour, another light), redo those too. If a duration changes, everything after it moves: run `sound` again (`finish` does it by itself).

## Checks before sending
`python3 studio.py check` prints one line per test; `LOOK` means look at it.

- length equal to the plan, right size and frame rate, sound there
- loudness about -14 LUFS, peak under -1 dB
- no black frames (a wanted black frame is fine)
- flashing: at most 3 changes per second on a large part of the picture. Above the limit there are three usual reasons: `post.flash` is too strong, the `shake` is too big or lasts too long, or houses with light and dark windows rush past the camera (run slower: 7-8 metres per second still looks fast)
- `out/final_sheet.jpg`: 30 pictures of the film. Look for a wrong character, an empty shot, words on a face

Then look at 3 or 4 sharp stills at the most important moments.

## Problems and fixes

| What you see | Reason and fix |
|---|---|
| `STOP: the final render is running` | the film may not change now. Wait, or stop your own render first. After a crash, wait 40 seconds |
| `unknown pose (use one of ...)` | wrong name in `L.` |
| `there is no shot called ...` | `lines.json` or `music()` uses an old shot name |
| note: line x runs into line y | make the shot longer, or move `at` |
| `no voice yet for line` | run `studio.py voice` |
| a Japanese word is read wrongly | write it in hiragana in `say`, keep the kanji in `top` |
| scarf or hair covers the face | change the wind direction (`wind:[-1,0,.3]`), or turn the camera to the other side |
| sword handle pokes through a cape | in walking shots from behind use `arms:'free'`, not `'walk'` |
| sword goes through a body | move the two apart by 0.1-0.2 m, or use the middle pose (`downM`) and cut before the end pose |
| blades do not touch | change the distance until `clashFX` sits on both blades; look at a still at the hit time |
| feet slide | in the run function, distance and step number do not fit: use `run(distance/1.5)`, `walk(distance/1.05)` |
| character stands in a house | keep x between -3.5 and 3.5 |
| shadow is cut off | bigger `sb`, or let `sc` follow the person |
| two people have the same face | other hair colour, height, skin, and an add-on |
| the setup cannot download | the network must allow `github.com`, `raw.githubusercontent.com`, `release-assets.githubusercontent.com`, `pypi.org`, `files.pythonhosted.org`, `registry.npmjs.org` |
| Japanese voices do not start on an old Linux | they need glibc 2.34 or newer. Use English voices or own recordings |
| browser is missing | `npx playwright install chromium` in the episode folder |
| disk is full | delete old `out/pv_*` and `out/shots_*` folders that you made |

Windows: use WSL (Ubuntu). Mac: written for it, not tested yet.

## Where things are
`~/.cache/anime-series-studio` keeps models, voices and sound tools for all episodes (about 0.5 GB, plus 0.7 GB for English voices). Another place: set `ANIME_STUDIO_CACHE`. Save in the user's repository: `src/`, `sound/`, `thumb/thumb.html`, `voice/raw/`, the tool files and `SERIES.md`. Not the downloaded models, voices or `out/`.

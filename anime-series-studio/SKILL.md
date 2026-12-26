---
name: anime-series-studio
description: Makes original 3D anime episodes, start to finish, for a YouTube animation series - story, characters, fight and dialogue animation, Japanese or English voices, music, sound effects, subtitles, thumbnail, title, description and Shorts - all made with code on this computer, with no paid video tools. Use this skill whenever the user wants an anime video, an animation episode, a sword fight, a 3D flat or cel-shaded cartoon, a new character for their series, "the next episode", a series plan for an animation channel, an anime Short or an anime thumbnail, even if they do not say "skill" or "series". Also use it to change, re-voice or re-render an episode that was made with it.
compatibility: Linux or macOS with Python 3.9+, Node 20+, ffmpeg, and Playwright with Chromium. Needs internet for the first setup (GitHub, PyPI, npm). A graphics card is not needed. Tested on Linux x86_64.
---

# Anime Series Studio

Makes finished anime episodes from code: 3D characters with drawn-looking shading, moving hair and cloth, sword fights with slow motion and sparks, voices with matching mouths, music, effects and subtitles. Every episode is one folder with one tool, `studio.py`.

Two looks are included: **flat** (bright, clean 3D flat, four seasons) and **night** (dark, painted moonlight). Five places: village, field, forest, shrine, dojo.

## Before anything: who is this for?

The user usually wants a channel, not one clip. A series lives from the same characters, voices and world in each episode, so keep one **series bible** and read it before each new episode.

- **No bible yet:** make one from the template in `references/channel.md`. Fill it with what the user said, choose good defaults for the rest and mark them "(my choice)". Ask at most one short round of questions, only for things you cannot choose well: the series name or idea, spoken language, look. If they say "you decide", decide.
- **There is a bible** (`SERIES.md` beside the episode folders): follow it, and update it when an episode adds something (a new character, a promise in the story).

Talk to the user in simple words. They care about story and picture, not about code.

## Make an episode

`<skill>` is the folder of this file. Work in the user's project, never inside the skill folder.

```bash
python3 <skill>/scripts/new_episode.py ep01 --series "Series Name" --episode 1 --title "THE FIRST LESSON"
cd ep01 && python3 studio.py setup
```

`--from starter` (default) is a 19-second scene that uses each idea once. `--from moon-fight` is a complete 66-second sword duel with 28 shots, the best place to see how a big fight is built. For episode 2 and later use `--from ../ep01`: the cast, the look and your own changes come along.

You only edit `src/episode/`:

| File | What is in it |
|---|---|
| `config.js` | series, episode, title, look, season, place, music speed and key |
| `cast.js` | the characters |
| `lines.json` | every spoken line: who, in which shot, words, subtitle, voice |
| `shots.js` | every shot: poses, camera, effects, sounds, music |

### 1. Story and shot list
Read `references/story.md`. Write the story in 3 sentences, then a table: shot, seconds, what we see, line, sound. Show it to the user if they want to be part of it; otherwise go on. Good first length: 45-75 seconds.

### 2. Characters
Read `references/characters.md`. Make new ones with `makeHero({...})` from free models. Render a line-up and look at it before animating: a wrong colour found later costs a full render.

### 3. Lines and voices
Read `references/voices.md`, write `lines.json`, then run `python3 studio.py voice`. Do this **before** animating, because the real length of a line decides the length of its shot.

### 4. Shots
Read `references/shots.md` (every field, pose and effect). Then work in short circles:

```bash
python3 studio.py build          # finds wrong names, lines that overlap, missing shots
python3 studio.py sheet clash    # small pictures of that shot, in time order
python3 studio.py still clash 1.2
```

**Look at each picture you make.** Code that runs can still show a sword through a head, a face outside the frame or two people in the same place. Check each shot for: faces visible, hands on the sword, feet on the ground, action readable at small size, subtitles not on a face, no hair or cloth covering the lens.

### 5. Sound
`python3 studio.py sound` builds music, effects and voices from the same event list as the picture, so they cannot drift apart. Read `references/look-and-sound.md`. You cannot hear it: say so, and rely on the measurements the tool prints (loudness, voice clear above the music).

### 6. Preview, then the real render
```bash
python3 studio.py preview        # small film with sound. Send it to the user before the long render
python3 studio.py render         # 2560x1440, 60 fps. Run it in the background
python3 studio.py finish         # joins picture and sound, writes subtitles, checks everything
```
The render is slow without a graphics card: about 2 seconds per frame per worker at 1440p60, so one minute of film takes **40-60 minutes on 4 processors**. `--size 1920x1080 --fps 30` is about three times faster and fine for a first upload. Tell the user the time. It can stop and start again without losing finished shots. Do not edit the film while it renders. More in `references/render.md`.

### 7. Thumbnail, Shorts, package
```bash
python3 studio.py thumb                  # edit thumb/thumb.html: 2-4 short words
python3 studio.py short clash,after      # vertical 1080x1920, new pictures and not a crop
python3 studio.py publish                # out/publish/ with everything for the upload
```
Open `out/publish/title_and_description.txt` and replace each `WRITE HERE`. Read `references/channel.md` for titles, upload settings and credits.

### 8. Last check and delivery
Look at `out/final_sheet.jpg` and at each line that says `LOOK`. Wide fight shots often cut a fighter off in a vertical Short: give those shots a `camV` and make the Short again. Then send the film, thumbnail, title and description, subtitles and Shorts **together**. Say what was measured and what was not (nobody has listened to it yet), and update `SERIES.md`.

## What makes it look good

- **One idea per shot.** 1.5 to 3 seconds in a fight, 2 to 5 seconds in a talk. Change size or angle at each cut, or the cut looks like a mistake.
- **Hard cuts.** Dissolves make it look like a slideshow.
- **Something always moves:** a slow camera push, wind in cloth, falling petals. Never a still picture.
- **Wait, hit, hold.** A strike needs a wind-up (0.3-0.5 s), a very fast cut (0.06-0.12 s) and a hold. Slow motion only at the 2 or 3 moments that matter.
- **Every hit has a sound on the same frame**, through `evs`.
- **Quiet before loud.** One second of near silence before the last strike does more than extra effects.
- **No groans, gasps or "ahh / uhh" sounds.** They sound fake with computer voices.

## Rules that protect the channel

- **Original only.** No characters, names, costumes, techniques, logos or shot-by-shot copies from existing anime. "In the style of" a show means mood and energy, never its designs.
- **No copied voices** of real people or known characters.
- **Credits:** Japanese voices must be credited (`VOICEVOX:name`). `publish` writes this; keep it in the description. Some voices have their own rules: `references/voices.md`.
- **Tell YouTube the truth:** switch on "altered or synthetic content" when the voices are made by a computer.
- **Flashing light:** `check` measures it. If it says `LOOK`, make the flashes weaker or rarer before publishing, for the safety of people with epilepsy.
- **Money and accounts:** the skill needs neither. Before using a paid service for something extra, give the price and ask.

## Reference files

| Read | When |
|---|---|
| `references/channel.md` | first episode, series bible, titles, upload, growth |
| `references/story.md` | before writing an episode |
| `references/characters.md` | new or changed character, own VRM model |
| `references/voices.md` | choosing voices, line fields, credits |
| `references/shots.md` | animating: all fields, poses, camera, effects |
| `references/look-and-sound.md` | looks, seasons, places, moods, music, sound names |
| `references/render.md` | render time, checks, errors and their fixes |
| `references/credits.md` | licences of everything inside |

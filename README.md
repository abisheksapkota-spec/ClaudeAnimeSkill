# Anime Series Studio

A Claude skill that makes original 3D anime episodes from code: characters, sword fights, Japanese or English voices, music, sound effects, subtitles, thumbnails and Shorts. It needs no paid video tools and no graphics card.

- **Two looks:** `flat` (bright and clean, four seasons) and `night` (dark, painted moonlight)
- **Five places:** village, field, forest, shrine, dojo
- **Two starting points:** a 19-second starter scene, and `moon-fight`, a 66-second sword duel

## What you need

Linux or macOS (on Windows, use WSL) with Python 3.9+, Node 20+, ffmpeg, and Playwright with Chromium. The first setup needs internet to download the 3D models and voices. Tested on Linux x86_64; macOS is not tested yet.

## Install

**Claude app:** upload `anime-series-studio.skill` as a skill in your Claude settings.

**Claude Code:** copy the folder into your skills folder:

```bash
git clone https://github.com/abisheksapkota-spec/ClaudeAnimeSkill
mkdir -p ~/.claude/skills
cp -r ClaudeAnimeSkill/anime-series-studio ~/.claude/skills/
```

Then ask Claude, for example: "Make the first episode of an anime series about a girl who returns seven stolen swords."

## Use it without Claude

From the folder where you cloned this repository:

```bash
python3 ClaudeAnimeSkill/anime-series-studio/scripts/new_episode.py ep01 --series "My Series" --episode 1 --title "THE FIRST LESSON"
cd ep01
python3 studio.py setup
python3 studio.py voice
python3 studio.py preview
```

The preview is saved as `out/preview.mp4`. For the full-quality film, run `python3 studio.py render` and then `python3 studio.py finish`. One minute of film takes about 40-60 minutes on 4 processors.

To make your own story, edit the files in `src/episode/`. Run `python3 studio.py` to see every command.

## What is in this repository

| Path | What it is |
|---|---|
| `anime-series-studio.skill` | the packed skill, ready to upload |
| `anime-series-studio/SKILL.md` | the instructions Claude follows |
| `anime-series-studio/references/` | guides for story, characters, voices, shots, sound, rendering and publishing |
| `anime-series-studio/assets/` | the episode template and the `moon-fight` example |
| `anime-series-studio/scripts/` | the script that starts a new episode |

## Credits

Japanese voices come from VOICEVOX and **must be credited** in your video description, for example `VOICEVOX:玄野武宏`. `python3 studio.py publish` writes the credits for you. Some voices have extra rules: see [voices.md](anime-series-studio/references/voices.md) and [credits.md](anime-series-studio/references/credits.md).

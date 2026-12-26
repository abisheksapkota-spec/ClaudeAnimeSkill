# The channel and the series bible

## Contents
- [Series bible template](#series-bible-template)
- [Choosing a series idea](#choosing-a-series-idea)
- [First month plan](#first-month-plan)
- [Titles](#titles)
- [Thumbnails](#thumbnails)
- [Upload settings](#upload-settings)
- [After the upload](#after-the-upload)

## Series bible template
Save as `SERIES.md` beside the episode folders. Fill every line; mark own choices with "(my choice)".

```markdown
# SERIES NAME
One sentence: who wants what, and what is in the way?
Feeling: (for example: quiet, brave, a little sad)      For: (age, what they like)
Language: voices ...  subtitles ...
Look: flat / night      Usual length: ... s      New episode: every ...

## World
Rules of this world (3 at most):
Places we use:
Never in this series: (blood, jokes about ..., a real religion, ...)

## Characters
| Name | Role | Wants | Afraid of | Speaks like | Voice (number, speed) | Settings in cast.js |
|---|---|---|---|---|---|---|

## Signs that come back
Melody (4-6 notes):      Object:      Last line or picture:

## Story so far
| Ep | Title | What happened | Season, place | Link |
|---|---|---|---|---|

## Open questions (answer them later!)
-

## Plan for the next 3 episodes
1.
2.
3.
```

## Choosing a series idea
When the user has no idea yet, offer three short ones that differ in feeling, and recommend one. Check that the idea works with what the engine can do well: 1-3 people in a shot, swords, talking, walking, five places, four seasons. Hard to do: crowds, animals, cars, hand-to-hand fights with much touching.

A strong series has **one sentence that makes the next episode necessary**. "A girl walks through the four seasons to give back seven stolen swords" gives you seven episodes and four looks.

Search YouTube and the web for the name before using it. It must not belong to another show or channel.

## First month plan
A new channel has no viewers yet, so make it easy to understand what it is:

1. **Episode 1**, 45-75 s, complete small story with an open end.
2. **2 or 3 Shorts** from it (`studio.py short`): the clash, one funny or strong line, the last picture. Each needs its own first second.
3. **Episode 2** within 7 to 10 days. A promise that is kept brings people back.
4. After three episodes, look at the numbers together before making the fourth.

Honest expectations: nobody can promise views. Regular episodes with the same characters give the best chance.

## Titles
- Under 60 letters. The strange or strong thing first, series and number last: `The Boy Who Cut the Moon | Lantern Road Ep 1`.
- Promise only what the episode shows.
- No names of other shows in title or tags. It brings the wrong viewers and can cause trouble.

## Thumbnails
Edit `thumb/thumb.html` and the `thumb({...})` pictures. Two faces with opposite colours or one face very large; 2-4 words; not the same words as the title. Look at it at 320 pixels wide: if the face and words are not clear, make them bigger. Keep the lower right corner free, the length sits there. The same corner sign ("EP 1") makes the series easy to recognise.

## Upload settings
- Film, thumbnail, both subtitle files (`_en.srt` as English, `_ja.srt` as Japanese).
- **Altered or synthetic content:** yes when the voices are made by a computer. Clearly drawn animation alone does not need it; when unsure, choose yes. It does no harm.
- **Made for kids:** answer honestly. Sword fights for teenagers are normally "no". A real children's series is "yes", with its own rules (no comments, no personal ads).
- **Playlist** per season. End screen: the playlist, not a random video.
- **Credits** in the description: `studio.py publish` writes them. Without `VOICEVOX:name` the voices may not be used.
- **Money:** YouTube's partner programme asks for original work. Keep the project folders: they prove that the animation is the user's own. Its rules about mass-produced content mean that every episode needs its own story, not one template with new names.
- Shorts: vertical, up to 3 minutes; 15-40 seconds works well here. First line of the description: which episode it comes from.

YouTube changes its rules. When something important depends on one, read the current help page first.

## After the upload
Ask the user for these numbers after 3 to 7 days, and write them into the bible:

| Number | Weak means |
|---|---|
| people who click | picture or title does not raise a question |
| still watching after 30 s | the start is slow: shorten the first shot, start with the danger |
| place where many leave | look at that shot. Too long? Unclear? |
| comments | which character do they name? Give that one more time |

Change one thing per episode, otherwise nobody knows what helped.

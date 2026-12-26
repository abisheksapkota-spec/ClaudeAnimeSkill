# Story and shot list

## Contents
- [Start with one sentence](#start-with-one-sentence)
- [The shape of a short episode](#the-shape-of-a-short-episode)
- [Other shapes](#other-shapes)
- [Fight writing](#fight-writing)
- [Dialogue](#dialogue)
- [Shot list](#shot-list)
- [Keeping people for the next episode](#keeping-people-for-the-next-episode)

## Start with one sentence
*Somebody wants something, somebody or something is in the way, and it costs them something.* If you cannot write that sentence, no effect will save the episode.

Example (the film in `--from moon-fight`): *A young swordsman wants to end the demon who darkened the moon, the demon is far stronger, and he only wins when he stops fighting for revenge.*

## The shape of a short episode
For 60 seconds:

| Time | Job | Typical shots |
|---|---|---|
| 0-3 s | **A question.** Start inside the scene: danger, a strange picture, a line that needs an answer. No logo, no greeting | wide picture with one wrong thing in it |
| 3-15 s | Who and where. Two people, one conflict | medium shots, two close-ups |
| 15-17 s | Title card on a hit | `card(...)` with `'title'` sound |
| 17-35 s | It goes wrong. The hero loses ground, each beat worse than the last | fast shots, 1.5-2.5 s |
| 35-42 s | The low point. Quiet, one line, one memory or a choice | slow push-in, `silence` or `warm` music |
| 42-52 s | The answer. One clear idea, not only more power | one long build, slow motion, last strike |
| 52-60 s | What it cost, and a hook for the next episode | wide calm picture, `card` "TO BE CONTINUED" |

The first 3 seconds decide whether people stay. Put the best picture you can make there.

## Other shapes
- **Lesson:** teacher and student, one mistake three times, then done right (the starter episode is a very small one).
- **Mystery:** find a strange thing, follow it, last picture changes its meaning.
- **Everyday comedy:** the same small problem three times, bigger each time, then a surprise. Bright look, spring or summer, `calm` and `warm` music.
- **Travel:** a new place in each episode (field, forest, shrine), one stranger, one problem.

Change the shape from episode to episode. Ten fights in a row feel the same.

## Fight writing
A fight is a talk with swords. Each exchange must change something: who is ahead, the distance, the place, or what we know.

1. **Stare.** Both in one picture, then one close-up each. Wind, no music.
2. **First clash.** Equal strength, blades lock, faces close. One line.
3. **Flurry.** 3-5 strikes in one shot, cut on the hits.
4. **The strong one wins.** The hero is thrown, blocks, loses footing.
5. **Low point.** On one knee. Silence.
6. **Change.** New idea or reason.
7. **Last exchange.** Both run, one strike each, then hold with no sound for a second.
8. **After.** Wind comes back. Sword goes in slowly.

Keep one direction: if the hero looks right in shot 1, he looks right for the whole fight. Break this only on purpose, for example when he takes the lead. No blood is needed: light, dust, torn cloth and a falling sword say it better and keep the video open to more viewers.

## Dialogue
- 4 to 8 short lines in a minute. Under 8 words each. If the picture already says it, cut the line.
- Each person sounds different: one is short and dry, one talks fast, one asks questions.
- Put lines in the quiet shots, not on hits.
- Japanese lines: natural spoken Japanese, not translated English. Check each reading that the tool prints.

## Shot list
Write this table before any code. It becomes `shots.js` one row at a time.

| id | s | place, mood | we see | camera | line | sound, effect |
|---|---|---|---|---|---|---|
| open | 3.5 | shrine, dusk | empty gate, one lantern goes out | slow push in, low | - | wind, lantern |
| face | 2.0 | | Aya turns her head | close, 28 mm fov | "You came back." | cloth |

Add up the seconds. Then remove one shot. It is almost always better.

## Keeping people for the next episode
- End on an open question that the title of the next episode answers.
- Keep one thing that comes back in each episode: a sound, an object, a place, a last line.
- Write each promise into the bible under "open questions", so that it gets answered.

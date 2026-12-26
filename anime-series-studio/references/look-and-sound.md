# Look, light, places, music and sound names

## Contents
- [Look and season](#look-and-season)
- [Places](#places)
- [Moods of light](#moods-of-light)
- [A new place or thing](#a-new-place-or-thing)
- [Music](#music)
- [Sound names](#sound-names)
- [Mixing](#mixing)

## Look and season
In `src/episode/config.js`:

| `style` | |
|---|---|
| `'flat'` | bright colours, two tones of light, thin dark lines, white cartoon smoke. Faster to render, clear on a phone |
| `'night'` | dark blue, glowing lanterns, light bloom, blurred background, painted smoke. Always winter. About twice as slow |

`season` (flat only): `'snow'` white ground and roofs, falling snow · `'spring'` pink trees and petals · `'summer'` green, nothing falls · `'autumn'` orange trees and leaves.

Try another look without changing the film: `python3 studio.py sheet --style night` or `--season autumn`.

Give each story part of a series its own season. It costs nothing and viewers see at once that time has passed.

## Places

| `place` | What is there |
|---|---|
| `village` | long street, wooden houses, lanterns with a sign (`lantern` in the config), big red gate at the end |
| `field` | open road, fence, sign post, single trees, mountains. Good for walking and first meetings |
| `forest` | path between tall trees, rocks, logs. Good for hiding and being watched |
| `shrine` | row of red gates, stepping stones, stone lanterns, main house. Good for secrets and endings |
| `dojo` | inside: wooden floor, paper windows, sword racks, scroll. Good for lessons and talks |

`place:'forest'` in one shot, or for the whole episode in the config. Only the places that are used get built.

## Moods of light
`mood:MOOD.x` in a shot.

| Mood | Flat look | Night look |
|---|---|---|
| `night` (normal), `dim` | clear day | moonlight; `dim` has weaker lanterns |
| `dusk` | pink and gold sky | weaker lanterns |
| `evening` | deep blue, lanterns on | like night |
| `bright` | very light, white moon | bright moon |
| `blood` | purple and orange, dark moon with a red ring | red, no lanterns |
| `still` | violet, frozen, dark moon | violet, almost black |

`mm(MOOD.night,MOOD.dusk,k)` mixes two moods. A change of light in the middle of a fight is a strong story moment: use it once.

## A new place or thing
Places are functions in `src/engine/world.js`, in the object `PL`. Copy a short one (`field`), give it a new name and use the helpers there: `put(material, geometry, x,y,z, turn)`, `box(w,h,d)`, `tree`, `pine3`, `rock`, `tuft`, `gate`, `stoneLantern`, `house(x,z,turn,width,depth,height,twoFloors)`. Materials: `wood dark plaster shoji tile stone red snow lantern cloth leaf leaf2 grass floor`. End with `flush('name')`. Keep the middle road free (x -3.5 to 3.5).

## Music
The music is calculated from moods: `music('open','calm');music('clash','fight');`

| Mood | Sounds like |
|---|---|
| `calm` | koto, bell, bamboo flute, much space |
| `tension` | low strings, drum that gets faster |
| `fight` | taiko drums, fast strings, shamisen, brass, melody |
| `hero` | big chords, melody goes up, drums |
| `warm` | soft strings and koto, small melody |
| `title` | one big hit with a long tail |
| `end` | warm, then a last bright chord |
| `silence` | only wind. The strongest one before a last strike |

`bpm` (120 heavy, 150 normal, 170 wild) and `key` (-5 to 5) in the config make episodes sound different. One mood can have its own key: `music('final','hero',{key:2})`. A mood needs 2 seconds or more to be heard.

**Own music:** write `src/episode/music.py`; it then replaces the moods. `<skill>/assets/examples/moon-fight/music.py` is a full score with the same instruments. Only use a finished music file if the user has the rights to it on YouTube.

A series needs a **signature**: 4 to 6 notes that come back in each episode, for example always on the title. Write them in the bible.

## Sound names
For `ev` and `evs`: `[time, 'name', loudness 0.3-1.2]`.

- **Feet:** `step` `run` `stepk` (heavy demon step) `slide` `jump` `land`
- **Sword:** `draw` `click` `sheath` `whoosh` `whooshd` (heavy, dark) `swishlow` `clang` `grind` (locked blades) `glint` `stab` `finalcut`
- **Weight:** `impact` `debris` `fall` `burst` `dash`
- **Power:** `moonbreath` `moonburst` `darkwave` `roar` (made from brass, not a voice) `eclipse` `eyes`
- **Soft:** `cloth` `lantern` `bloomlight` `dissolve`
- **Time and titles:** `slow` (start of slow motion) `title`

An unknown name makes no sound and the tool prints a note. Steps sound like snow in winter and like earth in the other seasons.

Per strike: `whoosh` 0.05-0.1 s before the contact, `clang` exactly on it. Not more than about 6 loud sounds in a second.

## Mixing
`python3 studio.py sound` mixes everything, makes music quieter under voices and sets the loudness for YouTube (-14 LUFS, peaks below -1 dB). It prints for each line how much louder the voice is than the rest: 6 dB or more is clear, under 3 dB is hard to understand. To fix a line: `"gain":1.3` in `lines.json`, or move a loud effect away from it.

You cannot hear the result. Say this to the user and ask them to listen once with headphones and once on a phone.

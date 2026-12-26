# Shots: all fields, poses, camera, effects

## Contents
- [The file](#the-file)
- [Space and directions](#space-and-directions)
- [Shot fields](#shot-fields)
- [Poses](#poses)
- [Moving characters](#moving-characters)
- [Camera](#camera)
- [Slow motion](#slow-motion)
- [Effects](#effects)
- [Faces](#faces)
- [Words on screen](#words-on-screen)
- [Sounds and music](#sounds-and-music)
- [Recipes](#recipes)

## The file
`src/episode/shots.js` imports helpers from `../engine/kit.js`, then:

```js
const { shot, thumb, music, done }=episode({lines,vo});
shot({id:'clash',dur:2.5, ren:[...], aya:[...], cam:cam({...}), fx:..., evs:[...]});
music('clash','fight');
thumb({id:'thumbA', ...});                       // a picture for the thumbnail, not in the film
export const { SHOTS, THUMBS, VO, SUBS, EVENTS, MUSIC, CUTS }=done();
```
Shots play in the order they are written, with hard cuts. A shot does not know the shot before it: set every position again.

## Space and directions
Metres. The road runs along **z**. The camera normally looks towards **-z** (the big gate and the moon are there, at z = -31).

- `spot(x, z, turn, y)`: x left/right, z towards the camera is +, turn in degrees, y height above the ground.
- `RIGHT` (looks to the right of the picture), `LEFT`, `AWAY` (back to the camera), `CAMERA` (looks at us). Any angle works: `spot(0,0,26)`.
- The free road is about x -3.5 to 3.5. In the dojo stay between x -4 and 4, z -8.5 and 8.5, camera lower than 3.3.
- People are 1.6-1.75 m tall. Two who face each other to talk: 1.4-1.8 m apart. Blades meet at about 1.6 m apart.

## Shot fields

| Field | Meaning |
|---|---|
| `id`, `dur` | name (letters and numbers) and seconds |
| `<character>` | a list of `[time, pose, ease]`, or a function `T => pose`. Characters who are not named are not in the shot |
| `cam` | `cam({...})` or a function. `camV` is an own camera for vertical Shorts |
| `place` | `village` `field` `forest` `shrine` `dojo`; without it the one in `config.js` |
| `mood` | light: `MOOD.night` (normal day in the flat look), `dusk`, `evening`, `blood`, `still`, `bright`; or a function, for example `t=>mm(MOOD.night,MOOD.blood,ramp(t,1,2))` |
| `wind` | `[x,y,z]` or a function of time. 0.5 calm, 1 normal, 3 storm |
| `warp` | slow motion, see below |
| `fx` | `(fx,F,sh)=>{...}` effects |
| `ex` | faces over time: `{aya:t=>({angry:.5})}` |
| `post` | `(t,T)=>({flash,flashC,spd,dirL})`, full-screen effects |
| `shake` | `[[time, strength, fade]]`, for example `[[.62,.05,9]]` |
| `title` | `card({...})` |
| `ev` | sounds at screen time: `[[.5,'step',.6]]` |
| `evs` | sounds at scene time. Use this in shots with `warp`, so that the sound stays on the hit |
| `sb` | size of the shadow area in metres: 4 close-up, 6 medium, 9 wide. Smaller gives sharper shadows |
| `sc` | centre of the shadow area when people travel: `T=>[x,0,z]` |
| `moon` | `{d:[x,y,z], r:.115}` direction and size of the big moon |
| `key` | direction of the light, normal `[-.55,.95,.55]` |
| `hand` | small hand-held movement, normal `.006`, 0 = off |
| `each` | `(t,T,F)=>{...}` runs on every frame, for special things |

`t` is screen time, `T` is scene time (slower in slow motion).

## Poses
`at(L.name, spot(...), {changes})` puts a pose at a place.

| Group | Names |
|---|---|
| Everyday | `idle` `talk` `talk2` `point` `fists` `cheer` `bow` `sit` |
| Ready | `stand` (sword low in the hand) `guard` `waki` (sword back, before a run) `high` `highR` `highL` `crouch` |
| Sword in scabbard | `iaiReady` `iaiLow` `iaiMid` `iaiCut` `sheathe` |
| Cuts, middle and end | `downM` `downE` (straight down) · `kesaRM` `kesaRE` (from right shoulder) · `kesaLM` `kesaLE` (from left shoulder) · `riseM` `riseE` (upwards) · `sideM` `sideE` (sideways) |
| Defence | `blockH` `blockV` `lock` (blades pressed together) |
| Trouble | `hit` `kneel` `kneelUp` (looks up) `tuck` (roll in the air) `leap` |
| Demon | `kStand` `kSpread` (arms wide) |

**Changes** (third argument) that are often useful: `hd:[nod,turn,tilt]` head, `sp:[bend,turn,tilt]` back, `hip:[x,y,z]` body lower or higher, `hipR:[..]` hip turn, `sw:[x,y,z]` right hand, `lh:[x,y,z]` left hand (metres from the chest), `ex:{...}` face, `two:1` both hands on the sword, `sheath:1` hand on the sword in its scabbard, `sheath:2` sword in the scabbard and hands free.

`sit` needs a seat: add `fx:(fx,F)=>seat(fx,F,x,z,turn)` with the same place and turn as the person (a log; `'stool'` as last value gives a box). On the ground use `kneelUp`.

**Ease** (third value of a key) is how the movement arrives: `'out'` fast then soft, for strikes and landings; `'in2'` slow start, for run-ups; `'io'` soft both sides, for calm movement (this is the normal one); `'snap'` very sudden; `'lin'` even.

## Moving characters
Run and walk are functions of distance, so that the feet do not slide:

```js
aya:T=>{const x=3-3.2*T;                                  // 3.2 metres per second
  const m=pose(run((3-x)/1.5,{arms:'waki'}));             // one full step pair is 1.5 m
  m.root=spot(x,0,LEFT);return m}
```
`walk(distance/1.05)` for walking. `arms`: `'waki'` holds the sword back, `'free'` empty hands, `'walk'` hand on the scabbard. `mix(a,b,k)` blends two poses: end a run with `mix(run, pose(L.guard), ss(T,.5,.8))`. `upper(run, strike, k)` strikes while the legs run.

A good strike:
```js
[[0,at(L.high,p)], [.40,at(L.high,p2),'in2'], [.50,at(L.downM,p3),'out'], [.60,at(L.downE,p3),'out'], [1.5,at(L.downE,p4)]]
```
wind-up, step in, the hit after 0.10 s, end after another 0.10 s, then hold.

## Camera
```js
cam:cam({p:[[-1.2,1.0,9.5],[-.4,1.5,7.2]], l:[[0,2.6,-10],[0,2.3,-10]], fov:42, roll:[-3,1], dur:3.6, ease:'s'})
```
`p` where it is, `l` what it looks at: one point, or `[from,to]`. `fov` or `roll`: one number or `[from,to]`.

| Shot | Distance, `fov` |
|---|---|
| wide, place | 7-10 m, 40-46 |
| two people | 3.5-5 m, 34-38 |
| one person, waist up | 1.9-2.5 m, 32-34 |
| face | 0.55-0.8 m, 26-30 |
| eyes | 0.3-0.45 m, 20-24 |

- Low camera (y 0.4-0.9) = strong, dangerous. High camera (y 2+) = small, lost.
- Move slowly, 0.2-1 m in a shot. A camera that stands completely still looks dead, one that flies looks like a game.
- For a face, look at about y 1.50 for the tall models, and leave space on the side they look to.
- Put the eyes at one third from the top, and keep the lowest 15 % free for subtitles.
- In vertical Shorts the view gets wider automatically. When the two people do not fit, give the shot a `camV`.

## Slow motion
`warp:warp([[screen,scene],...])`. Example: normal until 0.60, then almost stopped, then normal again.
```js
warp:warp([[0,0],[.60,.60],[1.0,.70],[2.5,2.2]])
```
Pose times, `fx` times and `evs` are **scene** times. `ex`, `post`, `title` and `ev` use screen time first. Slow motion belongs to the hit itself: enter it 0.02 s before the contact.

## Effects
Ready-made, normally enough:

| Call | What |
|---|---|
| `clashFX(fx,F,sh,T,{big:1.2})` | star, sparks and ring exactly where two blades meet at scene time T. With more than two people add `who:['ren','aya']` |
| `slamFX(fx,[x,0,z],T,{big:1})` | dust, stones, ring on the ground |
| `stepFX(fx,[x,0,z],T,seed)` | small dust of one step |
| `F.trail('ren',sh,{win:[.38,.62]})` | light behind the moving blade between two times |

Single parts: `fx.puffs({p,t0,n,r,spread,up,life,pal})` (`pal`: `snow` `dust` `mist` `blue` `dark`), `fx.sparks({p,t0,n,sp,dir})`, `fx.motes({p,box,n,vel,life,c,loop})` floating lights, `fx.ring({p,t0,dur,r0,r1})`, `fx.flare({p,t0,size})`, `fx.debris({p,t0,n})`, `fx.crescent({p,rot,r,t0,vel,kind:'moon'|'dark'})` flying cut, `fx.aura(T=>[x,y,z])` dark smoke around someone.

`post`: `flash` 0-1 with `flashC:[r,g,b]`, `spd:[x,y,strength,0]` speed lines towards a point (0.5,0.5 = middle), `dirL:[x,y]` lines of a fast sideways run, `fade` to black. The night look also has `dof` (blur strength), `foc` (metres), `bloom`, `rad`, `imp`.

Keep flashes to one or two frames and `flash` at 0.5 or lower, not more than twice in one second. Shake counts as flashing too, because the picture jumps between light walls and dark windows: 0.05 for a normal hit, 0.2 only for the biggest one, and let it die in half a second (`fade` 5-9).

## Faces
Mouths move by themselves during a line. Blinking is automatic (`noblink:1` stops it). Values 0-1: `angry` `happy` `sad` `relaxed` `smirk` `grit` (teeth), eyes `blinkLeft` `blinkRight` `blink`. Presets: `EX.calm` `EX.focus` `EX.rage` `EX.pain` `EX.soft` `EX.grin`. Small values (0.3-0.6) look better than full ones.

## Words on screen
`title:card({big:'THE FIRST LESSON', small:'Episode 1', jp:'最初の稽古', y:.36, from:.5, to:3.4})`. Subtitles come from `lines.json` by themselves.

## Sounds and music
`ev` / `evs`: `[time, name, loudness]`. `music('shotId','mood')` starts a mood at that shot and it plays until the next one. All names: `look-and-sound.md`.

## Recipes
- **Entrance:** feet first (low camera, dust), then the back with moving scarf, then the face.
- **Two people who hate each other:** same size and height in both close-ups, opposite sides of the picture, each push-in a little closer.
- **Being thrown:** `hit` with `root` moving backwards in an arc (`y` up and down), then `slamFX`, then `kneelUp`.
- **Last strike:** both run (1.5 s) → black or white frame → both stand behind each other, backs turned, 1.2 s without music → one falls.
- **Travel shot:** camera and person move at the same speed, `sc` follows the person.

The complete duel in `<skill>/assets/examples/moon-fight/shots.js` has a working example of nearly all of these. Search there before inventing a new one.

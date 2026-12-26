# Characters

## Contents
- [Make one with settings](#make-one-with-settings)
- [All settings](#all-settings)
- [The four base models](#the-four-base-models)
- [Line-up check](#line-up-check)
- [Design rules](#design-rules)
- [Use the user's own model](#use-the-users-own-model)
- [Deeper changes](#deeper-changes)

## Make one with settings
Characters live in `src/episode/cast.js`. The name on the left is the name used in shots and lines.

```js
import { makeRen } from '../engine/ren.js';
import { makeHero } from '../engine/hero.js';
export const CAST={
  ren:makeRen,
  aya:R=>makeHero(R,{name:'aya',model:'Darkness_Shibu',hair:'#6b4fa0',eyes:'#e0a030',
    top:{dark:'#3a2f5c',light:'#6a5ca6'},shoes:'#4a3528',
    cape:{color:'#4a3b78',trim:'#e8c25a'},sword:{sheathColor:'#5a2440'}}),
};
```
Only characters that appear in a shot are loaded. `ren` (moon swordsman) and `kuro` (horned demon) are finished designs from the example film. For a new series make new main characters, so that the channel has its own faces.

## All settings

| Setting | Meaning |
|---|---|
| `model` | one of the four below, or the name of the user's own file in `assets/` without `.vrm` |
| `scale` | height: 0.8 child, 1 normal, 1.15 tall, 1.3 giant |
| `skin` | a tint: `'#ffffff'` as it is, `'#e8c4a4'` tan, `'#c99a78'` brown, `'#8d5f45'` dark, `'#c8d4e8'` ghost |
| `hair`, `eyes`, `top`, `bottom`, `shoes`, `tie` | a colour, or `{dark,light}` to colour the dark and light parts of the cloth separately (keeps a white shirt under a dark jacket) |
| `legs` | leggings colour. Always on for the two skirt models |
| `scarf` | `{color,tip,len}` two long moving ends |
| `cape` | `{color,trim,len,torn}` `torn:14` makes an old, ripped edge |
| `coat` | `{color,trim,edge,len,belt}` long swordsman's tails |
| `ponytail` | `{len,tie}` best on short hair |
| `horns` | `{color,size}` |
| `sword` | `{sheathColor}`, `{long:true}` great sword, `{dark:true}` black blade, `{scabbard:false}` |
| `eyeGlow` | 0 to 1, for a power moment or a demon |
| `hide` | hides parts by name, for example `/AccessoryNeck/` |

## The four base models
Free VRoid sample models, CC0 (free for any use, also commercial).

| Name | Looks like | Good for |
|---|---|---|
| `HairSample_Male` | young man, short dark hair, hoodie, long trousers | hero, friend |
| `Sakurada_Fumiriya` | taller young man, light messy hair, vest, shirt, tie | rival, calm type, teacher |
| `Sendagaya_Shibu` | girl, black bob hair, vest, bow tie, pleated skirt | student, lively type |
| `Darkness_Shibu` | girl, bob hair with a flower, long-sleeved dress | mystery, princess, villain |

`Darkness_Shibu` has a flower print on the dress: `light` is the colour of the dress, `dark` the colour of the print. Two shades of one colour look best (`{dark:'#3a2f5c',light:'#7f72b8'}`).

Four faces are not many. Different hair colour, height, skin, scarf, cape and pose make about ten people who look different. For more, make own models (below).

## Line-up check
Put each new character in a small test picture first. Add this to `shots.js`, run `python3 studio.py still lineup 0`, look, and delete it afterwards:

```js
thumb({id:'lineup',sb:6,aya:[[0,at(L.idle,spot(-.6,0,10))]],ren:[[0,at(L.idle,spot(.6,0,-10))]],cam:{p:[0,1.1,4],l:[0,.95,0],fov:32}});
```
Look also at the back (`AWAY`) and at one strong pose (`L.high`, `L.kneelUp`).

## Design rules
- **Shape first.** Each main character must be known from the black outline alone: scarf, cape, horns, ponytail, height.
- **Three colours** per character: one big, one small, one bright point. Hero warm against a cold villain, or the other way round.
- Give the main two people opposite colours, so that viewers can follow a fast fight.
- One thing with a meaning (a torn scarf, a broken guard) gives you story for later episodes.
- Write the final settings in the bible. Never change a main character's colours without a story reason.

## Use the user's own model
A model from VRoid Studio (free program) gives a fully own character:
1. Export as **VRM 0.0**, put the file in `assets/`, for example `assets/hana.vrm`.
2. `hana:R=>makeHero(R,{name:'hana',model:'hana'})`. Colours that are not named stay as they are.
3. Check the line-up. If a scarf, coat or cape sits wrong, change `scale` or leave the add-on out.

Use only models that the user made or whose licence allows videos on a money-earning channel. Most models in shops and on Hub pages have their own rules: read them first. The extra anger and smile shapes need a VRoid face; other faces still talk and blink.

## Deeper changes
`src/engine/ren.js` and `kuro.js` show how a full design is made: painted cloth textures, a glowing blade, cracks of light. Copy one to a new file in `src/engine/`, change it, and add it to `cast.js`. The next episode made with `--from ../ep01` keeps it.

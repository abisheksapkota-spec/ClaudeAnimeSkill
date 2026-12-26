// Who can appear. The name on the left is the name used in shots.js and lines.json
import { makeRen } from '../engine/ren.js';
import { makeKuro } from '../engine/kuro.js';
import { makeHero } from '../engine/hero.js';
export const CAST={
  ren:makeRen,      // the moon swordsman (fully designed)
  kuro:makeKuro,    // the hollow demon (fully designed)
  mio:R=>makeHero(R,{name:'mio',model:'Sendagaya_Shibu',hair:'#e8743b',eyes:'#2fae8e',top:{dark:'#1f7a74',light:'#fdf6e6'},bottom:'#23435f',shoes:'#7a4a30',tie:'#f4c04a',coat:{color:'#1f7a74',trim:'#f4c04a'},scarf:{color:'#f4f0e4',tip:'#e8743b',len:.8},sword:{sheathColor:'#8a2f2a'}}),
};

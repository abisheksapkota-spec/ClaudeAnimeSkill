// STARTER EPISODE: a 19-second scene that uses each main idea once. Replace the shots with your own story.
import { episode, card, cam, spot, warp, clashFX, stepFX, slamFX, seat, upper, L, EX, at, run, walk, pose, mix, MOOD, E, lerp, ramp, ss, RIGHT, LEFT, AWAY, FLAT } from '../engine/kit.js';
import { CONFIG } from './config.js';import lines from './lines.json';import vo from './vo.json';
const { shot, thumb, music, done }=episode({lines,vo});

// 1. where are we: slow wide shot, title of the episode
shot({id:'open',dur:3.6,wind:[1.2,.1,.6],sb:9,
  ren:[[0,at(L.idle,spot(0,-6,0))]],
  cam:cam({p:[[-1.2,1.0,9.5],[-.4,1.5,7.2]],l:[[0,2.6,-10],[0,2.3,-10]],fov:42,dur:3.6}),
  title:card({big:CONFIG.title,small:'Episode '+CONFIG.episode,jp:'最初の稽古',y:.36,from:.5,to:3.4}),ev:[[.5,'title',.7]]});

// 2. the student runs in and stops (walk/run cycle blended into a pose)
shot({id:'meet',dur:3.2,wind:[1.0,.1,.4],sb:6,
  mio:T=>{const x=T<.55?2.6-3.2*T:.84-.18*(1-Math.exp(-(T-.55)*7)),r=pose(run((2.6-x)/1.5,{arms:'free',lean:16})),s=pose({...L.fists});const m=mix(r,s,ss(T,.45,.75));m.root=spot(x,0,LEFT);return m},
  cam:cam({p:[[-1.0,1.22,1.9],[-.85,1.25,1.7]],l:[[.62,1.20,0],[.64,1.22,0]],fov:34,dur:3.2}),
  ex:{mio:t=>({angry:.35,happy:.25})},
  fx:fx=>{stepFX(fx,[1.9,0,0],.18,2);stepFX(fx,[.9,0,0],.5,3)},ev:[[.1,'run',1],[.3,'run',1],[.52,'land',.6]]});

// 3. close-up, one line
shot({id:'smile',dur:2.1,wind:[.8,.1,.5],sb:4,
  ren:[[0,at(L.idle,spot(-1.2,0,RIGHT),{hd:[4,-6,0]})],[1.2,at(L.idle,spot(-1.2,0,RIGHT),{hd:[-2,-10,0]}),'io']],
  cam:cam({p:[[-.25,1.52,.62],[-.33,1.52,.55]],l:[-1.17,1.53,.02],fov:28,dur:2.1}),ex:{ren:t=>({relaxed:.45})}});

// 4. the clash: both strike, slow motion at the moment the blades meet
{const T1=.62;shot({id:'clash',dur:2.5,wind:[1.4,.1,.6],sb:7,warp:warp([[0,0],[.60,.60],[1.0,.70],[2.5,2.2]]),shake:[[T1,.05,9]],
  mio:[[0,at(L.high,spot(2.5,0,LEFT))],[.40,at(L.high,spot(1.25,0,LEFT)),'in2'],[T1,at(L.downM,spot(.82,0,LEFT)),'out'],[.95,at(L.lock,spot(.86,0,LEFT)),'out'],[2.3,at(L.lock,spot(1.02,0,LEFT),{sp:[8,-4,0]})]],
  ren:[[0,at(L.guard,spot(-.95,0,RIGHT))],[.45,at(L.guard,spot(-.85,0,RIGHT))],[T1,at(L.blockV,spot(-.82,0,RIGHT)),'out'],[2.3,at(L.lock,spot(-.80,0,RIGHT)),'io']],
  cam:cam({p:[[-.1,1.05,4.4],[.1,1.12,3.5]],l:[[.2,1.15,0],[0,1.22,0]],fov:36,roll:[-3,1],dur:2.5}),
  fx:(fx,F,sh)=>{clashFX(fx,F,sh,T1,{big:1.2});F.trail('mio',sh,{win:[.38,T1+.02]});stepFX(fx,[1.2,0,0],.4,5)},
  post:(t,T)=>({flash:T>=T1&&T<T1+.03?.35:0,spd:[.5,.5,T>=T1&&T<T1+.10?1:0,0]}),evs:[[.40,'whoosh',.8],[T1,'clang',1.1],[T1+.04,'slow',.6],[.9,'grind',.6]]})}

// 5. she falls back, sits in the grass and smiles
shot({id:'after',dur:3.0,wind:[.7,.1,.4],sb:6,
  mio:[[0,at(L.hit,spot(.9,0,LEFT),{hip:[0,-.30,-.10]})],[.28,at(L.kneelUp,spot(1.15,0,LEFT)),'out'],[1.3,at(L.kneelUp,spot(1.15,0,LEFT),{hd:[-14,4,0],ex:{happy:.7}}),'io']],
  ren:[[0,at(L.stand,spot(-.75,0,RIGHT))],[1.5,at(L.stand,spot(-.75,0,RIGHT),{hd:[10,0,0]}),'io']],
  cam:cam({p:[[-1.35,1.55,2.6],[-1.15,1.45,2.4]],l:[[.55,.95,0],[.55,.92,0]],fov:38,dur:3}),
  fx:fx=>slamFX(fx,[1.2,.03,0],.26,{big:.28}),ev:[[.26,'land',1]]});

// 6. last picture and the end words
shot({id:'end',dur:4.4,mood:MOOD.dusk,wind:[1.0,.1,1.0],sb:9,sc:T=>[0,0,-T*.9],
  ren:T=>{const z=1.0-.9*T,m=pose(walk((1-z)/1.08));m.root=spot(-.45,z,AWAY);return m},
  mio:T=>{const z=1.2-.9*T,m=pose(walk((1.2-z)/1.0+.4));m.root=spot(.45,z,AWAY);return m},
  cam:cam({p:[[.3,.9,5.2],[0,2.0,7.0]],l:[[0,1.7,-10],[0,3.0,-10]],fov:40,ease:'io',dur:4.4}),
  title:card({big:'TO BE CONTINUED',jp:'つづく',y:.34,from:1.3}),
  post:t=>({flash:ss(t,3.9,4.35),flashC:[1,1,1]}),ev:[0,1,2,3,4,5].map(i=>[i*.6+.05,'step',.6])});

// the soundtrack: one mood from each named shot until the next one
music('open','calm');music('smile','tension');music('clash','fight');music('after','warm');music('end','end');

// pictures for the thumbnail (not part of the film)
thumb({id:'thumbA',mood:MOOD.night,sb:5,ren:[[0,at(L.guard,spot(0,0,26),{sp:[6,0,0],hd:[2,-8,0],sw:[-.16,.16,.30],b:[.62,.78,.10],e:[0,-.2,.98]})]],cam:{p:[.02,1.24,1.95],l:[.03,1.36,0],fov:30,roll:-5},moon:{d:[0,.085,-1],r:.205}});
thumb({id:'thumbB',mood:MOOD.dusk,sb:5,mio:[[0,at(L.guard,spot(0,0,-24),{hd:[4,8,0]})]],ex:{mio:()=>({angry:.5,happy:.2})},cam:{p:[-.02,1.12,1.95],l:[-.02,1.22,0],fov:30,roll:5},moon:{d:[0,.075,-1],r:.195}});

export const { SHOTS, THUMBS, VO, SUBS, EVENTS, MUSIC, CUTS }=done();

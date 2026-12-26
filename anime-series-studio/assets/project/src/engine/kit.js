// Helpers for writing shots. Everything an episode needs is exported from here.
import * as THREE from 'three';
import { FLAT, SEASON } from './flat.js';
import { V, D, clamp, lerp, ramp, ss, smooth, E, noise1 } from './util.js';
import { pose, mix, sample, animate } from './actor.js';
import { L, EX, at, run, walk } from './poses.js';
import { MOOD, mm } from './mood.js';
export { THREE, FLAT, SEASON, V, D, clamp, lerp, ramp, ss, smooth, E, noise1, pose, mix, sample, animate, L, EX, at, run, walk, MOOD, mm };
export const TEXT=[];            // every word drawn on screen, so that its letters are loaded
export const RIGHT=90,LEFT=-90,AWAY=180,CAMERA=0;   // facing: turn in degrees for root
// where a character stands: x (left/right), z (towards the camera is +), turn, height
export const spot=(x,z,turn=0,y=0)=>[x,y,z,turn,0,0];
// a slow camera move: cam({p:[[from],[to]], l:[[from],[to]], fov:35 | [40,32], roll, dur, ease})
export const cam=o=>t=>{const d=o.dur||3,k=(E[o.ease||'s'])(ramp(t,-.3,d+.3)),v=q=>Array.isArray(q[0])?q[0].map((x,i)=>lerp(x,q[1][i],k)):q,n=q=>Array.isArray(q)?lerp(q[0],q[1],k):q;return {p:v(o.p),l:v(o.l),fov:n(o.fov??35),roll:n(o.roll??0)}};
// piecewise time warp for slow motion: warp([[screen time, scene time],...])
export const warp=pts=>t=>{if(t<=pts[0][0])return pts[0][1]+(t-pts[0][0]);for(let i=1;i<pts.length;i++)if(t<pts[i][0]){const a=pts[i-1],b=pts[i];return lerp(a[1],b[1],(t-a[0])/(b[0]-a[0]))}const l=pts[pts.length-1];return l[1]+(t-l[0])};
export const unwarp=(w,s,dur)=>{for(let t=0;t<=dur+.5;t+=.002)if(w(t)>=s-1e-6)return t;return dur};
const mv=(a,b,k)=>a.map((x,i)=>lerp(x,b[i],k));
// upper body from a strike pose, legs from a run cycle
export const upper=(r,s,k)=>{const R=pose(r),m=mix(R,s,k);m.ftL=R.ftL;m.ftR=R.ftR;m.hip=R.hip;m.root=R.root;m.hipR=mv(R.hipR,s.hipR,k*.6);return m};
// two blades meet: finds the exact point and puts star, sparks and ring there. Call it inside fx:(fx,F,sh)=>{...}
export const clashFX=(fx,F,sh,T,{big=1,seed=1,who}={})=>{const p=F.clash(sh,T,who).toArray();fx.flare({p,t0:T,dur:.13+.07*big,size:.62*big,seed});fx.sparks({p,t0:T,n:Math.round(46*big),sp:7*Math.sqrt(big),seed,cone:1.1});fx.sparks({p,t0:T,n:Math.round(18*big),sp:4,seed:seed+50,life:1.0,w:.006,c0:[2.4,3,4],c1:[.4,.8,2]});fx.ring({p,t0:T,dur:.24,r0:.1,r1:1.25*big,rot:[0,seed*37,0],w:.12,c:[1.0,1.3,2.0]});return p};
// a heavy landing or slam on the ground
export const slamFX=(fx,p,T,{big=1,seed=4}={})=>{fx.puffs({p,t0:T,n:Math.round(30*big),r:.46*big,spread:6.5*big,up:1.5,life:1.1,src:.5,seed});fx.puffs({p,t0:T+.02,n:12,r:.36*big,spread:2.6,up:4.5*big,life:1,src:.4,seed:seed+5});fx.debris({p,t0:T,n:Math.round(26*big),sp:4.5,up:5.5*big,r:.10});fx.ring({p:[p[0],.07,p[2]],t0:T,dur:.5,r0:.4,r1:6*big,c:[1.8,1.6,1.4]})};
export const stepFX=(fx,p,t0,seed=1)=>fx.puffs({p,t0,n:6,r:.10,spread:.5,up:.32,life:.65,seed});
// something to sit on for the pose L.sit: seat(fx,F,x,z,turn) inside fx:(fx,F)=>{...}  kind: 'log' or 'stool'
export const seat=(fx,F,x,z,turn=0,kind='log')=>{const g=kind=='log'?new THREE.CylinderGeometry(.21,.23,1.15,14).rotateZ(Math.PI/2):new THREE.BoxGeometry(.46,.42,.40),d=turn*D,o=new THREE.Mesh(g,F.w.mats[kind=='log'?'wood':'dark']);o.position.set(x-Math.sin(d)*.06,.21,z-Math.cos(d)*.06);o.rotation.y=d;o.castShadow=o.receiveShadow=true;fx._(o,()=>{},0)};
// ---- words on screen
const fit=(g,f,x,z,max)=>{g.font=f(z);while(g.measureText(x).width>max&&z>12){z*=.96;g.font=f(z)}return z};
function words(g,x,y,f,z,max,k,color,edge){fit(g,f,x,z,max);g.lineJoin='round';if(FLAT){g.strokeStyle=edge||'#14305c';g.lineWidth=z*.20;g.strokeText(x,g.cx,y)}else{g.shadowColor='rgba(4,8,40,.95)';g.shadowBlur=26*k}g.fillStyle=color;g.fillText(x,g.cx,y);if(!FLAT)g.fillText(x,g.cx,y);g.shadowBlur=0}
// card({big:'THE FIRST LESSON', small:'Episode 1', jp:'最初の稽古', y:.40, from:.3, to:99, color, accent})
export const card=({big='',small='',jp='',y=.40,from=.2,to=99,color='#ffffff',accent='#ffd451'})=>{TEXT.push(big,small,jp);return (g,W,H,t)=>{const a=ss(t,from,from+.35)*(1-ss(t,to-.3,to));if(a<=0)return;const v=H>W,k=v?W/1080:H/1080,Y=H*y+(1-ss(t,from,from+.45))*22*k;g.save();g.cx=W/2;g.globalAlpha=a;g.textAlign='center';g.textBaseline='middle';
  if(jp)words(g,jp,Y-(big?104:0)*k,z=>`${z}px "Yuji Syuku"`,(big?54:104)*k,W*.86,k,big?accent:color);if(big)words(g,big,Y,z=>`900 ${z}px Nunito`,(v?92:112)*k,W*.88,k,color);if(small)words(g,small,Y+(v?88:100)*k,z=>`800 ${z}px Nunito`,(v?38:44)*k,W*.80,k,accent);g.restore()}};
// ---- collect the episode
export function episode({lines=[],vo={}}={}){const S=[],TH=[],M=[];const ck=(o,l)=>{if(!o.id||!/^[A-Za-z0-9_]+$/.test(o.id))throw new Error('a shot needs an id made of letters and numbers: '+o.id);if([...S,...TH].some(s=>s.id==o.id))throw new Error('two shots are called '+o.id);if(!(o.dur>0))throw new Error('shot '+o.id+' needs dur');if(!o.cam)throw new Error('shot '+o.id+' needs cam');l.push(o);return o};
  return {shot:o=>ck(o,S),thumb:o=>ck({dur:.5,...o},TH),music:(shot,mood,o={})=>M.push({shot,mood,...o}),
  done(){const T0={};let acc=0;for(const s of S){T0[s.id]=acc;acc+=s.dur}
    const flap=d=>{const o=[];for(let t=.03,i=0;t<d-.06;t+=.17,i++)o.push([t,t+.10,'aiueo'[(i*7)%5],'']);return o};
    const VO=lines.map(l=>{if(T0[l.shot]===undefined)throw new Error(`line ${l.id}: there is no shot called ${l.shot}`);const v=vo[l.id]||{},d=v.d??Math.max(.5,(l.say||l.en||'').length*(/[ぁ-龯]/.test(l.say||'')?.14:.065));return {id:l.id,who:l.who,t:T0[l.shot]+(l.at||0),d,ph:v.ph||flap(d),jp:l.top??(/[ぁ-龯]/.test(l.say||'')?l.say:''),en:l.en||'',open:l.open??.75,fx:l.fx||'',shot:l.shot}}).sort((a,b)=>a.t-b.t);
    VO.forEach((v,i)=>{const n=VO[i+1];if(n&&v.t+v.d>n.t+.02)console.log(`note: line ${v.id} runs into line ${n.id} by ${(v.t+v.d-n.t).toFixed(2)} s`)});
    const SUBS=VO.filter(v=>v.en||v.jp).map((v,i)=>{const end=T0[v.shot]+S.find(s=>s.id==v.shot).dur,n=VO[VO.indexOf(v)+1];return {a:v.t-.05,b:Math.min(Math.max(Math.min(v.t+v.d+.45,end),v.t+v.d+.06),n?n.t-.06:1e9),jp:v.jp,en:v.en}});
    const EVENTS=S.flatMap(s=>[...(s.ev||[]).map(([t,k,g])=>({t:T0[s.id]+t,k,g,shot:s.id})),...(s.evs||[]).map(([t,k,g])=>({t:T0[s.id]+(t<=0?0:unwarp(s.warp||(x=>x),t,s.dur)),k,g,shot:s.id}))]).sort((a,b)=>a.t-b.t);
    const MUSIC=M.map((m,i)=>{if(T0[m.shot]===undefined)throw new Error('music: there is no shot called '+m.shot);return {...m,t:T0[m.shot]+(m.at||0)}}).sort((a,b)=>a.t-b.t).map((m,i,A)=>({...m,d:(A[i+1]?A[i+1].t:acc)-m.t}));
    return {SHOTS:S,THUMBS:TH,VO,SUBS,EVENTS,MUSIC,CUTS:S.map(s=>[s.id,T0[s.id],s.dur])}}}}

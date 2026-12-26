import * as THREE from 'three';
import { V, D, clamp, lerp, ramp, ss, smooth, E, noise1, rng, hash } from './util.js';
import { Stage } from './stage.js';import { makeWorld } from './world.js';
import { pose, mix, sample, animate } from './actor.js';import { FX, makeSnow } from './fx.js';
import { MOOD, mm } from './mood.js';import { FLAT, flatten } from './flat2.js';
import { SHOTS, THUMBS, SUBS, VO } from '../episode/shots.js';import { CAST } from '../episode/cast.js';import { SEASON, SE, hx } from './flat.js';import { TEXT } from './kit.js';import { CONFIG } from '../episode/config.js';
export const TOTAL=SHOTS.reduce((a,s)=>a+s.dur,0);{let t=0;for(const s of SHOTS){s.t0=t;t+=s.dur}t+=20;for(const s of THUMBS){s.t0=t;s.thumb=1;t+=s.dur+5}}
const ALL=[...SHOTS,...THUMBS];
// only the characters that really appear are loaded
export const WHO=Object.keys(CAST).filter(n=>ALL.some(s=>s[n]));
const placeOf=s=>s.place||CONFIG.place||'village',PLACES=[...new Set(ALL.map(placeOf))].sort((a,b)=>(b=='village')-(a=='village'));
export async function build(W,H,opt){
  const st=new Stage(W,H,opt),S=st.scene,w=makeWorld(PLACES);S.add(w.g);w.U.halo.value=H;
  const A={};for(const [n,a] of await Promise.all(WHO.map(async n=>[n,await CAST[n](st.r)])))A[n]=a;const actors=Object.values(A);
  for(const a of actors){S.add(a.g);if(a.sword)S.add(a.sword);if(a.saya)S.add(a.saya);a.extra??=()=>{};a.base={glow:0,iris:.12,...a.base};for(const c of [...a.cloths,...a.strands])S.add(c.mesh);
    a.show=v=>{a.g.visible=v;if(a.sword)a.sword.visible=v;if(a.saya)a.saya.visible=v;for(const c of [...a.cloths,...a.strands])c.mesh.visible=v;a.on=v}}
  for(const a of actors){a.faces=[];a.vrm.scene.traverse(m=>{if(m.isMesh&&m.morphTargetInfluences&&m.morphTargetInfluences.length>=39)a.faces.push(m)})}for(const n in A)if(!A[n].faces.length)console.log('note: '+n+' has no VRoid face morphs, so the anger/smile extras are off');
  for(const a of actors)if(a.sword)a.blade=()=>[V(0,.05,0).multiplyScalar(a.scale).applyQuaternion(a.sword.quaternion).add(a.sword.position),a.tip.clone().multiplyScalar(a.scale).applyQuaternion(a.sword.quaternion).add(a.sword.position)];
  // all materials of a character (used to dissolve them with a clipping plane)
  for(const a of actors){a.mats=new Set();for(const o of [a.g,a.sword,...a.cloths.map(c=>c.mesh),...a.strands.map(c=>c.mesh)].filter(Boolean))o.traverse(m=>{if(m.isMesh)[].concat(m.material).forEach(x=>a.mats.add(x))})}
  if(FLAT){actors.forEach(flatten);st.pl.forEach(p=>p.visible=false)}
  const plane=new THREE.Plane(V(0,1,0),0);
  const snow=makeSnow(2600);S.add(snow);const fx=new FX();S.add(fx.g);
  for(const t of ['700 48px "Zen Maru Gothic"','900 48px "Zen Maru Gothic"','800 48px Nunito','900 48px Nunito','48px "Shippori Mincho B1"','800 48px "Shippori Mincho B1"','48px "Yuji Syuku"','48px "Yuji Boku"','600 48px "Cinzel"'])await document.fonts.load(t,'月abcABC…'+TEXT.join('')+SUBS.map(s=>(s.jp||'')+s.en).join('')).catch(()=>{});
  const F={...A,st,w,fx,snow,cur:null,W,H,portrait:H>W};
  const setMood=(m)=>{if(FLAT){w.U.uLit.value.setRGB(...m.lit);w.U.uShd.value.setRGB(...m.shd);w.U.cloud.A.value.setRGB(...m.cld);w.U.cloud.B.value.setRGB(...m.cldS);fx.lit=m.lit}const s=w.S;s.top.value.setRGB(...m.top);s.mid.value.setRGB(...m.mid);s.hor.value.setRGB(...m.hor);s.moonC.value.setRGB(...m.moon);s.ecl.value=m.ecl;s.glow.value=m.glow;st.key.color.setRGB(...m.key);st.key.intensity=m.ki;st.hemi.color.setRGB(...m.sky);st.hemi.groundColor.setRGB(...m.gnd);st.hemi.intensity=m.hi*1.15;S.fog.color.setRGB(...m.fog);S.fog.density=m.fd;w.U.uLan.value=m.lan*w.U.lanOn;snow.u.c.value.set(...(SE.fall?hx(SE.fall):m.snow));for(const l of w.layers){l.uniforms.tint.value.setRGB(...m.tint);l.uniforms.fogC.value.setRGB(...m.fog.map((x,i)=>lerp(x,m.hor[i],.35)))}F.mood=m;const pt=m.puff||m.tint;for(const i of fx.items){const u=i.o.material&&i.o.material.uniforms;if(u&&u.tint)u.tint.value.set(...pt)}};
  const poseAt=(sh,n,T)=>{const f=sh[n];return typeof f=='function'?f(T):animate(f,T,{lag:sh.lag??.018})};
  const VOW={aa:'a',ih:'i',ou:'u',ee:'e',oh:'o'};
  const mouth=(who,t,out)=>{for(const v of VO){if(v.who!=who||t<v.t||t>v.t+v.d+.1)continue;for(const [a,b,vw] of v.ph){const k=ss(t-v.t,a-.05,a+.02)*(1-ss(t-v.t,b-.02,b+.06));for(const e in VOW)if(VOW[e]==vw.toLowerCase())out[e]=Math.max(out[e]||0,k*(v.open||.75))}}return out};
  F.enter=(sh)=>{F.cur=sh;fx.clear();w.show(placeOf(sh));w.U.uCrack.value.set(0,0,0,0);w.U.uLanZ.value=-999;w.U.uCrackC.value.setRGB(2.4,.25,.15);st.pl.forEach(p=>p.intensity=0);w.S.moonR.value=.115;w.S.moonD.value.set(0,.23,-1).normalize();w.S.cl.value=1;st.r.localClippingEnabled=true;for(const a of actors){if(a.sword)a.sword.blade.uniforms.glow.value=a.base.glow;if(a.hollow){a.hollow.uniforms.pow.value=1;a.hollow.uniforms.light.value=0}if(a.iris)a.iris.emissiveIntensity=a.base.iris;if(a.scarfMat)a.scarfMat.emissive.setRGB(0,0,0);for(const m of a.mats)if(m.clippingPlanes&&m.clippingPlanes.length){m.clippingPlanes=[];m.needsUpdate=true}for(const m of [...(a.skinMats||[]),...(a.faceMats||[])])m.emissive.setRGB(1,1,1)}snow.u.amt.value=1;snow.u.op.value=1;snow.u.size.value=SE.fall?.040:.016;
    F.warp=sh.warp||(t=>t);const T0=F.warp(0);
    for(const n of WHO){const a=A[n];a.show(!!sh[n]);if(!sh[n])continue}
    if(sh.fx)sh.fx(fx,F,sh);
    const wind=T=>typeof sh.wind=='function'?sh.wind(T):V(...(sh.wind||[.9,0,.5]));F.wind=wind;const pre=sh.pre??.9;
    for(const n of WHO){const a=A[n];if(!a.on)continue;a.apply(poseAt(sh,n,T0-pre));a.extra();a.reset();const N=Math.round(pre*120);for(let i=1;i<=N;i++){const T=T0-pre+pre*i/N;a.apply(poseAt(sh,n,T));a.extra();for(const c of a.cloths)c.step(1/120,T,wind(T),c.caps?c.caps():a.caps());for(const c of a.strands)c.step(1/120,T,wind(T),[a.caps()[0],a.headCap()]);if(i%4==0)a.vrm.update(1/30)}}
    F.T=T0;F.t=0};
  const vars=(k,v)=>{};
  F.frame=(time,dt)=>{let sh=SHOTS[SHOTS.length-1];for(const s of ALL)if(time>=s.t0-1e-6&&time<s.t0+s.dur-1e-6){sh=s;break}
    if(F.cur!==sh)F.enter(sh);const t=time-sh.t0,T=F.warp(t);
    // simulate up to scene time T
    const dT=Math.max(0,T-F.T),n=Math.min(40,Math.max(1,Math.ceil(dT*120-1e-6)));
    for(const k of WHO){const a=A[k];if(!a.on)continue;const hold=sh.freeze&&sh.freeze(t);
      if(dT>1e-7)for(let i=1;i<=n;i++){const s=F.T+dT*i/n;const P=poseAt(sh,k,s);a.apply(P);a.extra();const W=F.wind(s),cp=a.caps(),hc=[cp[0],a.headCap()];for(const c of a.cloths)c.step(dT/n,s,W,c.caps?c.caps():cp);for(const c of a.strands)c.step(dT/n,s,W,hc)}}
    F.T=T;F.t=t;w.U.uT.value=T+sh.t0;for(const a of actors)if(a.hollow)a.hollow.uniforms.t.value=T+sh.t0;
    // camera, mood
    const cf=H>W&&sh.camV?sh.camV:sh.cam,c={...(typeof cf=='function'?cf(t,T,F):cf)};if(H>W&&!sh.camV)c.fov=2*Math.atan(Math.tan((c.fov||35)*D/2)*1.45)/D;const cam=st.cam;let sx=0,sy=0,sr=0;for(const [h,am,dc=8] of sh.shake||[]){const a=T-h;if(a<0)continue;const e=am*Math.exp(-a*dc)*(FLAT?.42:1);const q=t*(FLAT?15:34);sx+=e*noise1(q,h*9);sy+=e*noise1(q,h*9+3);sr+=e*noise1(q,h*9+5)}
    const hb=sh.hand??.006;sx+=hb*noise1(t*1.1,71);sy+=hb*noise1(t*.9,72);
    cam.fov=c.fov||35;cam.near=c.near||.08;cam.position.set(...c.p);cam.up.set(0,1,0);cam.lookAt(...c.l);cam.rotateY(sx*.5);cam.rotateX(sy*.5);cam.rotateZ((c.roll||0)*D+sr*.4);cam.updateProjectionMatrix();cam.updateMatrixWorld();
    let m=typeof sh.mood=='function'?sh.mood(t,T):sh.mood||MOOD.night;setMood(m);
    if(sh.moon){const q=typeof sh.moon=='function'?sh.moon(t,T):sh.moon;w.S.moonD.value.set(...q.d).normalize();if(q.r)w.S.moonR.value=q.r}
    const kd=typeof sh.key=='function'?sh.key(t,T):sh.key||[-.55,.95,.55];const sc=sh.sc?(typeof sh.sc=='function'?sh.sc(T):sh.sc):c.l;st.shadowBox(V(sc[0],.8,sc[2]),sh.sb||8,V(...kd));
    // expressions
    for(const k of WHO){const a=A[k];if(!a.on)continue;const em=a.vrm.expressionManager;const ex={...(a.P.ex||{})};if(sh.ex&&sh.ex[k])Object.assign(ex,sh.ex[k](t,T));mouth(k,time,ex);const bl=([[1.7,4.3],[2.9],[.6,3.7],[2.2,4.8]][WHO.indexOf(k)%4]).some(x=>{const y=(time+x)%5.1;return y<.12})&&!sh.noblink?1:0;for(const e of ['aa','ih','ou','ee','oh','blink','blinkLeft','blinkRight','angry','relaxed','happy','sad'])em.setValue(e,e=='angry'?0:clamp(ex[e]||0));a.fx={ang:clamp(ex.angry||0),mo:clamp(Math.max(ex.aa||0,ex.ih||0,ex.ou||0,ex.ee||0,ex.oh||0)*2.2),smirk:clamp(ex.smirk||0),grit:clamp(ex.grit||0)};if(bl&&!(ex.angry>.6))em.setValue('blink',1)}
    if(sh.each)sh.each(t,T,F);if(FLAT){st.pl.forEach(p=>{p.intensity=0;p.visible=false});for(const a of actors){if(a.iris)a.iris.emissiveIntensity=Math.min(a.iris.emissiveIntensity,a.irisMax??.45);if(a.scarfMat)a.scarfMat.emissive.setRGB(0,0,0)}}
    // trails need the blade at past moments, so do them before the final pose
    fx.update(T,cam);for(const k of WHO){const a=A[k];if(!a.on)continue;a.apply(poseAt(sh,k,T));a.extra();a.vrm.update(Math.min(Math.max(dT,1e-4),.05));{const f=a.fx;for(const m of a.faces){const I=m.morphTargetInfluences;I[7]=f.ang;I[16]=f.ang*(I[10]>.3?0:.9);I[22]=f.ang*.75*(1-f.mo)*(1-f.smirk)*(1-f.grit);I[29]=f.smirk*(1-f.mo);I[28]=f.grit;for(const i in a.morph||{})I[i]=a.morph[i]}}a.sync()}
    // snow
    const sv=sh.snow?(typeof sh.snow=='function'?sh.snow(t,T):sh.snow):null;const vel=sv?.v||[.7,-.95,.35];const off=sv?.off||vel.map(x=>x*(T+sh.t0));snow.u.off.value.set(...off);snow.u.T.value=sv?.T??(T+sh.t0);snow.u.st.value.set(...(sv?.st||vel));const fw=V();cam.getWorldDirection(fw);snow.u.C.value.copy(cam.position).addScaledVector(fw,7.5);if(sv?.amt!==undefined)snow.u.amt.value=sv.amt;if(w.U.inside)snow.u.amt.value=0;if(FLAT)snow.u.amt.value*=SEASON=='snow'?.42:SEASON=='summer'?0:.10;
    // overlay
    const sb=SUBS.find(s=>time>=s.a&&time<s.b);const key=sh.title?sh.id+':'+Math.round(t*60):sb?'s'+sb.a:'';st.overlay(key,(g,W,H)=>{if(sh.title)sh.title(g,W,H,t);if(sb)subtitle(g,W,H,sb)});
    const post=sh.post?sh.post(t,T,F):{};const P={shC:m.shC,...post};P.T=time;if(P.dof&&P.foc===undefined){const fp=P.fp||c.l;P.foc=cam.position.distanceTo(V(...fp))}
    st.render(P)};
  F.poseAt=poseAt;F.A=A;F.plane=plane;F.clash=(sh,T,who)=>{const o=[];for(const k of who||WHO.filter(n=>sh[n]&&A[n].sword).slice(0,2)){A[k].apply(poseAt(sh,k,T));A[k].extra();o.push(A[k].blade())}let b=1e9,p=V();for(let i=0;i<=24;i++)for(let j=0;j<=24;j++){const x=o[0][0].clone().lerp(o[0][1],i/24),y=o[1][0].clone().lerp(o[1][1],j/24),d=x.distanceTo(y);if(d<b){b=d;p=x.add(y).multiplyScalar(.5)}}p.gap=b;return p};
  F.trail=(k,sh,o={})=>{const a=A[k];return fx.trail({src:T=>{a.apply(poseAt(sh,k,T));a.extra();return a.blade()},kind:a.trail||'moon',...o})};
  return F}
function subtitle(g,W,H,s){if(FLAT)return flatSub(g,W,H,s);const k=H/1080,v=H>W;const cx=W/2,y=H*(v?.76:.905);g.textAlign='center';g.lineJoin='round';const fit=(txt,font,size,max)=>{let z=size;g.font=font.replace('#',z);while(g.measureText(txt).width>max&&z>10){z*=.96;g.font=font.replace('#',z)}return z};
  const kk=v?W/1080:k;if(s.jp){fit(s.jp,'800 #px "Shippori Mincho B1"',32*kk,W*.86);g.fillStyle='rgba(225,234,255,.92)';g.strokeStyle='rgba(4,6,18,.85)';g.lineWidth=7*kk;g.strokeText(s.jp,cx,y-54*kk);g.fillText(s.jp,cx,y-54*kk)}
  fit(s.en,'700 #px "Shippori Mincho B1"',50*kk,W*.88);g.fillStyle='#fff';g.strokeStyle='rgba(4,6,18,.9)';g.lineWidth=10*kk;g.strokeText(s.en,cx,y);g.fillText(s.en,cx,y)}

function flatSub(g,W,H,s){const k=H>W?W/1080:H/1080,cx=W/2,y=H*(H>W?.76:.905);g.save();g.textAlign='center';g.lineJoin='round';g.shadowColor='rgba(16,30,54,.75)';g.shadowBlur=7*k;g.shadowOffsetY=2*k;const put=(t,f,size,y,lw)=>{let z=size;g.font=f.replace('#',z);while(g.measureText(t).width>W*.88&&z>10){z*=.96;g.font=f.replace('#',z)}g.strokeStyle='rgba(28,40,66,.92)';g.lineWidth=lw*k;g.strokeText(t,cx,y);g.shadowColor='transparent';g.fillStyle='#fff';g.fillText(t,cx,y);g.shadowColor='rgba(16,30,54,.75)'};
  if(s.jp)put(s.jp,'700 #px "Zen Maru Gothic"',31*k,y-55*k,6);put(s.en,'800 #px Nunito',50*k,y,9);g.restore()}

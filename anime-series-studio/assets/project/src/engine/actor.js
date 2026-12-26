import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { VRMLoaderPlugin, VRMUtils, MToonMaterial } from '@pixiv/three-vrm';
import { V, D, E, clamp, lerp, ramp, noise1, GLSL_NOISE, rng } from './util.js';
import { Cloth, Strands } from './cloth.js';
const Q=()=>new THREE.Quaternion(), qe=(x,y,z,o='YXZ')=>Q().setFromEuler(new THREE.Euler(x*D,y*D,z*D,o));
const flip=q=>Q().set(-q.x,q.y,-q.z,q.w);
export const basis=(b,e)=>{const y=b.clone().normalize(),z=e.clone().addScaledVector(y,-e.dot(y)).normalize(),x=V().crossVectors(y,z);return Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,z))};
export async function loadVRM(url){const L=new GLTFLoader();L.register(p=>new VRMLoaderPlugin(p));const g=await L.loadAsync(url);const v=g.userData.vrm;VRMUtils.rotateVRM0(v);v.scene.traverse(o=>{o.frustumCulled=false;if(o.isMesh)o.castShadow=o.receiveShadow=true});return v}
const mname=o=>[].concat(o.material)[0].name;
export function meshes(v,re){const a=[];v.scene.traverse(o=>{if(o.isMesh&&re.test(mname(o)))a.push(o)});return a}
// ---- paint a texture on the model: every texel knows its rest position (char space) and normal
export function bake(R,list,frag,{size=2048,src=null,extra={}}={}){
  const rt=new THREE.WebGLRenderTarget(size,size,{colorSpace:THREE.NoColorSpace,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,anisotropy:8});
  const mat=new THREE.ShaderMaterial({side:THREE.DoubleSide,depthTest:false,uniforms:{src:{value:src},...extra},
    vertexShader:`varying vec3 P;varying vec3 N;varying vec2 U;void main(){P=vec3(-position.x,position.y,-position.z);N=vec3(-normal.x,normal.y,-normal.z);U=uv;gl_Position=vec4(fract(uv*.99999)*2.-1.,0.,1.);}`,
    fragmentShader:`uniform sampler2D src;varying vec3 P;varying vec3 N;varying vec2 U;${GLSL_NOISE}\nvec3 S(){return texture2D(src,U).rgb;}float luma(vec3 c){return dot(c,vec3(.3,.6,.1));}\n${frag}`});
  const s=new THREE.Scene(),cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);const old=R.getRenderTarget();R.setRenderTarget(rt);R.setClearColor(0,0);R.clear();const ac=R.autoClear;R.autoClear=false;
  for(const [dx,dy] of [[2,0],[-2,0],[0,2],[0,-2],[0,0]])for(const m of list){const o=new THREE.Mesh(m.geometry,mat);o.frustumCulled=false;const g=mat.clone();g.uniforms.src.value=src||null;for(const k in extra)g.uniforms[k].value=extra[k].value;g.vertexShader=mat.vertexShader.replace('*2.-1.,0.,1.)',`*2.-1.+vec2(${(dx/size).toFixed(6)},${(dy/size).toFixed(6)})*2.,0.,1.)`);o.material=g;s.clear();s.add(o);R.render(s,cam)}
  R.autoClear=ac;R.setRenderTarget(old);rt.texture.flipY=false;return rt.texture}
// ---- reshape a garment: f(p) in char space, on its own copy of the vertices
export function reshape(m,f,keep){const g=m.geometry=m.geometry.clone();const p=g.attributes.position=g.attributes.position.clone();const used=new Set();
  let ix=Array.from(g.index.array);const grp=g.groups.length?g.groups[0]:{start:0,count:ix.length};let ids=ix.slice(grp.start,grp.start+grp.count);
  if(keep){const o=[];const P=i=>V(-p.getX(i),p.getY(i),-p.getZ(i));for(let i=0;i<ids.length;i+=3){const c=P(ids[i]).add(P(ids[i+1])).add(P(ids[i+2])).divideScalar(3);if(keep(c))o.push(ids[i],ids[i+1],ids[i+2])}ids=o}
  const n=g.groups.length;g.setIndex(n?[...ids,...ids]:ids);g.clearGroups();if(n){g.addGroup(0,ids.length,0);g.addGroup(ids.length,ids.length,1)}
  ids.forEach(i=>used.add(i));if(f)for(const i of used){const v=f(V(-p.getX(i),p.getY(i),-p.getZ(i)));p.setXYZ(i,-v.x,v.y,-v.z)}
  if(f){const N=g.attributes.normal=g.attributes.normal.clone();const acc=new Map();const a=V(),b=V(),c=V();const key=i=>`${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`;
    for(let i=0;i<ids.length;i+=3){a.fromBufferAttribute(p,ids[i]);b.fromBufferAttribute(p,ids[i+1]);c.fromBufferAttribute(p,ids[i+2]);const nn=b.clone().sub(a).cross(c.clone().sub(a));for(const j of [ids[i],ids[i+1],ids[i+2]]){const k=key(j);acc.has(k)?acc.get(k).add(nn):acc.set(k,nn.clone())}}
    for(const i of used){const nn=acc.get(key(i)).clone().normalize();N.setXYZ(i,nn.x,nn.y,nn.z)}}
  return m}
export const toon=(o={})=>{const m=new MToonMaterial();Object.assign(m,{shadingToonyFactor:.88,shadingShiftFactor:-.05,giEqualizationFactor:.6});for(const k in o){if(m[k]&&m[k].isColor)m[k].set(o[k]);else m[k]=o[k]}return m};
const BN=['hips','spine','chest','upperChest','neck','head','leftShoulder','leftUpperArm','leftLowerArm','leftHand','rightShoulder','rightUpperArm','rightLowerArm','rightHand','leftUpperLeg','leftLowerLeg','leftFoot','leftToes','rightUpperLeg','rightLowerLeg','rightFoot','rightToes'];
const PAR={spine:'hips',chest:'spine',upperChest:'chest',neck:'upperChest',head:'neck',leftShoulder:'upperChest',leftUpperArm:'leftShoulder',leftLowerArm:'leftUpperArm',leftHand:'leftLowerArm',rightShoulder:'upperChest',rightUpperArm:'rightShoulder',rightLowerArm:'rightUpperArm',rightHand:'rightLowerArm',leftUpperLeg:'hips',leftLowerLeg:'leftUpperLeg',leftFoot:'leftLowerLeg',leftToes:'leftFoot',rightUpperLeg:'hips',rightLowerLeg:'rightUpperLeg',rightFoot:'rightLowerLeg',rightToes:'rightFoot'};
export class Actor{
  constructor(vrm,{scale=1}={}){this.vrm=vrm;this.g=new THREE.Group();this.g.add(vrm.scene);this.scale=scale;this.g.scale.setScalar(scale);this.g.updateMatrixWorld(true);
    this.R={};this.N={};for(const b of BN){const n=vrm.humanoid.getNormalizedBoneNode(b);this.N[b]=n;this.R[b]=n.getWorldPosition(V()).divideScalar(scale)}
    this.F=[];for(const s of ['left','right'])for(const f of ['Thumb','Index','Middle','Ring','Little'])for(const j of (f=='Thumb'?['Metacarpal','Proximal','Distal']:['Proximal','Intermediate','Distal'])){const n=vrm.humanoid.getNormalizedBoneNode(s+f+j);if(n)this.F.push([n,s=='left'?-1:1,f,j])}
    this.cloths=[];this.strands=[];this.C={};this.Qc={};for(const b of BN){this.C[b]=V();this.Qc[b]=Q()}
    this.sword=null;this.swordQ=Q();this.swordP=V();this.ex={};}
  add(c){(c instanceof Cloth?this.cloths:this.strands).push(c)}
  // world transform of a rest-space point carried by a bone
  carry(b,p){return this.g.localToWorld(p.clone().sub(this.R[b]).applyQuaternion(this.Qc[b]).add(this.C[b]))}
  carryDir(b,d){return d.clone().applyQuaternion(this.Qc[b]).applyQuaternion(this.g.quaternion)}
  apply(P){const R=this.R,C=this.C,q=this.Qc;
    const r=P.root;this.g.quaternion.copy(qe(r[4]||0,r[3]||0,r[5]||0));const pv=V(0,1.0*this.scale,0);this.g.position.set(r[0],r[1],r[2]).add(pv).sub(pv.clone().applyQuaternion(this.g.quaternion.clone().multiply(qe(0,r[3]||0,0).invert())));
    // hips: lower automatically when a planted foot would be out of reach
    const hq=qe(...P.hipR);const hp=R.hips.clone().add(V(...P.hip));const legL=(R.leftUpperLeg.y-R.leftLowerLeg.y),shin=R.leftLowerLeg.distanceTo(R.leftFoot),reach=legL+shin-.004;
    const ank={};for(const s of ['left','right']){const f=s=='left'?P.ftL:P.ftR,fq=qe(f[4],f[3],0),to=R[s+'Toes'].clone().sub(R[s+'Foot']);to.x=0;const toeW=V(f[0],f[1],f[2]).add(V(0,R[s+'Toes'].y,0)).add(to.clone().setY(0).applyQuaternion(qe(0,f[3],0)));ank[s]={p:toeW.clone().sub(to.clone().applyQuaternion(fq)),q:fq}}
    for(let i=0;i<6;i++){for(const s of ['left','right']){const j=hp.clone().add(R[s+'UpperLeg'].clone().sub(R.hips).applyQuaternion(hq)),d=ank[s].p.distanceTo(j);if(d>reach){const dir=ank[s].p.clone().sub(j).normalize();hp.addScaledVector(dir,(d-reach)*.7)}}}
    C.hips.copy(hp);q.hips.copy(hq);
    const sp=P.sp;[['spine',.3],['chest',.35],['upperChest',.35]].forEach(([b,k])=>{const p=PAR[b];q[b].copy(q[p]).multiply(qe(sp[0]*k,sp[1]*k,sp[2]*k));C[b].copy(R[b]).sub(R[p]).applyQuaternion(q[p]).add(C[p])});
    const hd=qe(...P.hd);q.neck.copy(q.upperChest).slerp(hd,.45);C.neck.copy(R.neck).sub(R.upperChest).applyQuaternion(q.upperChest).add(C.upperChest);C.head.copy(R.head).sub(R.neck).applyQuaternion(q.neck).add(C.neck);q.head.copy(hd);
    // sword (char space, relative to hips position)
    const sq=P.swq,sP=V(...P.sw).add(C.hips);
    const b=V(0,1,0).applyQuaternion(sq),e=V(0,0,1).applyQuaternion(sq);
    const arm=(s,grip,hb,he,free)=>{const L=s=='left',sx=L?1:-1;const sh=s+'Shoulder',ua=s+'UpperArm',la=s+'LowerArm',ha=s+'Hand';
      C[sh].copy(R[sh]).sub(R.upperChest).applyQuaternion(q.upperChest).add(C.upperChest);
      const palm=(f)=>L?V().crossVectors(f,hb):V().crossVectors(hb,f);
      const l1=R[ua].distanceTo(R[la]),l2=R[la].distanceTo(R[ha]);
      let f=he.clone();let wrist=V();
      const s0=C[sh].clone().add(R[ua].clone().sub(R[sh]).applyQuaternion(q.upperChest));
      for(let i=0;i<2;i++){const fa=grip.clone().sub(s0);fa.addScaledVector(hb,-fa.dot(hb));const k=free?0:.35;if(fa.lengthSq()>1e-5)f.copy(he).addScaledVector(fa.normalize(),k*1.2).addScaledVector(hb,0);f.addScaledVector(hb,-f.dot(hb)).normalize();wrist.copy(grip).addScaledVector(f,-.078).addScaledVector(palm(f),-.026)}
      // clavicle follows the reach
      const rd=V(sx,0,0).applyQuaternion(q.upperChest),td=wrist.clone().sub(C[sh]).normalize();const cq=Q().setFromUnitVectors(rd,td);q[sh].copy(Q().slerp(cq,.16)).multiply(q.upperChest);
      C[ua].copy(R[ua]).sub(R[sh]).applyQuaternion(q[sh]).add(C[sh]);
      const dv=wrist.clone().sub(C[ua]);let d=dv.length();const mx=l1+l2-.003;if(d>mx){wrist.copy(C[ua]).addScaledVector(dv,mx/d);d=mx}const dir=wrist.clone().sub(C[ua]).normalize();
      const eh=P[L?'elL':'elR'];const hint=V(eh[0]*1,eh[1],eh[2]).applyQuaternion(q.upperChest);hint.addScaledVector(dir,-hint.dot(dir)).normalize();
      const ca=clamp((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1),el=C[ua].clone().addScaledVector(dir,ca*l1).addScaledVector(hint,Math.sqrt(1-ca*ca)*l1);
      const orient=(from,to,up,restDir,restUp)=>{const y=to.clone().sub(from).normalize();const u=up.clone().addScaledVector(y,-up.dot(y)).normalize();const A=new THREE.Matrix4().makeBasis(restDir,restUp,V().crossVectors(restDir,restUp)),B=new THREE.Matrix4().makeBasis(y,u,V().crossVectors(y,u));return Q().setFromRotationMatrix(B.multiply(A.transpose()))};
      // elbow axis: at rest arms bend forward (+z)
      const rx=V(sx,0,0),bendN=V().subVectors(wrist,el).normalize().sub(V().subVectors(el,C[ua]).normalize());if(bendN.lengthSq()<1e-4)bendN.copy(hint).negate();
      q[ua].copy(orient(C[ua],el,bendN,rx,V(0,0,1)));C[la].copy(el);
      const hq=orient(V(),f,palm(f).negate(),rx,V(0,1,0));q[ha].copy(hq);
      // forearm: half of the hand twist
      const bu=bendN.clone();const q1=orient(el,wrist,bu,rx,V(0,0,1)),q2=orient(el,wrist,V(0,0,1).applyQuaternion(hq),rx,V(0,0,1));q[la].copy(q1).slerp(q2,.55);C[ha].copy(wrist);};
    arm('right',sP,b,e);
    const two=P.two;const lg=sP.clone().addScaledVector(b,-.155);const fp=V(...P.lh).add(C.hips),fq=P.lhq;const lb=b.clone().lerp(V(0,1,0).applyQuaternion(fq),1-two).normalize(),le=e.clone().lerp(V(0,0,1).applyQuaternion(fq),1-two).normalize();
    arm('left',fp.lerp(lg,two),lb,le,two<.5);
    for(const s of ['left','right']){const L=s=='left',ul=s+'UpperLeg',ll=s+'LowerLeg',fo=s+'Foot',to=s+'Toes';C[ul].copy(R[ul]).sub(R.hips).applyQuaternion(q.hips).add(C.hips);
      const T=ank[s].p,l1=R[ul].distanceTo(R[ll]),l2=R[ll].distanceTo(R[fo]);const dv=T.clone().sub(C[ul]);let d=Math.min(dv.length(),l1+l2-.002);const dir=dv.normalize();
      const f=L?P.ftL:P.ftR;const kn=P[L?'knL':'knR'];const hint=V(Math.sin(f[3]*D)+kn[0],kn[1],Math.cos(f[3]*D)+kn[2]);hint.addScaledVector(dir,-hint.dot(dir)).normalize();
      const ca=clamp((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1),kp=C[ul].clone().addScaledVector(dir,ca*l1).addScaledVector(hint,Math.sqrt(1-ca*ca)*l1),an=C[ul].clone().addScaledVector(dir,d);
      const o=(a,b,r0)=>{const y=b.clone().sub(a).normalize(),z=hint.clone().addScaledVector(y,-hint.dot(y)).normalize();const ry=r0.clone().normalize(),rz=V(0,0,1).addScaledVector(ry,-ry.z).normalize();const A=new THREE.Matrix4().makeBasis(ry,rz,V().crossVectors(ry,rz)),B=new THREE.Matrix4().makeBasis(y,z,V().crossVectors(y,z));return Q().setFromRotationMatrix(B.multiply(A.transpose()))};
      q[ul].copy(o(C[ul],kp,R[ll].clone().sub(R[ul])));C[ll].copy(kp);q[ll].copy(o(kp,an,R[fo].clone().sub(R[ll])));C[fo].copy(an);q[fo].copy(ank[s].q);
      const pt=Math.max(0,f[4]);q[to].copy(qe(f[4]-pt*.75,f[3],0));C[to].copy(R[to]).sub(R[fo]).applyQuaternion(q[fo]).add(C[fo])}
    // to the rig
    const N=this.N;N.hips.position.set(-C.hips.x,C.hips.y,-C.hips.z);N.hips.quaternion.copy(flip(q.hips));for(const b of BN)if(PAR[b])N[b].quaternion.copy(flip(q[PAR[b]].clone().invert().multiply(q[b])));
    for(const [n,s,f,j] of this.F){const c=(s<0?lerp(P.fl,1,two):P.fr)*(f=='Index'&&s>0?1-(P.pt||0):1);if(f=='Thumb'){n.quaternion.copy(flip(j=='Metacarpal'?qe(20*c,s*-28*c,s*10*c):qe(0,s*-38*c,0)))}else{const sp=(1-c)*{Index:-6,Middle:0,Ring:5,Little:11}[f];const a=(j=='Proximal'?82:j=='Intermediate'?88:52)*c+(1-c)*(j=='Proximal'?8:14);n.quaternion.copy(flip(qe(0,j=='Proximal'?sp*s:0,s*a)))}}
    this.g.updateMatrixWorld(true);
    this.swordP.copy(this.g.localToWorld(sP.clone()));this.swordQ.copy(this.g.quaternion).multiply(sq);
    if(this.sword){this.sword.position.copy(this.swordP);this.sword.quaternion.copy(this.swordQ);this.sword.scale.setScalar(this.scale)}
    this.P=P;}
  caps(){const S=this.scale,W=b=>this.g.localToWorld(this.C[b].clone()),c=(a,b,ra,rb)=>({a:W(a),b:W(b),ra:ra*S,rb:rb*S});
    return [c('hips','upperChest',.115,.125),c('leftUpperLeg','leftLowerLeg',.105,.085),c('rightUpperLeg','rightLowerLeg',.105,.085),c('leftLowerLeg','leftFoot',.08,.055),c('rightLowerLeg','rightFoot',.08,.055),c('neck','head',.07,.08)]}
  headCap(){const h=this.g.localToWorld(this.C.head.clone()),t=this.carry('head',this.R.head.clone().add(V(0,.1,0)));return {a:h,b:t,ra:.085*this.scale,rb:.1*this.scale}}
  reset(){this.cloths.forEach(c=>c.reset());this.strands.forEach(c=>c.reset());this.vrm.update(0);this.vrm.springBoneManager.reset();}
  sim(dt,time,wind){const n=Math.max(1,Math.round(dt*120)),h=dt/n,caps=this.caps(),hc=[...caps.slice(0,1),this.headCap()],arms=[];
    for(let i=0;i<n;i++){for(const c of this.cloths)c.step(h,time+i*h,wind,c.caps?c.caps():caps);for(const c of this.strands)c.step(h,time+i*h,wind,hc)}
    this.vrm.update(Math.min(dt,.05));}
  sync(){this.cloths.forEach(c=>c.sync());this.strands.forEach(c=>c.sync())}
}
// ---------------------------------------------------------------- poses
export const swordQ=(b,e)=>basis(V(...b),V(...e));
export const BASE={root:[0,0,0,0,0,0],hip:[0,0,0],hipR:[0,0,0],sp:[0,0,0],hd:[0,0,0],sw:[-.22,-.05,.12],b:[0,-.35,-1],e:[0,-1,.35],two:0,lh:[.24,-.16,.06],lb:[0,-.2,1],le:[.15,-1,-.1],fl:.35,fr:1,ftL:[.1,0,0,8,0],ftR:[-.1,0,0,-8,0],elR:[-.5,-1,-.4],elL:[.5,-1,-.4],knL:[.12,0,0],knR:[-.12,0,0],ex:{}};
export const pose=(o,base=BASE)=>{const p={...base,...o};p.swq=swordQ(p.b,p.e);p.lhq=swordQ(p.lb,p.le);return p};
const VK=['root','hip','hipR','sp','hd','sw','lh','ftL','ftR','elR','elL','knL','knR'];
export function mix(a,b,k,out={}){for(const v of VK){const A=a[v],B=b[v],o=[];for(let i=0;i<Math.max(A.length,B.length);i++)o.push(lerp(A[i]||0,B[i]||0,k));out[v]=o}
  out.swq=a.swq.clone().slerp(b.swq,k);out.lhq=a.lhq.clone().slerp(b.lhq,k);out.two=lerp(a.two,b.two,clamp(k*1.0));out.fl=lerp(a.fl,b.fl,k);out.fr=lerp(a.fr,b.fr,k);out.pt=lerp(a.pt||0,b.pt||0,k);
  out.sheath=k<.5?a.sheath||0:b.sheath||0;const ex={};for(const n of new Set([...Object.keys(a.ex),...Object.keys(b.ex)]))ex[n]=lerp(a.ex[n]||0,b.ex[n]||0,k);out.ex=ex;return out}
// keys: [time, pose, ease-into-this-key]
export function sample(keys,t){if(t<=keys[0][0])return mix(keys[0][1],keys[0][1],0);for(let i=1;i<keys.length;i++){if(t<keys[i][0]){const a=keys[i-1],b=keys[i];return mix(a[1],b[1],(E[b[2]||'io'])((t-a[0])/(b[0]-a[0])))}}const l=keys[keys.length-1];return mix(l[1],l[1],0)}
export function animate(keys,t,{lag=.018}={}){const body=sample(keys,t+lag),late=sample(keys,t-lag*.6);body.swq=late.swq;body.sw=late.sw;body.lh=late.lh;body.lhq=late.lhq;return body}

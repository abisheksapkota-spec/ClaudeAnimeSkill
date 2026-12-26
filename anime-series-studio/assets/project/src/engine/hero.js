// Build a new character from a free VRoid model with a few settings. See references/characters.md
import * as THREE from 'three';
import { FLAT, bands } from './flat.js';
import { V, clamp, lerp, ss, rng } from './util.js';
import { Actor, loadVRM, meshes, toon, bake } from './actor.js';
import { Cloth, Strands } from './cloth.js';
import { gray, clothTex, katana } from './ren.js';
const rgb=h=>{const n=parseInt(String(h).replace('#',''),16);return [n>>16&255,n>>8&255,n&255]};
const dk=(h,k)=>'#'+rgb(h).map(x=>Math.round(clamp(x*k,0,255)).toString(16).padStart(2,'0')).join('');
// repaint a texture: its dark parts take colour a, its light parts colour b (so white shirts and dark jackets stay separate)
async function duo(R,tex,a,b,soft=0){if(soft){const w=tex.image.width,h=tex.image.height,q=document.createElement('canvas');q.width=w;q.height=h;const g=q.getContext('2d');g.filter=`blur(${soft*w/2048}px)`;g.drawImage(tex.image,0,0);tex={image:q,wrapS:tex.wrapS,wrapT:tex.wrapT}}const im=tex.image,c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0,128,128);const d=g.getImageData(0,0,128,128).data,L=[];for(let i=0;i<d.length;i+=4)if(d[i+3]>40)L.push((d[i]*.3+d[i+1]*.59+d[i+2]*.11)/255);L.sort((x,y)=>x-y);
  const lo=L[Math.floor(L.length*.04)]||0,hi=Math.max(lo+.08,L[Math.floor(L.length*.96)]||1),A=rgb(a),B=rgb(b);return gray(R,tex,(r,g,b2,al)=>{let k=clamp(((r*.3+g*.59+b2*.11)/255-lo)/(hi-lo));if(soft)k=.70+.30*ss(k,.26,.60);return [lerp(A[0],B[0],k),lerp(A[1],B[1],k),lerp(A[2],B[2],k),al]})}
const pair=c=>typeof c=='string'?[dk(c,.66),c]:[c.dark,c.light];
async function paint(R,list,c,soft=0,done=new Map()){if(!c)return;const [a,b]=pair(c);for(const m of list)for(const x of [].concat(m.material)){if(!x.map)continue;if(!done.has(x.map))done.set(x.map,await duo(R,x.map,a,b,soft));x.map=x.shadeMultiplyTexture=done.get(x.map);x.color.set(0xffffff);x.shadeColorFactor&&x.shadeColorFactor.set(0x7f7fae);if(x.matcapFactor)x.matcapFactor.set(0);x.normalMap=null;x.needsUpdate=true}}
const cloth=(map,o={})=>toon({map,shadeMultiplyTexture:map,shadeColorFactor:0x6a6a9c,side:THREE.DoubleSide,parametricRimLiftFactor:0,...o});
// ---- add-ons: each one hangs from the bones, so it fits any of the models
export function addScarf(a,{color='#e2483d',tip='#fff4d2',len=1.1,width=.125}={}){const ny=a.R.neck.y;
  const t=clothTex(128,1024,bands([[0,color],[.86,tip],[.885,color],[.92,tip],[.945,color]])),m=cloth(t);a.scarfMat=m;
  const w=new THREE.Mesh(new THREE.TorusGeometry(.074,.034,12,28),toon({color:new THREE.Color(color),shadeColorFactor:new THREE.Color(dk(color,.6))}));w.scale.set(1.12,1,1.35);w.castShadow=true;w.frustumCulled=false;a.g.add(w);const wp=V(0,ny+.006,-.008);
  a.after(()=>{w.position.copy(wp).sub(a.R.upperChest).applyQuaternion(a.Qc.upperChest).add(a.C.upperChest);w.quaternion.copy(a.Qc.upperChest).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI/2+.12,0,0)))});
  for(const [s,L,W] of [[1,len,width],[-1,len*.8,width*.92]]){const cols=5,rows=Math.max(10,Math.round(L*18));const rest=(c,r)=>V(s*.05+(c/(cols-1)-.5)*W*(.55+.45*Math.min(1,r/5)),ny-.026-r/(rows-1)*L*.12,-.105-r/(rows-1)*L*.99);
    a.add(new Cloth({cols,rows,mat:m,rest,anchor:(c,r)=>a.carry('upperChest',rest(c,r)),pinRows:1,grav:4.2,wind:1.5,damp:.972,iters:8,radius:.055,bend:.12}))}}
export function addCape(a,{color='#2f3f74',trim='#f4b83c',len=.95,torn=0,seed=7}={}){const ny=a.R.neck.y,k=ny/1.595;
  const t=clothTex(1024,1024,(g,w,h)=>{bands([[0,color],[.88,trim]])(g,w,h);if(torn){const q=rng(seed);g.globalCompositeOperation='destination-out';for(let i=0;i<torn;i++){const x=q()*w,W=8+q()*34,H=h*(.05+q()*.30);g.beginPath();g.moveTo(x-W,h+2);g.lineTo(x+(q()-.5)*W,h-H);g.lineTo(x+W,h+2);g.fill()}}}),m=cloth(t,{alphaTest:.5});a.cloakMat=m;
  const cols=25,rows=17;const rest=(c,r)=>{const u=c/(cols-1)*2-1,an=u*1.85,v=r/(rows-1),sh=Math.pow(v,.6),rx=(lerp(.13,.36,sh)+.07*ss(v,0,.12))*k,rz=lerp(.085,.38,sh)*k;return V(Math.sin(an)*rx,ny-.010-v*len-.035*Math.pow(Math.abs(Math.sin(an)),2)*(1-v),-Math.cos(an)*rz-.02)};
  a.add(new Cloth({cols,rows,mat:m,rest,anchor:(c,r)=>a.carry('upperChest',rest(c,r)),pinRows:2,grav:5,wind:1.2,damp:.97,iters:7,radius:.05,bend:.2}))}
// a swordsman's coat: long tails from the belt, open in front
export function addCoat(a,{color='#3a7ebe',trim='#f4b83c',edge='#fdf8ec',len=.56,belt='#28324f'}={}){const hy=a.R.hips.y,k=hy/1.008;const t=clothTex(512,512,(g,w,h)=>{bands([[0,color],[.88,trim],[.93,edge]])(g,w,h);g.fillStyle=trim;g.fillRect(0,0,14,h);g.fillRect(w-14,0,14,h)}),m=cloth(t);
  const cols=21,rows=11,rest=(c,r)=>{const an=lerp(-Math.PI*.80,Math.PI*.80,c/(cols-1)),v=r/(rows-1),R0=lerp(.128,.30,Math.pow(v,.85))*k;return V(Math.sin(an)*R0*1.12,hy-.010-v*len,-Math.cos(an)*R0*.95+.01)};
  a.add(new Cloth({cols,rows,mat:m,rest,anchor:(c,r)=>a.carry('hips',rest(c,r)),pinRows:1,grav:6,wind:1,damp:.965,iters:6,radius:.028,bend:.22}));
  const b=new THREE.Mesh(new THREE.CylinderGeometry(.118*k,.128*k,.085,28,1,true),toon({color:new THREE.Color(belt),shadeColorFactor:new THREE.Color(dk(belt,.6)),side:THREE.DoubleSide}));b.scale.z=.86;b.castShadow=true;b.frustumCulled=false;a.g.add(b);const p=V(0,hy+.028,.006);a.after(()=>{b.position.copy(p).sub(a.R.hips).applyQuaternion(a.Qc.hips).add(a.C.hips);b.quaternion.copy(a.Qc.hips)});
  const c0=a.caps.bind(a);a.caps=()=>{const c=c0();for(const i of [1,2]){c[i].ra=.125*a.scale;c[i].rb=.13*a.scale}return c}}
export function addPonytail(a,{color='#262b40',len=.45,n=22,tie='#f2ae3a'}={}){const t=clothTex(64,256,bands([[0,color]],{n:4,c:dk(color,1.35),w:2})),m=cloth(t,{side:THREE.FrontSide}),r=rng(5),list=[],base=a.R.head.clone().add(V(0,.135,-.105));
  for(let i=0;i<n;i++){const an=r()*6.28,ra=Math.sqrt(r())*.020,off=V(Math.cos(an)*ra,Math.sin(an)*ra,0),d=V(Math.cos(an)*.20+(r()-.5)*.06,.06+Math.sin(an)*.16,-1).normalize();list.push({len:len*(.85+r()*.4),w:.027+r()*.013,flat:.45,curl:V(Math.cos(an)*.16,-1.05-.25*r(),.30),anchor:()=>({p:a.carry('head',base.clone().add(off)),d:a.carryDir('head',d),n:a.carryDir('head',V(0,1,.2))})})}
  a.add(new Strands({list,segs:10,mat:m,stiff:.20,grav:6,damp:.94}));const b=new THREE.Mesh(new THREE.CylinderGeometry(.026,.03,.035,14),toon({color:new THREE.Color(tie),shadeColorFactor:new THREE.Color(dk(tie,.6))}));b.castShadow=true;b.frustumCulled=false;a.g.add(b);
  a.after(()=>{b.position.copy(a.C.head).add(base.clone().add(V(0,0,-.012)).sub(a.R.head).applyQuaternion(a.Qc.head));b.quaternion.copy(a.Qc.head).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.45,0,0)))})}
export function addHorns(a,{color='#2a1a24',size=1}={}){const m=toon({color:new THREE.Color(color),shadeColorFactor:new THREE.Color(dk(color,.5))}),G=new THREE.Group();
  for(const s of [1,-1]){const cv=new THREE.CatmullRomCurve3([V(0,0,0),V(s*.020,.045,.012),V(s*.045,.085,-.004),V(s*.047,.132,-.036),V(s*.030,.172,-.060)].map(v=>v.multiplyScalar(size)));const g=new THREE.TubeGeometry(cv,26,1,9,false),P=g.attributes.position,n=10,pt=V();for(let i=0;i<=26;i++){cv.getPointAt(i/26,pt);const u=i/26,R0=size*.0165*Math.pow(1-u,.75)*(1+.10*Math.sin(u*46))+.0004;for(let k=0;k<n;k++){const j=i*n+k;P.setXYZ(j,pt.x+(P.getX(j)-pt.x)*R0,pt.y+(P.getY(j)-pt.y)*R0,pt.z+(P.getZ(j)-pt.z)*R0)}}g.computeVertexNormals();const o=new THREE.Mesh(g,m);o.position.set(s*.050,.145,.050);o.castShadow=true;o.frustumCulled=false;G.add(o)}
  a.g.add(G);a.horns=G;a.after(()=>{G.position.copy(a.C.head);G.quaternion.copy(a.Qc.head)})}
export function addSword(a,{long=false,dark=false,scabbard=true,sheathColor='#1b2348',metal='#e0b458'}={}){a.sword=long?katana({len:.98,curve:.07,w:.046,black:dark,handle:.32,guard:'spike'}):katana({black:dark,guard:dark?'spike':'moon'});a.tip=long?V(0,1.015,-.10):V(0,.775,-.05);a.trail=dark?'dark':'moon';if(!scabbard||long)return;
  const G=new THREE.Group(),c=new THREE.Mesh(new THREE.CylinderGeometry(.017,.013,.78,10),toon({color:new THREE.Color(sheathColor),shadeColorFactor:new THREE.Color(dk(sheathColor,.55))}));c.scale.z=1.5;c.position.y=.36;G.add(c);for(const y of [0,.1,.72]){const b=new THREE.Mesh(new THREE.CylinderGeometry(.0195,.0195,.02,12),toon({color:new THREE.Color(metal),shadeColorFactor:new THREE.Color(dk(metal,.5))}));b.scale.z=1.5;b.position.y=y;G.add(b)}G.traverse(o=>{o.castShadow=true;o.frustumCulled=false});
  a.saya=G;const mouth=V(.165,a.R.hips.y+.022,.12),dir=V(.16,-.42,-.95).normalize();
  a.after(()=>{const m=a.carry('hips',mouth),d=a.carryDir('hips',dir);G.position.copy(m);G.quaternion.setFromUnitVectors(V(0,1,0),d);G.scale.setScalar(a.scale);const sl=a.sword.blade.uniforms.len;if(!(a.P&&a.P.sheath)){if(a.hid){sl.value=1;a.hid=false}}if(a.P&&a.P.sheath){sl.value=(a.P.draw||0)/.74+.02;a.hid=true;a.sword.position.copy(m).addScaledVector(d,-.035-(a.P.draw||0));const z=a.carryDir('hips',V(0,.92,-.38));z.addScaledVector(d,-z.dot(d)).normalize();a.sword.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V().crossVectors(d,z),d,z))}})}
/* makeHero(R,{name, model:'Sendagaya_Shibu', scale:1, skin:'#ffffff' (a tint: '#c99a78' = brown skin), hair, eyes, top, bottom, shoes,
     legs:'#..' (leggings; always on for models with a skirt), scarf:{}, cape:{}, coat:{}, ponytail:{}, horns:{}, sword:{}, eyeGlow:0, hide:/AccessoryNeck/ })
   A colour is '#rrggbb' or {dark:'#..',light:'#..'}: dark/light are the dark and light parts of the original clothes. */
export async function makeHero(R,o={}){
  const v=await loadVRM(`assets/${o.model||'Sendagaya_Shibu'}.vrm`),a=new Actor(v,{scale:o.scale||1});a.name=o.name||'hero';const fs=[];a.after=f=>fs.push(f);a.extra=()=>fs.forEach(f=>f());a.base={glow:0,iris:o.eyeGlow||0};a.irisMax=Math.max(.25,o.eyeGlow||0);
  const M=re=>meshes(v,re);
  if(o.hide)M(o.hide).forEach(m=>m.visible=false);
  await paint(R,M(/HAIR/),o.hair&&(typeof o.hair=='string'?{dark:dk(o.hair,.70),light:dk(o.hair,1.12)}:o.hair));
  const gothic=/Darkness/.test(o.model||''),soft=o.soft??(gothic?9:0);   // the dress model has grainy cloth: smooth it
  await paint(R,M(/Tops|Onepiece/),o.top||(gothic?{dark:'#3a2f5c',light:'#7f72b8'}:null),soft);await paint(R,M(/AccessoryNeck/),o.tie);await paint(R,M(/Bottoms/),o.bottom);await paint(R,M(/Shoes/),o.shoes||(gothic?'#3d3350':null),soft);
  if(o.hair&&o.brows!==false)for(const m of M(/FaceBrow/))for(const x of [].concat(m.material))x.color.set(dk(typeof o.hair=='string'?o.hair:o.hair.dark,.75));
  // skin tint, and leggings painted on the body from the hips to the ankles
  const skirt=/Shibu/.test(o.model||'Shibu'),legs=o.legs||(skirt?dk(typeof o.bottom=='string'?o.bottom:o.bottom?.dark||'#2a3148',.80):null),body=M(/Body.*SKIN/),lin=h=>rgb(h).map(x=>Math.pow(x/255,2.2).toFixed(4)).join(',');
  if(body.length&&(legs||o.skin)){const src=[].concat(body[0].material)[0].map,t=bake(R,body,`void main(){vec3 col=S()*vec3(${lin(o.skin||'#ffffff')});${legs?`if(P.y<${(a.R.hips.y+.10).toFixed(3)}&&abs(P.x)<.24)col=vec3(${lin(legs)});`:''}gl_FragColor=vec4(col,texture2D(src,U).a);}`,{src});for(const m of body)for(const x of [].concat(m.material)){x.map=x.shadeMultiplyTexture=t;x.normalMap=null;x.needsUpdate=true}}
  if(o.skin)for(const m of M(/Face.*SKIN/))for(const x of [].concat(m.material)){x.color.set(o.skin);x.shadeColorFactor.set(dk(o.skin,.72))}
  a.skinMats=[];const iris=M(/EyeIris/)[0];if(iris){const x=[].concat(iris.material)[0],im=x.map,c=rgb(o.eyes||'#4a90d9');const t=await gray(R,im,(r,g,b)=>{const k=Math.pow((r*.3+g*.4+b*.3)/255,.8);return c.map(q=>Math.min(255,q*(.30+1.05*k)+40*k*k))});x.map=x.shadeMultiplyTexture=x.emissiveMap=t;x.color.set(0xffffff);x.emissive=new THREE.Color(0xffffff);x.emissiveIntensity=0;x.needsUpdate=true;a.iris=x}
  if(o.ponytail)addPonytail(a,{color:typeof o.hair=='string'?o.hair:undefined,...o.ponytail});if(o.horns)addHorns(a,o.horns);if(o.scarf)addScarf(a,o.scarf);if(o.coat)addCoat(a,o.coat);if(o.cape)addCape(a,o.cape);if(o.sword)addSword(a,o.sword);
  return a}

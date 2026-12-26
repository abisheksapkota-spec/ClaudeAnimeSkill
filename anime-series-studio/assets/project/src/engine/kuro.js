import { FLAT, bands } from './flat.js';
import * as THREE from 'three';
import { V, D, clamp, lerp, ramp, ss, rng, GLSL_NOISE } from './util.js';
import { Actor, loadVRM, meshes, bake, reshape, toon } from './actor.js';
import { Cloth, Strands } from './cloth.js';
import { setMap, gray, clothTex, katana } from './ren.js';
const C3=`vec3 c(float r,float g,float b){return pow(vec3(r,g,b)/255.,vec3(2.2));}float seg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.));}
float crack(vec2 p,float k,float w){p+=.03*vec2(vn(p*30.),vn(p*30.+7.));return smoothstep(w,w*.35,vor(p*k));}`;
export async function makeKuro(R){
  const v=await loadVRM('assets/Sakurada_Fumiriya.vrm'),a=new Actor(v,{scale:1.10});a.name='kuro';a.tip=V(0,1.015,-.10);a.base={glow:.35,iris:.8};a.irisMax=.35;a.trail='dark';a.morph={33:1};
  const top=meshes(v,/Tops/)[0],pants=meshes(v,/Bottoms/)[0],shoes=meshes(v,/Shoes/)[0],skin=meshes(v,/Body_00_SKIN/),tie=meshes(v,/AccessoryNeck/);tie.forEach(m=>m.visible=false);
  const src=[].concat(top.material)[0].map,bsrc=[].concat(skin[0].material)[0].map;const hy=a.R.head.y;
  // robe
  reshape(top,p=>{const q=p.clone();if(Math.abs(p.x)<.2&&p.y<1.42){const k=ss(p.y,1.04,1.1)*(1-ss(p.y,1.18,1.30));q.x*=lerp(1.03,.90,k);q.z=(p.z-.01)*lerp(1.03,.93,k)+.01}return q},c=>Math.abs(c.x)<.36);
  const tt=bake(R,[top],C3+`void main(){vec3 f=S();float l=clamp(luma(f)*2.2+.35,.35,1.);float ax=abs(P.x);vec3 col=mix(c(16.,12.,22.),c(34.,22.,40.),smoothstep(1.1,1.55,P.y));
    float dam=vn(P.xy*vec2(26.,40.))*.5+vn(P.xy*70.)*.5;${FLAT?'col=c(58.,44.,68.);':'col*=.75+.5*smoothstep(.45,.6,dam);'}
    if(P.z>0.){vec2 q=P.xy;float d=seg(q,vec2(.09,1.60),vec2(-.045,1.19)),d2=seg(q,vec2(-.09,1.60),vec2(.02,1.32));if(d2<.030&&d>.032)col=mix(c(120.,18.,34.),c(60.,8.,18.),step(.022,d2));if(d<.034)col=mix(c(150.,22.,40.),c(70.,8.,20.),step(.025,d));
      float inn=step(seg(q,vec2(0.,1.62),vec2(0.,1.47)),.05);if(inn>.5&&d>.034&&d2>.03)col=c(196.,186.,204.)*.8;}
    if(P.y>1.545)col=c(18.,12.,24.);
    if(P.y>1.06&&P.y<1.185&&ax<.25){col=mix(c(88.,10.,26.),c(126.,18.,36.),step(.5,fract((P.y+P.x*.12)*40.)));if(abs(P.y-1.122)<.008)col=c(205.,190.,170.);}
    gl_FragColor=vec4(col*${FLAT?'1.':'mix(.6,1.15,l)'},1.);}`,{src});
  setMap(top,tt,{shade:0x4a3a66,rim:0xd02840,rimP:4,line:0x000000,noNormal:true});
  // wide hakama down to the ankles
  const CX=p=>Math.sign(p.x)*lerp(.046,.09,ss(p.y,.3,1.0));
  reshape(pants,p=>{const q=p.clone(),x0=CX(p);const k=1-ss(p.y,.62,1.12);const a=Math.atan2(p.z,p.x-x0);const w=(1+1.30*k)*(1+.11*k*Math.cos(a*8));q.x=x0+(p.x-x0)*w;q.z=p.z*w*1.02;return q});
  const pt=bake(R,[pants],C3+`void main(){float a=atan(P.z,abs(P.x)-.07);float f=fbm(vec2(a*3.,P.y*5.));vec3 col=mix(c(15.,11.,20.),c(28.,18.,34.),f);float h=smoothstep(.62,.12,P.y+.22*(f-.5)+.05*sin(a*8.));${FLAT?'col=c(50.,38.,60.);col=mix(col,c(196.,40.,48.),step(.60,h));col*=mix(.68,1.,step(.045,abs(fract(a*2.55)-.5)));':'col=mix(col,c(126.,12.,30.),h*.95);col=mix(col,c(236.,60.,44.),smoothstep(.72,1.,h)*.8);col*=.7+.3*smoothstep(.0,.3,abs(fract(a*2.55)-.5));'}if(P.y>1.055){col=mix(c(88.,10.,26.),c(126.,18.,36.),step(.5,fract((P.y+P.x*.12)*40.)));if(abs(P.y-1.105)<.008)col=c(205.,190.,170.);}gl_FragColor=vec4(col,1.);}`,{size:1024});
  setMap(pants,pt,{shade:0x4a3a66,rim:0xc02038,rimP:4.5,noNormal:true});
  const st=bake(R,[shoes],C3+`void main(){vec3 col=c(22.,16.,26.);if(P.y<.03)col=c(60.,10.,18.);gl_FragColor=vec4(col,1.);}`,{size:256});setMap(shoes,st,{shade:0x3a3050,noNormal:true});
  // skin: grave-pale, arms burnt black with glowing cracks
  const arm=`float ax=abs(P.x);float k=smoothstep(.30,.42,ax+.05*vn(P.yz*40.+P.x*20.));vec2 q=vec2(ax*1.0,atan(P.y-1.533,P.z)*.045);float cr=crack(q,26.,.055)*smoothstep(.34,.42,ax);`;
  const bt=bake(R,skin,C3+`void main(){vec3 s=S();${arm}float l=luma(s);vec3 col=mix(vec3(l)*c(236.,226.,240.)*1.12,c(26.,18.,30.)*(.7+.6*vn(P.xy*50.)),k);if(ax>.69)col=mix(col,c(12.,8.,14.),.8);gl_FragColor=vec4(col,1.);}`,{src:bsrc});
  const be=bake(R,skin,C3+`void main(){${arm}float v=.45+.55*vn(P.xy*14.);gl_FragColor=vec4(vec3(1.,.09,.07)*cr*v*step(ax,.70),1.);}`);
  for(const s of skin){setMap(s,bt,{shade:0x84709c,rim:0xc83050,rimP:4,noNormal:true});for(const x of [].concat(s.material))if(!x.isOutline){x.emissiveMap=be;x.emissive=new THREE.Color(0xffffff);x.emissiveIntensity=1.5}}
  a.skinMats=skin.flatMap(s=>[].concat(s.material)).filter(x=>!x.isOutline);
  // face
  const face=meshes(v,/Face_00_SKIN/),fsrc=[].concat(face[0].material)[0].map;const HY=hy.toFixed(4);
  const fmark=`vec2 q=vec2(P.x,P.y-${HY});float ex=abs(q.x);float cr=crack(q+3.,15.,.05)*smoothstep(.02,.055,q.x+.4*(q.y-.05)+.03*vn(q*60.))*smoothstep(-.035,.0,q.y)*step(0.,P.z);
    float m1=seg(vec2(ex,q.y),vec2(.030,.020),vec2(.026,-.022))-.0042*clamp((q.y+.024)*24.,0.,1.);float m2=seg(vec2(ex,q.y),vec2(.046,.026),vec2(.047,-.004))-.0034*clamp((q.y+.006)*34.,0.,1.);`;
  const ft=bake(R,face,C3+`void main(){vec3 s=S();${fmark}float l=luma(s);vec3 col=mix(vec3(l),s,.35)*c(244.,232.,244.)*1.08;float mk=step(min(m1,m2),0.)*step(.02,P.z);col=mix(col,c(150.,8.,26.),mk);col=mix(col,c(30.,6.,14.),cr*.9);gl_FragColor=vec4(col,1.);}`,{src:fsrc});
  const fe=bake(R,face,C3+`void main(){${fmark}gl_FragColor=vec4(vec3(1.,.10,.08)*cr*.9,1.);}`,{size:1024});
  for(const s of face){setMap(s,ft,{shade:0x9484b0,rim:0xc83050,rimP:5,noNormal:true,line:0x120608});for(const x of [].concat(s.material))if(!x.isOutline){x.emissiveMap=fe;x.emissive=new THREE.Color(0xffffff);x.emissiveIntensity=1.2;(a.faceMats??=[]).push(x)}}
  const iris=meshes(v,/EyeIris/)[0].material,im=iris.map;const it=await gray(R,im,(r,g,b)=>{const l=(r*.3+g*.4+b*.3)/255;const k=Math.pow(l,.75);return [70+240*k,6+110*k*k,14+40*k*k]});iris.map=it;iris.shadeMultiplyTexture=it;iris.emissiveMap=it;iris.emissive=new THREE.Color(0xff5040);iris.emissiveIntensity=.8;a.iris=iris;
  for(const m of meshes(v,/EyeWhite/))for(const x of [].concat(m.material)){x.color.set(0x2a1420);x.shadeColorFactor.set(0x180a12)}
  for(const m of meshes(v,/FaceBrow|FaceEyeline|FaceEyelash/))for(const x of [].concat(m.material)){x.color.set(/Brow/.test(x.name)?0x8a7f95:0x301020);x.shadeColorFactor.set(0x201018)}
  // white hair
  const hs=new Map();for(const m of meshes(v,/HAIR/))for(const x of [].concat(m.material)){if(x.map){if(!hs.has(x.map))hs.set(x.map,await gray(R,x.map,(r,g,b,al)=>{const l=(r*.3+g*.5+b*.2)/255;const k=clamp(.40+(l-.25)*1.25,0,1);return [lerp(120,246,k),lerp(112,240,k),lerp(140,250,k),al]}));x.map=x.shadeMultiplyTexture=hs.get(x.map)}
    x.color.set(0xffffff);x.shadeColorFactor.set(0x7a6c98);x.normalMap=null;x.parametricRimColorFactor.set(0xff5060);x.parametricRimFresnelPowerFactor=4.5;x.parametricRimLiftFactor=0;x.outlineColorFactor.set(0x1a0c18);if(x.matcapTexture)x.matcapFactor.set(0);x.needsUpdate=true}
  const ht=clothTex(64,512,FLAT?bands([[0,'#f3eef4']],{n:4,c:'#d3c8dc',w:2}):(g,w,h)=>{const l=g.createLinearGradient(0,0,0,h);l.addColorStop(0,'#b9b0c8');l.addColorStop(.3,'#eee9f5');l.addColorStop(.7,'#d9d0e2');l.addColorStop(1,'#8d3048');g.fillStyle=l;g.fillRect(0,0,w,h);g.globalAlpha=.3;for(let i=0;i<14;i++){g.fillStyle=i%2?'#7d7096':'#ffffff';g.fillRect(i*w/14+3,0,1.6,h)}});
  const hm=toon({map:ht,shadeMultiplyTexture:ht,shadeColorFactor:0x7a6c98,parametricRimColorFactor:0xff5060,parametricRimFresnelPowerFactor:4.5,parametricRimLiftFactor:0,rimLightingMixFactor:1});
  const r=rng(11),list=[];for(let i=0;i<40;i++){const u=i/39*2-1,row=i%3;const an=u*1.75;const p=V(Math.sin(an)*.072,hy+.10-row*.035-.012*Math.abs(u),-.018-Math.cos(an)*.076);const d=V(Math.sin(an)*.55,-.35-.25*row,-Math.cos(an)*.9-.25).normalize();list.push({len:.52+r()*.42-.18*Math.abs(u),w:.036+r()*.016,flat:.4,curl:V(Math.sin(an)*-.25+(r()-.5)*.25,-1.0,.35),anchor:()=>({p:a.carry('head',p),d:a.carryDir('head',d),n:a.carryDir('head',V(Math.sin(an),0,-Math.cos(an)))})})}
  a.add(new Strands({list,segs:12,mat:hm,stiff:.14,grav:5.5,damp:.95}));
  // feather mantle
  const mt=clothTex(32,256,FLAT?bands([[0,'#33273d'],[.80,'#b8303c']]):(g,w,h)=>{const l=g.createLinearGradient(0,0,0,h);l.addColorStop(0,'#0c0810');l.addColorStop(.7,'#1d1424');l.addColorStop(1,'#5c1022');g.fillStyle=l;g.fillRect(0,0,w,h);g.fillStyle='#3a2a44';g.fillRect(w/2-1,0,2,h)});
  const mm=toon({map:mt,shadeMultiplyTexture:mt,shadeColorFactor:0x584a78,parametricRimColorFactor:0xe03048,parametricRimFresnelPowerFactor:3.4,parametricRimLiftFactor:0,rimLightingMixFactor:1});
  const ml=[];for(let ring=0;ring<3;ring++)for(let i=0;i<24;i++){const an=(i+ring*.5)/24*Math.PI*2+Math.PI;const front=Math.max(0,Math.cos(an));if(front>.82&&ring<3)continue;const rx=.085+ring*.030,rz=.075+ring*.012;const p=V(Math.sin(an)*rx,1.595-ring*.030-front*.05,Math.cos(an)*rz-.012);const d=V(Math.sin(an)*1.0,.35-.42*ring,Math.cos(an)*.8).normalize();
    ml.push({len:.17+r()*.09,w:.030+r()*.012,flat:.28,curl:V(Math.sin(an)*.2,-.7,Math.cos(an)*.2),anchor:()=>({p:a.carry('upperChest',p),d:a.carryDir('upperChest',d),n:a.carryDir('upperChest',V(0,1,0))})})}
  a.add(new Strands({list:ml,segs:4,mat:mm,stiff:.5,grav:3,damp:.88}));
  // torn cloak + sleeves + sash
  const tear=(g,w,h,n,seed,d0=.30)=>{const q=rng(seed);g.globalCompositeOperation='destination-out';g.fillStyle='#000';for(let i=0;i<n;i++){const x=q()*w,W=(8+q()*34)*w/1024,H=h*(.05+q()*d0);g.beginPath();g.moveTo(x-W,h+2);g.lineTo(x-W*.3+q()*W*.4,h-H*.55);g.lineTo(x+(q()-.5)*W,h-H);g.lineTo(x+W*.4,h-H*.5);g.lineTo(x+W,h+2);g.fill()}for(let i=0;i<n*.5;i++){const x=q()*w,y=h*(.5+q()*.42),W=(4+q()*13)*w/1024,H=h*(.02+q()*.05);g.beginPath();g.moveTo(x,y-H);g.lineTo(x+W,y);g.lineTo(x+W*.2,y+H);g.lineTo(x-W,y+H*.2);g.fill()}g.globalCompositeOperation='source-over'};
  const ct=clothTex(1024,1024,FLAT?(g,w,h)=>{bands([[0,'#3a2c46'],[.84,'#b8303c']])(g,w,h);tear(g,w,h,20,7)}:(g,w,h)=>{const l=g.createLinearGradient(0,0,0,h);l.addColorStop(0,'#0e0a13');l.addColorStop(.55,'#1a1020');l.addColorStop(.82,'#4a0d1e');l.addColorStop(1,'#a01c2a');g.fillStyle=l;g.fillRect(0,0,w,h);const q=rng(4);g.globalAlpha=.35;for(let i=0;i<90;i++){g.fillStyle=q()<.5?'#050308':'#2c1a34';const x=q()*w;g.fillRect(x,0,1+q()*5,h)}g.globalAlpha=1;tear(g,w,h,34,7)});
  const cm=toon({map:ct,shadeMultiplyTexture:ct,shadeColorFactor:0x5a4a78,side:THREE.DoubleSide,alphaTest:.5,parametricRimColorFactor:0xc02840,parametricRimFresnelPowerFactor:4,parametricRimLiftFactor:0});a.cloakMat=cm;
  {const cols=27,rows=19;const rest=(c,r)=>{const u=c/(cols-1)*2-1,an=u*1.98,v=r/(rows-1);const sh=Math.pow(v,.6);const rx=lerp(.13,.40,sh)+.07*ss(v,0,.12),rz=lerp(.085,.42,sh);const y=1.585-v*1.36-.035*Math.pow(Math.abs(Math.sin(an)),2)*(1-v)-.02*Math.max(0,-Math.cos(an))*0;return V(Math.sin(an)*rx,y,-Math.cos(an)*rz-.02)};
   a.add(new Cloth({cols,rows,mat:cm,rest,anchor:(c,r)=>a.carry('upperChest',rest(c,r)),pinRows:2,grav:5,wind:1.25,damp:.97,iters:7,radius:.05,bend:.2}))}
  const slt=clothTex(512,512,FLAT?(g,w,h)=>{bands([[0,'#3a2c46'],[.80,'#b8303c']])(g,w,h);tear(g,w,h,9,21,.3)}:(g,w,h)=>{const l=g.createLinearGradient(0,0,0,h);l.addColorStop(0,'#150e1b');l.addColorStop(.6,'#24142a');l.addColorStop(1,'#8a1626');g.fillStyle=l;g.fillRect(0,0,w,h);tear(g,w,h,15,21,.4)});const sm=toon({map:slt,shadeMultiplyTexture:slt,shadeColorFactor:0x5a4a78,side:THREE.DoubleSide,alphaTest:.5,parametricRimColorFactor:0xc02840,parametricRimFresnelPowerFactor:4,parametricRimLiftFactor:0});
  for(const s of [1,-1]){const S=s>0?'left':'right',cols=14,rows=9;const y0=a.R.leftLowerArm.y;const rest=(c,r)=>{const an=c/cols*Math.PI*2,u=r/(rows-1),x=.245+u*.27;const drop=Math.max(0,-Math.sin(an)),ry=lerp(.084,.10,u)+drop*u*.24,rz=lerp(.080,.092,u);return V(s*x,y0+.004+Math.sin(an)*ry,.008+Math.cos(an)*rz)};
    const cl=new Cloth({cols,rows,closed:true,mat:sm,rest,anchor:(c,r)=>{const p=rest(c,r);return a.carry(p.x*s<.367?S+'UpperArm':S+'LowerArm',p)},pinRows:2,grav:5,wind:.6,damp:.95,iters:5,radius:.014,bend:.25});
    cl.caps=()=>{const W=b=>a.g.localToWorld(a.C[b].clone());return [{a:W(S+'UpperArm'),b:W(S+'LowerArm'),ra:.055,rb:.05},{a:W(S+'LowerArm'),b:W(S+'Hand'),ra:.05,rb:.035},a.caps()[0]]};a.add(cl)}
  // horns
  const hornM=toon({color:0x1a1018,shadeColorFactor:0x0a060a,parametricRimColorFactor:0xff4050,parametricRimFresnelPowerFactor:2.4,parametricRimLiftFactor:0,rimLightingMixFactor:.6});a.horns=new THREE.Group();
  for(const s of [1,-1]){const cv=new THREE.CatmullRomCurve3([V(0,0,0),V(s*.020,.045,.012),V(s*.045,.085,-.004),V(s*.047,.132,-.036),V(s*.030,.172,-.060)]);const g=new THREE.TubeGeometry(cv,26,1,9,false);const P=g.attributes.position,n=10;const pt=V();for(let i=0;i<=26;i++){cv.getPointAt(i/26,pt);const u=i/26,R0=.0165*Math.pow(1-u,.75)*(1+.10*Math.sin(u*46))+.0004;for(let k=0;k<n;k++){const j=i*n+k;P.setXYZ(j,pt.x+(P.getX(j)-pt.x)*R0,pt.y+(P.getY(j)-pt.y)*R0,pt.z+(P.getZ(j)-pt.z)*R0)}}g.computeVertexNormals();const m=new THREE.Mesh(g,hornM);m.position.set(s*.050,.145,.050);m.castShadow=true;m.frustumCulled=false;a.horns.add(m)}
  a.g.add(a.horns);
  // the hollow
  a.hollow=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{t:{value:0},pow:{value:1},light:{value:0}},vertexShader:`varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:FLAT?`uniform float t,light,pow;varying vec2 u;void main(){float r=length(u),a=atan(u.y,u.x);float w=.60+.05*sin(a*5.+t*3.)+.04*sin(a*3.-t*2.);float aa=fwidth(r);float o=smoothstep(w+aa,w-aa,r),i=smoothstep(.44+aa,.44-aa,r);if(o<.01)discard;gl_FragColor=vec4(mix(mix(vec3(1.,.20,.12),vec3(.40,.80,1.),light),mix(vec3(.05,.0,.03),vec3(1.),light),i),o);}`:`uniform float t,pow_,light;uniform float pow;varying vec2 u;${GLSL_NOISE}void main(){float r=length(u),a=atan(u.y,u.x);float n=fbm(vec2(a*1.2+r*5.-t*1.3,r*5.+t*.6));float hole=smoothstep(.52,.44,r+.05*(n-.5));float ring=exp(-pow_*0.)*exp(-abs(r-.50-.05*(n-.5))*15.);float sw=smoothstep(.45,.75,n)*smoothstep(.95,.45,r);vec3 rc=mix(vec3(1.4,.10,.09),vec3(1.1,1.5,2.2),light);vec3 c=rc*(ring*1.7+sw*.7)*pow;c=mix(c,vec3(0.),hole*(1.-light));c+=vec3(.62,.86,1.35)*hole*light*(.75+.9*smoothstep(.35,.7,fbm(u*4.+7.)));float al=max(hole,clamp(ring+sw*.6,0.,1.))*smoothstep(1.,.8,r);gl_FragColor=vec4(c,al);}`.replace('uniform float t,pow_,light;uniform float pow;','uniform float t,light;uniform float pow;').replace('exp(-pow_*0.)*','')});
  const hd=new THREE.Mesh(new THREE.PlaneGeometry(.25,.25),a.hollow);hd.renderOrder=3;hd.frustumCulled=false;a.g.add(hd);a.hollowMesh=hd;const hp=V(0,1.405,.158);
  a.sword=katana({len:.98,curve:.07,w:.046,black:true,handle:.32,guard:'spike'});
  a.extra=()=>{a.horns.position.copy(a.C.head).add(V(0,0,0));a.horns.quaternion.copy(a.Qc.head);hd.position.copy(hp).sub(a.R.upperChest).applyQuaternion(a.Qc.upperChest).add(a.C.upperChest);hd.quaternion.copy(a.Qc.upperChest).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-.12,0,0)))};
  const caps0=a.caps.bind(a);a.caps=()=>{const c=caps0(),S=a.scale;c[0].ra=.14*S;c[0].rb=.15*S;for(const i of [1,2]){c[i].ra=.13*S;c[i].rb=.15*S}for(const i of [3,4]){c[i].ra=.15*S;c[i].rb=.16*S}return c};
  return a}

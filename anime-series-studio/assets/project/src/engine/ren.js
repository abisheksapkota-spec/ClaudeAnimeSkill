import { FLAT, bands } from './flat.js';
import * as THREE from 'three';
import { V, D, clamp, lerp, ramp, ss, rng } from './util.js';
import { Actor, loadVRM, meshes, bake, reshape, toon } from './actor.js';
import { Cloth, Strands } from './cloth.js';
const C3=`vec3 c(float r,float g,float b){return pow(vec3(r,g,b)/255.,vec3(2.2));}float seg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.));}
float stars(vec2 u,float k){vec2 i=floor(u*k),f=fract(u*k)-.5;float h=h21(i);vec2 o=(h22(i)-.5)*.6;return h>.72?smoothstep(.13*h,.02,length(f-o)):0.;}`;
export const hoodish=p=>p.y>1.36&&Math.hypot(p.x,p.z*.8)<.21&&(p.y>1.415||p.z<-.055||(p.z>.03&&Math.abs(p.x)<.13&&p.y>1.385));
export function setMap(m,tex,o={}){for(const x of [].concat(m.material)){x.map=tex;x.shadeMultiplyTexture=tex;x.color.set(o.color??0xffffff);x.shadeColorFactor.set(o.shade??0x555a88);x.shadingToonyFactor=o.toony??.9;x.shadingShiftFactor=o.shift??-.08;x.giEqualizationFactor=.7;x.rimLightingMixFactor=1;x.parametricRimColorFactor.set(o.rim??0x000000);x.parametricRimFresnelPowerFactor=o.rimP??3.2;x.parametricRimLiftFactor=o.rimL??.05;if(o.noNormal)x.normalMap=null;x.outlineColorFactor.set(o.line??0x05060f);if(x.matcapFactor)x.matcapFactor.set(0);if(x.isOutline)x.outlineWidthFactor=(o.lw??1)*.0022;x.needsUpdate=true}}
export async function gray(R,tex,f){const im=tex.image,c=document.createElement('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);const d=g.getImageData(0,0,c.width,c.height),a=d.data;for(let i=0;i<a.length;i+=4){const o=f(a[i],a[i+1],a[i+2],a[i+3]);a[i]=o[0];a[i+1]=o[1];a[i+2]=o[2];if(o.length>3)a[i+3]=o[3]}g.putImageData(d,0,0);const t=new THREE.CanvasTexture(c);t.flipY=false;t.colorSpace=THREE.SRGBColorSpace;t.wrapS=tex.wrapS;t.wrapT=tex.wrapT;t.anisotropy=8;return t}
export function clothTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');draw(g,w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}
export function katana({len=.74,curve=.045,w=.03,black=false,handle=.27,guard='moon'}={}){const g=new THREE.Group();const n=28,P=[],I=[],U=[],Nn=[];
  for(let i=0;i<=n;i++){const u=i/n,y=.035+u*len,z=-curve*Math.sin(u*Math.PI*.5)*u*1.0*len/.74*1.6;const tip=ss(u,.9,1);const W=w*(1-.25*u)*(1-tip*.98);const jag=black?(.010*Math.abs(((u*9)%1)-.5)*2*(1-tip)):0;
    // cross-section: spine(-z) , sides, edge(+z)
    const zz=z-tip*w*.35;P.push(0,y,zz-W*.5, .0042*(1-tip),y,zz-W*.1, 0,y,zz+W*.5+jag, -.0042*(1-tip),y,zz-W*.1);for(const x of [0,.45,1,.45])U.push(x,u)}
  for(let i=0;i<n;i++)for(let k=0;k<4;k++){const a=i*4+k,b=i*4+(k+1)%4;I.push(a,b,a+4,b,b+4,a+4)}
  const bg=new THREE.BufferGeometry();bg.setAttribute('position',new THREE.Float32BufferAttribute(P,3));bg.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));bg.setIndex(I);const flat=bg.toNonIndexed();flat.computeVertexNormals();
  const mat=new THREE.ShaderMaterial({uniforms:{glow:{value:0},gc:{value:new THREE.Color(black?0xff1a2e:0x9fd0ff)},L:{value:V(.3,.8,.5).normalize()},crack:{value:0},len:{value:1}},vertexShader:`varying vec2 u;varying vec3 n;varying vec3 v;void main(){u=uv;n=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);v=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:FLAT?`uniform float glow,len;varying vec2 u;void main(){if(u.y>len)discard;vec3 c=${black?'mix(vec3(.05,.018,.05),vec3(1.,.13,.10),step(.72,u.x))':'mix(vec3(.42,.56,.72),vec3(.93,.97,1.),step(.45,u.x+.03*sin(u.y*40.)))'};c=mix(c,${black?'vec3(1.,.30,.16)':'vec3(.80,.95,1.)'},clamp(glow*.28,0.,${black?'.45':'.42'})${black?'*step(.35,u.x)':''});${black?'':'float w=fwidth(u.x)*1.6;c=mix(c,vec3(.13,.27,.55),max(smoothstep(w,0.,u.x),smoothstep(1.-w,1.,u.x)));'}gl_FragColor=vec4(c,1.);}`:`uniform float glow,len;uniform vec3 gc,L;varying vec2 u;varying vec3 n;varying vec3 v;void main(){if(u.y>len)discard;vec3 N=normalize(n);float s=pow(abs(dot(N,normalize(L+v))),${black?'9.':'5.'});float h=smoothstep(.62,.68,u.x+.03*sin(u.y*70.)+.02*sin(u.y*31.));
      vec3 c=${black?`mix(vec3(.012,.008,.018),vec3(.05,.03,.07),s)+vec3(1.,.05,.08)*smoothstep(.8,1.,u.x)*(.5+1.6*glow)`:`mix(mix(vec3(.10,.13,.22),vec3(.55,.66,.85),h),vec3(1.3,1.4,1.6),s*.75)`};
      c+=gc*glow*(.45+1.3*u.x);gl_FragColor=vec4(c,1.);}`,side:THREE.DoubleSide});
  const blade=new THREE.Mesh(flat,mat);blade.castShadow=true;g.add(blade);g.blade=mat;
  const hs=handle;const hg=new THREE.CylinderGeometry(.0135,.0145,hs,10,1);const ht=clothTex(64,256,(c,w,h)=>{c.fillStyle=black?'#14080e':'#18203a';c.fillRect(0,0,w,h);c.strokeStyle=black?'#5b0f1c':'#3a4d80';c.lineWidth=13;for(let y=-40;y<h+40;y+=32){c.beginPath();c.moveTo(0,y);c.lineTo(w,y+32);c.moveTo(w,y);c.lineTo(0,y+32);c.stroke()}});
  const hm=new THREE.Mesh(hg,toon({map:ht,shadeMultiplyTexture:ht,shadeColorFactor:0x445}));hm.position.y=-hs/2+.03;hm.scale.z=1.35;g.add(hm);
  let gs;if(guard=='moon'){const s=new THREE.Shape();s.absarc(0,0,.043,0,Math.PI*2);const hole=new THREE.Path();hole.absarc(.015,.012,.024,0,Math.PI*2);s.holes.push(hole);gs=new THREE.ExtrudeGeometry(s,{depth:.007,bevelEnabled:false,curveSegments:24})}else{const s=new THREE.Shape();for(let i=0;i<16;i++){const r=i%2?.034:.062,a=i/16*Math.PI*2;i?s.lineTo(Math.cos(a)*r,Math.sin(a)*r):s.moveTo(r,0)}gs=new THREE.ExtrudeGeometry(s,{depth:.01,bevelEnabled:false})}
  const gm=new THREE.Mesh(gs,toon({color:black?0x2a0d16:0xcfa85a,shadeColorFactor:black?0x10050a:0x5a4024}));gm.rotation.x=-Math.PI/2;gm.position.y=.03;g.add(gm);g.traverse(o=>{o.frustumCulled=false});return g}
export async function makeRen(R){
  const v=await loadVRM('assets/HairSample_Male.vrm'),a=new Actor(v);a.name='ren';a.tip=V(0,.775,-.05);a.base={glow:0,iris:.12};a.trail='moon';
  const top=meshes(v,/Tops/)[0],pants=meshes(v,/Bottoms/)[0],shoes=meshes(v,/Shoes/)[0],skin=meshes(v,/Body_00_SKIN/);
  const src=[].concat(top.material)[0].map,psrc=[].concat(pants.material)[0].map,bsrc=[].concat(skin[0].material)[0].map;
  // coat: belted at the obi, sleeves end past the elbow (wide sleeves are cloth)
  reshape(top,p=>{const q=p.clone();if(hoodish(p)){const c=V(0,1.44,-.01);q.sub(c).multiplyScalar(1.06).add(c);return q}
    if(Math.abs(p.x)<.24&&p.y<1.3){const k=ss(p.y,.90,.955)*(1-ss(p.y,1.05,1.16));const s=lerp(1,.80,k);q.x*=s;q.z=(p.z-.01)*lerp(1,.86,k)+.01;if(p.y<.93){const f=ss(p.y,.93,.80);q.x*=1+.04*f}}
    if(Math.abs(p.x)>.30){const k=ss(Math.abs(p.x),.29,.35);const cy=1.394;q.y=cy+(p.y-cy)*lerp(1,.80,k);q.z=.006+(p.z-.006)*lerp(1,.80,k)}return q},c=>Math.abs(c.x)<.372);
  const tt=bake(R,[top],C3+`void main(){vec3 f=S();float l=pow(clamp(luma(f)*1.12,0.,1.),1.5);float ax=abs(P.x);
    float cd=length(vec2(P.x*.92,(P.y-1.50)*1.25))-(P.z<-.02?.185:.150);bool hood=cd<0.;bool trim=cd>-.012&&cd<.0;
    float g=max(smoothstep(1.12,.80,P.y),smoothstep(.30,.47,ax));vec3 col=mix(c(19.,26.,62.),c(38.,62.,128.),smoothstep(.0,.55,g));col=mix(col,c(132.,176.,232.),smoothstep(.55,1.05,g));
    vec2 u=vec2(P.x+P.z*.35*sign(N.z),P.y);${FLAT?'col=c(58.,126.,190.);':'col+=c(210.,225.,255.)*stars(u+3.,26.)*(1.-g)*.9+c(210.,225.,255.)*stars(u+9.,47.)*(1.-g)*.5;'}
    if(N.z<.2&&P.z<0.){vec2 q=(vec2(-P.x,P.y)-vec2(0.,1.215));float m=smoothstep(.002,-.002,length(q)-.082)*smoothstep(-.002,.002,length(q-vec2(.030,.022))-.066);col=mix(col,c(235.,240.,255.),m);}
    if(P.z>-.02&&!hood){vec2 q=P.xy;float d=seg(q,vec2(.085,1.46),vec2(-.035,1.05)),d2=seg(q,vec2(-.085,1.46),vec2(.004,1.21));
      if(d2<.034&&d>.034)col=mix(c(232.,238.,250.),c(150.,170.,210.),step(.027,d2));
      if(d<.036)col=mix(c(238.,243.,255.),c(110.,140.,200.),step(.028,d));
      float vv=step(seg(q,vec2(0.,1.5),vec2(0.,1.36)),.045);if(vv>.5&&P.y>1.33&&d>.036&&d2>.034)col=c(225.,232.,248.);}
    if(P.y>.93&&P.y<1.06&&ax<.25){col=${FLAT?'c(40.,50.,84.)':'mix(c(24.,20.,34.),c(44.,36.,58.),step(.5,fract(P.y*60.)))'};if(abs(P.y-.995)<.009)col=c(235.,190.,90.);}
    if(trim){col=c(255.,240.,205.);}else if(hood){${FLAT?'col=c(244.,184.,60.);':''}if(${FLAT?'false':'true'})col=mix(c(236.,150.,38.),c(255.,196.,84.),smoothstep(.3,.9,l));l=mix(l,1.,.35);if(${FLAT?'false&&':''}fract(P.y*38.+P.x*6.)<.12)col*=.82;}
    gl_FragColor=vec4(col*${FLAT?'mix(.80,1.,step(.30,l))':'mix(.42,1.08,l)'},1.);}`,{src});
  setMap(top,tt,{shade:0x5c62a0,rim:0x6f9be8,rimL:.0,rimP:4});
  // hakama: wide, gathered under the knee; shin wraps; tabi
  const CX=p=>Math.sign(p.x)*lerp(.052,.088,ss(p.y,.35,.9));
  reshape(pants,p=>{const q=p.clone(),x0=CX(p);const k=ss(p.y,.335,.43)*(1-ss(p.y,.62,1.0));const w=1+1.02*k;const a=Math.atan2(p.z,p.x-x0);const pl=1+.10*k*Math.cos(a*7);const s=p.y<.33?.93:1.0;
     q.x=x0+(p.x-x0)*w*pl*s;q.z=.0+(p.z)*w*1.06*pl*s;if(p.y>.33&&p.y<.45)q.y=p.y-.045*k;return q});
  const pt=bake(R,[pants],C3+`void main(){float l=pow(luma(S())*9.,.6);vec3 col=mix(c(22.,24.,42.),c(40.,45.,78.),smoothstep(.95,.35,P.y));float a=atan(P.z,abs(P.x)-.07);${FLAT?'col=c(52.,62.,96.)*mix(.70,1.,step(.045,abs(fract(a*2.23)-.5)));':'col*=.72+.28*smoothstep(.0,.35,abs(fract(a*2.23)-.5));'}
     if(P.y<.335){float s=fract((P.y+.25*P.z*sign(P.x))*17.);col=${FLAT?'c(250.,246.,236.)*mix(.80,1.,step(.12,s))':'c(214.,220.,236.)*(.78+.22*smoothstep(.0,.25,s))'};}gl_FragColor=vec4(col,1.);}`,{src:psrc,size:1024});
  setMap(pants,pt,{shade:0x6468a0,rim:0x4f78c8,rimP:4.5,rimL:0});
  const st=bake(R,[shoes],C3+`void main(){vec3 col=c(30.,34.,62.);if(P.y<.030)col=c(196.,204.,226.);if(P.y>.100)col=c(214.,220.,236.);gl_FragColor=vec4(col,1.);}`,{size:512});
  setMap(shoes,st,{shade:0x6a70a8,noNormal:true,rim:0x4f78c8,rimP:4});
  // skin: arm guards; drop the body under the clothes
  const bt=bake(R,skin,C3+`void main(){vec3 s=S();float ax=abs(P.x);vec3 col=s;if(ax>.33&&ax<.612){float b=fract(ax*46.+P.z*7.);col=mix(c(30.,32.,56.),c(52.,58.,96.),smoothstep(.0,.3,b));if(ax<.412||ax>.60)col=c(225.,176.,84.);}gl_FragColor=vec4(col,1.);}`,{src:bsrc});
  for(const s of skin){reshape(s,null,c=>!(c.y<1.36&&Math.abs(c.x)<.24)&&!(Math.abs(c.x)<.36&&c.y>1.2&&Math.abs(c.x)>.13));setMap(s,bt,{shade:0x9a86b8,rim:0x5f86d8,rimP:4.5,rimL:0})}
  for(const m of meshes(v,/Face_00_SKIN/))for(const x of [].concat(m.material)){x.shadeColorFactor.set(0xa48fc0);x.outlineColorFactor.set(0x2a1420)}
  // eyes: silver blue that can glow
  const iris=meshes(v,/EyeIris/)[0].material,im=iris.map;const it=await gray(R,im,(r,g,b)=>{const l=(r*.3+g*.4+b*.3)/255;const k=Math.pow(l,.8);return [40+150*k,90+165*k,150+130*k]});iris.map=it;iris.shadeMultiplyTexture=it;iris.emissiveMap=it;iris.emissive=new THREE.Color(0x8fc8ff);iris.emissiveIntensity=.12;iris.shadeColorFactor.set(0x9999bb);a.iris=iris;
  // hair: black with a blue sheen
  for(const m of meshes(v,/HAIR/))for(const x of [].concat(m.material)){a.hairMat=x;x.shadeColorFactor.set(0x34386c);x.color.set(0xb9c4ff);x.parametricRimColorFactor.set(0x6d9cff);x.parametricRimFresnelPowerFactor=3.2;x.parametricRimLiftFactor=0;x.rimLightingMixFactor=1}
  // ponytail
  const ht=clothTex(64,256,FLAT?bands([[0,'#262b40']],{n:4,c:'#3a425f',w:2}):(g,w,h)=>{const l=g.createLinearGradient(0,0,0,h);l.addColorStop(0,'#1a1d33');l.addColorStop(.35,'#2b3158');l.addColorStop(.5,'#1d2140');l.addColorStop(1,'#3c4f92');g.fillStyle=l;g.fillRect(0,0,w,h);g.globalAlpha=.35;for(let i=0;i<14;i++){g.fillStyle=i%2?'#0d0f20':'#4c5b9d';g.fillRect(i*w/14+3,0,1.5,h)}});
  const hm=toon({map:ht,shadeMultiplyTexture:ht,shadeColorFactor:0x565a92,parametricRimColorFactor:0x6d9cff,parametricRimFresnelPowerFactor:3,parametricRimLiftFactor:0,rimLightingMixFactor:1});
  const r=rng(5),list=[];const base=a.R.head.clone().add(V(0,.135,-.105));for(let i=0;i<22;i++){const an=r()*6.28,ra=Math.sqrt(r())*.020;const off=V(Math.cos(an)*ra,Math.sin(an)*ra,0);const d=V(Math.cos(an)*.20+(r()-.5)*.06,.06+Math.sin(an)*.16,-1).normalize();const L=.40+r()*.17;
    list.push({len:L,w:.027+r()*.013,flat:.45,curl:V(Math.cos(an)*.16,-1.05-.25*r(),.30),anchor:()=>({p:a.carry('head',base.clone().add(off)),d:a.carryDir('head',d),n:a.carryDir('head',V(0,1,.2))})})}
  a.add(new Strands({list,segs:10,mat:hm,stiff:.20,grav:6,damp:.94}));
  const tie=new THREE.Mesh(new THREE.CylinderGeometry(.026,.03,.035,14),toon({color:0xf2ae3a,shadeColorFactor:0x8a4a20}));tie.castShadow=true;a.g.add(tie);a.tie=[tie,base];
  // wide sleeves
  const deep='#1a2450';const slt=clothTex(256,256,FLAT?bands([[0,'#3a7ebe'],[.80,'#f4b83c'],[.86,'#fdf8ec']]):(g,w,h)=>{const l=g.createLinearGradient(0,0,0,h);l.addColorStop(0,'#253b7c');l.addColorStop(.45,'#5b86cc');l.addColorStop(.86,'#a9cdf5');l.addColorStop(.861,'#f3c15a');l.addColorStop(.90,'#f3c15a');l.addColorStop(.901,'#dfeaff');l.addColorStop(1,'#dfeaff');g.fillStyle=l;g.fillRect(0,0,w,h);const q=rng(3);g.fillStyle='#eaf2ff';for(let i=0;i<46;i++){const y=q()*h*.8;g.globalAlpha=.8*(1-y/h);g.beginPath();g.arc(q()*w,y,.6+q()*1.6,0,7);g.fill()}});
  const sm=toon({map:slt,shadeMultiplyTexture:slt,shadeColorFactor:0x5f68a8,side:THREE.DoubleSide,parametricRimColorFactor:0x5f8ee0,parametricRimFresnelPowerFactor:4,parametricRimLiftFactor:0});
  for(const s of [1,-1]){const S=s>0?'left':'right',cols=14,rows=8;const rest=(c,r)=>{const an=c/cols*Math.PI*2,u=r/(rows-1),x=.318+u*.255;const drop=Math.max(0,-Math.sin(an)),ry=lerp(.080,.098,u)+drop*u*.13,rz=lerp(.078,.090,u);return V(s*x,1.394+Math.sin(an)*ry,.008+Math.cos(an)*rz)};
    const cl=new Cloth({cols,rows,closed:true,mat:sm,rest,anchor:(c,r)=>{const p=rest(c,r);return a.carry(p.x*s<.367?S+'UpperArm':S+'LowerArm',p)},pinRows:2,grav:5,wind:.55,damp:.95,iters:5,radius:.014,bend:.3});
    cl.caps=()=>{const W=b=>a.g.localToWorld(a.C[b].clone());return [{a:W(S+'UpperArm'),b:W(S+'LowerArm'),ra:.05,rb:.045},{a:W(S+'LowerArm'),b:W(S+'Hand'),ra:.045,rb:.03},a.caps()[0]]};a.add(cl)}
  // coat tails: open in front
  const ct=clothTex(512,512,FLAT?(g,w,h)=>{bands([[0,'#3a7ebe'],[.88,'#f4b83c'],[.93,'#fdf8ec']])(g,w,h);g.fillStyle='#f4b83c';g.fillRect(0,0,14,h);g.fillRect(w-14,0,14,h)}:(g,w,h)=>{const l=g.createLinearGradient(0,0,0,h);l.addColorStop(0,'#1c2856');l.addColorStop(.45,'#34559f');l.addColorStop(.8,'#7fabe6');l.addColorStop(.915,'#a9cdf5');l.addColorStop(.916,'#f3c15a');l.addColorStop(.945,'#f3c15a');l.addColorStop(.946,'#e4eeff');l.addColorStop(1,'#e4eeff');g.fillStyle=l;g.fillRect(0,0,w,h);const q=rng(8);g.fillStyle='#eaf2ff';for(let i=0;i<150;i++){const y=q()*h*.75;g.globalAlpha=.9*(1-y/h);g.beginPath();g.arc(q()*w,y,.6+q()*1.9,0,7);g.fill()}g.globalAlpha=.5;g.strokeStyle='#e4eeff';g.lineWidth=2;for(let k=0;k<3;k++){g.beginPath();for(let x=0;x<=w;x+=8)g.lineTo(x,h*(.80-k*.045)+Math.sin(x*.05+k)*6);g.stroke()}g.globalAlpha=1;g.fillStyle='#f3c15a';g.fillRect(0,0,9,h);g.fillRect(w-9,0,9,h)});
  const cm=toon({map:ct,shadeMultiplyTexture:ct,shadeColorFactor:0x5a62a4,side:THREE.DoubleSide,parametricRimColorFactor:0x5f8ee0,parametricRimFresnelPowerFactor:4,parametricRimLiftFactor:0});
  {const cols=21,rows=11;const rest=(c,r)=>{const u=c/(cols-1),an=lerp(-Math.PI*.80,Math.PI*.80,u),v=r/(rows-1);const R0=lerp(.128,.30,Math.pow(v,.85));return V(Math.sin(an)*R0*1.12,.985-v*.60,-Math.cos(an)*R0*.95+.01)};
   a.add(new Cloth({cols,rows,mat:cm,rest,anchor:(c,r)=>a.carry('hips',rest(c,r)),pinRows:1,grav:6,wind:1,damp:.965,iters:6,radius:.028,bend:.22}))}
  // scarf: two long tails
  const sct=clothTex(128,1024,FLAT?bands([[0,'#f4b83c'],[.86,'#fff4d2'],[.885,'#f4b83c'],[.92,'#fff4d2'],[.945,'#f4b83c']]):(g,w,h)=>{const l=g.createLinearGradient(0,0,0,h);l.addColorStop(0,'#f0a02e');l.addColorStop(.6,'#ffc04e');l.addColorStop(1,'#ffd98a');g.fillStyle=l;g.fillRect(0,0,w,h);g.globalAlpha=.25;g.fillStyle='#a85510';for(let y=0;y<h;y+=9)g.fillRect(0,y,w,2);g.globalAlpha=1;g.fillStyle='#fff3cf';for(const y of [.86,.90,.94])g.fillRect(0,h*y,w,h*.014)});
  const scm=toon({map:sct,shadeMultiplyTexture:sct,shadeColorFactor:0xb0603c,side:THREE.DoubleSide,parametricRimColorFactor:0xffc870,parametricRimFresnelPowerFactor:4,parametricRimLiftFactor:0});a.scarfMat=scm;
  for(const [s,L,W] of [[1,1.42,.135],[-1,1.12,.125]]){const cols=5,rows=26;const rest=(c,r)=>V(s*.055+(c/(cols-1)-.5)*W*(.55+.45*Math.min(1,r/5)),1.43-r/(rows-1)*L*.12,-.12-r/(rows-1)*L*.99);
   a.add(new Cloth({cols,rows,mat:scm,rest,anchor:(c,r)=>a.carry('upperChest',rest(c,r)),pinRows:1,grav:4.2,wind:1.5,damp:.972,iters:8,radius:.055,bend:.12}))}
  a.sword=katana();
  // scabbard on the left hip
  const sg=new THREE.Group(),sc=new THREE.Mesh(new THREE.CylinderGeometry(.017,.013,.78,10),toon({color:0x141a36,shadeColorFactor:0x090c1c,parametricRimColorFactor:0x6f9be8,parametricRimFresnelPowerFactor:3}));sc.scale.z=1.5;sc.position.y=.36;sg.add(sc);for(const y of [0,.1,.72]){const b=new THREE.Mesh(new THREE.CylinderGeometry(.0195,.0195,.02,12),toon({color:0xe0b458,shadeColorFactor:0x6a4422}));b.scale.z=1.5;b.position.y=y;sg.add(b)}
  sg.traverse(o=>{o.castShadow=true;o.frustumCulled=false});a.saya=sg;a.sayaMouth=V(.165,1.03,.12);a.sayaDir=V(.16,-.42,-.95).normalize();
  a.extra=()=>{const [t,b]=a.tie;t.position.copy(a.C.head).add(b.clone().add(V(0,.0,-.012)).sub(a.R.head).applyQuaternion(a.Qc.head));t.quaternion.copy(a.Qc.head).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.45,0,0)));
    const m=a.carry('hips',a.sayaMouth),d=a.carryDir('hips',a.sayaDir);sg.position.copy(m);sg.quaternion.setFromUnitVectors(V(0,1,0),d);sg.scale.setScalar(a.scale);
    const out=a.P&&a.P.draw||0,sl=a.sword.blade.uniforms.len;if(!(a.P&&a.P.sheath)&&a.hid){sl.value=1;a.hid=false}if(a.P&&a.P.sheath){sl.value=out/.74+.02;a.hid=true;a.sword.position.copy(m).addScaledVector(d,-.035-out);const y=d,z=a.carryDir('hips',V(0,.92,-.38));z.addScaledVector(y,-z.dot(y)).normalize();a.sword.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V().crossVectors(y,z),y,z))}};
  const caps0=a.caps.bind(a);a.caps=()=>{const c=caps0();for(const i of [1,2]){c[i].ra=.135;c[i].rb=.165}for(const i of [3,4]){c[i].ra=.165;c[i].rb=.05}return c};
  return a}

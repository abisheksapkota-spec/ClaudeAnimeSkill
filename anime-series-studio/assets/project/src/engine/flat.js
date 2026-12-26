// the clean, bright "flat" look: colours, painted textures and helpers. Switched on with ?style=flat
import * as THREE from 'three';
import { rng, noise1, lerp } from './util.js';
import { CONFIG } from '../episode/config.js';
const Q=new URLSearchParams(location.search);
export const FLAT=(Q.get('style')||CONFIG.style||'flat')=='flat';
// the season changes the ground, trees, roofs, falling things and dust (flat look only; the night look is always snow)
export const SEASON=FLAT?(Q.get('season')||CONFIG.season||'snow'):'snow';
export const SE={
  snow:{ground:0xf3f8ff,patch:'vec3(.80,.895,.985)',hill:'#b4dcc4',tree:['#8cc3a6','#74ae93','#63a58a','#4c8d75'],cap:'#ffffff',mtn:['#8fc3de','#ffffff','#d3e8f4'],puff:['#ffffff','#b4d2ee'],fall:null},
  spring:{ground:0xb5db82,patch:'vec3(.40,.66,.24)',path:'vec3(.86,.72,.50)',hill:'#cbe8b0',tree:['#f9c3d3','#eda9bf','#f3a4be','#de86a5'],cap:'#ffe6ee',mtn:['#93b9d8','#ffffff','#d6e6f2'],puff:['#f6ead2','#d8c096'],fall:'#ffb3cb'},
  summer:{ground:0x9fd470,patch:'vec3(.30,.60,.20)',path:'vec3(.84,.70,.47)',hill:'#b9e09a',tree:['#7cc47a','#62ad66','#4fa05e','#3a874c'],cap:'#a5dc88',mtn:['#7fb4cf','#9ccbdc','#86bcd2'],puff:['#f6ead2','#d8c096'],fall:null},
  autumn:{ground:0xe0cd86,patch:'vec3(.72,.50,.18)',path:'vec3(.80,.62,.40)',hill:'#e6d79a',tree:['#f2b062','#df8f46','#e47a40','#c75d30'],cap:'#ffd27c',mtn:['#9fb3cc','#ffffff','#dbe4ee'],puff:['#f4e6cc','#d2b388'],fall:'#f08a3c'}}[SEASON];
export const hx=h=>{const c=new THREE.Color(h);return [c.r,c.g,c.b]};
const M=o=>({key:[1,1,1],ki:Math.PI,sky:[1,1,1],gnd:[1,1,1],hi:0,fd:.0035,lan:0,ecl:0,glow:0,snow:[1,1,1],shC:[0,0,0],tint:[1,1,1],lit:[1,1,1],shd:hx('#a9c3e6'),cld:[1,1,1],cldS:hx('#bfd6ea'),...o});
const day=M({top:hx('#2487c4'),mid:hx('#4fb0de'),hor:hx('#c4ebf4'),fog:hx('#b9e2ef'),moon:hx('#f6fcff'),puff:[1,1,1]});
export const FMOOD={night:day,dim:day,
  blood:M({top:hx('#3a1746'),mid:hx('#8d2f55'),hor:hx('#f58a5c'),fog:hx('#c4607a'),moon:hx('#ffe9dc'),ecl:1,lit:hx('#ffd9d2'),key:hx('#ffd9d2'),shd:hx('#a0708f'),snow:hx('#ffe9e2'),puff:hx('#ffdcd6'),cld:hx('#e8808a'),cldS:hx('#a84a72'),tint:hx('#d08098')}),
  still:M({top:hx('#1f2058'),mid:hx('#40439a'),hor:hx('#9a94e0'),fog:hx('#7d7cc8'),moon:hx('#f2f4ff'),ecl:1,lit:hx('#d5dcff'),key:hx('#d5dcff'),shd:hx('#7f86cc'),snow:hx('#eef1ff'),puff:hx('#d9dfff'),cld:hx('#8f8fe0'),cldS:hx('#5d5cb4'),tint:hx('#8f93dc')}),
  dusk:M({top:hx('#5560b4'),mid:hx('#e58c9e'),hor:hx('#ffd9a0'),fog:hx('#f2b9a0'),moon:hx('#fff4dc'),lit:hx('#ffe6cc'),key:hx('#ffe6cc'),shd:hx('#a98bb8'),cld:hx('#ffd0b8'),cldS:hx('#d98fa6'),tint:hx('#f0b8a8'),puff:hx('#ffe9d8')}),
  evening:M({top:hx('#142257'),mid:hx('#2c54a6'),hor:hx('#86b0ea'),fog:hx('#5b86cc'),moon:hx('#fffbe8'),lan:1,lit:hx('#c4d4ff'),key:hx('#c4d4ff'),shd:hx('#6377c0'),cld:hx('#6f93dc'),cldS:hx('#4568b4'),tint:hx('#7c9ae0'),snow:hx('#eef3ff'),puff:hx('#d6e2ff')}),
  bright:M({top:hx('#1c84cc'),mid:hx('#58bce8'),hor:hx('#fdf0cf'),fog:hx('#d8ecef'),moon:hx('#ffffff'),puff:[1,1,1]})};
// hard colour bands down a cloth: [[from,colour],...]
export const bands=(list,lines=null)=>(g,w,h)=>{list.forEach(([y,c],i)=>{g.fillStyle=c;g.fillRect(0,Math.round(y*h),w,h)});if(lines){g.fillStyle=lines.c;for(let i=0;i<lines.n;i++)g.fillRect((i+.5)*w/lines.n,0,lines.w||1.6,h)}};
export const FT={
  planks:(base,line)=>(c,w,h)=>{c.fillStyle=base;c.fillRect(0,0,w,h);c.fillStyle=line;for(let i=0;i<8;i++)c.fillRect(i*w/8,0,5,h);const q=rng(3);for(let i=0;i<14;i++){const x=q()*w,y=q()*h;c.fillRect(x,y,3,30+q()*90)}},
  plaster:(c,w,h)=>{c.fillStyle='#fbf1dc';c.fillRect(0,0,w,h)},
  tile:(c,w,h)=>{c.fillStyle='#5b7694';c.fillRect(0,0,w,h);c.fillStyle='#46607d';for(let x=0;x<8;x++)c.fillRect(x*w/8,0,10,h);for(let y=0;y<4;y++)c.fillRect(0,y*h/4,w,8)},
  shoji:(c,w,h)=>{c.fillStyle='#fff7e2';c.fillRect(0,0,w,h);c.fillStyle='#7a5038';c.fillRect(0,0,14,h);c.fillRect(w-14,0,14,h);c.fillRect(0,0,w,16);c.fillRect(0,h-92,w,92);c.fillStyle='#93654a';c.fillRect(22,h-78,w-44,58);c.fillStyle='#a87a5a';for(let i=1;i<4;i++)c.fillRect(i*w/4-3,16,6,h-108);for(let i=1;i<6;i++)c.fillRect(14,i*(h-92)/6-3,w-28,6)},
  stone:(c,w,h)=>{c.fillStyle='#a7b2c0';c.fillRect(0,0,w,h)},
  lantern:(c,w,h)=>{c.fillStyle='#fff3d2';c.fillRect(0,0,w,h);c.fillStyle='#f0563f';c.fillRect(0,0,w,h*.20);c.fillRect(0,h*.80,w,h*.2);c.fillStyle='rgba(190,130,70,.45)';for(let y=h*.2;y<h*.8;y+=22)c.fillRect(0,y,w,3);c.fillStyle='#c33324';c.font='bold 92px "Yuji Boku",serif';c.textAlign='center';for(const x of [.25,.75])c.fillText(CONFIG.lantern||'月',x*w,h*.63)},
  mtn:(c,w,h)=>{const R=x=>{const u=x/w*Math.PI*2;return h*(.52-.20*Math.sin(u*3+.4)-.12*Math.sin(u*7+1)-.05*Math.sin(u*17+2)-.018*Math.sin(u*41))};const poly=(f,g2,col)=>{c.fillStyle=col;c.beginPath();for(let x=0;x<=w;x+=4)c.lineTo(x,f(x));for(let x=w;x>=0;x-=4)c.lineTo(x,g2(x));c.fill()};
    poly(R,()=>h,SE.mtn[0]);const dep=x=>Math.max(0,h*.62-R(x));const zig=x=>{const p=(x/46)%1,t=p<.5?p*2:2-p*2;const p2=(x/109+.3)%1,t2=p2<.5?p2*2:2-p2*2;return .35+.45*t+.35*t2};poly(R,x=>R(x)+dep(x)*.60*zig(x),SE.mtn[1]);
    const sl=x=>R(x+6)-R(x-6);poly(x=>R(x)+(sl(x)>0?1:0)*2,x=>R(x)+(sl(x)>0?dep(x)*.60*zig(x)*Math.min(1,sl(x)/3):0),SE.mtn[2])},
  forest:(c,w,h)=>{const q=rng(5);const tree=(x,H,col,shade)=>{for(let i=5;i>=0;i--){const u=i/5,y=h-H+u*H*.86,W=H*(.07+.20*u);c.fillStyle=col;c.beginPath();c.moveTo(x,y-H*.12);c.quadraticCurveTo(x+W*.35,y+H*.02,x+W,y+H*.12);c.quadraticCurveTo(x,y+H*.17,x-W,y+H*.12);c.quadraticCurveTo(x-W*.35,y+H*.02,x,y-H*.12);c.fill();c.fillStyle=shade;c.beginPath();c.moveTo(x,y-H*.12);c.quadraticCurveTo(x+W*.35,y+H*.02,x+W,y+H*.12);c.quadraticCurveTo(x+W*.4,y+H*.155,x+W*.12,y+H*.15);c.quadraticCurveTo(x+W*.25,y+H*.02,x,y-H*.12);c.fill();c.fillStyle=SE.cap;c.beginPath();c.moveTo(x,y-H*.12);c.quadraticCurveTo(x+W*.22,y-H*.02,x+W*.50,y+H*.035);c.quadraticCurveTo(x+W*.36,y+H*.055,x+W*.26,y+H*.030);c.quadraticCurveTo(x+W*.12,y+H*.075,x-W*.02,y+H*.035);c.quadraticCurveTo(x-W*.16,y+H*.085,x-W*.32,y+H*.040);c.quadraticCurveTo(x-W*.45,y+H*.070,x-W*.58,y+H*.050);c.quadraticCurveTo(x-W*.24,y-H*.02,x,y-H*.12);c.fill()}};
    c.fillStyle=SE.hill;c.beginPath();c.moveTo(0,h);for(let x=0;x<=w;x+=16)c.lineTo(x,h*.62+26*Math.sin(x/w*Math.PI*6)+14*Math.sin(x/w*Math.PI*14));c.lineTo(w,h);c.fill();
    for(const [n,H,col,sh] of [[34,.52,SE.tree[0],SE.tree[1]],[24,.72,SE.tree[2],SE.tree[3]]])for(let i=0;i<n;i++){const x=(i+.6*q())/n*w,hh=h*H*(.72+.34*q());for(const o of [-w,0,w])if(Math.abs(x+o-w/2)<w/2+130)tree(x+o,hh,col,sh)}},
  // puffy fair-weather clouds with one shadow tone; red channel = lit(1)/shadow(0)
  clouds:(c,w,h)=>{const q=rng(21),SY=2.45;const puff=(cx,cy,S)=>{const L=[];const n=8+Math.floor(q()*4);for(let i=0;i<n;i++){const u=i/(n-1)*2-1;const r=S*(.15+.21*Math.pow(1-Math.abs(u),.7)*(.7+.6*q()));L.push([u*S*1.15,-r*.5-(1-u*u)*S*(.04+.14*q()),r])}for(let i=0;i<5;i++){const u=q()*1.1-.55;L.push([u*S*.75,-S*(.30+.22*q())*(1-Math.abs(u)*.6),S*(.17+.12*q())])}
      for(const o of [-w,0,w]){c.save();c.translate(cx+o,cy);c.scale(1,SY);const N=document.createElement('canvas');N.width=Math.ceil(S*3.4);N.height=Math.ceil(S*1.6*SY);const g=N.getContext('2d');g.translate(N.width/2,N.height-S*.12*SY);g.scale(1,SY);g.beginPath();g.rect(-N.width,-N.height,2*N.width,N.height+S*.045);g.clip();g.fillStyle='#000';for(const [x,y,r] of L){g.beginPath();g.arc(x,y,r,0,7);g.fill()}g.beginPath();g.ellipse(0,0,S*1.30,S*.055,0,0,7);g.fill();
        g.globalCompositeOperation='source-atop';g.fillStyle='#f00';for(const [x,y,r] of L){g.beginPath();g.arc(x-r*.14,y-r*.24,r*.93,0,7);g.fill()}c.restore();c.drawImage(N,cx+o-N.width/2,cy-(N.height-S*.12*SY))}};
    for(const [a,y,z] of [[.045,.70,105],[.105,.90,62],[.165,.55,130],[.24,.86,78],[.30,.68,110],[.375,.50,112],[.435,.90,58],[.415,.74,78],[.585,.78,92],[.565,.93,52],[.64,.55,128],[.70,.88,72],[.76,.66,118],[.83,.86,74],[.89,.50,112],[.955,.90,62]])puff(a*w,y*h,z)}};

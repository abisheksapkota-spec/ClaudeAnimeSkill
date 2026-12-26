import * as THREE from 'three';import { build, TOTAL } from './film.js';import { SHOTS, THUMBS, EVENTS, VO, SUBS, CUTS, MUSIC } from '../episode/shots.js';import { CONFIG } from '../episode/config.js';
const q=new URLSearchParams(location.search);const W=+q.get('w')||1920,H=+q.get('h')||1080;
window.meta={total:TOTAL,cuts:CUTS,thumbs:THUMBS.map(s=>[s.id,s.t0,s.dur]),music:MUSIC,config:CONFIG,events:EVENTS,vo:VO.map(v=>({id:v.id,who:v.who,t:v.t,d:v.d,jp:v.jp,en:v.en,fx:v.fx})),subs:SUBS};
if(q.get('meta'))window.done=1;else build(W,H,{samples:+(q.get('s')||4)}).then(F=>{window.F=F;const gl=F.st.r.getContext();let buf=new Uint8Array(W*H*4);
  // compact mode: pack the frame into planar 4:2:0 (BT.709) on the GPU, so far fewer bytes travel to the encoder
  let grab=()=>gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,buf);
  if(q.get('yuv')){const st=F.st,o={type:THREE.UnsignedByteType,format:THREE.RGBAFormat,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,depthBuffer:false};st.outRT=new THREE.WebGLRenderTarget(W,H,o);const PW=W/4,PH=H*3/2,pk=new THREE.WebGLRenderTarget(PW,PH,o);buf=new Uint8Array(PW*PH*4);
    const m=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{s:{value:st.outRT.texture}},vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`uniform sampler2D s;const int W=${W},H=${H};const vec3 L=vec3(.2126,.7152,.0722);vec3 t(int x,int y){return texelFetch(s,ivec2(clamp(x,0,W-1),H-1-y),0).rgb;}
      float uv(int bx,int r,bool v){int h=bx>=W/2?1:0,cx=(bx-h*W/2)*2,cy=(r*2+h)*2;vec3 c=(t(cx-1,cy)+t(cx+1,cy)+t(cx-1,cy+1)+t(cx+1,cy+1))*.125+(t(cx,cy)+t(cx,cy+1))*.25;float y=dot(c,L);return (128.+224.*(v?(c.r-y)/1.5748:(c.b-y)/1.8556))/255.;}
      float lu(int x,int y){return (16.+219.*dot(t(x,y),L))/255.;}
      void main(){ivec2 f=ivec2(gl_FragCoord.xy);int x=f.x*4;if(f.y<H)gl_FragColor=vec4(lu(x,f.y),lu(x+1,f.y),lu(x+2,f.y),lu(x+3,f.y));else{int r=f.y-H;bool v=r>=H/4;if(v)r-=H/4;gl_FragColor=vec4(uv(x,r,v),uv(x+1,r,v),uv(x+2,r,v),uv(x+3,r,v));}}`});
    const sc=new THREE.Scene(),cam=new THREE.Camera(),me=new THREE.Mesh(new THREE.PlaneGeometry(2,2),m);me.frustumCulled=false;sc.add(me);grab=()=>{st.r.setRenderTarget(pk);st.r.render(sc,cam);st.r.readRenderTargetPixels(pk,0,0,PW,PH,buf);st.r.setRenderTarget(null)}}
  // render frames [a,b) at fps, stream raw RGBA to the server
  window.go=async(times,dt,url)=>{let i=0;for(const t of times){F.frame(t,dt);grab();const r=await fetch(url+'&i='+i,{method:'POST',body:buf});await r.text();i++;if(window.gc&&i%(q.get('yuv')?10:5)==0)window.gc()}return i};
  window.done=1}).catch(e=>{window.err=String(e.stack);window.done=1});

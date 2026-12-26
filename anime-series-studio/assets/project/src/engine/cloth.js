import * as THREE from 'three';
import { V, clamp, lerp, noise1 } from './util.js';
// Verlet cloth: a grid of cols x rows. Row 0 (and any pinned rows) follow anchors given in bone space.
export class Cloth{
  constructor({cols,rows,closed=false,anchor,rest,mat,uvFlipV=false,damp=.965,stiff=1,grav=5.5,wind=1,shear=true,iters=5,pinRows=1,radius=.02,bend=.25}){
    Object.assign(this,{cols,rows,closed,anchor,rest,damp,stiff,grav,wind,shear,iters,pinRows,radius,bend});
    const n=cols*rows;this.n=n;this.p=new Float32Array(n*3);this.q=new Float32Array(n*3);
    const g=new THREE.BufferGeometry();this.pos=new THREE.BufferAttribute(new Float32Array((closed?(cols+1):cols)*rows*3),3);g.setAttribute('position',this.pos);
    const C=closed?cols+1:cols;this.C=C;const uv=[];for(let r=0;r<rows;r++)for(let c=0;c<C;c++)uv.push(c/(C-1),1-r/(rows-1));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    const ix=[];for(let r=0;r<rows-1;r++)for(let c=0;c<C-1;c++){const a=r*C+c;ix.push(a,a+C,a+1,a+1,a+C,a+C+1)}g.setIndex(ix);
    g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(C*rows*3),3));
    this.mesh=new THREE.Mesh(g,mat);this.mesh.frustumCulled=false;this.mesh.castShadow=true;this.mesh.receiveShadow=true;
    this.con=[];this.ready=false;
  }
  id(c,r){return r*this.cols+((c%this.cols)+this.cols)%this.cols}
  build(){ // rest lengths from rest positions (rest(c,r) in anchor-independent metres)
    const P=[];for(let r=0;r<this.rows;r++)for(let c=0;c<this.cols;c++)P.push(this.rest(c,r));
    const add=(a,b,k)=>{const A=P[a],B=P[b];this.con.push([a,b,A.distanceTo(B),k])};
    const cm=this.closed?this.cols:this.cols-1;
    for(let r=0;r<this.rows;r++)for(let c=0;c<this.cols;c++){const a=this.id(c,r);
      if(r+1<this.rows)add(a,this.id(c,r+1),1);
      if(c<cm)add(a,this.id(c+1,r),1);
      if(this.shear&&r+1<this.rows&&c<cm){add(a,this.id(c+1,r+1),.5);add(this.id(c+1,r),this.id(c,r+1),.5)}
      if(r+2<this.rows)add(a,this.id(c,r+2),this.bend);
      if(this.closed||c+2<this.cols)add(a,this.id(c+2,r),this.bend)}
    this.P=P}
  pin(reset){for(let r=0;r<(reset?this.rows:this.pinRows);r++)for(let c=0;c<this.cols;c++){const w=this.anchor(c,r),i=this.id(c,r)*3;this.p[i]=w.x;this.p[i+1]=w.y;this.p[i+2]=w.z;if(reset){this.q[i]=w.x;this.q[i+1]=w.y;this.q[i+2]=w.z}}}
  reset(){if(!this.ready){this.build();this.ready=true}this.pin(true)}
  shift(dx,dy,dz){for(let i=0;i<this.n*3;i+=3){this.p[i]+=dx;this.q[i]+=dx;this.p[i+1]+=dy;this.q[i+1]+=dy;this.p[i+2]+=dz;this.q[i+2]+=dz}}
  step(dt,time,windV,caps,ground=.02){
    const p=this.p,q=this.q,n=this.n,d=Math.pow(this.damp,dt*60),pr=this.pinRows*this.cols,h2=dt*dt;
    for(let i=pr;i<n;i++){const j=i*3;const r=(i/this.cols|0)/this.rows;
      const tu=noise1(p[j]*1.7+time*2.3,1)+.6*noise1(p[j+1]*3.1-time*3.7,2),tv=noise1(p[j+2]*2.1+time*3.1,3);
      const ax=windV.x*(1+.7*tu)*this.wind,ay=-this.grav+windV.y*this.wind+1.8*tv*this.wind*Math.min(3,windV.length()*.25),az=windV.z*(1+.7*tv)*this.wind+.9*tu*this.wind;
      for(let k=0;k<3;k++){const v=(p[j+k]-q[j+k])*d;q[j+k]=p[j+k];p[j+k]+=clamp(v,-.35,.35)+(k==0?ax:k==1?ay:az)*h2}}
    this.pin(false);
    for(let it=0;it<this.iters;it++){
      for(const [a,b,L,k] of this.con){const A=a*3,B=b*3;let dx=p[B]-p[A],dy=p[B+1]-p[A+1],dz=p[B+2]-p[A+2];const l=Math.sqrt(dx*dx+dy*dy+dz*dz)||1e-6;const wa=a<pr?0:1,wb=b<pr?0:1,w=wa+wb;if(!w)continue;const s=(l-L)/l*k*this.stiff/w;dx*=s;dy*=s;dz*=s;if(wa){p[A]+=dx;p[A+1]+=dy;p[A+2]+=dz}if(wb){p[B]-=dx;p[B+1]-=dy;p[B+2]-=dz}}
      for(let i=pr;i<n;i++){const j=i*3;
        for(const c of caps){const ax=c.a.x,ay=c.a.y,az=c.a.z,bx=c.b.x-ax,by=c.b.y-ay,bz=c.b.z-az;const px=p[j]-ax,py=p[j+1]-ay,pz=p[j+2]-az;const L=bx*bx+by*by+bz*bz||1e-6;const u=clamp((px*bx+py*by+pz*bz)/L);const ex=px-bx*u,ey=py-by*u,ez=pz-bz*u;const R=lerp(c.ra,c.rb,u)+this.radius,m=ex*ex+ey*ey+ez*ez;if(m<R*R){const l=Math.sqrt(m)||1e-6,s=(R-l)/l;p[j]+=ex*s;p[j+1]+=ey*s;p[j+2]+=ez*s}}
        if(p[j+1]<ground)p[j+1]=ground}
    }
  }
  sync(){const C=this.C,a=this.pos.array;for(let r=0;r<this.rows;r++)for(let c=0;c<C;c++){const i=this.id(c,r)*3,o=(r*C+c)*3;a[o]=this.p[i];a[o+1]=this.p[i+1];a[o+2]=this.p[i+2]}
    this.pos.needsUpdate=true;const g=this.mesh.geometry;g.computeVertexNormals();
    if(this.closed){const N=g.attributes.normal;for(let r=0;r<this.rows;r++){const i=r*C,j=i+C-1;const x=N.getX(i)+N.getX(j),y=N.getY(i)+N.getY(j),z=N.getZ(i)+N.getZ(j),l=Math.hypot(x,y,z)||1;N.setXYZ(i,x/l,y/l,z/l);N.setXYZ(j,x/l,y/l,z/l)}}}
}
// A bunch of tapered hair / rope strands (each a verlet chain) drawn as one mesh of 4-sided spikes.
export class Strands{
  constructor({list,segs=9,mat,damp=.93,grav=5,wind=1,stiff=.18}){ // list: {anchor():{p,d}, len, w, curl}
    Object.assign(this,{list,segs,damp,grav,wind,stiff});const S=segs+1,K=6;this.S=S;this.K=K;const N=list.length;
    this.p=new Float32Array(N*S*3);this.q=new Float32Array(N*S*3);
    const g=new THREE.BufferGeometry();this.pos=new THREE.BufferAttribute(new Float32Array(N*S*K*3),3);this.nor=new THREE.BufferAttribute(new Float32Array(N*S*K*3),3);
    g.setAttribute('position',this.pos);g.setAttribute('normal',this.nor);const uv=[],ix=[];
    for(let s=0;s<N;s++)for(let i=0;i<S;i++)for(let k=0;k<K;k++)uv.push((k<K/2?k/(K/2):2-k/(K/2)),1-i/(S-1));
    for(let s=0;s<N;s++)for(let i=0;i<S-1;i++)for(let k=0;k<K;k++){const a=(s*S+i)*K+k,b=(s*S+i)*K+(k+1)%K;ix.push(a,a+K,b,b,a+K,b+K)}
    g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);this.mesh=new THREE.Mesh(g,mat);this.mesh.frustumCulled=false;this.mesh.castShadow=true}
  reset(){const S=this.S;this.list.forEach((s,n)=>{const {p,d}=s.anchor();for(let i=0;i<S;i++){const j=(n*S+i)*3,L=s.len*i/(S-1);for(const a of [this.p,this.q]){a[j]=p.x+d.x*L;a[j+1]=p.y+d.y*L;a[j+2]=p.z+d.z*L}}})}
  shift(dx,dy,dz){for(let i=0;i<this.p.length;i+=3){this.p[i]+=dx;this.q[i]+=dx;this.p[i+1]+=dy;this.q[i+1]+=dy;this.p[i+2]+=dz;this.q[i+2]+=dz}}
  step(dt,time,w,caps){const S=this.S,p=this.p,q=this.q,d=Math.pow(this.damp,dt*60),h2=dt*dt;
    this.list.forEach((s,n)=>{const an=s.anchor(),L=s.len/(S-1),o=n*S*3;const dir=an.d;
      for(let i=1;i<S;i++){const j=o+i*3,tu=noise1(time*2.7+n*.7-i*.25,4),tv=noise1(time*3.3+n*1.3-i*.3,5);
        // shape memory: pulled toward the rest direction, softer at the tip
        const k=this.stiff*Math.pow(1-i/S,1.3)*Math.min(1,dt*60);
        const bend=s.curl||V();let bx=dir.x+bend.x*i/S,by=dir.y+bend.y*i/S,bz=dir.z+bend.z*i/S;const bl=L/(Math.hypot(bx,by,bz)||1);const rx=p[o+(i-1)*3]+bx*bl,ry=p[o+(i-1)*3+1]+by*bl,rz=p[o+(i-1)*3+2]+bz*bl;
        const vx=clamp((p[j]-q[j])*d,-.3,.3),vy=clamp((p[j+1]-q[j+1])*d,-.3,.3),vz=clamp((p[j+2]-q[j+2])*d,-.3,.3);q[j]=p[j];q[j+1]=p[j+1];q[j+2]=p[j+2];
        p[j]+=vx+w.x*(1+.6*tu)*this.wind*h2;p[j+1]+=vy+(-this.grav+w.y+tv*1.6)*h2;p[j+2]+=vz+(w.z*(1+.6*tv)*this.wind+tu*1.2)*h2;
        p[j]+=(rx-p[j])*k;p[j+1]+=(ry-p[j+1])*k;p[j+2]+=(rz-p[j+2])*k}
      p[o]=an.p.x;p[o+1]=an.p.y;p[o+2]=an.p.z;
      for(let it=0;it<4;it++)for(let i=1;i<S;i++){const a=o+(i-1)*3,b=o+i*3;
        for(const c of caps){const bx=c.b.x-c.a.x,by=c.b.y-c.a.y,bz=c.b.z-c.a.z,px=p[b]-c.a.x,py=p[b+1]-c.a.y,pz=p[b+2]-c.a.z;const u=clamp((px*bx+py*by+pz*bz)/(bx*bx+by*by+bz*bz||1e-6));const ex=px-bx*u,ey=py-by*u,ez=pz-bz*u,R=lerp(c.ra,c.rb,u)+.012,m=Math.hypot(ex,ey,ez)||1e-6;if(m<R){const f=(R-m)/m;p[b]+=ex*f;p[b+1]+=ey*f;p[b+2]+=ez*f}}
        const dx=p[b]-p[a],dy=p[b+1]-p[a+1],dz=p[b+2]-p[a+2],l=Math.hypot(dx,dy,dz)||1e-6,f=(l-L)/l;if(i==1){p[b]-=dx*f;p[b+1]-=dy*f;p[b+2]-=dz*f}else{p[a]+=dx*f*.5;p[a+1]+=dy*f*.5;p[a+2]+=dz*f*.5;p[b]-=dx*f*.5;p[b+1]-=dy*f*.5;p[b+2]-=dz*f*.5}}
    })}
  sync(){const S=this.S,K=this.K,P=this.pos.array,N=this.nor.array,p=this.p;const t=V(),u=V(),w=V();
    this.list.forEach((s,n)=>{const o=n*S*3,flat=s.flat||.42;const ref=s.anchor().n||V(0,0,1);
      for(let i=0;i<S;i++){const a=o+Math.max(0,i-1)*3,b=o+Math.min(S-1,i+1)*3;t.set(p[b]-p[a],p[b+1]-p[a+1],p[b+2]-p[a+2]).normalize();u.crossVectors(t,ref);if(u.lengthSq()<1e-4)u.set(1,0,0);u.normalize();w.crossVectors(u,t).normalize();
        const x=i/(S-1),W=s.w*Math.min(1,.55+x*2.2)*Math.pow(1-x,.62)+.0006;
        for(let k=0;k<K;k++){const an=k/K*Math.PI*2,c=Math.cos(an),d=Math.sin(an),j=((n*S+i)*K+k)*3;
          P[j]=p[o+i*3]+(u.x*c+w.x*d*flat)*W;P[j+1]=p[o+i*3+1]+(u.y*c+w.y*d*flat)*W;P[j+2]=p[o+i*3+2]+(u.z*c+w.z*d*flat)*W;
          const nx=u.x*c*flat+w.x*d,ny=u.y*c*flat+w.y*d,nz=u.z*c*flat+w.z*d,l=Math.hypot(nx,ny,nz)||1;N[j]=nx/l;N[j+1]=ny/l;N[j+2]=nz/l}}});
    this.pos.needsUpdate=true;this.nor.needsUpdate=true}
}

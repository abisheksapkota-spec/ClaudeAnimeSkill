"""Flashing light check, so that the film is safer for people with light-sensitive epilepsy. python flash.py film.mp4"""
import numpy as np,subprocess,sys
f=sys.argv[1];W,H=(int(x) for x in (sys.argv[2] if len(sys.argv)>2 else "12x7").split("x"))
r=subprocess.run(['ffprobe','-v','0','-select_streams','v','-show_entries','stream=r_frame_rate','-of','csv=p=0',f],capture_output=True,text=True).stdout.split('/');fps=round(float(r[0])/float(r[1]))
b=subprocess.run(['ffmpeg','-loglevel','error','-i',f,'-vf',f'scale={W}:{H}:flags=area','-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True).stdout
a=np.frombuffer(b,np.uint8).reshape(-1,H,W,3)/255.;l=np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4);Y=l@[.2126,.7152,.0722]
N=len(Y);tr=np.zeros((N,H,W),bool);ext=Y[0].copy();d=np.zeros((H,W))
for i in range(1,N):
    y=Y[i];up=(y-ext>=.10)&(ext<.8);dn=(ext-y>=.10)&(y<.8)
    ch=(up&(d<=0))|(dn&(d>=0));tr[i]=ch;ext=np.where(ch|((d>0)&(y>ext))|((d<0)&(y<ext)),y,ext);d=np.where(up&ch,1,np.where(dn&ch,-1,d))
c=np.cumsum(tr,0);worst=0;out=[]
for i in range(N):
    j=max(0,i-fps);k=((c[i]-c[j])//2)
    ar=(k>3).mean();out.append((ar,i/fps,k.max()))
bad=[t for ar,t,_ in out if ar>=.25];w,wt,_=max(out)
print(('LOOK ' if bad else 'ok   ')+f'flashing light: at worst {w:.0%} of the picture flashes more than 3 times a second (at {wt:.1f} s; the limit is 25%)')
if bad:print(f'     too strong from {bad[0]:.2f} s to {bad[-1]:.2f} s: weaker flash in post(), less shake, or slower running past houses there')

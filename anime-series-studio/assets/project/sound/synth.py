# Every sound in the film is made here, in code.
import numpy as np
from scipy.signal import butter, sosfilt, lfilter, fftconvolve
SR=48000
R=np.random.default_rng(7)
def n(d): return max(1,int(round(d*SR)))
def tt(d): return np.arange(n(d))/SR
def noise(d,seed=None): return (R if seed is None else np.random.default_rng(seed)).standard_normal(n(d))
def filt(x,lo=None,hi=None,o=2):
    if lo and hi: s=butter(o,[lo,min(hi,SR*.49)],'band',fs=SR,output='sos')
    elif lo: s=butter(o,lo,'high',fs=SR,output='sos')
    else: s=butter(o,min(hi,SR*.49),'low',fs=SR,output='sos')
    return sosfilt(s,x,axis=0)
def env(d,a,dec,p=1.0):
    t=tt(d);e=np.minimum(1,t/max(a,1e-4))*np.exp(-np.maximum(0,t-a)/dec);return e*np.minimum(1,(d-t)/.012).clip(0)
def adsr(d,a,r,s=1.0):
    t=tt(d);return np.minimum(1,t/a)*np.minimum(1,(d-t)/r).clip(0)*s
def midi(m): return 440*2**((m-69)/12)
N={'C':0,'Db':1,'D':2,'Eb':3,'E':4,'F':5,'Gb':6,'F#':6,'G':7,'Ab':8,'A':9,'Bb':10,'B':11}
def nt(s): return 12*(int(s[-1])+1)+N[s[:-1]]
def sweepbp(x,f,q=1.2):
    # time varying band-pass (state variable filter by blocks)
    out=np.zeros_like(x);B=240;l=b=0.0
    f=np.interp(np.arange(0,len(x),B),np.linspace(0,len(x),len(f)),f)
    pos=0
    zi=None
    for i,fc in enumerate(f):
        seg=x[pos:pos+B]
        if not len(seg):break
        w=2*np.pi*min(fc,SR*.45)/SR;al=np.sin(w)/(2*q);a0=1+al
        bb=np.array([al,0,-al])/a0;aa=np.array([1,-2*np.cos(w)/a0,(1-al)/a0])
        if zi is None:zi=np.zeros(2)
        y,zi=lfilter(bb,aa,seg,zi=zi);out[pos:pos+B]=y;pos+=B
    return out
def sat(x,k=1.5): return np.tanh(x*k)/np.tanh(k)
# ---------------------------------------------------------------- drums
def taiko(f=58,d=1.5,hit=1.0,seed=0,dec=.42):
    t=tt(d);ph=2*np.pi*np.cumsum(f*(1+1.0*np.exp(-t/.022)+.10*np.exp(-t/.18)))/SR
    x=np.sin(ph)*np.exp(-t/dec)+.45*np.sin(ph*1.593+.4)*np.exp(-t/(dec*.45))+.25*np.sin(ph*2.14)*np.exp(-t/(dec*.28))+.12*np.sin(ph*2.92)*np.exp(-t/(dec*.2))
    s=noise(d,seed+11);k=filt(s,180,1500)*np.exp(-t/.022)*.9+filt(s,1800,6500)*np.exp(-t/.006)*.55
    return sat((x+k*hit)*env(d,.0012,99),1.35)
def shime(d=.22,f=430,seed=0):
    t=tt(d);x=np.sin(2*np.pi*np.cumsum(f*(1+.25*np.exp(-t/.01)))/SR)*np.exp(-t/.035)+.6*np.sin(2*np.pi*f*1.72*t)*np.exp(-t/.02)
    return (x+filt(noise(d,seed+3),900,7000)*np.exp(-t/.016)*.9)*env(d,.0006,9)
def ka(d=.12,f=1250,seed=0):
    t=tt(d);return (np.sin(2*np.pi*f*t)*np.exp(-t/.012)+.7*np.sin(2*np.pi*f*2.31*t)*np.exp(-t/.007)+filt(noise(d,seed+5),1500,9000)*np.exp(-t/.004)*.7)*env(d,.0004,9)
def boom(d=3.0,f0=110,f1=29,dec=1.0,drive=1.6):
    t=tt(d);f=f1+(f0-f1)*np.exp(-t/.075);return sat(np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t/dec),drive)*env(d,.002,99)
# ---------------------------------------------------------------- plucked strings
def pluck(m,d=2.2,bright=.5,damp=.9985,pos=.13,seed=0,bend=0,body=True):
    s=.5*(1-bright)*.55+.06;f=midi(m);P=SR/f-s;Pi=int(P);fr=P-Pi;L=n(d);q=np.random.default_rng(seed+int(m*7));ex=q.uniform(-1,1,Pi+2);ex=np.convolve(ex,[1-bright*.0-.5*(1-bright),.5*(1-bright)],'same')
    k=max(1,int(Pi*pos));ex=ex-np.roll(ex,k);x=np.zeros(L);x[:len(ex)]=ex[:L]
    g=damp;h=np.convolve([1-s,s],[1-fr,fr])*g;a=np.zeros(Pi+3);a[0]=1;a[Pi:Pi+3]-=h
    y=lfilter([1],a,x)
    if bend:
        t=np.arange(L)/SR;r=2**((bend*np.exp(-t/.09))/12);idx=np.cumsum(r);y=np.interp(idx,np.arange(L),y,right=0)
    if body:y=y+.35*filt(y,180,420)+.25*filt(y,900,2200)
    return y*env(d,.0006,99)*.5
def koto(m,d=2.6,seed=0,bend=0):return pluck(m,d,.55,.9988,.11,seed,bend)
def shami(m,d=.7,seed=0):
    y=pluck(m,d,.95,.992,.06,seed);t=tt(d);return sat(y*1.6+.5*filt(noise(d,seed+77),300,2600)*np.exp(-t/.010),1.5)*.8
# ---------------------------------------------------------------- sustained
def vibr(t,rate,depth,on=.35):return depth*np.sin(2*np.pi*rate*t+.7)*np.clip((t-on)/.6,0,1)
def strings(ms,d,a=.35,r=.6,bright=2600,seed=0,g=1.0,trem=0):
    t=tt(d);o=np.zeros((len(t),2));q=np.random.default_rng(seed+5)
    for m in ms:
        for k in range(6):
            det=(k-2.5)*.045+q.normal(0,.012);v=vibr(t+q.random()*3,5.1+q.random()*.8,.10,.25);ph=np.cumsum(midi(m+det)*2**(v/12))/SR+q.random()
            s=2*(ph%1)-1;p=(k/5)*.8+.1;o[:,0]+=s*np.sqrt(1-p);o[:,1]+=s*np.sqrt(p)
    o/=len(ms)**.6*3.2;o=filt(o,95,None,1);e=adsr(d,a,r)[:,None]
    lo=filt(o,None,bright*.45,1);hi=filt(o,None,bright,2);o=lo*(1-.6*e)+hi*(.4+.6*e);o=o+.5*filt(o,380,900)
    if trem:o=o*(1-.45*(.5+.5*np.sin(2*np.pi*trem*t)))[:,None]
    return o*e*g*.55
def spic(m,d=.20,seed=0,bright=3400):
    t=tt(d);q=np.random.default_rng(seed+int(m));o=np.zeros((len(t),2))
    for k in range(4):
        ph=midi(m+(k-1.5)*.05)*t+q.random();s=2*(ph%1)-1;p=.2+.2*k;o[:,0]+=s*np.sqrt(1-p);o[:,1]+=s*np.sqrt(p)
    o=filt(o,120,bright)+.12*filt(np.stack([noise(d,seed),noise(d,seed+1)],1),1500,5000);return o*(env(d,.006,.085))[:,None]*.5
def brass(ms,d,a=.05,r=.35,seed=0,dark=1.0,growl=0):
    t=tt(d);x=np.zeros(len(t));q=np.random.default_rng(seed)
    for m in ms:
        for k in range(4):ph=np.cumsum(midi(m+(k-1.5)*.06)*2**(vibr(t,4.8,.06,.4)/12))/SR+q.random();x+=2*(ph%1)-1
    x/=len(ms)**.7*3;e=adsr(d,a,r);b=np.minimum(1,t/(a*2.5))*(.65+.35*np.exp(-t/1.1))
    y=filt(x,None,260,2)*(1-.5*b)+filt(x,None,900*dark,2)*b+.55*filt(x,None,2300*dark,2)*b*b
    if growl:y=y*(1+growl*np.sin(2*np.pi*27*t))
    y=sat(y*e*1.25,1.7);y=filt(y,38,None,2);w=n(.011);R_=np.concatenate([np.zeros(w),y[:-w]]) if len(y)>w else y
    return np.stack([y,R_*.92],1)*.75
def shaku(notes,seed=0):
    # notes: (start, dur, midi) legato phrase; returns signal from first start
    t0=notes[0][0];d=max(a+b for a,b,_ in notes)-t0+.4;t=tt(d);p=np.zeros(len(t));amp=np.zeros(len(t));
    for i,(s,du,m) in enumerate(notes):
        a,b=n(s-t0) if s>t0 else 0,min(len(t),n(s-t0+du));tl=np.arange(b-a)/SR;prev=notes[i-1][2] if i and s-(notes[i-1][0]+notes[i-1][1])<.06 else m-1.1
        p[a:b]=m+(prev-m)*np.exp(-tl/.055)+.32*np.sin(2*np.pi*(4.4+.5*np.minimum(tl,1))*tl)*np.clip((tl-.35)/.7,0,1);amp[a:b]=np.minimum(1,tl/.07)*np.minimum(1,(du-tl)/.10).clip(0)*(.82+.18*np.sin(np.pi*np.clip(tl/du,0,1)))
    for i in range(1,len(p)):
        if p[i]==0:p[i]=p[i-1]
    f=midi(p);ph=2*np.pi*np.cumsum(f)/SR;am=filt(amp,None,18,1).clip(0)
    x=np.sin(ph)+.42*np.sin(2*ph+.3)+.16*np.sin(3*ph+.9)+.05*np.sin(4*ph);nz=noise(d,seed+31);br=sweepbp(nz,f[::480],7)*2.2+filt(nz,1800,6000)*.10
    onset=np.zeros(len(t))
    for s,_,_ in notes:
        a=n(s-t0) if s>t0 else 0;l=min(n(.12),len(t)-a);onset[a:a+l]+=np.exp(-np.arange(l)/SR/.03)
    return (x*.40*am*(1+.10*filt(nz,None,14,1)*6)+br*am*.34+filt(nz,700,3800)*onset*.16*np.minimum(1,am*3+.3))*.8
def bell(f=92,d=7,seed=0,bright=.4):
    t=tt(d);x=np.zeros(len(t));q=np.random.default_rng(seed)
    for r,g,dc in [(1,1,3.2),(1.004,.7,3.0),(2.02,.55,1.9),(2.03,.4,1.7),(2.74,.42,1.3),(3.76,.33,.9),(4.9,.24,.6),(6.3,.18*bright*2,.38),(8.1,.12*bright*2,.25)]:x+=g*np.sin(2*np.pi*f*r*t+q.random()*6)*np.exp(-t/dc)
    return (x*.4+filt(noise(d,seed),200,1200)*np.exp(-t/.02)*.25)*env(d,.003,99)
def chime(m,d=2.2,seed=0):
    f=midi(m);t=tt(d);return (np.sin(2*np.pi*f*t)*np.exp(-t/.7)+.5*np.sin(2*np.pi*f*2.76*t)*np.exp(-t/.28)+.25*np.sin(2*np.pi*f*5.4*t)*np.exp(-t/.1))*env(d,.0015,99)*.35
# ---------------------------------------------------------------- film effects
def clang(big=1.0,seed=0):
    q=np.random.default_rng(seed*13+1);d=1.1+.9*big;t=tt(d);b=q.uniform(1850,2500);x=np.zeros((len(t),2))
    for i,r in enumerate([1,1.47,2.09,2.56,3.13,3.93,4.71,5.8,7.1]):
        f=b*r*q.uniform(.985,1.015);
        if f>19000:continue
        g=q.uniform(.5,1)/(1+.25*i);dc=(.32*big+.12)/(1+.42*i);s=np.sin(2*np.pi*f*t+q.random()*6)*np.exp(-t/dc)+.6*np.sin(2*np.pi*f*1.0035*t)*np.exp(-t/(dc*1.1));p=q.uniform(.3,.7);x[:,0]+=g*s*(1-p);x[:,1]+=g*s*p
    nz=noise(d,seed+500);tr=filt(nz,2500,15000)*np.exp(-t/.010)*1.6+filt(nz,700,3000)*np.exp(-t/.028)*.9;lo=np.sin(2*np.pi*np.cumsum(190+260*np.exp(-t/.012))/SR)*np.exp(-t/.05)*.9*big
    x=x*.36+(tr+lo)[:,None]*.6;return sat(x,1.3)*env(d,.0004,99)[:,None]
def whoosh(d=.34,f0=500,f1=3200,seed=0,dark=False,pan=(-.5,.5)):
    t=np.linspace(0,1,n(d));c=np.concatenate([np.linspace(f0,f1,40),np.linspace(f1,f0*.8,30)]);nz=noise(d,seed+900);x=sweepbp(nz,c,1.1)*1.5+.35*filt(nz,3000,12000)*(0 if dark else 1)*np.exp(-((t-.5)/.12)**2)
    e=np.exp(-((t-.52)/.19)**2);x=x*e
    if dark:x=sat(x*1.4+.55*np.sin(2*np.pi*np.cumsum(np.interp(t,[0,.5,1],[70,130,48]))/SR)*e,1.8)
    p=np.interp(t,[0,1],[(pan[0]+1)/2,(pan[1]+1)/2]);return np.stack([x*np.sqrt(1-p),x*np.sqrt(p)],1)*1.1
def snowstep(d=.26,seed=0,w=1.0):
    q=np.random.default_rng(seed+40);t=tt(d);nz=noise(d,seed+41);g=np.zeros(len(t))
    for _ in range(16):
        a=int(q.uniform(0,.62)*len(t));l=min(n(q.uniform(.004,.016)),len(t)-a);g[a:a+l]+=q.uniform(.3,1)*np.hanning(l*2)[l:][:l]
    x=filt(nz,900,5200)*(g*.8+.12)*np.exp(-t/.10)+filt(nz,140,420)*np.exp(-t/.030)*.9*w;return x*env(d,.004,99)
def dirtstep(d=.22,seed=0,w=1.0):
    t=tt(d);nz=noise(d,seed+45);x=filt(nz,110,340)*np.exp(-t/.026)*1.5*w+filt(nz,700,2600)*np.exp(-t/.016)*.38+filt(nz,1800,5200)*np.exp(-((t-.05)/.030)**2)*.10;return x*env(d,.003,99)
def impact(big=1.0,seed=0):
    d=2.6;t=tt(d);nz=np.stack([noise(d,seed+60),noise(d,seed+61)],1);x=boom(d,150,27,.55+.35*big,2.0)[:,None]*1.05+filt(nz,40,520)*np.exp(-t/.24)[:,None]*1.0+filt(nz,900,6500)*np.exp(-t/.035)[:,None]*.75+filt(nz,300,2400)*np.exp(-t/.32)[:,None]*.16*big;return sat(x,1.7)*env(d,.0008,99)[:,None]
def debris(seed=0,d=1.5):
    q=np.random.default_rng(seed+70);o=np.zeros((n(d),2))
    for _ in range(26):
        a=q.beta(1.4,2.4)*(d-.15);l=.09;t=tt(l);f=q.uniform(160,900);s=(np.sin(2*np.pi*f*t)*np.exp(-t/.014)+filt(noise(l,int(q.integers(1e6))),300,4000)*np.exp(-t/.010)*.8)*q.uniform(.1,.6);i=n(a);p=q.uniform(.1,.9);o[i:i+len(s),0]+=s*(1-p);o[i:i+len(s),1]+=s*p
    return o*.55
def metalslide(d=.42,f0=2200,f1=6200,seed=0,ring=True):
    t=np.linspace(0,1,n(d));nz=noise(d,seed+80);x=sweepbp(nz,np.linspace(f0,f1,60),5)*2.6+sweepbp(nz,np.linspace(f0*1.6,f1*1.45,60),8)*2.0;e=np.minimum(1,t/.12)*np.minimum(1,(1-t)/.10);x=x*e
    o=np.zeros(n(d+1.3));o[:len(x)]+=x
    if ring:
        tr=tt(1.25);r=sum(np.sin(2*np.pi*f*tr)*np.exp(-tr/dc)*g for f,dc,g in [(3410,.42,.34),(5130,.30,.26),(7480,.2,.18),(9900,.12,.1)]);i=n(d*.9);o[i:i+len(r)]+=r[:len(o)-i]*.5
    return o
def click(seed=0):
    d=.7;t=tt(d);x=sum(np.sin(2*np.pi*f*t+i)*np.exp(-t/dc)*g for i,(f,dc,g) in enumerate([(2950,.05,.8),(4620,.07,.7),(7050,.09,.5),(9800,.05,.3)]));return (x*.5+filt(noise(d,seed+90),1500,12000)*np.exp(-t/.004)*1.1+np.sin(2*np.pi*310*t)*np.exp(-t/.02)*.5)*env(d,.0004,99)
def grind(d=.75,seed=0):
    nz=noise(d,seed+95);t=tt(d);m=.55+.45*np.abs(filt(noise(d,seed+96),None,38,1)*9).clip(0,1);x=sweepbp(nz,3100+700*np.sin(np.linspace(0,9,60)),9)*2.4+sweepbp(nz,5200+900*np.sin(np.linspace(0,13,60)),10)*2.0;return x*m*np.minimum(1,t/.02)*np.exp(-t/(d*.55))*np.minimum(1,(d-t)/.06).clip(0)
def windbed(d,seed=0):
    o=[]
    for c in range(2):
        nz=noise(d,seed+c*7+100);m=np.interp(np.linspace(0,1,n(d)),np.linspace(0,1,60),np.random.default_rng(seed+c+3).uniform(260,900,60));m=filt(m-500,None,.7,1)+500;a=.45+.55*filt(np.random.default_rng(seed+c+9).standard_normal(n(d)),None,.35,1)*140;a=np.clip(a,.12,1.3)
        o.append(sweepbp(nz,m[::2400].clip(180,1400),2.2)*a+filt(nz,None,190,1)*.35*a+sweepbp(nz,(m[::2400]*2.6).clip(500,4000),9)*a*.35)
    return np.stack(o,1)
def riser(d,f0=200,f1=5000,seed=0):
    nz=np.stack([noise(d,seed+120),noise(d,seed+121)],1);t=np.linspace(0,1,n(d));return np.stack([sweepbp(nz[:,c],np.geomspace(f0,f1,80),1.4) for c in (0,1)],1)*(t**2.4)[:,None]*1.6
def subdrop(d=1.6,f0=95,f1=24): t=tt(d);return np.sin(2*np.pi*np.cumsum(f1+(f0-f1)*np.exp(-t/(d*.35)))/SR)*np.minimum(1,t/.02)*np.minimum(1,(d-t)/.4).clip(0)
def hall(d=2.8,seed=0,lo=180,hi=6500,pre=.018):
    t=tt(d);o=np.stack([noise(d,seed+200),noise(d,seed+201)],1)*np.exp(-t/(d*.21))[:,None];o=filt(o,lo,hi,1);hf=filt(o,2500,None,1)*np.exp(-t/(d*.10))[:,None];o=filt(o,None,2500,1)+hf;q=np.random.default_rng(seed+5)
    for _ in range(14):i=n(q.uniform(.008,.09));o[i,q.integers(0,2)]+=q.uniform(-1,1)*4
    o=np.concatenate([np.zeros((n(pre),2)),o]);return o/np.sqrt((o**2).sum(0).mean())

"""Makes the whole soundtrack of an episode from the film's own list of events (out/meta.json), the voices and the music plan.
   python sound/mix.py            ->  out/sound/master.wav (-14 LUFS) and one file for each group of sounds
   The music is composed here from moods (see music() in shots.js). For a hand-written score, add src/episode/music.py: it runs instead."""
import json,os,re,subprocess,sys,numpy as np
from scipy.io import wavfile
HERE=os.path.dirname(os.path.abspath(__file__));ROOT=os.path.dirname(HERE);sys.path.insert(0,HERE)
from synth import *
import synth
M=json.load(open(ROOT+'/out/meta.json'));C=M.get('config') or {};TOT=M['total'];L=n(TOT)+1;OUT=ROOT+'/out/sound';os.makedirs(OUT,exist_ok=True)
LINES={l['id']:l for l in json.load(open(ROOT+'/src/episode/lines.json'))};SNOW=C.get('style')=='night' or C.get('season','snow')=='snow'
B={k:np.zeros((L,2)) for k in ['amb','mus','drm','sfx','vo']};S={k:np.zeros((L,2)) for k in B}
def put(b,x,t,g=1.0,pan=0.0,rev=.15):
    if x.ndim==1:p=(pan+1)/2;x=np.stack([x*np.sqrt(1-p),x*np.sqrt(p)],1)*1.2
    i=int(round(t*SR));
    if i<0:x=x[-i:];i=0
    e=min(L,i+len(x))
    if e<=i:return
    B[b][i:e]+=x[:e-i]*g;S[b][i:e]+=x[:e-i]*g*rev
def step(d=.26,seed=0,w=1.0):return snowstep(d,seed,w) if SNOW else dirtstep(d,seed,w)
ev=M['events'];cut={c[0]:c[1] for c in M['cuts']}
# ================================================================ film sounds: ev:[[time,'name',loudness]] in shots.js
KNOWN=set(re.findall(r"k=='(\w+)'",open(os.path.abspath(__file__)).read()))
for k in sorted({e['k'] for e in ev}-KNOWN-{'wind'}):print('no sound is called',k,'- it stays silent. Known:',' '.join(sorted(KNOWN)))
for i,e in enumerate(ev):
    t,k,g=e['t'],e['k'],e.get('g',1);s=i+1;q=np.random.default_rng(i)
    if k=='eyes':put('sfx',riser(.5,300,2600,s)*.35,t-.35,g*.5);put('sfx',bell(196,2.4,s,.9),t,g*.30,.1,.6);put('sfx',subdrop(1.2,70,34),t,g*.35)
    elif k=='step':put('sfx',step(.30,s),t-.02,g*1.25,.06*(-1)**i,.10)
    elif k=='stepk':put('sfx',step(.36,s,1.8),t-.02,g*.60,0,.2);put('sfx',boom(1.1,74,33,.26,1.2),t,g*.62,0,.35);put('sfx',ka(.2,520,s),t,g*.10)
    elif k=='run':put('sfx',step(.16,s),t-.01,g*.42,q.uniform(-.3,.3),.08)
    elif k=='glint':
        for j,m in enumerate([93,98,105]):put('sfx',chime(m,1.8,s),t+j*.035,g*.26,.3-.3*j,.7)
        put('sfx',metalslide(.16,5200,9800,s),t,g*.12,0,.5)
    elif k=='fall':put('sfx',whoosh(.62,2600,240,s,True,(0,.15)),t-.06,g*1.1,0,.2);put('sfx',riser(.5,180,3000,s),t,g*.42)
    elif k=='impact':put('sfx',impact(g,s),t,min(g,1.35)*.86,0,.24)
    elif k=='debris':put('sfx',debris(s),t,g*.75,0,.2)
    elif k=='swishlow':put('sfx',whoosh(.5,240,900,s,False,(.6,.2)),t-.2,g*.6,0,.2)
    elif k=='cloth':put('sfx',whoosh(.4,350,1300,s,False,(.1,.5)),t-.15,g*.35)
    elif k=='click':put('sfx',click(s),t,g*.62,0,.55)
    elif k=='title':put('sfx',impact(1.2,s),t,g*.62,0,.45);put('sfx',metalslide(.28,2600,9000,s),t-.10,g*.5,0,.6)
    elif k=='dash':put('sfx',whoosh(.55,260,2600,s,False,(-.8,.5)),t-.05,g*.95,0,.15);put('sfx',whoosh(.55,180,1500,s+1,True,(.8,-.3)),t-.02,g*.75,0,.15)
    elif k=='draw':put('sfx',metalslide(.20,2400,7600,s),t-.06,g*.62,-.2,.45)
    elif k=='clang':put('sfx',clang(g,s),t,min(g,1.25)*.74,0,.30);put('sfx',boom(.6,170,62,.10,1.4),t,g*.40)
    elif k=='grind':put('sfx',grind(.75,s),t,g*.36,0,.2)
    elif k=='whoosh':put('sfx',whoosh(.30,600,3800,s,False,(-.55,.45)),t-.10,g*.80,0,.14)
    elif k=='whooshd':put('sfx',whoosh(.36,300,2200,s,True,(.6,-.45)),t-.12,g*.78,0,.16)
    elif k=='slide':put('sfx',filt(np.stack([noise(.9,s),noise(.9,s+1)],1),500,4200)*env(.9,.03,.28)[:,None],t,g*.40,0,.12)
    elif k=='jump':put('sfx',whoosh(.7,180,1700,s,True,(0,.2)),t-.05,g*.9,0,.25);put('sfx',step(.3,s,2),t,g*.6)
    elif k=='land':put('sfx',step(.34,s,2.2),t,g*.8,-.4);put('sfx',boom(.7,110,45,.14,1.2),t,g*.5,-.3)
    elif k=='darkwave':put('sfx',whoosh(.62,150,1500,s,True,(-.4,.4)),t-.16,g*1.05,0,.3);put('sfx',brass([26,38],.7,.02,.4,s,.8,.5),t,g*.34,0,.3)
    elif k=='burst':put('sfx',filt(np.stack([noise(1.1,s),noise(1.1,s+1)],1),120,2600)*env(1.1,.001,.17)[:,None],t,g*.50,0,.3)
    elif k=='stab':put('sfx',clang(.5,s),t,.30,-.2,.3);put('sfx',step(.3,s,2.4),t,g*.9,-.2)
    elif k=='eclipse':
        put('sfx',riser(1.3,90,900,s),t-1.0,g*.75,0,.4);put('sfx',boom(4,60,25,1.5,1.8),t+.35,g*.9,0,.5);put('sfx',bell(55,6,s,.7),t+.35,g*.55,0,.7)
    elif k=='moonbreath':
        d=1.35;w=np.stack([sweepbp(noise(d,s+c),np.geomspace(500,3600,60),1.6) for c in (0,1)],1)*(np.linspace(0,1,n(d))**1.8)[:,None];put('sfx',w,t-.75,g*.8,0,.6)
        for j,m in enumerate([74,81,86,93,98]):put('sfx',chime(m,2.6,s+j),t+.10+j*.09,g*.22,-.5+.25*j,.9)
    elif k=='moonburst':
        put('sfx',impact(1.1,s),t,g*.70,0,.5);put('sfx',whoosh(1.0,400,5200,s,False,(-.7,.7)),t-.30,g*1.0,0,.5)
        for j,m in enumerate([74,77,81,86,89,93,98,101]):put('sfx',chime(m,2.4,s+j),t+j*.05,g*.20,(-1)**j*.5,.9)
    elif k=='roar':
        d=1.15;x=sat((brass([26,27,38],d,.03,.3,s,1.5,.6)*1.2+filt(np.stack([noise(d,s),noise(d,s+1)],1),120,900)*env(d,.05,.5)[:,None]*.7),2.4);put('sfx',x,t,g*.42,0,.35);put('sfx',boom(1.6,90,30,.6,2),t,g*.6)
    elif k=='slow':
        x=riser(1.0,3000,140,s)[::-1];put('sfx',x[:n(.55)]*np.linspace(1,0,n(.55))[:,None],t-.02,g*.42,0,.5);put('sfx',subdrop(.6,80,40),t+.02,g*.55)
        for j in (.10,.36):put('sfx',boom(.35,70,44,.09,1.1),t+j,.8)
    elif k=='finalcut':
        put('sfx',metalslide(.13,3800,12500,s),t-.05,g*.95,0,.9);put('sfx',clang(1.5,s),t+.01,g*.40,0,.8)
        for j,m in enumerate([86,93,98,105]):put('sfx',chime(m,3.4,s+j),t+.02,g*.18,(-1)**j*.4,1)
    elif k=='bloomlight':
        for j,m in enumerate([81,86,90,93,98]):put('sfx',chime(m,3,s+j),t+j*.06,g*.22,(-1)**j*.4,.9)
        put('sfx',subdrop(1.4,60,34),t,g*.4)
    elif k=='dissolve':
        for j in range(46):put('sfx',chime(q.choice([86,88,90,93,98,100,102,105]),1.3,s+j),t+q.uniform(0,2.1),q.uniform(.03,.10),q.uniform(-.8,.8),.9)
        put('sfx',riser(1.9,900,7000,s),t,.16,0,.6)
    elif k=='sheath':put('sfx',metalslide(1.55,5200,1900,s,False)*.6,t,g*.34,-.1,.35)
    elif k=='lantern':put('sfx',filt(noise(.7,s),120,900)*env(.7,.07,.14),t,g*.36,.5-.5*(i%3),.4);put('sfx',chime([74,78,81][i%3],1.5,s),t+.03,g*.10,.4-.4*(i%3),.8)
# ================================================================ music
WIND=[[0,1,max(1.1,TOT-1.5),TOT],[0,.55,.45,0]];MUTE=None   # wind loudness over time; MUTE=(from,to) = a moment of full silence
KEY=int(C.get('key') or 0);K=KEY;D=lambda *a:[nt(x) for x in a]
_nt=synth.nt
def nt(s):return _nt(s)+K
def hz(f):return f*2**(K/12)
def chord(ms,t,d,g=.5,a=.3,r=.7,bright=2400,rev=.45,**k):put('mus',strings(ms,d+r,a,r,bright,seed=int(t*10),**k),t,g,0,rev)
def flute(notes,g=.5,rev=.65,pan=0,seed=0):put('mus',shaku(notes,seed),notes[0][0],g,pan,rev)
def tk(t,f=58,g=.9,pan=0,dec=.42,rev=.28,seed=None):put('drm',taiko(f,1.7,1,seed if seed is not None else int(t*97)%1000,dec),t,g,pan,rev)
def sh(t,g=.3,pan=.35):put('drm',shime(.22,430,int(t*91)%997),t,g,pan,.14)
def kk(t,g=.25,pan=-.4):put('drm',ka(.12,1250,int(t*83)%997),t,g,pan,.18)
def pick(t,m,g=.36,pan=0,d=2.6):put('mus',koto(nt(m) if isinstance(m,str) else m,d,int(t*10)),t,g,pan,.5)
# ---- moods. Each one fills any length d from time t. q = random numbers that are the same every time.
def m_calm(t,d,q):
    put('mus',bell(hz(73.4),8,1,.35),t+.2,.50,0,.7);chord(D('D2','A2'),t+.1,max(.6,d-.6),.28,min(1.4,d*.35),1.1,900)
    sc=['D4','F4','G4','A4','C5','D5'];x=t+.55;i=int(q.integers(2,5));last=t+d-.35
    while x<last:pick(x,sc[i],.42,q.uniform(-.4,.4));x+=q.choice([.42,.63,.84,1.26],p=[.2,.35,.3,.15]);i=int(np.clip(i+q.integers(-2,3),0,5))
    if d>4.2:flute([(t+1.4,1.0,nt('A4')),(t+2.45,.42,nt('C5')),(t+2.9,min(1.4,d-3.3),nt('A4'))],.46)
    if d>9:flute([(t+6.2,.9,nt('D5')),(t+7.15,.42,nt('C5')),(t+7.6,1.3,nt('G4'))],.42)
def m_tension(t,d,q):
    chord(D('D2','Eb2'),t,d-.1,.34,min(.9,d*.4),.5,800);chord(D('D3','Eb3','A3'),t+d*.25,d*.72,.27,d*.45,.12,2100,trem=11)
    x=t+.05;gap=1.25
    while x<t+d-.12:tk(x,48,.62,0,.45,.35);tk(x+.24,56,.36,0,.35) if x+.24<t+d-.1 else None;x+=gap;gap=max(.42,gap*.86)
def m_fight(t,d,q):
    b=60/float(C.get('bpm') or 150);n_=d/b;bt=lambda x:t+x*b;end=n_-.05
    prog=[('D3',('D2','A2')),('Bb2',('Bb1','F2')),('G2',('G1','D2')),('A2',('A1','E2'))]
    tk(t,46,1.15,0,.7,.45);x=0
    while x<end:
        r=x%8
        if r in (0,3,4.5,6):tk(bt(x),54,.92 if r==0 else .70,-.1,.34)
        if r in (1.5,2,5,7,7.5):tk(bt(x),88,.52,.25,.22,.2)
        sh(bt(x),.34 if (x*2)%4==2 else .19);sh(bt(x)+b/4,.09,.45)
        if r in (2,6):kk(bt(x),.34);kk(bt(x)+b/2,.18)
        root=nt(prog[int(x//4)%4][0]);i=int(x*2);p=(0,0,12,0,1,0,12,7)[i%8]
        put('mus',spic(root+p,.21,i),bt(x),.42*(1.15 if i%4==0 else .85),0,.16);put('mus',spic(root+12+p,.19,i+50),bt(x),.23,0,.16);x+=.5
    x=0
    while x<end:put('mus',brass(D(*prog[int(x//4)%4][1]),min(4,n_-x)*b*.96,.02,.12,int(x),1.0),bt(x),.40,0,.2);x+=4
    A=[(0,1.5,'A4'),(1.5,.5,'C5'),(2,1,'A4'),(3,1,'G4'),(4,2,'F4'),(6,1,'G4'),(7,1,'A4'),(8,1.5,'Bb4'),(9.5,.5,'A4'),(10,2,'D5'),(12,1.5,'E5'),(13.5,.5,'D5'),(14,1,'C5'),(15,1,'A4')]
    Z=[(0,3,'D5'),(3,1,'F5'),(4,2,'D5'),(6,2,'C5'),(8,2,'Bb4'),(10,1,'C5'),(11,1,'D5'),(12,3,'E5'),(15,1,'C5')]
    for rep in range(int(n_//16)+1):
        for x,du,m in (A if rep%2==0 else Z):
            x+=rep*16
            if x<end-.2:chord([nt(m),nt(m)-12],bt(x),min(du,n_-x)*b-.06,.60,.035,.10,4600,.28)
        for x,m in [(0,'D4'),(.5,'D4'),(.75,'F4'),(1,'D4'),(4,'F4'),(4.5,'F4'),(4.75,'G4'),(5,'F4'),(8,'G4'),(8.5,'G4'),(8.75,'A4'),(9,'G4'),(12,'A4'),(12.25,'C5'),(12.5,'A4'),(12.75,'G4'),(13,'A4')]:
            if x+rep*16<end:put('mus',shami(nt(m),.55,int(x*8)),bt(x+rep*16),.50,.35,.22)
    if d>2.5:put('mus',riser(min(1.6,d*.4),180,5200,12),t+d-min(1.6,d*.4),.40,0,.25)
    tk(t+d,40,1.2,0,1.0,.55);put('mus',brass(D('D1','D2','A2'),1.3,.01,.9,9,1.1),t+d,.46,0,.45)
def m_warm(t,d,q):
    seq=[('Bb2','F3','A3','D4'),('C3','G3','E4','C4'),('D3','A3','F4','E4'),('G2','D3','Bb3','F4')];k=max(1,round(d/1.95));du=d/k
    for i in range(k):
        ch=D(*seq[i%4]);x=t+i*du;chord(ch,x,du,.36,.5,.8,2300,.55);arp=ch[1:]+[ch[1]+12]
        for j in range(int(du/.325)):put('mus',koto(arp[[0,2,1,3][j%4]]+12,2.4,int(x*10)+j),x+j*.325,.26*(1 if j%4==0 else .75),(-1)**j*.35,.55)
    if d>3.2:flute([(t+d*.45,.55,nt('A4')),(t+d*.45+.57,.62,nt('C5')),(t+d*.45+1.21,min(1.3,d*.55-1.3),nt('D5'))],.42)
def m_hero(t,d,q):
    b=60/float(C.get('bpm') or 150);bars=max(1,round(d/(4*b)));u=d/bars/4;tk(t,44,1.2,0,.8,.5)
    P=[('Bb',('Bb2','F3','D4'),[(0,3,'D5'),(3,1,'F5')]),('C',('C3','G3','E4'),[(0,3,'E5'),(3,1,'G5')]),('D',('D3','A3','F4'),[(0,4,'A5')]),('D',('D3','A3','F4'),[(0,2,'F5'),(2,2,'D5')])]
    for i in range(bars):
        root,ch,ld=P[i%4];ch=D(*ch);x=t+i*4*u;chord(ch,x,4*u,.52,.05,.25,3400,.4);put('mus',brass([nt(root+'2')-12,nt(root+'2')],4*u*.97,.03,.2,i+20,1.1),x,.38,0,.3);tk(x,46,1.0,0,.6,.4)
        for j in range(8):put('mus',koto(ch[j%3]+12*(1+(j//3)%2),1.4,i*10+j),x+j*u/2,.29,(-1)**j*.4,.4)
        for y in (1.5,2.5,3,3.5):tk(x+y*u,84,.42,.25,.22);sh(x+y*u,.2)
        for y,du,m in ld:chord([nt(m),nt(m)-12],x+y*u,du*u-.03,.66,.05,.16,5000,.45)
def m_title(t,d,q):
    tk(t,44,1.25,0,.9,.55);tk(t+.01,66,.8,.2,.5,.4);chord(D('D2','D3','A3','D4','F4','A4'),t,max(.6,d-.2),.76,.02,.5,4200);put('mus',brass(D('D2','A2','D3'),max(.8,d-.2),.02,.6,5,1.2),t,.46,0,.45)
    for j,m in enumerate(D('D3','A3','D4','F4','G4','A4','D5')):put('mus',shami(m,.9,j),t+j*.028,.42,-.4+.12*j,.4)
def m_end(t,d,q):
    h=max(1.2,d-1.9);m_warm(t,h,q);e=t+h;fin=D('D2','D3','A3','D4','F#4','A4');chord(fin,e,max(.8,d-h-.2),.56,.12,.75,3000,.7);put('mus',bell(hz(73.4),6,2,.45),e,.5,0,.8);tk(e,46,.55,0,.9,.6)
    for j in range(9):put('mus',koto(K+[62,69,74,78,81,86,81,78,74][j],3,300+j),e+j*.30*(1+.03*j),.32*(1-.05*j),(-1)**j*.35,.6)
    flute([(e+.02,min(1.7,d-h),nt('F#5'))],.46,.75)
def m_silence(t,d,q):pass
MOODS={k[2:]:v for k,v in list(globals().items()) if k.startswith('m_')}
SCORE=ROOT+'/src/episode/music.py'
if os.path.exists(SCORE):exec(compile(open(SCORE).read(),SCORE,'exec'),globals())
else:
    if not M.get('music'):print('no music yet: add music(shot,mood) lines in shots.js. Moods:',' '.join(MOODS))
    for i,m in enumerate(M.get('music') or []):
        if m['mood'] not in MOODS:sys.exit(f"there is no music mood called {m['mood']}. Moods: {' '.join(MOODS)}")
        K=KEY+int(m.get('key') or 0);MOODS[m['mood']](m['t'],m['d'],np.random.default_rng(100+i));K=KEY
wb=windbed(TOT,3);tc=np.arange(L)/SR;B['amb'][:len(wb)]+=wb[:L]*np.interp(tc,*WIND)[:len(wb),None]*(.80 if SNOW else .42)
# ================================================================ voices
def load(id,semi=0):
    f=f'{ROOT}/voice/{id}.wav';af='aresample=48000'
    if semi:af+=f',rubberband=pitch={2**(semi/12):.6f}:formant=shifted'
    r=subprocess.run(['ffmpeg','-loglevel','error','-i',f,'-af',af,'-f','f32le','-ac','1','-ar','48000','-'],capture_output=True,check=True).stdout;return np.frombuffer(r,np.float32).astype(float)
def comp(x,th=.10,ratio=3.0):
    e=np.sqrt(filt(x*x,None,18,1).clip(1e-9));return x*np.where(e>th,(e/th)**(1/ratio-1),1)
fit=lambda y,x:np.pad(y,(0,max(0,len(x)-len(y))))[:len(x)]
duck=np.zeros(L);whos=[]
for v in M['vo']:
    if not os.path.exists(f"{ROOT}/voice/{v['id']}.wav"):print('no voice yet for line',v['id']);continue
    o=LINES.get(v['id'],{});x=load(v['id']);fx=o.get('fx','');k=fx=='deep'
    if v['who'] not in whos:whos.append(v['who'])
    if k:x=.85*fit(load(v['id'],-2),x)+.55*fit(load(v['id'],-5),x)   # demon: the voice twice, lower
    if fx=='thought':x=filt(x,220,5200)
    x=filt(x,75);x=x+.35*filt(x,2600,7500);x=x/np.sqrt((x[np.abs(x)>.02*np.abs(x).max()]**2).mean())*.13;x=comp(x);x=sat(x*2.0,1.2)/2.0*1.25
    put('vo',x,v['t'],1.12*o.get('gain',1),o.get('pan',.06 if whos.index(v['who'])%2 else -.04),{'deep':.34,'thought':.55,'far':.70}.get(fx,.20))
    a,c=n(v['t']-.12),n(v['t']+len(x)/SR+.10);duck[max(0,a):c]=1
duck=filt(np.concatenate([duck,np.zeros(1)]),None,3.2,1)[:L].clip(0,1)
# ================================================================ mix
G=dict(amb=.85,mus=.76,drm=.58,sfx=.66,vo=1.12);G.update(globals().get('GAIN') or {})
ir=hall();o=np.zeros((L,2));stems={}
for k in B:
    dk=1-duck[:,None]*dict(amb=.40,mus=.62,drm=.62,sfx=.50,vo=0)[k]
    wet=np.stack([fftconvolve(S[k][:,c],ir[:,c])[:L] for c in (0,1)],1)
    stems[k]=(B[k]+wet)*G[k]*dk;o+=stems[k]
if MUTE:
    c0,c1=n(MUTE[0]),n(MUTE[1]);a=max(1,c1-c0-n(.007));w=np.ones(L);w[c0:c0+a]=np.linspace(1,.02,a);w[c0+a:c1]=.02;o*=w[:,None]
f=np.ones(L);e=n(TOT-1.2);f[e:]=np.linspace(1,0,L-e)**1.5;o*=f[:,None];o=filt(o,24)
m=np.sqrt(filt((o**2).mean(1),None,7,1).clip(1e-9));gr=np.where(m>.16,(m/.16)**(1/1.5-1),1);o=o*gr[:,None]
def wr(p,x):wavfile.write(p,SR,np.clip(x,-4,4).astype(np.float32))
pre=OUT+'/premix.wav';wr(pre,o*.8)
for k in stems:wr(f'{OUT}/stem_{k}.wav',stems[k])
# ================================================================ master: -14 LUFS (YouTube), true peak under -1 dB
TONE='highpass=f=28,bass=f=75:g=-5:width_type=q:width=0.7,treble=f=5500:g=2.5:width_type=q:width=0.7,acompressor=threshold=-16dB:ratio=1.3:attack=12:release=160:makeup=1'
def loud(f,af=''):
    r=subprocess.run(['ffmpeg','-hide_banner','-i',f,'-af',af+'ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr.split('Summary:')[-1]
    return float(re.search(r'I:\s+(-?[\d.]+|-inf)',r)[1]),float(re.search(r'Peak:\s+(-?[\d.]+|-inf)',r)[1])
mst=OUT+'/master.wav';g=-13.6-loud(pre,TONE+',')[0]
for _ in range(3):
    subprocess.run(['ffmpeg','-loglevel','error','-y','-i',pre,'-af',f'{TONE},volume={g:.3f}dB,aresample=192000,alimiter=limit=0.80:attack=1.5:release=70:level=0,aresample=48000','-c:a','pcm_s24le',mst],check=True);l,pk=loud(mst);g+=-14-l
print(f'sound ready: {TOT:.2f} s, {l:.1f} LUFS, true peak {pk:.1f} dB')

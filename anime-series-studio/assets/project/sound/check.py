"""How loud is each group of sounds in each shot, and are the voices clear? (dB, a louder sound has a number nearer to 0)"""
import json,os,numpy as np,sys
from scipy.io import wavfile
HERE=os.path.dirname(os.path.abspath(__file__));ROOT=os.path.dirname(HERE);sys.path.insert(0,HERE)
from synth import *
O=ROOT+'/out/sound/';M=json.load(open(ROOT+'/out/meta.json'));st={k:wavfile.read(f'{O}stem_{k}.wav')[1].astype(float) for k in ['amb','mus','drm','sfx','vo']};mx=wavfile.read(O+'premix.wav')[1].astype(float)
db=lambda x:20*np.log10(np.sqrt((x**2).mean())+1e-9)
print('shot      t0    '+' '.join(f'{k:>6}' for k in st)+'    mix   peak')
for c in M['cuts']:
    a,b=n(c[1]),n(c[1]+c[2]);print(f'{c[0]:9}{c[1]:5.1f}  '+' '.join(f'{db(v[a:b]):6.1f}' for v in st.values())+f' {db(mx[a:b]):6.1f} {np.abs(mx[a:b]).max():6.2f}')
print('voice vs rest while speaking (300-4000 Hz)')
for v in M['vo']:
    a,b=n(v['t']),n(v['t']+v['d']);r=sum(st[k][a:b] for k in st if k!='vo');q=db(filt(st['vo'][a:b],300,4000))-db(filt(r,300,4000));print(' ',v['id'],round(q,1),'dB','' if q>3 else '<- hard to hear: lower the other sounds in this moment or raise gain in lines.json')

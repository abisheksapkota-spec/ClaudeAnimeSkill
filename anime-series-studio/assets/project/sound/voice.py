"""Speaks the lines of src/episode/lines.json and writes the mouth shapes to src/episode/vo.json.
   python sound/voice.py [id id ...]      only these lines (default: every line that is new or was changed)
   A line uses one of:  "style": 11            Japanese voice (VOICEVOX style number, see references/voices.md)
                        "voice": "am_liam"     English voice (Kokoro)
                        "file": "voice/raw/x.wav"   your own recording"""
import glob,hashlib,json,os,subprocess,sys,wave
import numpy as np
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));CACHE=os.environ.get('ANIME_STUDIO_CACHE') or os.path.expanduser('~/.cache/anime-series-studio')
LJ=ROOT+'/src/episode/lines.json';VJ=ROOT+'/src/episode/vo.json';lines=json.load(open(LJ));vo=json.load(open(VJ)) if os.path.exists(VJ) else {};os.makedirs(ROOT+'/voice',exist_ok=True)
KEYS=('say','style','voice','file','speed','pitch','intonation','volume')
sig=lambda l:hashlib.md5(json.dumps({k:l.get(k) for k in KEYS},ensure_ascii=False,sort_keys=True).encode()+(open(os.path.join(ROOT,l['file']),'rb').read() if l.get('file') and os.path.exists(os.path.join(ROOT,l['file'])) else b'')).hexdigest()[:12]
only=set(sys.argv[1:]);bad=only-{l['id'] for l in lines}
if bad:sys.exit('no line is called '+' '.join(bad))
todo=[l for l in lines if (l['id'] in only) or (not only and (vo.get(l['id'],{}).get('sig')!=sig(l) or not os.path.exists(f"{ROOT}/voice/{l['id']}.wav")))]
STY={int(k):v for k,v in json.load(open(os.path.dirname(os.path.abspath(__file__))+'/voices.json'))['voicevox'].items()}
def to48(src,dst,af='anull'):subprocess.run(['ffmpeg','-loglevel','error','-y','-i',src,'-af',af,'-ac','1','-ar','48000',dst],check=True)
def flaps(f):
    """mouth shapes from the sound itself: open when it is loud, and the shape from how bright it is"""
    w=wave.open(f);x=np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(float)/32768;sr=w.getframerate();h=int(sr*.02);N=len(x)//h;fr=x[:N*h].reshape(N,h);e=np.sqrt((fr**2).mean(1));e=np.convolve(e,[.25,.5,.25],'same');top=np.percentile(e,95) or 1;on=e>top*.16;ph=[];i=0
    while i<N:
        if not on[i]:i+=1;continue
        j=i
        while j<N and on[j] and j-i<9 and not (j-i>=4 and e[j]<e[max(i,j-1)] and j+1<N and e[j+1]>e[j]):j+=1
        s=np.abs(np.fft.rfft(x[i*h:j*h]*np.hanning((j-i)*h)));q=np.fft.rfftfreq((j-i)*h,1/sr);b=(q>250)&(q<3500);c=(s[b]*q[b]).sum()/(s[b].sum()+1e-9);ph.append([round(i*.02,3),round(j*.02,3),'u' if c<700 else 'o' if c<950 else 'a' if c<1350 else 'e' if c<1750 else 'i','']);i=j if j>i else i+1
    return round(len(x)/sr,3),ph
def voicevox(ls):
    from voicevox_core.blocking import Onnxruntime,OpenJtalk,Synthesizer,VoiceModelFile
    V=CACHE+'/voicevox/';ort=Onnxruntime.load_once(filename=glob.glob(V+'voicevox_onnxruntime*/lib/libvoicevox_onnxruntime.so*')[0]);syn=Synthesizer(ort,OpenJtalk(glob.glob(V+'open_jtalk_dic*/')[0].rstrip('/')))
    for f in sorted({STY[l['style']]['file'] for l in ls}):
        with VoiceModelFile.open(V+'0.16.4/'+f) as m:syn.load_voice_model(m)
    for l in ls:
        st=l['style'];q=syn.create_audio_query(l['say'],st);sp=l.get('speed',1);q.speed_scale=sp;q.pitch_scale=l.get('pitch',0);q.intonation_scale=l.get('intonation',1);q.pre_phoneme_length=.02;q.post_phoneme_length=.05
        f=f"{ROOT}/voice/{l['id']}.wav";open(f,'wb').write(syn.synthesis(q,st));w=wave.open(f);d=w.getnframes()/w.getframerate();t=q.pre_phoneme_length;ph=[]
        for a in q.accent_phrases:
            for m in a.moras:
                c=(m.consonant_length or 0)/sp;v=m.vowel_length/sp;ph.append([round(t+c,3),round(t+c+v,3),m.vowel,m.text]);t+=c+v
            if a.pause_mora:t+=(a.pause_mora['vowel_length'] if isinstance(a.pause_mora,dict) else a.pause_mora.vowel_length)/sp
        vo[l['id']]=dict(d=round(d,3),ph=ph,sig=sig(l));print(f"{l['id']}  {d:.2f} s  heard as: {''.join(p[3] for p in ph)}   ({STY[st]['who']})")
KOK='af_alloy af_aoede af_bella af_heart af_jessica af_kore af_nicole af_nova af_river af_sarah af_sky am_adam am_echo am_eric am_fenrir am_liam am_michael am_onyx am_puck am_santa bf_alice bf_emma bf_isabella bf_lily bm_daniel bm_fable bm_george bm_lewis'.split()
def kokoro(ls):
    import sherpa_onnx
    d=CACHE+'/kokoro/kokoro-multi-lang-v1_0/';t=sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(kokoro=sherpa_onnx.OfflineTtsKokoroModelConfig(model=d+'model.onnx',voices=d+'voices.bin',tokens=d+'tokens.txt',data_dir=d+'espeak-ng-data',lexicon=d+'lexicon-us-en.txt,'+d+'lexicon-gb-en.txt',lang='en-us'),num_threads=2)))
    for l in ls:
        if l['voice'] not in KOK:sys.exit(f"no English voice is called {l['voice']}. Choose: {' '.join(KOK)}")
        g=t.generate(l['say'],sid=KOK.index(l['voice']),speed=l.get('speed',1));x=np.array(g.samples);tmp=f"{ROOT}/voice/.tmp.wav"
        with wave.open(tmp,'wb') as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(g.sample_rate);w.writeframes((np.clip(x,-1,1)*32767).astype(np.int16).tobytes())
        recorded(l,tmp,l['voice'])
def recorded(l,src,who):
    f=f"{ROOT}/voice/{l['id']}.wav";st='silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.03'
    to48(src,f,f"aresample=48000,{st},areverse,{st},areverse"+(f",rubberband=pitch={2**(l.get('pitch',0)/12):.5f}" if l.get('pitch') and l.get('file') else ''));d,ph=flaps(f);vo[l['id']]=dict(d=d,ph=ph,sig=sig(l));print(f"{l['id']}  {d:.2f} s  ({who})")
def fail(l,m):sys.exit(f"line {l['id']}: {m}")
A,B=[],[]
for l in todo:
    if l.get('file'):
        p=os.path.join(ROOT,l['file'])
        if not os.path.exists(p):fail(l,'the recording is missing: '+l['file'])
        recorded(l,p,'your recording')
    elif l.get('voice'):B.append(l)
    elif 'style' in l:
        if l['style'] not in STY:fail(l,f"no voice has the number {l['style']} (see references/voices.md)")
        A.append(l)
    else:fail(l,'needs "style" (Japanese), "voice" (English) or "file" (your recording)')
if A:voicevox(A)
if B:kokoro(B)
for k in list(vo):
    if k not in {l['id'] for l in lines}:del vo[k]
json.dump(vo,open(VJ,'w'),ensure_ascii=False,separators=(',',':'));print(len(todo),'lines spoken,',len(lines)-len(todo),'already done')

#!/usr/bin/env python3
"""One tool for one episode. Run it inside the episode folder.

  python3 studio.py setup                 get everything ready (packages, 3D models, voices). Safe to run again
  python3 studio.py voice [line ids]      speak the lines (only new or changed ones)
  python3 studio.py build                 put the film together and check names and times
  python3 studio.py sheet [shots]         small pictures of every shot -> out/sheet.jpg   (look at this often)
  python3 studio.py still shot [seconds]  one sharp picture -> out/stills/
  python3 studio.py sound                 music, effects and voices -> out/sound/master.wav
  python3 studio.py preview [shots]       fast small film with sound -> out/preview.mp4
  python3 studio.py render                the real film, shot by shot (can be stopped and started again)
  python3 studio.py finish                join shots and sound -> out/<name>.mp4 and subtitle files
  python3 studio.py check                 length, size, loudness, flashing, black frames, picture sheet
  python3 studio.py short shot,shot,...   vertical 1080x1920 clip for Shorts -> out/short_<n>.mp4
  python3 studio.py thumb                 thumbnail pictures and out/thumbnail.jpg
  python3 studio.py publish               a folder with everything for YouTube -> out/publish/

  Options: --size 2560x1440  --fps 60  --workers 2  --style flat|night  --season snow|spring|summer|autumn  --redo shots|all"""
import hashlib,json,os,re,shutil,subprocess,sys,time,urllib.request
from concurrent.futures import ThreadPoolExecutor
ROOT=os.path.dirname(os.path.abspath(__file__));os.chdir(ROOT);CACHE=os.environ.get('ANIME_STUDIO_CACHE') or os.path.expanduser('~/.cache/anime-series-studio');VENV=CACHE+'/venv';PY=VENV+'/bin/python'
argv=sys.argv[1:];A={};P=[];i=0
while i<len(argv):
    if argv[i].startswith('--'):
        nxt=argv[i+1] if i+1<len(argv) and not argv[i+1].startswith('--') else None;A[argv[i][2:]]=nxt or '1';i+=2 if nxt else 1
    else:P.append(argv[i]);i+=1
CMD=P.pop(0) if P else 'help'
GH='https://github.com/';RAW='https://raw.githubusercontent.com/';VRM=RAW+'madjin/vrm-samples/e16eb187100149a315ad92c3c9968f1d5baa6c7d/vroid/beta/'
MODELS={'HairSample_Male':'7aeca142dabbc26ba0f5b9c998c8f3cb6df341287d67788427ac837223785a3f','Sakurada_Fumiriya':'d8fb05f33e377df028cb6b9d58c441ce68326c41fa23f6c735d40c65ae3dc710','Sendagaya_Shibu':'b7bcad5e5890abc4d7c65f9afc31da2445db03197d44f1ec10447f9db5abeaff','Darkness_Shibu':'0b50573d2d054d98c0a6fc5a5ce872e1b2c8bff8718476ff72a9a68c48674fd8'}
def die(m):sys.exit('STOP: '+m)
def run(c,**k):
    r=subprocess.run(c,**k)
    if r.returncode:die('this step failed: '+' '.join(map(str,c))[:200])
    return r
def out(c):return subprocess.run(c,capture_output=True,text=True).stdout.strip()
def sha(f):
    h=hashlib.sha256()
    with open(f,'rb') as b:
        for x in iter(lambda:b.read(1<<20),b''):h.update(x)
    return h.hexdigest()
def get(url,dst,want=None):
    if os.path.exists(dst) and (not want or sha(dst)==want):return dst
    os.makedirs(os.path.dirname(dst),exist_ok=True);t=dst+'.part'
    for k in range(4):
        try:
            with urllib.request.urlopen(url,timeout=60) as r,open(t,'wb') as f:shutil.copyfileobj(r,f,1<<20)
            break
        except Exception as e:
            if k==3:die(f'could not download {url} ({e}). Is this address allowed by the network settings?')
            time.sleep(2*2**k)
    if want and sha(t)!=want:die('the downloaded file is not the expected one: '+url)
    os.replace(t,dst);print('  got',os.path.basename(dst),f'{os.path.getsize(dst)/1e6:.0f} MB');return dst
def lines():return json.load(open('src/episode/lines.json'))
def code():return ''.join(open(f'src/{d}/{f}').read() for d in ('episode','engine') if os.path.isdir('src/'+d) for f in sorted(os.listdir('src/'+d)) if f.endswith('.js'))
def models_used():
    e=''.join(open('src/episode/'+f).read() for f in os.listdir('src/episode') if f.endswith('.js'));u={m for m in re.findall(r"model:\s*['\"](\w+)",e)}
    if 'makeRen' in e:u.add('HairSample_Male')
    if 'makeKuro' in e:u.add('Sakurada_Fumiriya')
    if 'makeHero' in e and not re.search(r'model:',e):u.add('Sendagaya_Shibu')
    return u
# ---------------------------------------------------------------- setup
def setup():
    for t,w in (('node','Node.js 18 or newer'),('npm','npm'),('ffmpeg','ffmpeg')):
        if not shutil.which(t):die(f'{w} is missing')
    if not os.path.isdir('node_modules/three') or not os.path.isdir('node_modules/esbuild'):
        print('packages ...');run(['npm','ci' if os.path.exists('package-lock.json') else 'install','--no-audit','--no-fund','--loglevel=error'])
    if not os.path.exists('node_modules/playwright'):
        g=out(['npm','root','-g'])+'/playwright'
        if os.path.isdir(g):os.symlink(g,'node_modules/playwright')
        else:run(['npm','install','--no-save','--no-audit','--no-fund','playwright']);run(['npx','playwright','install','chromium'])
    if not os.path.exists(PY):print('sound tools ...');run([sys.executable,'-m','venv',VENV])
    if subprocess.run([PY,'-c','import numpy,scipy'],capture_output=True).returncode:run([PY,'-m','pip','install','-q','--disable-pip-version-check','numpy','scipy'])
    os.makedirs('assets',exist_ok=True)
    def model(m):
        l=f'assets/{m}.vrm'
        if os.path.exists(l):return
        if m not in MODELS:die(f'the model file assets/{m}.vrm is missing. Put your own VRM file there, or use one of: {", ".join(MODELS)}')
        f=get(VRM+m+'.vrm',f'{CACHE}/models/{m}.vrm',MODELS[m]);
        if os.path.islink(l):os.unlink(l)
        os.symlink(f,l)
    with ThreadPoolExecutor(4) as x:list(x.map(model,sorted(models_used())))
    L=lines()
    if any('style' in l for l in L):
        V=CACHE+'/voicevox/';sty=json.load(open('sound/voices.json'))['voicevox'];bad=[l['id'] for l in L if 'style' in l and str(l['style']) not in sty]
        if bad:die('unknown voice number in lines '+' '.join(bad))
        import platform
        if subprocess.run([PY,'-c','import voicevox_core'],capture_output=True).returncode:
            arch={'x86_64':'x86_64','aarch64':'aarch64'}.get(platform.machine())
            tag=f'manylinux_2_34_{arch}' if sys.platform=='linux' and arch else 'macosx_11_0_arm64' if sys.platform=='darwin' else None
            if not tag:die('Japanese voices need Linux or a Mac. Use "file" recordings instead')
            run([PY,'-m','pip','install','-q','--disable-pip-version-check',GH+f'VOICEVOX/voicevox_core/releases/download/0.16.4/voicevox_core-0.16.4-cp310-abi3-{tag}.whl'])
        def ort():
            if any(d.startswith('voicevox_onnxruntime') and os.path.isdir(V+d) for d in (os.listdir(V) if os.path.isdir(V) else [])):return
            n='linux-x64' if platform.machine()=='x86_64' else 'linux-arm64' if sys.platform=='linux' else 'osx-arm64'
            t=get(GH+f'VOICEVOX/onnxruntime-builder/releases/download/voicevox_onnxruntime-1.17.3/voicevox_onnxruntime-{n}-1.17.3.tgz',f'{V}ort.tgz','72b5287fdd48dc833a9929f6e9e3826e793b54ce1202181be93f63823a222f58' if n=='linux-x64' else None);run(['tar','xzf',t,'-C',V])
        def dic():
            if not os.path.isdir(V+'open_jtalk_dic_utf_8-1.11'):run(['tar','xzf',get(GH+'r9y9/open_jtalk/releases/download/v1.11.1/open_jtalk_dic_utf_8-1.11.tar.gz',V+'dic.tgz','fe6ba0e43542cef98339abdffd903e062008ea170b04e7e2a35da805902f382a'),'-C',V])
        with ThreadPoolExecutor(4) as x:
            j=[x.submit(ort),x.submit(dic)]+[x.submit(get,RAW+'VOICEVOX/voicevox_vvm/0.16.4/vvms/'+f,V+'0.16.4/'+f) for f in sorted({sty[str(l['style'])]['file'] for l in L if 'style' in l})]
            for k in j:k.result()
    if any('voice' in l for l in L):
        if subprocess.run([PY,'-c','import sherpa_onnx'],capture_output=True).returncode:run([PY,'-m','pip','install','-q','--disable-pip-version-check','sherpa-onnx'])
        if not os.path.isdir(CACHE+'/kokoro/kokoro-multi-lang-v1_0'):print('English voices (about 330 MB) ...');run(['tar','xjf',get(GH+'k2-fsa/sherpa-onnx/releases/download/tts-models/kokoro-multi-lang-v1_0.tar.bz2',CACHE+'/kokoro/k.tar.bz2'),'-C',CACHE+'/kokoro'])
    print('ready')
def ready():
    if not os.path.isdir('node_modules/three') or not os.path.exists(PY) or any(not os.path.exists(f'assets/{m}.vrm') for m in models_used()):setup()
# ---------------------------------------------------------------- build
def look():return [x for k in ('style','season') if k in A for x in ('--'+k,A[k])]
def node(*a,**k):return ['node','--expose-gc','render.mjs',*map(str,a),*look()]
def build(quiet=False):
    ready();os.makedirs('out',exist_ok=True);new=f'out/film.new{os.getpid()}.js';run(['npx','esbuild','src/engine/main.js','--bundle',f'--outfile={new}','--log-level=warning'])
    h=hashlib.md5(open(new,'rb').read()+' '.join(look()).encode()).hexdigest()
    old=open('out/build.txt').read() if os.path.exists('out/build.txt') and os.path.exists('out/meta.json') and os.path.exists('out/film.js') else ''
    tm=f'out/meta.new{os.getpid()}.json'
    if h!=old:
        if rendering():die('the final render is running and uses the current film. Wait for it, or stop it first')
        os.replace(new,'out/film.js');r=subprocess.run(node('--meta',tm,'--w',320,'--h',180),capture_output=True,text=True)
        if r.returncode or not os.path.exists(tm):die('the film does not start:\n'+(r.stdout+r.stderr)[-1500:])
        print('\n'.join(x for x in r.stdout.split('\n') if 'note:' in x or 'rror' in x));os.replace(tm,'out/meta.json');open('out/build.txt','w').write(h)
    else:os.remove(new)
    m=meta()
    if not quiet:
        print(f"{len(m['cuts'])} shots, {m['total']:.2f} seconds, {len(m['vo'])} lines, {len(m['events'])} sound events")
        for c in m['cuts']:print(f"  {c[1]:7.2f}  {c[0]:12} {c[2]:5.2f} s  "+' '.join(v['id'] for v in m['vo'] if c[1]<=v['t']<c[1]+c[2]))
        vj=json.load(open('src/episode/vo.json'));miss=[l['id'] for l in lines() if l['id'] not in vj]
        if miss:print('not spoken yet (length is a guess):',' '.join(miss))
    return m
def meta():return json.load(open('out/meta.json'))
def pick(m,thumbs=False):
    ids=[x for p in P for x in p.split(',') if x];al=[c[0] for c in m['cuts']+(m['thumbs'] if thumbs else [])];bad=[x for x in ids if x not in al]
    if bad:die(f"no shot is called {' '.join(bad)}. Shots: {' '.join(al)}")
    return ids or [c[0] for c in m['cuts']]
def ram():
    try:return int(re.search(r'MemAvailable:\s+(\d+)',open('/proc/meminfo').read())[1])/1e6
    except Exception:return 8
def workers(px):
    n=min((os.cpu_count() or 2),3,int(ram()//(2.6 if px>2.5e6 else 1.9 if px>1e6 else 1.2)));return max(1,int(A.get('workers') or n))
def size(d):
    s=A.get('size',d)
    if not re.fullmatch(r'\d+x\d+',s):die('--size looks like 1920x1080')
    return [int(x) for x in s.split('x')]
def rendering():
    for r,_,fs in os.walk('out'):
        for f in fs:
            if f.startswith('progress_') and time.time()-os.path.getmtime(os.path.join(r,f))<40:return True
    return False
def queue(ids,W,H,fps,folder,extra=(),yuv=True):
    """several browsers share the list of shots; a stopped render goes on where it was"""
    os.makedirs(folder,exist_ok=True)
    for f in os.listdir(folder):
        p=f'{folder}/{f}'
        if f.startswith('claim_') and os.path.isdir(p):os.rmdir(p)
        if f.startswith('progress_'):os.remove(p)
    todo=[i for i in ids if not os.path.exists(f'{folder}/{i}.mp4')]
    if not todo:return
    dur={c[0]:c[2] for c in meta()['cuts']+meta()['thumbs']};todo.sort(key=lambda i:-dur[i]);n=min(workers(W*H),len(todo));print(f'{len(todo)} shots with {n} worker'+'s'*(n>1),flush=True);t0=time.time()
    def work(k):
        time.sleep(k*2)
        for _ in range(4):
            with open(f'{folder}/log_{k}.txt','a') as lg:
                if subprocess.run(node('--shots',','.join(todo),'--w',W,'--h',H,'--fps',fps,'--queue',*(['--yuv','1'] if yuv else []),'--out',folder,*extra),stdout=lg,stderr=lg).returncode==0:return
            time.sleep(3)
    with ThreadPoolExecutor(n) as x:
        f=[x.submit(work,k) for k in range(n)];last=-1
        while not all(j.done() for j in f):
            time.sleep(1);d=[i for i in todo if os.path.exists(f'{folder}/{i}.mp4')]
            if len(d)!=last:last=len(d);s=sum(dur[i] for i in d);al=sum(dur[i] for i in todo);print(f'  {last}/{len(todo)} shots, {(time.time()-t0)/60:.1f} min'+(f', about {(time.time()-t0)/60*(al-s)/s:.0f} min left' if s and s<al else ''),flush=True)
    for f in os.listdir(folder):
        if f.startswith('progress_'):os.remove(f'{folder}/{f}')
    miss=[i for i in todo if not os.path.exists(f'{folder}/{i}.mp4')]
    if miss:die(f"not finished: {' '.join(miss)}. Look at {folder}/log_0.txt, then run the same command again")
def join(ids,folder,dst,audio=None,crf=None):
    l=folder+'/list.txt';open(l,'w').write(''.join(f"file '{os.path.abspath(folder)}/{i}.mp4'\n" for i in ids))
    v=['-c:v','libx264','-preset','slow','-crf',str(crf),'-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709'] if crf else ['-c:v','copy']
    run(['ffmpeg','-loglevel','error','-y','-f','concat','-safe','0','-i',l,*(['-i',audio,'-map','0:v','-map','1:a','-c:a','aac','-b:a','320k','-ar','48000'] if audio else []),*v,'-movflags','+faststart',dst])
# ---------------------------------------------------------------- looking
def sheet():
    m=build(True);ids=pick(m,True);d='out/sheets';os.makedirs(d,exist_ok=True);fps=A.get('fps','2');n=min(workers(0),2,len(ids));cols=6
    g=[ids[k::n] for k in range(n)]
    with ThreadPoolExecutor(n) as x:
        r=list(x.map(lambda s:subprocess.run(node('--shots',','.join(s),'--w',960,'--h',540,'--s',2,'--fps',fps,'--sheet',cols,'--sw',400,'--out',d),capture_output=True,text=True),g))
    for q in r:
        if q.returncode or 'rror' in q.stdout:print((q.stdout+q.stderr)[-1500:])
    ids=[i for i in ids if os.path.exists(f'{d}/{i}.jpg')];W=cols*404-4
    # several pages, so that every page can be read
    import math
    hs=[int(out(['ffprobe','-v','0','-show_entries','stream=height','-of','csv=p=0',f'{d}/{i}.jpg']) or 0)+34 for i in ids];pages=[[]];h=0
    for k,x in enumerate(hs):
        if h+x>1900 and pages[-1]:pages.append([]);h=0
        pages[-1].append(k);h+=x
    for old in [x for x in os.listdir('out') if re.fullmatch(r'sheet_\d+\.jpg',x)]:os.remove('out/'+old)
    for n_,pg in enumerate(pages,1):
        c=['ffmpeg','-loglevel','error','-y'];f=''
        for j,k in enumerate(pg):c+=['-i',f'{d}/{ids[k]}.jpg'];f+=f'[{j}]pad={W}:ih+34:0:34:0x101828[p{j}];'
        f+=''.join(f'[p{j}]' for j in range(len(pg)))+(f'vstack={len(pg)}' if len(pg)>1 else 'null')+'[o]';run(c+['-filter_complex',f,'-map','[o]','-q:v','3','-update','1',f'out/sheet_{n_}.jpg']);print(f'out/sheet_{n_}.jpg  from top to bottom: '+', '.join(ids[k] for k in pg))
    print(f'{fps} pictures per second, {cols} in a row, read from left to right')
def still():
    m=build(True)
    if not P:die('which shot? python3 studio.py still shot 1.2')
    t=float(P.pop()) if len(P)>1 else 0.5;s=pick(m,True)[0];W,H=size('1600x900');run(node('--shots',s,'--w',W,'--h',H,'--fps',30,'--from',t,'--to',t+.02,'--sheet',1,'--out','out/stills'));d=f'out/stills/{s}_{t:.2f}.jpg';os.replace(f'out/stills/{s}.jpg',d);print(d)
# ---------------------------------------------------------------- sound
def voice():ready();setup();run([PY,'sound/voice.py',*P]);P.clear();build()
def sound():build(True);run([PY,'sound/mix.py']);run([PY,'sound/check.py'])
def fresh_sound():
    f='out/sound/master.wav';src=['out/meta.json','sound/mix.py','src/episode/lines.json']+['voice/'+x for x in os.listdir('voice') if x.endswith('.wav')]+[x for x in ['src/episode/music.py'] if os.path.exists(x)]
    if not os.path.exists(f) or any(os.path.getmtime(s)>os.path.getmtime(f) for s in src):sound()
    return f
# ---------------------------------------------------------------- films
def cutsound(m,ids,dst):
    """the sound of some shots only, put one after the other"""
    t={c[0]:c for c in m['cuts']};f=''.join(f"[0:a]atrim={t[i][1]:.4f}:{t[i][1]+t[i][2]:.4f},asetpts=PTS-STARTPTS,afade=t=in:d=0.01,afade=t=out:st={t[i][2]-.01:.4f}:d=0.01[a{k}];" for k,i in enumerate(ids))+''.join(f'[a{k}]' for k in range(len(ids)))+f'concat=n={len(ids)}:v=0:a=1[o]'
    run(['ffmpeg','-loglevel','error','-y','-i','out/sound/master.wav','-filter_complex',f,'-map','[o]',dst+'.wav'])
    r=subprocess.run(['ffmpeg','-hide_banner','-i',dst+'.wav','-af','ebur128','-f','null','-'],capture_output=True,text=True).stderr.split('Summary:')[-1];g=re.search(r'I:\s+(-?[\d.]+)',r);g=-14-float(g[1]) if g else 0
    run(['ffmpeg','-loglevel','error','-y','-i',dst+'.wav','-af',f'volume={min(12,g):.2f}dB,aresample=192000,alimiter=limit=0.80:attack=1.5:release=70:level=0,aresample=48000','-c:a','pcm_s24le',dst]);os.remove(dst+'.wav');return dst
def preview():
    m=build(True);ids=pick(m);fresh_sound();W,H=size('960x540');fps=A.get('fps','20');d='out/pv_'+open('out/build.txt').read()[:8]+f'_{W}_{fps}'
    queue(ids,W,H,fps,d,('--s',2,'--crf',20));whole=len(ids)==len(m['cuts']);join(ids,d,'out/preview.mp4','out/sound/master.wav' if whole else cutsound(m,ids,'out/sound/part.wav'));print('out/preview.mp4')
def shots_dir(W,H,fps):return f'out/shots_{W}x{H}_{fps}'+''.join('_'+A[k] for k in ('style','season') if k in A)
def render():
    m=build(True);ids=pick(m);W,H=size('2560x1440');fps=int(A.get('fps','60'));d=shots_dir(W,H,fps);os.makedirs(d,exist_ok=True);b=open('out/build.txt').read();sf=d+'/built.json';st=json.load(open(sf)) if os.path.exists(sf) else {}
    if W%2 or H%2:die('the size needs even numbers')
    if A.get('redo'):
        o=f'{d}/old_{int(time.time())}';os.makedirs(o)
        for i in ([c[0] for c in m['cuts']] if A['redo']=='all' else A['redo'].split(',')):
            if os.path.exists(f'{d}/{i}.mp4'):os.replace(f'{d}/{i}.mp4',f'{o}/{i}.mp4')
    old=[i for i in ids if os.path.exists(f'{d}/{i}.mp4') and st.get(i)!=b]
    if old:print('kept from an earlier version of the film:',' '.join(old),'\n  if you changed them: python3 studio.py render --redo',','.join(old))
    todo=[c for c in m['cuts'] if c[0] in ids and not os.path.exists(f'{d}/{c[0]}.mp4')];mins=sum(c[2] for c in todo)*fps*(.3+1.7*W*H/3.69e6)/60/workers(W*H)
    if todo:print(f'this takes about {max(1,round(mins))} minutes on a computer with 4 processors and no graphics card',flush=True)
    for i in ids:
        if not os.path.exists(f'{d}/{i}.mp4'):st[i]=b
    json.dump(st,open(sf,'w'));queue(ids,W,H,fps,d,('--crf',12))
    print('all shots are ready. Next: python3 studio.py finish')
def slug(m):return re.sub(r'[^a-z0-9]+','-',f"{m['config'].get('series','')} e{m['config'].get('episode',1)} {m['config'].get('title','film')}".lower()).strip('-')
def srt(m,key,dst):
    f=lambda t:'%02d:%02d:%02d,%03d'%(t//3600,t//60%60,t%60,round(t%1*1000)%1000);S=[s for s in m['subs'] if s.get(key)]
    if S:open(dst,'w').write('\n'.join(f"{k}\n{f(max(0,s['a']))} --> {f(s['b'])}\n{s[key]}\n" for k,s in enumerate(S,1)))
    return bool(S)
def finish():
    m=build(True);a=fresh_sound();W,H=size('2560x1440');d=shots_dir(W,H,int(A.get('fps','60')));ids=[c[0] for c in m['cuts']];miss=[i for i in ids if not os.path.exists(f'{d}/{i}.mp4')]
    if miss:die('these shots are not rendered yet: '+' '.join(miss))
    f=f'out/{slug(m)}.mp4';join(ids,d,f,a);mb=os.path.getsize(f)/1e6;lim=float(A.get('maxmb','380'))
    if mb>lim:print(f'{mb:.0f} MB is too big to send, making it smaller ...',flush=True);join(ids,d,f,a,crf=16);mb=os.path.getsize(f)/1e6
    srt(m,'en',f'out/{slug(m)}_en.srt');srt(m,'jp',f'out/{slug(m)}_ja.srt');print(f, f'{mb:.0f} MB');check()
def probe(f):
    j=json.loads(out(['ffprobe','-v','0','-show_streams','-show_format','-of','json',f]));v=next(s for s in j['streams'] if s['codec_type']=='video');n,d=v['r_frame_rate'].split('/');return dict(w=v['width'],h=v['height'],fps=round(int(n)/int(d),3),d=float(j['format']['duration']),vd=float(v.get('duration',0)),audio=any(s['codec_type']=='audio' for s in j['streams']))
def check():
    m=meta();f=P[0] if P else f'out/{slug(m)}.mp4'
    if not os.path.exists(f):die(f+' does not exist yet')
    i=probe(f);ok=lambda c:'ok  ' if c else 'LOOK';full=not P;print(ok(not full or abs(i['vd']-m['total'])<.1),f"length {i['vd']:.2f} s"+(f" (plan {m['total']:.2f})" if full else ''));print(ok(i['audio']),f"picture {i['w']}x{i['h']}, {i['fps']} frames per second, sound {'yes' if i['audio'] else 'NO'}")
    r=subprocess.run(['ffmpeg','-hide_banner','-i',f,'-vf','scale=320:-2,blackdetect=d=0.05:pix_th=0.06','-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr;s=r.split('Summary:')[-1]
    try:l=float(re.search(r'I:\s+(-?[\d.]+)',s)[1]);pk=float(re.search(r'Peak:\s+(-?[\d.]+)',s)[1]);print(ok(abs(l+14)<1.2),f'loudness {l} LUFS (YouTube: -14)');print(ok(pk<-.8),f'loudest peak {pk} dB (under -1)')
    except Exception:print('LOOK no loudness found')
    bl=re.findall(r'black_start:([\d.]+) black_end:([\d.]+)',r);print(ok(not bl),'black frames:',', '.join(f'{a}-{b} s' for a,b in bl) or 'none')
    print(out([PY,'sound/flash.py',f]))
    n=30;run(['ffmpeg','-loglevel','error','-y','-i',f,'-vf',f"fps={n/i['vd']:.5f},scale=400:-2,tile=6x5:padding=4",'-frames:v','1','-q:v','3','-update','1','out/final_sheet.jpg']);print('look at out/final_sheet.jpg')
def short():
    m=build(True)
    if not P:die('which shots? python3 studio.py short clash,after')
    ids=pick(m);fresh_sound();W,H=size('1080x1920');fps=int(A.get('fps','60'));d=shots_dir(W,H,fps)+'_'+open('out/build.txt').read()[:8];queue(ids,W,H,fps,d,('--crf',14));k=1
    while os.path.exists(f'out/short_{k}.mp4'):k+=1
    join(ids,d,f'out/short_{k}.mp4',cutsound(m,ids,'out/sound/short.wav'));L=sum(c[2] for c in m['cuts'] if c[0] in ids);print(f'out/short_{k}.mp4  {L:.1f} s');P[:]=[f'out/short_{k}.mp4'];check()
# ---------------------------------------------------------------- thumbnail and package
def thumb():
    m=build(True);ids=[c[0] for c in m['thumbs']]
    if not ids:die('add thumb({...}) pictures to shots.js first')
    run(node('--shots',','.join(ids),'--w',2560,'--h',1440,'--fps',2,'--s',4,'--sheet',1,'--out','thumb'))
    run(['node','thumb/shot.mjs','out/thumbnail.png']);run(['ffmpeg','-loglevel','error','-y','-i','out/thumbnail.png','-q:v','2','-update','1','out/thumbnail.jpg']);print('out/thumbnail.jpg',os.path.getsize('out/thumbnail.jpg')//1024,'KB (limit 2048). Words and layout: thumb/thumb.html')
def publish():
    m=build(True);d='out/publish';os.makedirs(d,exist_ok=True);s=slug(m);miss=[]
    for f in (f'{s}.mp4',f'{s}_en.srt',f'{s}_ja.srt','thumbnail.jpg',*[x for x in os.listdir('out') if re.fullmatch(r'short_\d+\.mp4',x)]):
        if os.path.exists('out/'+f):shutil.copy2('out/'+f,d+'/'+f)
        elif 'srt' not in f:miss.append(f)
    V=json.load(open('sound/voices.json'))['voicevox'];cr=sorted({V[str(l['style'])]['credit'] for l in lines() if 'style' in l});c=m['config'];t=d+'/title_and_description.txt'
    ch=[(0,'Start')]+[(x[1],x[0]) for x in m['cuts'][1:]];info=f"""TITLE (choose one, under 60 letters is best)
{c.get('title','').title()} | {c.get('series','')} Episode {c.get('episode',1)}
WRITE HERE: a second title that asks a question or shows the danger

DESCRIPTION
WRITE HERE: two sentences about the story, without the ending.

{c.get('series','')}, Episode {c.get('episode',1)}: {c.get('title','').title()}
Subtitles: English

Next episode: WRITE HERE

Credits
"""+(''.join(x+'\n' for x in cr))+"""3D base models: VRoid sample models (CC0)
Story, animation, music and sound: made for this series

#anime #animation #originalanime

TAGS
anime, anime series, 3d animation, original anime, episode """+str(c.get('episode',1))+"""

UPLOAD SETTINGS
Subtitles: add the _en.srt file (English)"""+(' and the _ja.srt file (Japanese)' if os.path.exists(f'out/{s}_ja.srt') else '')+"""
Altered or synthetic content: Yes when the voices are made by a computer
Playlist: """+str(c.get('series',''))+"""
Audience: choose honestly. Fights with swords are normally "not made for kids"
Flashing light: if studio.py check says LOOK for flashes, use less flash and less shake before the upload
"""
    if not os.path.exists(t):open(t,'w').write(info);print(t,'was made from the template: fill in the WRITE HERE lines')
    if miss:print('not there yet:',' '.join(miss))
    print(d+':',', '.join(sorted(os.listdir(d))))
F=dict(setup=setup,voice=voice,build=build,sheet=sheet,still=still,sound=sound,preview=preview,render=render,finish=finish,check=check,short=short,thumb=thumb,publish=publish)
if __name__=='__main__':
    if CMD not in F:print(__doc__);sys.exit(0 if CMD in('help','-h') else 1)
    try:F[CMD]()
    except BrokenPipeError:pass

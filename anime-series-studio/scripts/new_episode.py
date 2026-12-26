#!/usr/bin/env python3
"""Make the folder for a new episode.
   python3 new_episode.py <folder> [--from starter|moon-fight|<older episode folder>] [--series "Name"] [--episode 2] [--title "THE TITLE"]
   With an older episode folder, the cast, the look and your own changes to the engine come along."""
import json,os,re,shutil,sys
S=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));a=sys.argv[1:];O={'from':'starter'};P=[]
while a:
    x=a.pop(0)
    if x.startswith('--'):O[x[2:]]=a.pop(0) if a else ''
    else:P.append(x)
if not P:sys.exit(__doc__)
d=os.path.abspath(P[0])
if os.path.exists(d) and os.listdir(d):sys.exit(f'{d} is not empty. Choose a new folder name')
if d.startswith(S+os.sep):sys.exit('Do not make episodes inside the skill folder. Choose a folder in your own project')
skip=shutil.ignore_patterns('node_modules','out','assets','__pycache__','*.wav','thumb*.jpg','.DS_Store');f=O['from']
if f in('starter','moon-fight'):
    shutil.copytree(S+'/assets/project',d,ignore=shutil.ignore_patterns('node_modules','out','__pycache__'),dirs_exist_ok=True)
    if f=='moon-fight':
        for x in os.listdir(S+'/assets/examples/moon-fight'):
            shutil.copy(f'{S}/assets/examples/moon-fight/{x}',f'{d}/thumb/thumb.html' if x=='thumb.html' else f'{d}/src/episode/{x}')
else:
    if not os.path.exists(f+'/src/episode/shots.js'):sys.exit('there is no episode in '+f)
    shutil.copytree(f,d,ignore=skip,dirs_exist_ok=True)
c=d+'/src/episode/config.js';t=open(c).read();q=lambda v:json.dumps(v,ensure_ascii=False)
for k,v in (('series',O.get('series')),('title',O.get('title'))):
    if v:t=re.sub(rf"(\b{k}:)('[^']*'|\"[^\"]*\")",lambda m:m[1]+q(v),t,count=1)
if O.get('episode'):t=re.sub(r'(\bepisode:)\d+',lambda m:m[1]+str(int(O['episode'])),t,count=1)
open(c,'w').write(t);print(f'made {d}\nnext:  cd {d} && python3 studio.py setup')

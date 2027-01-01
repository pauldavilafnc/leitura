import json,os,soundfile as sf,numpy as np
from kokoro import KPipeline
F=json.load(open('falas.json')); P=KPipeline(lang_code='p')
for v in ['pf_dora','pm_alex','pm_santa']:
    os.makedirs(f'saida/{v}',exist_ok=True)
    for f,t in F.items(): sf.write(f'saida/{v}/{f}.wav',np.concatenate([a for _,_,a in P(t,voice=v,speed=.82)]),24000)

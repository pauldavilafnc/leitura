import sys,re,soundfile as sf,numpy as np
from kokoro import KPipeline
R=re.search(r"REF='(.*?)'",open('gerar.py').read()).group(1); v=sys.argv[1]
a=np.concatenate([x for _,_,x in KPipeline(lang_code='p')(R,voice=v,speed=.86)]); sf.write(f'ref-{v}.wav',a,24000)

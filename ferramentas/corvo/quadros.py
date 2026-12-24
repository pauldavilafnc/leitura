import subprocess,numpy as np,sys
from PIL import Image
W,H,N=440,528,9
for p in ['ola','busto','lendo','curioso','feliz']:
    S=Image.new('RGBA',(W*N,H))
    for f in range(N):
        subprocess.run(['nice','./corvo',p,str(f),str(W),str(H),'3',f'/tmp/q_{p}.rgba'],check=True)
        S.paste(Image.fromarray(np.fromfile(f'/tmp/q_{p}.rgba',np.uint8).reshape(H,W,4),'RGBA'),(f*W,0))
    S.save(f'{p}.png'); print(p,flush=True)

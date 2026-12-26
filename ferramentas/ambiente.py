# Chuva e lareira sintetizadas (sem gravação de ninguém), em laço sem emenda
import numpy as np, scipy.signal as S, scipy.io.wavfile as W
sr=48000; rng=np.random.default_rng(7)
def laco(x,n,c):  # mistura a sobra do fim com o começo
    t=np.linspace(0,1,c)[:,None]; y=x[:n].copy(); y[:c]=x[:c]*np.sqrt(t)+x[n:n+c]*np.sqrt(1-t); return y
def faixa(x,a,b,o=2): return S.sosfilt(S.butter(o,[a,b],'band',fs=sr,output='sos'),x,axis=0)
def rosa(n):
    w=rng.standard_normal((n,2)); b=[0.049922035,-0.095993537,0.050612699,-0.004408786]; a=[1,-2.494956002,2.017265875,-0.522189400]; return S.lfilter(b,a,w,axis=0)
N=60*sr; C=3*sr; M=N+C
# chuva: fundo contínuo + gotas perto
r=rosa(M); lento=1+.12*S.resample(rng.standard_normal(40),M)[:,None]
chuva=(faixa(r,350,7500,1)*1.0+faixa(r,90,350,1)*.55)*lento
g=np.zeros((M,2))
for _ in range(5200):
    i=rng.integers(0,M-2400); f=rng.uniform(1400,5200); d=int(rng.uniform(150,1100)); t=np.arange(d)/sr; p=rng.uniform(.15,.85); a=rng.uniform(.02,.16)**1.3
    s=a*np.sin(2*np.pi*f*t*(1-.25*t*sr/d))*np.exp(-t*sr/d*5); g[i:i+d,0]+=s*np.sqrt(1-p); g[i:i+d,1]+=s*np.sqrt(p)
chuva=chuva/np.std(chuva)*.07+g*.55
# lareira: sopro grave que oscila + estalos
r=rosa(M); osc=np.clip(1+.45*S.resample(rng.standard_normal(180),M),.2,2.2)[:,None]
fogo=faixa(r,45,420,1)*osc; fogo=fogo/np.std(fogo)*.055+faixa(r,900,5200,1)*.018*osc
e=np.zeros((M,2)); k=0
while k<M-6000:
    k+=int(rng.exponential(sr*.16)); 
    if k>=M-6000: break
    for _ in range(1 if rng.random()<.7 else rng.integers(2,7)):
        i=min(M-3000,k+int(rng.uniform(0,1800))); d=int(rng.uniform(60,900)); p=rng.uniform(.3,.7); a=rng.pareto(2.4)*.05
        s=min(a,.42)*rng.standard_normal(d)*np.exp(-np.arange(d)/d*7); s=S.lfilter([1],[1,-rng.uniform(.0,.7)],s); e[i:i+d,0]+=s*np.sqrt(1-p); e[i:i+d,1]+=s*np.sqrt(p)
fogo=fogo+faixa(e,300,9000,1)
for n,x in (('chuva',chuva),('lareira',fogo)):
    y=laco(x,N,C); y=np.tanh(y*1.1); W.write(f'{n}.wav',sr,(y/np.max(np.abs(y))*.8*32767).astype(np.int16))

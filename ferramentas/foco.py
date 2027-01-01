# Sons do Momento de foco, todos sintetizados (sem gravação de ninguém), em laço sem emenda. Uso: python3 ferramentas/foco.py pasta
import sys, numpy as np, scipy.signal as S, scipy.io.wavfile as W
sr=48000; rng=np.random.default_rng(21); saida=sys.argv[1]
def laco(x,n,c):
    t=np.linspace(0,1,c)[:,None]; y=x[:n].copy(); y[:c]=x[:c]*np.sqrt(t)+x[n:n+c]*np.sqrt(1-t); return y
def faixa(x,a,b,o=2): return S.sosfilt(S.butter(o,[a,b],'band',fs=sr,output='sos'),x,axis=0)
def baixa(x,f,o=2): return S.sosfilt(S.butter(o,f,'low',fs=sr,output='sos'),x,axis=0)
def rosa(n): return S.lfilter([0.049922035,-0.095993537,0.050612699,-0.004408786],[1,-2.494956002,2.017265875,-0.522189400],rng.standard_normal((n,2)),axis=0)
def lento(n,pontos,forca): return 1+forca*np.interp(np.arange(n),np.linspace(0,n,pontos),np.convolve(rng.standard_normal(pontos+2),[.25,.5,.25],'valid'))[:,None]
def igual(x): return x/np.std(x)
def guardar(nome,x,rms):
    x=x-np.mean(x,0); x=x/np.std(x)*10**(rms/20); p=np.max(np.abs(x)); x=np.tanh(x*1.05)/1.05 if p>.9 else x
    W.write(f'{saida}/{nome}.wav',sr,(np.clip(x,-.98,.98)*32767).astype(np.int16)); print(nome,len(x)/sr,'pico',round(float(p),2))
N=72*sr; C=4*sr; M=N+C; T=np.arange(M)/sr
# mar: ondas que chegam, quebram e recuam, em intervalos desiguais
r1,r2=igual(faixa(rosa(M),60,900,1)),igual(faixa(rosa(M),900,7000,1)); mar=r1*.25
i=0.
while i<M/sr:
    d=rng.uniform(8.5,12.5); p=rng.uniform(.35,.65); f=rng.uniform(.7,1); u=(T-i)/d; e=np.where((u>0)&(u<1.25),np.where(u<.42,(np.clip(u,0,1)/.42)**2.4,np.exp(-(np.clip(u,.42,9)-.42)*3.6)),0); esp=np.where((u>.34)&(u<1.25),np.minimum(1,(u-.34)/.1)*np.exp(-(u-.34)*3.1),0)
    L=np.stack([np.full(M,np.sqrt(1-p)),np.full(M,np.sqrt(p))],1); mar=mar+(r1*e[:,None]*.9+r2*esp[:,None]*.55)*L*1.4*f; i+=d*rng.uniform(.82,1)
guardar('mar',laco(mar,N,C),-23)
# vento: três faixas que se revezam, como ar passando por uma torre
v=sum(igual(faixa(rosa(M),a,b,2))*np.clip(lento(M,k,.75),.08,2.6)*g for a,b,k,g in ((110,300,14,1),(260,620,19,.62),(560,1300,25,.28),(1500,5000,17,.07)))
guardar('vento',laco(v,N,C),-25)
# riacho: água corrente e bolhas
a=igual(faixa(rosa(M),500,5200,1))*.5*lento(M,60,.12)+igual(faixa(rosa(M),120,420,1))*.28; g=np.zeros((M,2))
for _ in range(15000):
    k=rng.integers(0,M-6000); f=rng.uniform(380,1900); d=int(rng.uniform(900,5200)); t=np.arange(d)/sr; p=rng.uniform(.2,.8); s=rng.uniform(.05,.5)**1.6*np.sin(2*np.pi*(f*t+f*rng.uniform(.6,2.4)*t*t))*np.exp(-t*sr/d*5)*np.minimum(1,np.arange(d)/90); g[k:k+d,0]+=s*np.sqrt(1-p); g[k:k+d,1]+=s*np.sqrt(p)
guardar('riacho',laco(a*.42+g*1.25,N,C),-25)
# noite: grilos ao longe sobre um fundo quase parado
n_=igual(faixa(rosa(M),80,500,1))*.5*lento(M,16,.3)+igual(faixa(rosa(M),2500,7000,1))*.05; gr=np.zeros((M,2))
for f,per,pul,p,vol in ((4250,1.15,4,.25,.30),(4620,.86,3,.72,.22),(3900,1.62,6,.5,.16),(5100,.64,2,.9,.09)):
    k=rng.uniform(0,1)
    while k<M/sr-1:
        for j in range(pul):
            i=int((k+j*.036)*sr); d=int(.024*sr); t=np.arange(d)/sr; s=vol*np.sin(2*np.pi*f*t+.5*np.sin(2*np.pi*90*t))*np.hanning(d); gr[i:i+d,0]+=s*np.sqrt(1-p); gr[i:i+d,1]+=s*np.sqrt(p)
        k+=per*rng.uniform(.94,1.08)+(rng.uniform(1.5,4) if rng.random()<.07 else 0)
guardar('noite',laco(n_*.3+baixa(gr,6500,1)*3,N,C),-30)

# gotas numa gruta e pássaros ao longe, com a mesma sala de eco das músicas
def eco(x,seg,mis):
    n=int(seg*sr); h=rng.standard_normal((n,2))*np.exp(-np.arange(n)/sr*6.9/seg)[:,None]; h[:int(.02*sr)]=0; h=baixa(h,3600,1); h/=np.sqrt(np.sum(h**2,0)); return x*(1-mis)+np.stack([S.fftconvolve(x[:,c],h[:,c])[:len(x)] for c in (0,1)],1)*mis
g=np.zeros((M,2)); k=.4
while k<M/sr-1:
    f=rng.choice([523,659,784,880,1047,1175])*rng.uniform(.98,1.02); d=int(.22*sr); t=np.arange(d)/sr; s=np.sin(2*np.pi*(f*t+f*1.1*t*t))*np.exp(-t*26)*np.minimum(1,t/.002)*rng.uniform(.25,1); p=rng.uniform(.15,.85); i=int(k*sr); g[i:i+d,0]+=s*np.sqrt(1-p); g[i:i+d,1]+=s*np.sqrt(p); k+=rng.choice([rng.uniform(.5,1.4),rng.uniform(1.6,3.4)])
guardar('gotas',laco(eco(g,3.4,.6)+igual(faixa(rosa(M),90,400,1))*.0025,N,C),-31)
g=np.zeros((M,2)); k=.6
while k<M/sr-3:
    base=rng.choice([2300,2700,3200,3700]); p=rng.uniform(.1,.9); v=rng.uniform(.25,1)*.5; tipo=rng.integers(0,3); q=k
    for _ in range(rng.integers(2,6)):
        d=int(rng.uniform(.07,.2)*sr); t=np.arange(d)/d; w=base*(1+rng.uniform(-.08,.08))*(1+(.22*np.sin(np.pi*t) if tipo==0 else .28*(1-t)**2 if tipo==1 else .06*np.sin(2*np.pi*t*rng.integers(3,6)))); s=v*np.sin(2*np.pi*np.cumsum(w)/sr)*np.sin(np.pi*t)**1.4; i=int(q*sr); g[i:i+d,0]+=s*np.sqrt(1-p); g[i:i+d,1]+=s*np.sqrt(p); q+=d/sr+rng.uniform(.04,.16)
    k+=rng.uniform(1.1,4.2)
ar=igual(faixa(rosa(M),200,1400,1))*.02*lento(M,20,.4); guardar('passaros',laco(eco(baixa(g,5200,1),2.2,.55)+ar,N,C),-30)

# trovoada: chuva cheia e trovões ao longe, sem estalo de susto
r=rosa(M); x=(igual(faixa(r,300,6500,1))+igual(faixa(r,90,350,1))*.5)*lento(M,30,.1)*.42; g=np.zeros((M,2)); k=5.
while k<M/sr-9:
    d=int(rng.uniform(5,8)*sr); t=np.arange(d)/sr; z=faixa(rosa(d),28,210,1); z=z/np.std(z); e=np.minimum(1,t/rng.uniform(.25,.8))*np.exp(-t*rng.uniform(.5,.9))*(1+.55*np.interp(t,np.linspace(0,t[-1],26),rng.standard_normal(26))); p=rng.uniform(.25,.75); i=int(k*sr); g[i:i+d]+=z*np.clip(e,0,2)[:,None]*np.array([np.sqrt(1-p),np.sqrt(p)])*rng.uniform(.6,1.2); k+=rng.uniform(9,17)
guardar('tempestade',laco(x+g*.9,N,C),-23)

# ---------- músicas ----------
def sala(x,seg=4.2,mis=.5,corte=3800):
    n=int(seg*sr); h=rng.standard_normal((n,2))*np.exp(-np.arange(n)/sr*6.9/seg)[:,None]; h[:int(.018*sr)]=0; h=baixa(h,corte,1); h/=np.sqrt(np.sum(h**2,0)); m=np.stack([S.fftconvolve(x[:,c],h[:,c])[:len(x)] for c in (0,1)],1); return x*(1-mis)+m*mis
hz=lambda m:440*2**((m-69)/12)
def nota_pad(m,d,vol,cor=.55):
    n=int(d*sr); t=np.arange(n)/sr; o=np.zeros((n,2)); env=np.minimum(1,t/(d*.38))*np.minimum(1,(d-t)/(d*.42)); env=.5-.5*np.cos(np.pi*np.clip(env,0,1))
    for h in range(1,7):
        for c,des in ((0,-1),(1,1),(0,.4),(1,-.5)): o[:,c]+=cor**(h-1)/h*np.sin(2*np.pi*hz(m)*h*(1+des*.0016)*t+rng.uniform(0,6.28))*(1+.18*np.sin(2*np.pi*rng.uniform(.05,.14)*t+rng.uniform(0,6)))
    return o*env[:,None]*vol
def por(x,y,i): i=int(i*sr); k=min(len(y),len(x)-i); x[i:i+k]+=y[:k] if k>0 else 0
# os laços das músicas dão a volta no próprio círculo: o que sobra do fim entra no começo
def volta(x,n): y=x[:n].copy(); s=x[n:]; y[:len(s)]+=s; return y
def musica(dur,f): x=np.zeros((int((dur+16)*sr),2)); f(x); return volta(sala(x),int(dur*sr))
def vitral(x): # acordes longos, ré menor com nonas, sem batida
    for k,ac in enumerate([(38,57,62,65,69,76),(34,53,58,62,65,72),(41,57,60,65,67,72),(36,55,60,64,67,74),(38,57,62,64,69,77),(31,55,58,62,65,69),(34,58,62,65,69,74),(33,52,57,62,64,69)]):
        for j,m in enumerate(ac): por(x,nota_pad(m,19,.5 if j==0 else .2/(1+.12*j)),k*12+j*.5)
guardar('vitral',musica(96,vitral),-24)
def taca(m,vol,d=13):
    n=int(d*sr); t=np.arange(n)/sr; o=np.zeros((n,2)); f=hz(m)
    for p,a,q in ((1,1,.24),(2.76,.42,.42),(5.18,.16,.8),(8.2,.05,1.5)):
        for c,b in ((0,-.5),(1,.5)): o[:,c]+=a*(np.sin(2*np.pi*(f*p+b)*t)+.7*np.sin(2*np.pi*(f*p-b*.6)*t))*np.exp(-t*q)
    return o*(np.minimum(1,t/.03)*np.minimum(1,(d-t)/2))[:,None]*vol
def sinos(x):
    for k in range(8): por(x,nota_pad(38,18,.32,.4),k*12); por(x,nota_pad(45,18,.16,.4),k*12)
    t=1.
    for m in (50,57,62,53,60,57,65,50,62,55,57,52,60,50): por(x,taca(m,.30*(57/m)**2),t); t+=rng.uniform(5.6,7.4)
guardar('sinos',musica(96,sinos),-24)
def corda(m,vol,d=6):
    f=hz(m); n=int(d*sr); L=sr/f; I=int(L); e=baixa(rng.standard_normal((I,1)),2600+f,1)[:,0]; e-=e.mean(); x=np.zeros(n); x[:I]=e; fr=L-I; g=.9975**(220/f) if f<220 else .9962
    y=S.lfilter([1],np.r_[1,np.zeros(I-1),-g*(1-fr)*.5,-g*.5,-g*fr*.5],x); y/=np.max(np.abs(y))+1e-9; return y*vol*np.minimum(1,(d-np.arange(n)/sr)/1.5)
def harpa(x):
    acs=[(50,57,62,65,69,74),(46,53,58,62,65,70),(53,60,65,69,72,77),(48,55,60,64,67,72)]; 
    for k in range(16):
        ac=acs[(k//2)%4]; t=k*6.
        for j,m in enumerate([ac[0],ac[1],ac[2],ac[3],ac[4]] if k%2==0 else [ac[0],ac[2],ac[5],ac[3]]):
            p=.35+.06*j; s=corda(m,(.34 if j==0 else .2)*rng.uniform(.8,1.05)); por(x,np.stack([s*np.sqrt(1-p),s*np.sqrt(p)],1),t+j*(.62 if k%2==0 else .95)+rng.uniform(0,.03))
        if k%2==0: por(x,nota_pad(ac[0]-12 if ac[0]>48 else ac[0],15,.16,.4),t)
guardar('harpa',musica(96,harpa),-24)

def aurora(x): # acordes claros e abertos, em ré maior, com uma nota alta que passeia
    for k,ac in enumerate([(38,57,62,66,69,76),(43,55,62,66,71,74),(35,54,62,66,69,73),(45,57,61,64,69,76),(38,57,62,66,69,78),(43,59,62,67,71,74),(40,55,59,62,66,71),(45,57,62,64,69,73)]):
        for j,m in enumerate(ac): por(x,nota_pad(m,19,.45 if j==0 else .19/(1+.1*j),.5),k*12+j*.6)
        por(x,taca([81,78,74,76,81,83,78,76][k],.05,9),k*12+5.5)
guardar('aurora',musica(96,aurora),-24)
def profundo(x): # quase um zumbido: graves que respiram devagar
    for k in range(8):
        for m,v in ((38,.5),(45,.34),(50,.26),(57,.13),((62,64,60,62,65,64,62,57)[k],.1)): por(x,nota_pad(m,20,v,.42),k*12+rng.uniform(0,2))
guardar('profundo',musica(96,profundo),-23)

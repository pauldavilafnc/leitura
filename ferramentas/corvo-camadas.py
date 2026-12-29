"""Tira da arte original duas camadas para animar: a asa da frente e o branco dos olhos. Nada é redesenhado."""
from PIL import Image, ImageDraw, ImageFilter, ImageChops
P='public/mascote/'
c=Image.open(P+'corpo.webp').convert('RGBA'); W,H=c.size; k=W/640
# por fora acompanha a ponta de cada pena; por dentro e no ombro se desfaz devagar
fora=[(150,340),(330,340),(330,560),(300,640),(270,720),(238,764),(204,786),(182,802),(160,814),(166,768),(158,772),(141,791),(117,804),(132,766),(138,733),(124,740),(129,700),(134,656),(121,673),(106,655),(96,600),(110,520),(130,450),(150,395)]
dentro=[(196,378),(262,366),(322,404),(314,470),(312,560),(292,620),(266,716),(236,780),(200,840),(80,840),(70,380)]
def forma(l,b): m=Image.new('L',c.size,0); ImageDraw.Draw(m).polygon([(x*k,y*k) for x,y in l],fill=255); return m.filter(ImageFilter.GaussianBlur(b*k))
m=ImageChops.multiply(forma(fora,.8),forma(dentro,5))
a=c.copy(); a.putalpha(ImageChops.multiply(c.getchannel('A'),m)); cx=tuple(int(v*k) for v in (96,356,330,832)); a=a.crop(cx)
a.resize((a.width//2,a.height//2),Image.LANCZOS).save(P+'asa.webp',quality=86,method=6)
print('asa',[round(v,3) for v in (cx[0]/W*100,cx[1]/H*100,(cx[2]-cx[0])/W*100,(cx[3]-cx[1])/H*100)],a.size)
h=Image.open(P+'cabeca.webp').convert('RGBA'); W2,H2=h.size
ox=[int(W2*.47266),int(H2*.15495),int(W2*(.47266+.36719)),int(H2*(.15495+.11849))]; o=h.crop(ox); q=o.load(); n=Image.new('L',o.size,0); z=n.load()
for y in range(o.height):
    for x in range(o.width):
        r,g,b,al=q[x,y]; l=(r*3+g*5+b)/9; z[x,y]=int(al/255*max(0,min(255,(l-95)*3.2)))
# o bico também é claro: fica só o que está ao redor dos olhos
j=Image.new('L',o.size,0); d=ImageDraw.Draw(j); f=lambda x,y:((x/640*W2-ox[0]),(y/640*W2-ox[1]))
d.polygon([f(*p) for p in [(300,148),(420,180),(408,214),(356,230),(300,216)]],fill=255); d.polygon([f(*p) for p in [(474,220),(529,221),(524,256),(502,261),(476,240)]],fill=255)
n=ImageChops.multiply(n,j).filter(ImageFilter.GaussianBlur(1)); 
# o vão da pupila entra na forma: a pupila vem por cima
o.putalpha(n); o.save(P+'olhos.webp',quality=88,method=6); print('olhos',o.size)

"""Converte os quadros renderizados do corvo em tiras WebP e gera os ícones do aplicativo."""
import sys, os, numpy as np
from PIL import Image
O, D = sys.argv[1], sys.argv[2]
def limpa(im):  # preenche a cor sob a transparência para não criar borda escura
    return im
for p in ['ola', 'busto', 'lendo', 'curioso', 'feliz']:
    f = f'{O}/{p}.png'
    if not os.path.exists(f): print('falta', p); f = f'{O}/ola.png'
    Image.open(f).save(f'{D}/mascote/{p}.webp', quality=84, alpha_quality=88, method=6)
    print(p, os.path.getsize(f'{D}/mascote/{p}.webp') // 1024, 'KB')
b = Image.open(f'{O}/busto.png').crop((0, 0, 440, 528))
S = 1024
y, x = np.mgrid[0:S, 0:S] / S
def mistura(a, c, t): return np.array(a) * (1 - t[..., None]) + np.array(c) * t[..., None]
g = mistura((236, 214, 255), (128, 92, 232), np.clip((x + y) / 1.7, 0, 1))
d = (y - (.62 - .42 * x + .10 * np.sin(x * 5))) / .22          # fita de tinta atrás do corvo
a = np.clip(1 - np.abs(d), 0, 1) ** .7 * .75
g = g * (1 - a[..., None]) + mistura((255, 150, 190), (150, 110, 255), np.clip(d * .5 + .5, 0, 1)) * a[..., None]
fundo = Image.fromarray(np.clip(g, 0, 255).astype(np.uint8)).convert('RGBA')
def icone(esc, raio, t, nome):
    m = fundo.copy(); w = int(S * esc); c = b.resize((w, int(w * 1.2)), Image.LANCZOS)
    m.alpha_composite(c, (int((S - w) / 2 + S * .015), S - int(w * 1.2) + int(w * .10)) if esc >= .9 else (int((S - w) / 2 + S * .01), S - int(w * 1.12)))
    if raio:
        from PIL import ImageDraw
        k = Image.new('L', (S, S), 0); ImageDraw.Draw(k).rounded_rectangle((0, 0, S - 1, S - 1), raio, fill=255); m.putalpha(k)
    else: m = m.convert('RGB')
    m.resize((t, t), Image.LANCZOS).save(f'{D}/icones/{nome}-{t}.png')
for t in (192, 512): icone(.92, 230, t, 'icone'); icone(.80, 0, t, 'icone-mascara')

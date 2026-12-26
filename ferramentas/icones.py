"""Gera os ícones do site e do aplicativo a partir da arte original (1254 x 1254).
Uso: python3 ferramentas/icones.py arte.png"""
import sys
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFilter
RAIZ = Path(__file__).resolve().parent.parent
arte = Image.open(sys.argv[1]).convert('RGB')
MEIO = 800  # os lançadores mostram só os dois terços do centro
def recorte(meio, cx=649, cy=646):
    """Só o corvo com o livro, sem a moldura, sobre um roxo escuro com brilho no centro. Sobra respiro em volta."""
    m = Image.new('L', arte.size); ImageDraw.Draw(m).rounded_rectangle((275, 230, 1002, 1066), 130, fill=255)
    luz = Image.composite(arte, Image.new('RGB', arte.size), m.filter(ImageFilter.GaussianBlur(16))).point(lambda v: max(0, round((v - 26) * 255 / 229)))
    q = Image.new('RGB', (2 * meio, 2 * meio)); q.paste(luz, (meio - cx, meio - cy))
    g = Image.radial_gradient('L').resize(q.size); fundo = Image.composite(Image.new('RGB', q.size, (9, 2, 20)), Image.new('RGB', q.size, (40, 8, 74)), g.point(lambda v: min(255, round(v * 1.7))))
    return ImageChops.screen(fundo, q)
# com moldura e cantos transparentes, para a aba do navegador e as telas do aplicativo
m = arte.crop((112, 110, 1144, 1142)); L = m.width; mascara = Image.new('L', (L * 2, L * 2)); ImageDraw.Draw(mascara).rounded_rectangle((8, 8, 2 * L - 8, 2 * L - 8), 400, fill=255); m.putalpha(mascara.resize((L, L), Image.LANCZOS))
for t in (192, 512):
    m.resize((t, t), Image.LANCZOS).save(RAIZ / f'public/icones/icone-{t}.png')
    recorte(MEIO).resize((t, t), Image.LANCZOS).save(RAIZ / f'public/icones/icone-mascara-{t}.png')
# primeiro plano do ícone adaptável do Android
recorte(MEIO).resize((432, 432), Image.LANCZOS).save(RAIZ / 'android/res/drawable-nodpi/corvo.png')

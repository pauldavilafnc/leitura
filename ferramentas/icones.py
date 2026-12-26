"""Gera os ícones do site e do aplicativo a partir da arte original (1254 x 1254).
Uso: python3 ferramentas/icones.py arte.png"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw
RAIZ = Path(__file__).resolve().parent.parent
arte = Image.open(sys.argv[1]).convert('RGB')
def recorte(meio, cx=649, cy=646):
    q = Image.new('RGB', (2 * meio, 2 * meio), (8, 1, 18)); q.paste(arte, (meio - cx, meio - cy)); return q
# com moldura e cantos transparentes, para a aba do navegador e as telas do aplicativo
m = arte.crop((112, 110, 1144, 1142)); L = m.width; mascara = Image.new('L', (L * 2, L * 2)); ImageDraw.Draw(mascara).rounded_rectangle((8, 8, 2 * L - 8, 2 * L - 8), 400, fill=255); m.putalpha(mascara.resize((L, L), Image.LANCZOS))
for t in (192, 512):
    m.resize((t, t), Image.LANCZOS).save(RAIZ / f'public/icones/icone-{t}.png')
    recorte(452).resize((t, t), Image.LANCZOS).save(RAIZ / f'public/icones/icone-mascara-{t}.png')
# primeiro plano do ícone adaptável do Android
recorte(690).resize((432, 432), Image.LANCZOS).save(RAIZ / 'android/res/drawable-nodpi/corvo.png')

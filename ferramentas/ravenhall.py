"""Prepara a identidade do Ravenhall a partir das artes do Paul: letreiro, mascote em camadas e ícones.
uso: python3 ferramentas/ravenhall.py quadro_final.png mascote.png logo.png pasta_public"""
import sys, cv2, numpy as np
from PIL import Image
QUADRO, MASCOTE, LOGO, SAI = sys.argv[1:5]

# ---------- letreiro ----------
q = cv2.imread(QUADRO)[255:560, 100:975]
g = q.min(axis=2).astype(np.float32)
# o topete do corvo cobre a base do "n" e do "h": completa as hastes com a mesma geometria das outras letras
def poli(p, v=255): cv2.fillPoly(g, [np.round(np.array(p, np.float32) * 16).astype(np.int32)], v, cv2.LINE_AA, 4)
curva = lambda p, n=30: [tuple((1-t)**3*np.array(p[0])+3*(1-t)**2*t*np.array(p[1])+3*(1-t)*t*t*np.array(p[2])+t**3*np.array(p[3])) for t in np.linspace(0, 1, n)]
# abaixo da linha 150 estas três letras são refeitas com hastes retas e curvas limpas
g[222:, 392:440] = 0; g[150:, 440:560] = 0; g[150:, 556:662] = 0
for x0, x1 in ((448.2, 481.3), (503.2, 536.3), (560, 592.8)): poli([(x0, 149), (x1, 149), (x1, 242.2), (x1 - 1.4, 243.6), (x0 + 1.4, 243.6), (x0, 242.2)])
poli([(402, 212), (415, 217.5), (428.5, 220), (396, 248.8), (372, 228), (380, 214)])
# o "h" desce em duas hastes abertas: fechado embaixo ele seria lido como "b"
poli([(617.6, 149), (652.3, 149), (652.3, 242.2), (650.9, 243.6), (619.6, 243.6), (618.2, 242.2)])
K = 6; G = cv2.GaussianBlur(cv2.resize(g, None, fx=K, fy=K, interpolation=cv2.INTER_CUBIC), (0, 0), K * .45)
cs, h = cv2.findContours((G > 150).astype(np.uint8), cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
letras = []
for i, c in enumerate(cs):
    if h[0][i][3] >= 0 or cv2.contourArea(c) < 400 * K: continue
    grupo = [c]; j = h[0][i][2]
    while j >= 0:
        if cv2.contourArea(cs[j]) > 40 * K * K: grupo.append(cs[j])
        j = h[0][j][0]
    d = ''
    for k in grupo:
        p = cv2.approxPolyDP(k,   .17 * K, True)[:, 0] / K
        d += 'M' + 'L'.join(f'{x:.1f} {y:.1f}' for x, y in p) + 'z'
    letras.append((c[:, 0, 0].min(), d.replace('.0', '')))
letras = [d for _, d in sorted(letras)]
print('letras', len(letras), sum(map(len, letras)), 'bytes')
open(f'{SAI}/../src/temas/letreiro.ts', 'w').write('/** Letreiro do Ravenhall, vetorizado da introdução original. Uma forma por letra, para animar em sequência. */\nexport const LETREIRO = { largura: %d, altura: %d, letras: [\n%s\n] };\n' % (q.shape[1], q.shape[0], '\n'.join(f"  '{d}'," for d in letras)))

# ---------- mascote ----------
m = np.array(Image.open(MASCOTE).convert('RGBA')).astype(np.float32); H, W = m.shape[:2]; rgb = m[..., :3].copy(); a = m[..., 3] / 255
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); luz = rgb.mean(2)
olhos = []
for (x0, y0, x1, y1), lid in [((492, 246, 652, 358), ((500, 254), (642, 300))), ((750, 346, 850, 412), ((756, 354), (846, 357)))]:
    claro = ((luz > 105) & (rgb[..., 0] > rgb[..., 2] + 8)).astype(np.uint8); jan = np.zeros((H, W), np.uint8); jan[y0:y1, x0:x1] = 1; claro &= jan
    n, r, st, _ = cv2.connectedComponentsWithStats(claro); claro = np.isin(r, [i for i in range(1, n) if st[i, 4] > 60]).astype(np.uint8)
    pts = np.argwhere(claro)[:, ::-1]; masc = np.zeros((H, W), np.uint8); cv2.fillConvexPoly(masc, cv2.convexHull(pts.astype(np.int32)), 1)
    iris = (masc == 1) & (luz < 100); iris = cv2.morphologyEx(iris.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)); n, r, st, _ = cv2.connectedComponentsWithStats(iris); iris = (r == 1 + st[1:, 4].argmax()).astype(np.uint8); iris = cv2.morphologyEx(iris, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (17, 17))) & masc
    # branco do olho sem a pupila: superfície suave ajustada aos pixels vizinhos
    perto = cv2.dilate(iris, np.ones((13, 13), np.uint8)); borda = cv2.erode(masc, np.ones((5, 5), np.uint8)); s = (borda == 1) & (perto == 0) & (luz > 150)
    X = lambda ys, xs: np.stack([np.ones_like(xs), xs, ys, xs * xs, ys * ys, xs * ys], 1); cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; n_ = lambda ys, xs: X((ys - cy) / 60, (xs - cx) / 80)
    A = n_(*[v.astype(np.float32) for v in np.where(s)]); olhos.append(dict(masc=masc, iris=iris, lid=lid, n=n_, coef=[np.linalg.lstsq(A, rgb[..., c][s], rcond=None)[0] for c in range(3)]))
base = rgb.copy()
for o in olhos:
    alvo = cv2.GaussianBlur(cv2.dilate(o['iris'], np.ones((7, 7), np.uint8)).astype(np.float32), (0, 0), 1.2) * cv2.GaussianBlur(o['masc'].astype(np.float32), (0, 0), .8)
    ys, xs = np.where(alvo > .003); cor = np.stack([o['n'](ys.astype(np.float32), xs.astype(np.float32)) @ k for k in o['coef']], 1)
    # sombra da pálpebra na borda de cima
    (ax, ay), (bx, by) = o['lid']; L = np.hypot(bx - ax, by - ay); dist = ((bx - ax) * (ys - ay) - (by - ay) * (xs - ax)) / L; cor *= (.60 + .40 * np.clip(dist / 11, 0, 1))[:, None]
    base[ys, xs] = base[ys, xs] * (1 - alvo[ys, xs, None]) + np.clip(cor, 0, 255) * alvo[ys, xs, None]
ESC = 640 / W; TAM = (640, 960)
def salva(img, alfa, nome, q=88):
    pre = np.dstack([img * alfa[..., None], alfa * 255]); r = cv2.resize(pre, TAM, interpolation=cv2.INTER_AREA); al = r[..., 3:4] / 255; r[..., :3] = np.where(al > 0, r[..., :3] / np.maximum(al, 1e-4), 0)
    im = Image.fromarray(np.clip(r + .5, 0, 255).astype(np.uint8), 'RGBA'); im.save(f'{SAI}/mascote/{nome}.webp', quality=q, alpha_quality=92, method=6); return im
# linha do pescoço: a cabeça se desfaz abaixo dela, o corpo começa um pouco acima
corte = np.interp(np.arange(W), [0, 240, 330, 420, 520, 640, 760, 860, 1024], [560, 575, 600, 585, 610, 640, 640, 625, 600]).astype(np.float32)[None]
suave = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1))
cab = suave((corte + 34 - yy) / 44)
bico = np.zeros((H, W), np.uint8); cv2.fillPoly(bico, [np.array([(530, 400), (700, 320), (800, 430), (830, 560), (812, 632), (760, 610), (690, 560), (540, 480)], np.int32)], 1); cab = np.maximum(cab, cv2.GaussianBlur(bico.astype(np.float32), (0, 0), 3))
corpo_a = a * suave((yy - (corte - 95)) / 40); corpo = rgb.copy()
b2 = cv2.GaussianBlur(cv2.dilate(bico, np.ones((15, 15), np.uint8)).astype(np.float32), (0, 0), 5); tex = np.roll(rgb, -150, axis=0); corpo = corpo * (1 - b2[..., None]) + tex * .75 * b2[..., None]
CB = salva(base, a * cab, 'cabeca'); CP = salva(corpo, corpo_a, 'corpo')
# pupilas soltas e pálpebras (três quadros), recortes pequenos
info = {}
for k, o in enumerate(olhos):
    al = cv2.GaussianBlur(cv2.dilate(o['iris'], np.ones((2, 2), np.uint8)).astype(np.float32), (0, 0), .8); ys, xs = np.where(al > .02); x0, x1, y0, y1 = xs.min() - 2, xs.max() + 3, ys.min() - 2, ys.max() + 3
    r = np.dstack([rgb, al * 255])[y0:y1, x0:x1]; im = Image.fromarray(r.astype(np.uint8), 'RGBA').resize((round((x1 - x0) * ESC), round((y1 - y0) * ESC)), Image.LANCZOS); im.save(f'{SAI}/mascote/pupila{k}.webp', quality=92, method=6)
    info[f'pupila{k}'] = [round(float(v), 3) for v in (x0 / W * 100, y0 / H * 100, (x1 - x0) / W * 100, (y1 - y0) / H * 100)]; (ax, ay), (bx, by) = o['lid']; info[f'eixo{k}'] = round(float(np.degrees(np.arctan2(by - ay, bx - ax))), 1)
PX0, PY0, PX1, PY1 = 484, 238, 860, 420; quadros = []
for t in (.42, .74, 1.02):
    cor = np.zeros((H, W, 3), np.float32); alf = np.zeros((H, W), np.float32)
    for k, o in enumerate(olhos):
        (ax, ay), (bx, by) = o['lid']; L = np.hypot(bx - ax, by - ay); d = ((bx - ax) * (yy - ay) - (by - ay) * (xx - ax)) / L; inteiro = cv2.dilate(o['masc'], np.ones((7, 7), np.uint8)); mx = d[inteiro == 1].max()
        # a borda da pálpebra é um arco, não uma linha reta
        u = np.clip(((xx - ax) * (bx - ax) + (yy - ay) * (by - ay)) / L / L, 0, 1); lim = t * mx * (.80 + .20 * np.sin(np.pi * u)) if t < 1 else mx + 4
        dentro = cv2.GaussianBlur(inteiro.astype(np.float32), (0, 0), .9) * np.clip((lim - d) / 1.6 + .5, 0, 1)
        sobe = 100 if k == 0 else 62; pl = np.roll(rgb, (sobe, 12 if k == 0 else 0), axis=(0, 1)); pl = pl * .92 + np.array([7, 6, 11]); vol = .72 + .55 * np.sin(np.clip(d / mx, 0, 1) * np.pi * .8); pl = pl * vol[..., None]
        fio = np.exp(-((d - np.minimum(lim, mx * .93) + 2.2) / 2.0) ** 2); pl = pl * (1 - .75 * fio[..., None]); brilho = np.exp(-((d - np.minimum(lim, mx * .93) + 8) / 3.2) ** 2) * 16; pl += brilho[..., None] * np.array([.8, .75, 1.1])
        cor = cor * (1 - dentro[..., None]) + pl * dentro[..., None]; alf = np.maximum(alf, dentro)
    rr = np.dstack([np.where(alf[..., None] > 0, cor / np.maximum(alf[..., None], 1e-3), 0), alf * 255])[PY0:PY1, PX0:PX1]; quadros.append(Image.fromarray(np.clip(rr, 0, 255).astype(np.uint8), 'RGBA').resize((round((PX1 - PX0) * ESC), round((PY1 - PY0) * ESC)), Image.LANCZOS))
w, h_ = quadros[0].size; tira = Image.new('RGBA', (w, h_ * 4)); [tira.paste(x, (0, h_ * (i + 1))) for i, x in enumerate(quadros)]; tira.save(f'{SAI}/mascote/palpebras.webp', quality=90, method=6)
info['palpebras'] = [round(v, 3) for v in (PX0 / W * 100, PY0 / H * 100, (PX1 - PX0) / W * 100, (PY1 - PY0) / H * 100)]; print(info)
inteira = salva(rgb, a, 'inteiro')

# ---------- ícones ----------
l = np.array(Image.open(LOGO).convert('RGB')).astype(np.float32); X0, Y0, X1, Y1 = 150, 160, 1104, 1086; l = l[Y0:Y1, X0:X1]; S = 1024; l = cv2.resize(l, (S, S), interpolation=cv2.INTER_AREA)
def cantos(t, r): k = np.zeros((t * 4, t * 4), np.uint8); R = int(r * 4 * t); cv2.rectangle(k, (R, 0), (4 * t - R, 4 * t), 255, -1); cv2.rectangle(k, (0, R), (4 * t, 4 * t - R), 255, -1); [cv2.circle(k, c, R, 255, -1) for c in ((R, R), (4 * t - R, R), (R, 4 * t - R), (4 * t - R, 4 * t - R))]; return cv2.resize(k, (t, t), interpolation=cv2.INTER_AREA)
for t in (192, 512): Image.fromarray(np.dstack([np.clip(cv2.resize(l, (t, t), interpolation=cv2.INTER_AREA), 0, 255).astype(np.uint8), cantos(t, .275)]), 'RGBA').save(f'{SAI}/icones/icone-{t}.png')
# versão que o Android recorta em círculo: sem a moldura, corvo dentro da área segura
yy, xx = np.mgrid[0:S, 0:S].astype(np.float32) / S; r = np.hypot(xx - .5, yy - .46); fundo = np.stack([np.interp(r, [0, .45, .8], v) for v in ((58, 34, 14), (8, 4, 2), (104, 62, 26))], 2).astype(np.float32)
dentro = l[int(S * .07):int(S * .93), int(S * .07):int(S * .93)]; e = int(S * .76); dentro = cv2.resize(dentro, (e, e), interpolation=cv2.INTER_AREA); v = np.minimum.reduce([*(np.mgrid[0:e, 0:e]), *(e - 1 - np.mgrid[0:e, 0:e])]).astype(np.float32); f = suave(v / (e * .13))[..., None]; o0 = (S - e) // 2; fundo[o0 + 10:o0 + 10 + e, o0 - 4:o0 - 4 + e] = np.maximum(fundo[o0 + 10:o0 + 10 + e, o0 - 4:o0 - 4 + e] * (1 - f), 0) + dentro * f
for t in (192, 512): Image.fromarray(np.clip(cv2.resize(fundo, (t, t), interpolation=cv2.INTER_AREA), 0, 255).astype(np.uint8)).save(f'{SAI}/icones/icone-mascara-{t}.png')

# folha de conferência
T = Image.new('RGB', (640 * 4, 960), (92, 66, 140))
for i, (g_, f_) in enumerate([(0, 0), (2.2, 2), (-2, 3), (1, 0)]):
    c = Image.new('RGBA', TAM); c.alpha_composite(CP); cc = CB.copy(); p = info['palpebras']
    if f_: cc.alpha_composite(quadros[f_ - 1], (round(p[0] * 6.4), round(p[1] * 9.6)))
    else:
        for k in (0, 1): z = info[f'pupila{k}']; an = np.radians(info[f'eixo{k}']); dx = (0, 0, 0, -7)[i]; cc.alpha_composite(Image.open(f'{SAI}/mascote/pupila{k}.webp').convert('RGBA'), (round(z[0] * 6.4 + dx * np.cos(an)), round(z[1] * 9.6 + dx * np.sin(an))))
    c.alpha_composite(cc.rotate(g_, Image.BICUBIC, center=(375, 390))); T.paste(c, (i * 640, 0), c)
T.save('/tmp/m/folha.jpg', quality=90); Image.fromarray(np.hstack([np.array(Image.alpha_composite(Image.new('RGBA', (512, 512), (120, 120, 120, 255)), Image.open(f'{SAI}/icones/icone-512.png')).convert('RGB')), np.array(Image.open(f'{SAI}/icones/icone-mascara-512.png').convert('RGB'))])).save('/tmp/m/ic.jpg')

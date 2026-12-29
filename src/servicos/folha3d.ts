/**
 * Uma folha de papel que se curva ao virar, desenhada em um canvas. A folha é dividida em tiras: cada tira tem o seu ângulo,
 * a ponta sai antes da lombada e o papel forma um arco. O papel recebe luz ou sombra conforme fica de frente para quem lê.
 */
export interface Medida { L: number; H: number; P: number; esq: number; dir: number; cima: number; px: number }
const RAD = Math.PI / 180, TIRAS = 40, METADES = 3, PAPEL = '#f3ebd8';
const passo = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
/** Onde passa a borda da folha (de cima ou de baixo) com a virada em `k`, de 0 (à direita) a 1 (à esquerda). */
function arco(k: number, L: number) {
  const a0 = 180 * passo((k - .2) / .8), a1 = 180 * passo(k / .82), w = L / TIRAS, r: [number, number, number][] = [[0, 0, a0]]; let x = 0, z = 0;
  for (let i = 0; i < TIRAS; i++) { const a = (a0 + (a1 - a0) * ((i + .5) / TIRAS)) * RAD; x += Math.cos(a) * w; z += Math.sin(a) * w; r.push([x, z, a / RAD]); } return r;
}
const naTela = (x: number, y: number, z: number, m: Medida) => { const f = m.P / (m.P - z); return [m.L / 2 + (x - m.L / 2) * f, m.H / 2 + (y - m.H / 2) * f] as const; };
/** Quanto virar para a ponta da folha ficar em `x`: é o que faz a folha acompanhar o dedo. */
export function viradaEm(x: number, m: Medida) { let a = 0, b = 1; for (let i = 0; i < 16; i++) { const k = (a + b) / 2, [px, pz] = arco(k, m.L)[TIRAS]; if (naTela(px, m.H / 2, pz, m)[0] > x) a = k; else b = k; } return (a + b) / 2; }
export const limpar = (c: CanvasRenderingContext2D) => { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, c.canvas.width, c.canvas.height); };
/** Quanto escurece (negativo clareia) um pedaço virado `g` graus: luz de frente, brilho onde o papel começa a dobrar. */
const luz = (g: number, frente: boolean) => { const lado = frente ? g : 180 - g, r = 1 - Math.cos(Math.max(0, lado) * RAD); return frente ? .6 * r ** 1.25 - .26 * Math.exp(-(((g - 24) / 12) ** 2)) : .05 * Math.min(1, Math.max(0, lado) / 10) + .5 * r ** 1.1; };
const cor = (e: number) => (e >= 0 ? `rgb(38 22 8 / ${e.toFixed(3)})` : `rgb(255 252 240 / ${(-e).toFixed(3)})`);
let rascunho: HTMLCanvasElement | null = null;
/**
 * `face` é a página impressa; sem ela, a folha é lisa. O verso deixa a tinta aparecer de leve, como em papel fino.
 * A luz é pintada antes, na folha esticada: assim ela muda sem degraus de uma tira para a outra.
 */
export function desenharFolha(c: CanvasRenderingContext2D, face: HTMLCanvasElement | null, k: number, m: Medida) {
  const { L, H, px } = m, adianta = .055 * Math.sin(Math.PI * k), cima = arco(Math.max(0, k - adianta), L), baixo = arco(Math.min(1, k + adianta), L), w = L / TIRAS, T = cima.map(([x, z]) => naTela(x, 0, z, m)), B = baixo.map(([x, z]) => naTela(x, H, z, m));
  const alto = Math.max(...baixo.map((p) => p[1])) / L, base = () => c.setTransform(px, 0, 0, px, m.esq * px, m.cima * px), angulo = (i: number) => (cima[i][2] + baixo[i][2]) / 2;
  let dobra = 0; while (dobra < TIRAS && T[dobra + 1][0] + B[dobra + 1][0] >= T[dobra][0] + B[dobra][0]) dobra++; // daqui em diante se vê o verso
  if (alto > .01) { // a folha no ar faz sombra na página de baixo e na que já foi virada
    const sombra = (sinal: 1 | -1, x: number, forca: number) => { const pior = (l: readonly (readonly [number, number])[]) => l.reduce((a, p) => (p[0] * sinal > a[0] * sinal ? p : a)), a = pior(T), z = pior(B), dx = z[0] - a[0], dy = z[1] - a[1], n = Math.hypot(dx, dy) || 1, nx = (dy / n) * sinal, ny = (-dx / n) * sinal, largo = 16 + L * .5 * alto, g = c.createLinearGradient(a[0] - nx * 6, a[1] - ny * 6, a[0] + nx * largo, a[1] + ny * largo);
      g.addColorStop(0, `rgb(34 20 6 / ${.5 * forca})`); g.addColorStop(.25, `rgb(34 20 6 / ${.24 * forca})`); g.addColorStop(.6, `rgb(34 20 6 / ${.07 * forca})`); g.addColorStop(1, 'rgb(34 20 6 / 0)'); c.fillStyle = g; c.fillRect(x, 0, L, H); };
    base(); const forca = Math.min(1, alto * 1.8); sombra(1, 0, forca); if (m.esq > 60 && k > .5) sombra(-1, -L, forca * .8);
  }
  const r = (rascunho ??= document.createElement('canvas')), lw = Math.round(L * px), lh = Math.round(H * px); if (r.width !== lw || r.height !== lh) { r.width = lw; r.height = lh; } const q = r.getContext('2d')!, meio = Math.round((dobra / TIRAS) * lw);
  q.fillStyle = PAPEL; q.fillRect(0, 0, lw, lh); if (face) { if (meio) q.drawImage(face, 0, 0, meio, lh, 0, 0, meio, lh); if (meio < lw) { q.globalAlpha = .09; q.drawImage(face, meio, 0, lw - meio, lh, meio, 0, lw - meio, lh); q.globalAlpha = 1; } }
  for (const [de, ate, frente] of [[0, dobra, true], [dobra, TIRAS, false]] as const) { if (ate <= de) continue; const g = q.createLinearGradient((de / TIRAS) * lw, 0, (ate / TIRAS) * lw, 0), n = 12; for (let i = 0; i <= n; i++) { const p = de + ((ate - de) * i) / n, j = Math.min(TIRAS - 1, Math.floor(p)); g.addColorStop(i / n, cor(luz(angulo(j) + (angulo(j + 1) - angulo(j)) * (p - j), frente))); } q.fillStyle = g; q.fillRect(Math.round((de / TIRAS) * lw), 0, Math.round(((ate - de) / TIRAS) * lw) + 1, lh); }
  // contorno liso: a soma das tiras, todas no mesmo sentido
  c.save(); base(); c.beginPath(); for (let i = 0; i < TIRAS; i++) { const q4 = [T[i], T[i + 1], B[i + 1], B[i]], area = q4.reduce((s, p, j) => { const o = q4[(j + 1) % 4]; return s + p[0] * o[1] - o[0] * p[1]; }, 0); if (area < 0) q4.reverse(); q4.forEach((p, j) => (j ? c.lineTo(...p) : c.moveTo(...p))); c.closePath(); } c.clip();
  // cada tira em duas metades, porque embaixo o papel já andou mais que em cima; a sobra some debaixo da tira seguinte
  const entre = (a: readonly [number, number], b: readonly [number, number], v: number) => [a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * v] as const, h = H / METADES;
  for (let i = 0; i < TIRAS; i++) { const e = Math.max(0, luz(angulo(i), i < dobra)), sx = i * w * px, escura = `rgb(${Math.round(243 - 205 * e)} ${Math.round(235 - 213 * e)} ${Math.round(216 - 208 * e)})`;
    for (let v = 0; v < METADES; v++) { const a = entre(T[i], B[i], v / METADES), z = entre(T[i], B[i], (v + 1) / METADES), a2 = entre(T[i + 1], B[i + 1], v / METADES), z2 = entre(T[i + 1], B[i + 1], (v + 1) / METADES), ux = (a2[0] - a[0] + z2[0] - z[0]) / 2, uy = (a2[1] - a[1] + z2[1] - z[1]) / 2;
      const maior = Math.max(Math.abs(a2[0] - a[0]), Math.abs(z2[0] - z[0])) / Math.max(.05, Math.abs(ux)), sobra = i < TIRAS - 1 ? w * Math.min(5, maior - 1 + .25) + 1 : w * Math.min(1, maior - 1), sw = Math.min((w + sobra) * px, lw - sx);
      c.setTransform((px * ux) / w, (px * uy) / w, (px * (z[0] - a[0])) / h, (px * (z[1] - a[1])) / h, px * (a[0] + m.esq), px * (a[1] + m.cima)); c.fillStyle = escura; if (!v) c.fillRect(-1, -9, w + sobra + 1, 10); if (v === METADES - 1) c.fillRect(-1, h - 1, w + sobra + 1, 10); const antes = v ? 1.5 : 0, fim = v < METADES - 1 ? 1.5 : 0; c.drawImage(r, sx, (v * h - antes) * px, sw, (h + antes + fim) * px, 0, -antes, sw / px, h + antes + fim); } }
  c.restore();
  base(); c.lineWidth = .8; c.strokeStyle = 'rgb(96 72 36 / .3)'; c.beginPath(); c.moveTo(...T[TIRAS]); c.lineTo(...B[TIRAS]); c.stroke();
}

/* ---------- a página impressa ---------- */
export function papel(m: Medida): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const t = document.createElement('canvas'); t.width = Math.round(m.L * m.px); t.height = Math.round(m.H * m.px); const c = t.getContext('2d')!; c.scale(m.px, m.px); c.fillStyle = '#f6efdf'; c.fillRect(0, 0, m.L, m.H);
  const g = c.createLinearGradient(0, 0, m.L, 0); g.addColorStop(0, 'rgb(70 48 20 / .34)'); g.addColorStop(.05, 'rgb(70 48 20 / .08)'); g.addColorStop(.13, 'rgb(70 48 20 / 0)'); c.fillStyle = g; c.fillRect(0, 0, m.L, m.H); return [t, c];
}
/** Copia para o canvas o que está escrito na página `n`, palavra por palavra e no mesmo lugar, para a troca não ser percebida. */
export function imprimir(pagina: HTMLElement, atual: number, n: number, total: number, m: Medida): HTMLCanvasElement {
  const [t, c] = papel(m), q = pagina.getBoundingClientRect(), f = m.L / q.width, faixa = document.createRange(); c.textBaseline = 'alphabetic';
  const por = (raiz: Element, dx: number) => {
    raiz.querySelectorAll<HTMLElement>('[data-pinta]').forEach((e) => { const r = e.getBoundingClientRect(), x = (r.left - q.left) * f + dx; if (x < -9 || x > m.L) return; c.fillStyle = '#5a2a8f'; c.beginPath(); c.roundRect(x, (r.top - q.top) * f, r.width * f, r.height * f, parseFloat(getComputedStyle(e).borderRadius) || 0); c.fill(); });
    const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT); for (let no; (no = w.nextNode() as Text | null);) {
      const s = getComputedStyle(no.parentElement!); if (s.visibility === 'hidden') continue; const tam = parseFloat(s.fontSize), fonte = (x: number) => `${s.fontStyle} ${s.fontWeight} ${x}px ${s.fontFamily}`; c.fillStyle = s.color; c.font = fonte(tam); const capitular = no.parentElement!.matches('.lv-primeira') && !no.previousSibling && no.data.search(/\S/), me = c.measureText('Ág'), alt = me.fontBoundingBoxAscent + me.fontBoundingBoxDescent;
      for (const p of no.data.matchAll(/\S+/g)) { faixa.setStart(no, p.index); faixa.setEnd(no, p.index + p[0].length); const rs = faixa.getClientRects(); if (!rs.length) continue; const r = rs[0], x = (r.left - q.left) * f + dx; if (x < 0 || x > m.L) continue;
        const e = (r.height * f) / alt; c.font = fonte(tam * e); if (rs.length === 1 && p.index !== capitular) c.fillText(p[0], x, (r.top - q.top) * f + me.fontBoundingBoxAscent * e); else for (let i = 0; i < p[0].length; i++) { faixa.setStart(no, p.index + i); faixa.setEnd(no, p.index + i + 1); const l = faixa.getBoundingClientRect(), lx = (l.left - q.left) * f + dx; if (lx < 0 || lx >= m.L) continue; const z = (l.height * f) / alt; if (p.index + i === capitular) { c.save(); c.fillStyle = getComputedStyle(no.parentElement!, '::first-letter').color; } c.font = fonte(tam * z); c.fillText(p[0][i], lx, (l.top - q.top) * f + me.fontBoundingBoxAscent * z); if (p.index + i === capitular) c.restore(); } }
    } };
  por(pagina.querySelector('.lv-texto')!, (atual - n) * m.L);
  // o rodapé muda de uma página para outra
  const pe = pagina.querySelector('.lv-pe'); if (pe) { const em = (s: string) => { const e = pe.querySelector<HTMLElement>(s)!, r = e.getBoundingClientRect(), k = getComputedStyle(e); c.font = `${k.fontWeight} ${k.fontSize} ${k.fontFamily}`; return { x: (r.left - q.left) * f, y: (r.top - q.top) * f, w: r.width * f, h: r.height * f }; }, seta = (s: string, d: number) => { const r = em(s), x = r.x + r.w / 2, y = r.y + r.h / 2, a = r.w * .21; c.strokeStyle = '#5a2a8f'; c.lineWidth = r.w * .1; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(x - d * a * .5, y - a); c.lineTo(x + d * a * .5, y); c.lineTo(x - d * a * .5, y + a); c.stroke(); };
    c.textBaseline = 'middle'; let r = em('span'); c.fillStyle = '#7c6a4a'; c.textAlign = 'center'; c.fillText(`${n + 1} de ${total}`, r.x + r.w / 2, r.y + r.h / 2 + 1); c.textAlign = 'left'; if (n < total - 1) { r = em('.lv-mais'); c.fillStyle = '#5a2a8f'; c.fillText('Continua', r.x + parseFloat(getComputedStyle(pe.querySelector('.lv-mais')!).paddingLeft), r.y + r.h / 2 + 1); seta('.lv-mais svg', 1); } if (n) seta('button:first-child svg', -1); }
  return t;
}
/** Folha de rosto: título e autor, como nos livros de papel. */
export function rosto(titulo: string, autor: string, m: Medida): HTMLCanvasElement {
  const [t, c] = papel(m), u = m.L / 340; c.textAlign = 'center'; c.fillStyle = '#2c2418'; let tam = 30 * u; const fonte = () => { c.font = `600 ${tam}px Gelasio, serif`; }; fonte(); const max = m.L * .72, linhas: string[] = [];
  while (tam > 12 * u && titulo.split(/\s+/).some((p) => c.measureText(p).width > max)) { tam *= .92; fonte(); }
  for (const p of titulo.split(/\s+/)) { const a = linhas.at(-1); if (a && c.measureText(`${a} ${p}`).width <= max) linhas[linhas.length - 1] = `${a} ${p}`; else linhas.push(p); }
  const y = m.H * .34; linhas.slice(0, 5).forEach((l, i) => c.fillText(l, m.L / 2, y + i * tam * 1.2)); const fim = y + Math.min(5, linhas.length) * tam * 1.2; c.strokeStyle = 'rgb(90 42 143 / .6)'; c.lineWidth = 1; c.beginPath(); c.moveTo(m.L * .4, fim); c.lineTo(m.L * .6, fim); c.stroke(); c.font = `400 ${17 * u}px Gelasio, serif`; c.fillStyle = '#6d5c3f'; c.fillText(autor.slice(0, 40), m.L / 2, fim + 30 * u); return t;
}

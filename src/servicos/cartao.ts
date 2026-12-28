import { ler } from '../db/banco';
import type { Capa, Desafio, Livro } from '../tipos/modelos';
import { TROFEUS } from '../temas/trofeus';
import { tipoDe } from './desafios';
import { CASTELO, VOO } from '../temas/castelo';
import { LETREIRO } from '../temas/letreiro';
import { CORVO } from '../temas/sprites';
import { desenharCapa } from './widgets';
import type { Fato } from './trechos';
/** Imagem para guardar ou mandar quando um livro termina. Só mostra o que está registrado de verdade. */
const L = 1080, A = 1350;
const foto = (u: string) => new Promise<HTMLImageElement>((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => erro(new Error('imagem')); i.src = u; });
function quebrar(g: CanvasRenderingContext2D, t: string, l: number) { const o: string[] = []; let a = ''; for (const p of t.split(/\s+/)) { const n = a ? `${a} ${p}` : p; if (a && g.measureText(n).width > l) { o.push(a); a = p; } else a = n; } if (a) o.push(a); return o; }
/** Maior letra em que o texto cabe na caixa. */
function caber(g: CanvasRenderingContext2D, t: string, l: number, a: number, de: number, ate: number, fonte: (n: number) => string, entre: number) { for (let n = de; ; n -= 2) { g.font = fonte(n); const x = quebrar(g, t, l); if ((x.length * n * entre <= a && x.every((y) => g.measureText(y).width <= l)) || n <= ate) return { n, linhas: x.slice(0, Math.max(1, Math.floor(a / (n * entre)))) }; } }

export async function desenharCartao(l: Livro, fatos: Fato[], trechos: string[], comCorvo: boolean): Promise<Blob> {
  await Promise.all(['700 60px Manrope', '500 34px Manrope', 'italic 400 38px Gelasio'].map((f) => document.fonts.load(f, 'Aãç“”'))).catch(() => 0);
  const c = document.createElement('canvas'); c.width = L; c.height = A; const g = c.getContext('2d')!;
  // noite violeta com a lua por trás da capa
  const f = g.createLinearGradient(0, 0, 0, A); f.addColorStop(0, '#171427'); f.addColorStop(.52, '#2c1757'); f.addColorStop(1, '#14101f'); g.fillStyle = f; g.fillRect(0, 0, L, A);
  const lua = g.createRadialGradient(262, 420, 60, 262, 420, 560); lua.addColorStop(0, 'rgba(196,164,255,.42)'); lua.addColorStop(.45, 'rgba(122,60,200,.20)'); lua.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = lua; g.fillRect(0, 0, L, A);
  g.save(); g.translate(430, A - 340 * 1.72); g.scale(1.72, 1.72); g.fillStyle = '#0d0a17'; g.globalAlpha = .62; g.fill(new Path2D(CASTELO)); g.restore();
  for (const [x, y, e] of [[905, 118, 1.5], [978, 168, 1.05], [838, 176, .8]]) { g.save(); g.translate(x, y); g.scale(e, e); g.fillStyle = 'rgba(214,196,255,.55)'; g.fill(new Path2D(VOO)); g.restore(); }
  // capa
  let b: Blob | undefined; if (l.capa) b = (await ler<Capa>('capas', l.id))?.cheia; b ??= await desenharCapa(l);
  const u = URL.createObjectURL(b), CX = 84, CY = 170, CL = 356, CA = 534;
  try { const i = await foto(u); g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 50; g.shadowOffsetY = 22; g.fillStyle = '#111'; g.beginPath(); g.roundRect(CX, CY, CL, CA, 12); g.fill(); g.restore(); g.save(); g.beginPath(); g.roundRect(CX, CY, CL, CA, 12); g.clip(); const e = Math.max(CL / i.naturalWidth, CA / i.naturalHeight), w = i.naturalWidth * e, h = i.naturalHeight * e; g.imageSmoothingQuality = 'high'; g.drawImage(i, CX + (CL - w) / 2, CY + (CA - h) / 2, w, h); g.restore(); } finally { URL.revokeObjectURL(u); }
  // título, autor e nota, centrados na altura da capa
  const X = 496, W = L - X - 72; g.textBaseline = 'alphabetic'; g.fillStyle = '#fff';
  const tt = caber(g, l.titulo, W, 300, 68, 34, (n) => `700 ${n}px Manrope, sans-serif`, 1.14), au = l.autor ? caber(g, l.autor, W, 90, 36, 26, (n) => `500 ${n}px Manrope, sans-serif`, 1.25) : null;
  const hT = tt.linhas.length * tt.n * 1.14, hA = au ? au.linhas.length * au.n * 1.25 + 14 : 0, hE = l.avaliacao ? 70 : 0; let y = CY + (CA - hT - hA - hE) / 2;
  g.font = `700 ${tt.n}px Manrope, sans-serif`; for (const x of tt.linhas) { g.fillText(x, X, y + tt.n * .92); y += tt.n * 1.14; }
  if (au) { y += 14; g.font = `500 ${au.n}px Manrope, sans-serif`; g.fillStyle = '#cdbdf2'; for (const x of au.linhas) { g.fillText(x, X, y + au.n * .95); y += au.n * 1.25; } }
  if (l.avaliacao) { y += 24; for (let i = 0; i < 5; i++) { const cheia = Math.max(0, Math.min(1, l.avaliacao - i)); g.save(); g.translate(X + i * 54, y); g.scale(1.9, 1.9); const s = new Path2D('m12 3.8 2.5 5.2 5.7.8-4.1 4 1 5.7-5.1-2.700-5.100 2.700 1-5.700-4.100-4 5.700-.8z'); g.fillStyle = 'rgba(255,255,255,.18)'; g.fill(s); if (cheia) { g.beginPath(); g.rect(0, 0, 24 * cheia, 24); g.clip(); g.fillStyle = '#f3c667'; g.fill(s); } g.restore(); } }
  // números
  const n = fatos.length; if (n) { const l1 = (L - 168) / n; fatos.forEach((x, i) => { const cx = 84 + i * l1; g.fillStyle = '#fff'; g.font = '700 62px Manrope, sans-serif'; g.fillText(x.valor, cx, 822, l1 - 20); g.fillStyle = '#cdbdf2'; g.font = '500 30px Manrope, sans-serif'; g.fillText(x.nome, cx, 866); }); }
  // corvo pousado embaixo, à direita
  if (comCorvo) { try { const [q, k, ...p] = await Promise.all([CORVO.corpo, CORVO.cabeca, ...CORVO.pupilas.map((x) => x.url)].map(foto)), w = 264, h = 396, x0 = L - w - 44, y0 = A - h - 18; g.drawImage(q, x0, y0, w, h); g.drawImage(k, x0, y0, w, h); p.forEach((im, i) => { const s = CORVO.pupilas[i]; g.drawImage(im, x0 + (s.x / 100) * w, y0 + (s.y / 100) * h, (s.l / 100) * w, (s.a / 100) * h); }); } catch { /* sem o corvo, a imagem continua boa */ } }
  // trechos
  const topo = n ? 930 : 790, base = 1218, LQ = comCorvo ? 640 : L - 168; let sobra = base - topo, yq = topo; const cada = trechos.slice(0, 2), vao = 34;
  cada.forEach((t, i) => { const alt = i === 0 && cada.length > 1 ? (sobra - vao) * Math.max(.4, Math.min(.6, t.length / (t.length + cada[1].length))) : sobra, q = caber(g, `“${t.replace(/^["“”«»]+|["“”«»]+$/g, '')}”`, LQ - 30, alt, 42, 21, (z) => `italic 400 ${z}px Gelasio, serif`, 1.36), h = q.linhas.length * q.n * 1.36; g.fillStyle = '#9d6bff'; g.fillRect(84, yq + 4, 5, h - 6); g.fillStyle = '#f3edff'; q.linhas.forEach((x, j) => g.fillText(x, 114, yq + q.n * 1.02 + j * q.n * 1.36)); yq += h + vao; sobra = base - yq; });
  // letreiro
  g.save(); g.translate(72, A - 104); const e = 232 / LETREIRO.largura; g.scale(e, e); g.fillStyle = '#e4d8ff'; for (const x of LETREIRO.letras) g.fill(new Path2D(x), 'evenodd'); g.restore();
  return new Promise((ok, erro) => c.toBlob((x) => (x ? ok(x) : erro(new Error('Não consegui montar a imagem.'))), 'image/jpeg', .92));
}
/** O troféu ganho, para mostrar por aí. */
export async function desenharTrofeu(d: Desafio, nome: string, resumo: string): Promise<Blob> {
  await Promise.all(['800 60px Manrope', '500 34px Manrope'].map((f) => document.fonts.load(f, 'Aãç'))).catch(() => 0);
  const c = document.createElement('canvas'); c.width = L; c.height = A; const g = c.getContext('2d')!, t = tipoDe(d.tipo), f = g.createLinearGradient(0, 0, 0, A); f.addColorStop(0, '#171427'); f.addColorStop(.5, '#32195f'); f.addColorStop(1, '#120e1c'); g.fillStyle = f; g.fillRect(0, 0, L, A);
  g.save(); g.translate(L / 2, 520); for (let i = 0; i < 24; i++) { g.rotate(Math.PI / 12); const r = g.createLinearGradient(0, 0, 0, -760); r.addColorStop(0, 'rgba(255,220,140,.20)'); r.addColorStop(1, 'rgba(255,220,140,0)'); g.fillStyle = r; g.beginPath(); g.moveTo(0, 0); g.lineTo(-46, -760); g.lineTo(46, -760); g.fill(); } g.restore();
  g.save(); g.translate(150, A - 340 * 1.95); g.scale(1.95, 1.95); g.fillStyle = '#0d0a17'; g.globalAlpha = .5; g.fill(new Path2D(CASTELO)); g.restore();
  g.drawImage(await foto(TROFEUS[d.tipo].metal), L / 2 - 312, 150, 624, 780); g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.fillStyle = '#e4d8ff'; g.font = '500 34px Manrope, sans-serif'; g.fillText(nome ? `${nome} venceu o desafio ${t.nome.toLowerCase()}` : `Desafio ${t.nome.toLowerCase()} vencido`, L / 2, 108, L - 120);
  g.fillStyle = '#fff'; g.font = '800 82px Manrope, sans-serif'; g.fillText(t.trofeu, L / 2, 1030, L - 120); g.fillStyle = '#ffe2a0'; g.font = '600 36px Manrope, sans-serif'; g.fillText(resumo, L / 2, 1092, L - 120);
  const e = 250 / LETREIRO.largura; g.translate(L / 2 - 125, A - 124); g.scale(e, e); g.fillStyle = '#e4d8ff'; for (const x of LETREIRO.letras) g.fill(new Path2D(x), 'evenodd');
  return new Promise((ok, erro) => c.toBlob((x) => (x ? ok(x) : erro(new Error('Não consegui montar a imagem.'))), 'image/jpeg', .92));
}

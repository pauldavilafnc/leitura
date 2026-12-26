import type { Paleta, RGB } from './cores';
import { CASTELO, JANELAS, VOO } from './castelo';
/**
 * Cenário de fundo, bem discreto. Escuro: o castelo na neblina. Claro: fileiras de livros e corvos ao longe.
 * É desenhado uma única vez e vira imagem parada, então não custa nada para rolar a tela.
 */
const rgba = (c: RGB, a: number) => `rgba(${c.map(Math.round).join(',')},${a})`;
const mist = (a: RGB, b: RGB, t: number): RGB => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t) as RGB;
function nevoa(g: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, c: RGB, a: number) { g.save(); g.translate(x, y); g.scale(rx, ry); const d = g.createRadialGradient(0, 0, 0, 0, 0, 1); d.addColorStop(0, rgba(c, a)); d.addColorStop(.55, rgba(c, a * .38)); d.addColorStop(1, rgba(c, 0)); g.fillStyle = d; g.fillRect(-1, -1, 2, 2); g.restore(); }
function arvore(g: CanvasRenderingContext2D, x: number, y: number, t: number, ang: number, r: () => number, n = 0) { if (n > 6 || t < 3) return; const x2 = x + Math.cos(ang) * t, y2 = y + Math.sin(ang) * t; g.lineWidth = Math.max(.5, t * .085); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(ang + .25) * t * .5, y + Math.sin(ang + .25) * t * .5, x2, y2); g.stroke(); for (let i = 0; i < 2 + (r() > .6 ? 1 : 0); i++) arvore(g, x2, y2, t * (.62 + r() * .2), ang + (r() - .5) * 1.7, r, n + 1); }

export function desenharCenario(p: Paleta, escuro: boolean, L: number, A: number): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = L; c.height = A; const g = c.getContext('2d')!, [f1, f2, f3, luz] = p.fitas, U = Math.min(L, A * .62); let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const d = g.createLinearGradient(0, 0, 0, A);
  if (escuro) {
    [[0, mist(p.fundo, luz, .35)], [.30, mist(p.fundo, f1, .42)], [.58, mist(p.fundo, f2, .46)], [.82, mist(p.fundo, f3, .5)], [1, mist(p.fundo, luz, .55)]].forEach(([k, v]) => d.addColorStop(k as number, rgba(v as RGB, 1))); g.fillStyle = d; g.fillRect(0, 0, L, A);
    const prata: RGB = [214, 204, 236];
    for (let i = 0; i < 9; i++) nevoa(g, r() * L, A * (.05 + r() * .5), U * (.3 + r() * .5), U * (.07 + r() * .10), i % 2 ? f1 : f2, .13);
    const e = (U * 1.06) / 400, cx = L / 2 - 200 * e, cy = A * .80 - 340 * e, pedra = mist(luz, f1, .30);
    g.save(); g.translate(cx, cy); g.scale(e, e); g.fillStyle = rgba(pedra, .30); g.fill(new Path2D(CASTELO)); g.fillStyle = 'rgba(236,190,128,.11)'; g.fill(new Path2D(JANELAS)); g.restore();
    g.fillStyle = rgba(luz, .34); for (const [x, y, t, v] of [[.30, .20, .9, .2], [.42, .27, .6, -.2], [.62, .24, .7, .1], [.20, .31, .5, .1], [.52, .17, .5, -.1], [.72, .33, .45, .25]]) { g.save(); g.translate(L * x, A * y); g.rotate(v); const z = (t * U) / 420; g.scale(z, z); g.fill(new Path2D(VOO)); g.restore(); }
    for (let i = 0; i < 7; i++) nevoa(g, r() * L, A * (.66 + r() * .2), U * (.4 + r() * .5), U * (.06 + r() * .08), i % 2 ? mist(f1, prata, .12) : f2, .20);
    g.strokeStyle = rgba(mist(luz, p.fundo, .3), .28); g.lineCap = 'round'; arvore(g, L * .02, A * 1.01, U * .24, -1.25, r); arvore(g, L * .99, A * 1.01, U * .27, -1.9, r); arvore(g, L * .82, A * 1.02, U * .15, -1.7, r);
  } else {
    [[0, mist(p.fundo, luz, .55)], [.45, p.fundo], [1, mist(p.fundo, f1, .55)]].forEach(([k, v]) => d.addColorStop(k as number, rgba(v as RGB, 1))); g.fillStyle = d; g.fillRect(0, 0, L, A);
    const tom = mist(p.fundo, p.cor, .5), casa = (k: number) => rgba(tom, k), chao = A * .985, u = U / 360;
    nevoa(g, L * .5, A * .06, L * .9, A * .32, luz, .7);
    // uma fileira de livros em pé: larguras e alturas variadas, alguns inclinados, filetes na lombada
    const fila = (base: number, escala: number, forca: number) => {
      let x = -6 * u;
      while (x < L) {
        const w = (11 + r() * 17) * u * escala, h = (62 + r() * 58) * u * escala, sorte = r(), k = forca * (.62 + r() * .5);
        if (sorte > .93) { x += w * 1.6; continue; }
        g.save(); g.translate(x, base); if (sorte < .07) { g.translate(w * .9, 0); g.rotate(-.17); }
        g.fillStyle = casa(k); g.beginPath(); g.roundRect(0, -h, w, h, [2.500 * u, 2.500 * u, 0, 0]); g.fill();
        g.fillStyle = rgba(luz, .42); g.fillRect(0, -h * .86, w, 1.500 * u); g.fillRect(0, -h * .80, w, 1 * u); g.fillRect(0, -h * .14, w, 1.500 * u); if (sorte > .5) { g.beginPath(); g.arc(w / 2, -h * .5, w * .17, 0, 7); g.fill(); }
        g.restore(); x += w + (sorte < .07 ? w * 1.1 : 1.500 * u);
      }
      g.fillStyle = casa(forca * 1.25); g.fillRect(0, base, L, 5 * u * escala);
    };
    fila(A * .80, .82, .10); fila(chao, 1.12, .17);
    // corvos ao longe
    g.fillStyle = casa(.24); for (const [x, y, t, v] of [[.40, .17, .8, .1], [.56, .23, .55, -.15], [.22, .40, .5, .2], [.74, .33, .6, .05]]) { g.save(); g.translate(L * x, A * y); g.rotate(v); const z = t * u * .9; g.scale(z, z); g.fill(new Path2D(VOO)); g.restore(); }
  }
  return c;
}
/** Moldura de manuscrito em nove partes: cantos recortados com um losango, na cor do tema. */
export function moldura(cor: string): string {
  const canto = (t: string) => `<g transform="${t}"><path d="M21 2.500H13Q12.500 12.500 2.500 13V21" fill="none"/><path d="M6 2.200 9.800 6 6 9.800 2.200 6z" stroke="none" fill="${cor}"/></g>`;
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="63" height="63" stroke="${cor}" stroke-width="1">${canto('')}${canto('translate(63) scale(-1 1)')}${canto('translate(0 63) scale(1 -1)')}${canto('translate(63 63) scale(-1)')}<path d="M21 2.500h21M21 60.500h21M2.500 21v21M60.500 21v21"/></svg>`)}")`;
}

/** Ladrilhos de papel gerados na hora: fibras longas (textura) ou pontos finos (granulado). */
export function desenharPapel(t: number, fibras: boolean): string {
  const c = document.createElement('canvas'); c.width = c.height = t; const g = c.getContext('2d')!; let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  if (fibras) { for (let i = 0; i < 900; i++) { const x = r() * t, y = r() * t, a = r() * 7, l = 6 + r() * 26; g.strokeStyle = `rgb(110 80 40 / ${.03 + r() * .08})`; g.lineWidth = .6 + r(); for (const dx of [0, -t]) for (const dy of [0, -t]) { g.beginPath(); g.moveTo(x + dx, y + dy); g.quadraticCurveTo(x + dx + Math.cos(a) * l * .5 + r() * 5, y + dy + Math.sin(a) * l * .5, x + dx + Math.cos(a) * l, y + dy + Math.sin(a) * l); g.stroke(); } } }
  else { const d = g.createImageData(t, t); for (let i = 0; i < d.data.length; i += 4) { const v = r() < .5 ? 0 : 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = r() * 46; } g.putImageData(d, 0, 0); }
  return c.toDataURL('image/png');
}

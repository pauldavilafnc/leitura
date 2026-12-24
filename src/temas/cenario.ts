import type { Paleta, RGB } from './cores';
import { CASTELO, JANELAS, ogiva, VOO } from './castelo';
/**
 * Cenário de fundo. Escuro: o castelo na neblina, sob a lua. Claro: o salão da biblioteca com luz entrando.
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
    const lx = L * .80, ly = A * .115, prata: RGB = [214, 204, 236]; nevoa(g, lx, ly, U * .75, U * .75, mist(f1, prata, .45), .34); nevoa(g, lx, ly, U * .17, U * .17, prata, .30); g.fillStyle = rgba(prata, .09); g.beginPath(); g.arc(lx, ly, U * .052, 0, 7); g.fill();
    for (let i = 0; i < 9; i++) nevoa(g, r() * L, A * (.05 + r() * .5), U * (.3 + r() * .5), U * (.07 + r() * .10), i % 2 ? f1 : f2, .22);
    const e = (U * 1.06) / 400, cx = L / 2 - 200 * e, cy = A * .80 - 340 * e, pedra = mist(luz, f1, .30);
    g.save(); g.translate(cx, cy); g.scale(e, e); g.fillStyle = rgba(pedra, .62); g.fill(new Path2D(CASTELO)); g.fillStyle = 'rgba(236,190,128,.20)'; g.fill(new Path2D(JANELAS)); g.restore();
    g.fillStyle = rgba(luz, .55); for (const [x, y, t, v] of [[.30, .20, .9, .2], [.42, .27, .6, -.2], [.62, .24, .7, .1], [.20, .31, .5, .1], [.52, .17, .5, -.1], [.72, .33, .45, .25]]) { g.save(); g.translate(L * x, A * y); g.rotate(v); const z = (t * U) / 420; g.scale(z, z); g.fill(new Path2D(VOO)); g.restore(); }
    for (let i = 0; i < 7; i++) nevoa(g, r() * L, A * (.66 + r() * .2), U * (.4 + r() * .5), U * (.06 + r() * .08), i % 2 ? mist(f1, prata, .12) : f2, .34);
    g.strokeStyle = rgba(mist(luz, p.fundo, .15), .85); g.lineCap = 'round'; arvore(g, L * .02, A * 1.01, U * .24, -1.25, r); arvore(g, L * .99, A * 1.01, U * .27, -1.9, r); arvore(g, L * .82, A * 1.02, U * .15, -1.7, r);
  } else {
    [[0, mist(p.fundo, luz, .55)], [.45, p.fundo], [1, mist(p.fundo, f1, .55)]].forEach(([k, v]) => d.addColorStop(k as number, rgba(v as RGB, 1))); g.fillStyle = d; g.fillRect(0, 0, L, A);
    // nave em perspectiva: arcos ogivais que se aproximam da janela ao fundo
    const cx = L / 2, topo = A * .02; nevoa(g, cx, A * .40, U * .8, A * .42, luz, .95);
    for (let i = 0; i < 6; i++) { const k = .80 ** i, w = L * 1.16 * k, y = topo + (A * .40 - topo) * (1 - k), h = A * 1.1 - y; g.lineWidth = Math.max(1, U * .024 * k); g.strokeStyle = rgba(mist(f3, p.tinta, .10), .42 - i * .035); g.stroke(new Path2D(ogiva(cx - w / 2, y, w, h))); g.lineWidth = 1; g.strokeStyle = rgba(luz, .8); g.stroke(new Path2D(ogiva(cx - w / 2 + U * .02 * k, y + U * .02 * k, w - U * .04 * k, h))); }
    const w = L * 1.16 * .80 ** 6, y = topo + (A * .40 - topo) * (1 - .80 ** 6), h = A * 1.1 - y; g.save(); g.clip(new Path2D(ogiva(cx - w / 2, y, w, h))); g.fillStyle = rgba(luz, 1); g.fillRect(0, 0, L, A); [f1, f2, f3].forEach((q, i) => { g.fillStyle = rgba(q, .5); g.fillRect(cx - w / 2 + (i * w) / 3, y, w / 3 - 2, h); }); nevoa(g, cx, y + w * .5, w * .42, w * .42, luz, 1); g.restore();
    // o piso some na claridade
    const q0 = g.createLinearGradient(0, A * .50, 0, A * .86); q0.addColorStop(0, rgba(mist(p.fundo, f1, .30), 0)); q0.addColorStop(1, rgba(mist(p.fundo, f1, .38), .94)); g.fillStyle = q0; g.fillRect(0, A * .5, L, A * .5);
    // feixes de luz da tarde
    g.save(); g.globalCompositeOperation = 'soft-light'; for (const [x, a] of [[.16, .75], [.40, .55], [.66, .65]]) { const q = g.createLinearGradient(L * x, 0, L * (x + .30), A * .8); q.addColorStop(0, `rgba(255,248,232,${a})`); q.addColorStop(1, 'rgba(255,248,232,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(L * x, -10); g.lineTo(L * (x + .10), -10); g.lineTo(L * (x + .52), A * .9); g.lineTo(L * (x + .20), A * .9); g.fill(); } g.restore();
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

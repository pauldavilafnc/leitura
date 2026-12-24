import type { Paleta, RGB } from './cores';
/**
 * Fundo de "tinta na água": fitas translúcidas desenhadas pixel a pixel uma única vez,
 * em baixa resolução, na cor escolhida. Depois é só uma imagem parada: não custa nada para rolar a tela.
 */
export function desenharFita(p: Paleta, escuro: boolean, L = 216, A = 432): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = L; c.height = A;
  const g = c.getContext('2d')!, img = g.createImageData(L, A), o = img.data;
  const [f1, f2, f3, luz] = p.fitas;
  const suave = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const fitas = [
    { y: .20, i: .34, amp: .13, f: 2.3, fase: .4, larg: .20, a: f1, b: f3, forca: escuro ? .95 : .92 },
    { y: .56, i: -.30, amp: .10, f: 2.9, fase: 2.1, larg: .23, a: f2, b: f1, forca: escuro ? .85 : .80 },
    { y: .90, i: .24, amp: .09, f: 2.1, fase: 4.4, larg: .19, a: f1, b: f3, forca: escuro ? .75 : .70 },
  ];
  const mist = (x: RGB, y: RGB, t: number): RGB => [x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t];
  for (let y = 0, k = 0; y < A; y++) for (let x = 0; x < L; x++, k += 4) {
    const u = x / L, v = y / A;
    let cor = mist(p.fundo, luz, .55 * suave(1.1, 0, Math.hypot(u - .75, (v - .1) * 1.6)));
    for (const r of fitas) {
      const centro = r.y + r.i * (u - .5) + r.amp * Math.sin(u * r.f * 1.6 + r.fase);
      const larg = r.larg * (.42 + .58 * Math.abs(Math.sin(u * 2.1 + r.fase * 1.7)));
      const d = (v - centro) / larg; // -1 = dobra nítida, 1 = borda que se dissolve
      if (d < -1.06 || d > 1) continue;
      const seda = .5 + .5 * Math.sin(d * 21 + Math.sin(u * 5 + r.fase) * 3 + u * 9);
      const alfa = suave(-1.06, -.80, d) * suave(1, -.55, d) * r.forca * (.80 + .20 * seda);
      let t = mist(r.a, r.b, suave(.15, -1, d) * (.35 + .65 * suave(.05, .95, u)));
      t = mist(t, luz, (escuro ? .10 : .30) * seda * suave(1, -.4, d));
      cor = mist(cor, t, alfa);
    }
    const ruido = ((Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1) * 1.4; // evita faixas no degradê
    o[k] = cor[0] + ruido; o[k + 1] = cor[1] + ruido; o[k + 2] = cor[2] + ruido; o[k + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return c;
}

/** Ladrilhos de papel gerados na hora: fibras longas (textura) ou pontos finos (granulado). */
export function desenharPapel(t: number, fibras: boolean): string {
  const c = document.createElement('canvas'); c.width = c.height = t; const g = c.getContext('2d')!; let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  if (fibras) { for (let i = 0; i < 900; i++) { const x = r() * t, y = r() * t, a = r() * 7, l = 6 + r() * 26; g.strokeStyle = `rgb(110 80 40 / ${.03 + r() * .08})`; g.lineWidth = .6 + r(); for (const dx of [0, -t]) for (const dy of [0, -t]) { g.beginPath(); g.moveTo(x + dx, y + dy); g.quadraticCurveTo(x + dx + Math.cos(a) * l * .5 + r() * 5, y + dy + Math.sin(a) * l * .5, x + dx + Math.cos(a) * l, y + dy + Math.sin(a) * l); g.stroke(); } } }
  else { const d = g.createImageData(t, t); for (let i = 0; i < d.data.length; i += 4) { const v = r() < .5 ? 0 : 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = r() * 46; } g.putImageData(d, 0, 0); }
  return c.toDataURL('image/png');
}

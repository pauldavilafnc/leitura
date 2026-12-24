import type { NomeCor } from '../tipos/modelos';

/**
 * Cada cor é descrita em OKLCH (matiz e saturação). As variações claras e escuras são
 * calculadas, e a claridade é ajustada até o contraste de leitura ficar dentro do WCAG AA.
 */
export interface DefCor { id: NomeCor; nome: string; h: number; c: number; vizinha: number; faisca: number; brilhante?: boolean }
export const CORES: DefCor[] = [
  { id: 'azul', nome: 'Azul', h: 258, c: .19, vizinha: 292, faisca: 22 },
  { id: 'roxo', nome: 'Roxo', h: 298, c: .19, vizinha: 262, faisca: 350 },
  { id: 'rosa', nome: 'Rosa', h: 352, c: .19, vizinha: 312, faisca: 48 },
  { id: 'laranja', nome: 'Laranja', h: 52, c: .165, vizinha: 18, faisca: 88, brilhante: true },
  { id: 'verde', nome: 'Verde', h: 158, c: .13, vizinha: 195, faisca: 118 },
  { id: 'vermelho', nome: 'Vermelho', h: 24, c: .19, vizinha: 352, faisca: 62 },
  { id: 'ciano', nome: 'Ciano', h: 212, c: .12, vizinha: 180, faisca: 278 },
  { id: 'grafite', nome: 'Preto e grafite', h: 270, c: .012, vizinha: 250, faisca: 280 },
  { id: 'dourado', nome: 'Dourado', h: 86, c: .135, vizinha: 58, faisca: 112, brilhante: true },
];
export type RGB = [number, number, number];

export function oklch(L: number, C: number, H: number): RGB {
  // reduz a saturação até caber no sRGB, sem distorcer o matiz
  for (let c = C; ; c -= .004) {
    const a = c * Math.cos((H * Math.PI) / 180), b = c * Math.sin((H * Math.PI) / 180);
    const l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3;
    const lin = [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s];
    if (c <= 0 || lin.every((v) => v >= -.0005 && v <= 1.0005))
      return lin.map((v) => { const x = Math.min(1, Math.max(0, v)); return Math.round(255 * (x <= .0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - .055)); }) as RGB;
  }
}
export function luminancia([r, g, b]: RGB) {
  const f = (v: number) => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; };
  return .2126 * f(r) + .7152 * f(g) + .0722 * f(b);
}
export const contraste = (a: RGB, b: RGB) => { const x = luminancia(a), y = luminancia(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const css = (c: RGB) => `rgb(${c.join(' ')})`;
const trio = (c: RGB) => c.join(' ');

function ate(L: number, passo: number, C: number, H: number, contra: RGB, minimo: number): RGB {
  let c = oklch(L, C, H);
  while (contraste(c, contra) < minimo && L > .05 && L < .98) { L += passo; c = oklch(L, C, H); }
  return c;
}
export interface Paleta {
  fundo: RGB; tinta: RGB; tinta2: RGB; superficie: RGB; cor: RGB; cor2: RGB; sobre: RGB; corTexto: RGB; perigo: RGB;
  fitas: RGB[];
}
export function paleta(id: NomeCor, escuro: boolean): Paleta {
  const d = CORES.find((c) => c.id === id)!, cinza = id === 'grafite';
  const suave = cinza ? .006 : Math.min(.05, d.c * .26);
  const fundo = escuro ? oklch(.185, suave * .8, d.h) : oklch(.945, suave * .55, d.h);
  const superficie = escuro ? oklch(.255, suave * .85, d.h) : oklch(.985, suave * .2, d.h);
  const tinta = escuro ? oklch(.965, suave * .25, d.h) : oklch(.235, suave, d.h);
  const branco: RGB = [255, 255, 255], preto = oklch(.2, suave, d.h);
  const fitas = escuro
    ? [oklch(.38, d.c * .85, d.h), oklch(.32, d.c * .8, d.vizinha), oklch(.45, d.c * .9, d.faisca), oklch(.13, suave * .7, d.h)]
    : [oklch(.79, d.c * .72, d.h), oklch(.85, d.c * .55, d.vizinha), oklch(.84, d.c * .75, d.faisca), oklch(.99, suave * .2, d.h)];
  // pior caso para o texto: a fita mais forte, só levemente coberta pelo vidro
  const cobertas = fitas.slice(0, 3).map((f) => f.map((v, i) => v + (superficie[i] - v) * .25) as RGB);
  const piorFundo = cobertas.reduce((a, b) => ((luminancia(b) > luminancia(a)) === escuro ? b : a));
  const claroNoBotao = d.brilhante || (cinza && escuro);
  const sobre = claroNoBotao ? preto : branco;
  const cor = claroNoBotao ? oklch(cinza ? .86 : .79, d.c, d.h) : cinza ? oklch(.32, .012, d.h) : ate(.60, -.01, d.c, d.h, branco, 4.9);
  const cor2 = claroNoBotao ? oklch(cinza ? .74 : .74, d.c * .95, d.vizinha) : cinza ? oklch(.22, .01, d.h) : ate(.56, -.01, d.c * .95, d.vizinha, branco, 4.9);
  return {
    fundo, superficie, tinta, cor, cor2, sobre,
    tinta2: escuro ? ate(.74, .01, suave * .5, d.h, piorFundo, 4.6) : ate(.47, -.01, suave * .9, d.h, piorFundo, 4.6),
    corTexto: escuro ? ate(.78, .01, d.c * .75, d.h, piorFundo, 4.6) : ate(.52, -.01, d.c, d.h, piorFundo, 4.6),
    perigo: escuro ? ate(.74, .01, .15, 22, piorFundo, 4.6) : ate(.52, -.01, .19, 25, piorFundo, 4.6),
    fitas,
  };
}
export function variaveis(p: Paleta): Record<string, string> {
  return {
    '--fundo': css(p.fundo), '--superficie': css(p.superficie), '--superficie-t': trio(p.superficie), '--tinta': css(p.tinta), '--tinta-t': trio(p.tinta),
    '--tinta2': css(p.tinta2), '--cor': css(p.cor), '--cor-t': trio(p.cor), '--cor2': css(p.cor2), '--cor2-t': trio(p.cor2),
    '--sobre': css(p.sobre), '--sobre-t': trio(p.sobre), '--cor-texto': css(p.corTexto), '--perigo': css(p.perigo),
  };
}

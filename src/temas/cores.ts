import type { NomeCor } from '../tipos/modelos';

/**
 * Cada cor é descrita em OKLCH (matiz e saturação). As variações claras e escuras são
 * calculadas, e a claridade é ajustada até o contraste de leitura ficar dentro do WCAG AA.
 */
export interface DefCor { id: NomeCor; nome: string; h: number; c: number; vizinha: number; /** Claridade de partida da cor nos temas claro e escuro. */ l?: [number, number]; /** No escuro, o botão é claro com letra escura, como metal. */ metal?: boolean; /** Matiz do papel no tema claro e das letras coloridas no escuro. O vinho clareado viraria rosa; assim vira pergaminho e cobre. */ papel?: number }
export const CORES: DefCor[] = [
  { id: 'roxo', nome: 'Ravenhall', h: 295, c: .24, vizinha: 285 },
  { id: 'grafite', nome: 'Grafite', h: 270, c: .012, vizinha: 250 },
  { id: 'vinho', nome: 'Vinho', h: 18, c: .145, vizinha: 8, l: [.41, .45], papel: 52 },
  { id: 'ouro', nome: 'Ouro velho', h: 80, c: .105, vizinha: 60, l: [.45, .50], metal: true },
  { id: 'musgo', nome: 'Musgo', h: 152, c: .072, vizinha: 170, l: [.40, .45] },
  { id: 'noite', nome: 'Meia-noite', h: 252, c: .085, vizinha: 265, l: [.39, .47] },
];
/** Cores que saíram do aplicativo e a que ficou no lugar. */
export const COR_NOVA = new Map<unknown, NomeCor>([['azul', 'noite'], ['verde', 'musgo'], ['vermelho', 'vinho']]);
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
const hex = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB;
/** Tons de referência do Ravenhall: noite, violeta profundo, ameixa e índigo. */
export const RAVENHALL = { noite: hex('#1E1C2F'), violeta: hex('#4A12A6'), ameixa: hex('#2C1757'), indigo: hex('#4B1FA8') };
export function paleta(id: NomeCor, escuro: boolean): Paleta {
  const d = CORES.find((c) => c.id === id)!, cinza = id === 'grafite', casa = id === 'roxo', gotica = !!d.l, R = RAVENHALL;
  const hp = d.papel ?? d.h, suave = cinza ? .006 : Math.min(.05, d.c * .30), branco: RGB = [255, 255, 255];
  const fundo = escuro ? (casa ? hex('#140F28') : oklch(gotica ? .175 : .215, suave * .8, d.h)) : casa ? hex('#F1ECFB') : oklch(.93, suave * .38, hp);
  const superficie = escuro ? (casa ? hex('#271C48') : oklch(gotica ? .235 : .275, suave, d.h)) : casa ? hex('#FDFBFF') : oklch(.982, suave * .15, hp);
  const tinta = escuro ? (casa ? hex('#F2EDF7') : oklch(.955, suave * .3, d.h)) : casa ? R.noite : oklch(.235, suave, d.h);
  const preto = oklch(.2, suave, d.h);
  const fitas = casa
    ? (escuro ? [R.violeta, R.indigo, R.ameixa, hex('#0C0819')] : [hex('#CDB4F7'), hex('#D6CBFA'), hex('#C6C4F5'), hex('#FFFBF7')])
    : escuro ? [oklch(gotica ? .27 : .30, d.c * .7, d.h), oklch(gotica ? .29 : .33, d.c * .55, d.vizinha), oklch(.26, suave * 1.4, d.h), oklch(.14, suave * .7, d.h)]
      : [oklch(.84, d.c * .32, hp), oklch(.87, d.c * .25, d.papel ?? d.vizinha), oklch(.83, suave * .8, hp), oklch(.99, .008, 80)];
  // pior caso para o texto: o ponto mais forte do cenário, só levemente coberto pelo vidro
  const cobertas = fitas.slice(0, 3).map((f) => f.map((v, i) => v + (superficie[i] - v) * .25) as RGB);
  const piorFundo = cobertas.reduce((a, b) => ((luminancia(b) > luminancia(a)) === escuro ? b : a));
  const claroNoBotao = (cinza || !!d.metal) && escuro, sobre = claroNoBotao ? preto : branco;
  const cor = claroNoBotao ? oklch(cinza ? .84 : .77, d.c * .85, d.h) : casa ? (escuro ? hex('#7C3AED') : hex('#6D28D9')) : cinza ? oklch(.34, .012, d.h) : ate(d.l?.[escuro ? 1 : 0] ?? .50, -.01, d.c, d.h, branco, 4.7);
  const cor2 = claroNoBotao ? oklch(cinza ? .70 : .68, d.c * .82, d.vizinha) : casa ? (escuro ? hex('#4C1D95') : hex('#4C1D95')) : cinza ? oklch(.22, .01, d.h) : ate((d.l?.[escuro ? 1 : 0] ?? .50) - .13, -.01, d.c * .9, d.vizinha, branco, 4.9);
  return {
    fundo, superficie, tinta, cor, cor2, sobre, fitas,
    tinta2: escuro ? ate(.76, .01, suave * .6, d.h, piorFundo, 4.6) : ate(.46, -.01, suave, d.h, piorFundo, 4.6),
    corTexto: escuro ? ate(.80, .01, d.c * .62, casa ? 300 : hp, piorFundo, 4.6) : casa ? ate(.46, -.01, .24, 295, piorFundo, 4.6) : ate(.48, -.01, d.c, d.h, piorFundo, 4.6),
    perigo: escuro ? ate(.76, .01, .13, 18, piorFundo, 4.6) : ate(.48, -.01, .17, 20, piorFundo, 4.6),
  };
}
export function variaveis(p: Paleta): Record<string, string> {
  return {
    '--fundo': css(p.fundo), '--superficie': css(p.superficie), '--superficie-t': trio(p.superficie), '--tinta': css(p.tinta), '--tinta-t': trio(p.tinta),
    '--tinta2': css(p.tinta2), '--cor': css(p.cor), '--cor-t': trio(p.cor), '--cor2': css(p.cor2), '--cor2-t': trio(p.cor2),
    '--sobre': css(p.sobre), '--sobre-t': trio(p.sobre), '--v1': css(p.fitas[0]), '--v2': css(p.fitas[1]), '--v3': css(p.fitas[2]), '--cor-texto': css(p.corTexto), '--perigo': css(p.perigo),
  };
}

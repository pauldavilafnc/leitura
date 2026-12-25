/** ISBN e leitura do código de barras (EAN-13), sem biblioteca. */
export const digitoOk = (s: string) => /^\d{13}$/.test(s) && [...s].reduce((t, c, i) => t + Number(c) * (i % 2 ? 3 : 1), 0) % 10 === 0;
/** Aceita ISBN de 10 ou 13 números, com ou sem traços, e devolve o de 13. Texto comum devolve null. */
export function lerIsbn(texto: string): string | null {
  const s = texto.replace(/^\s*isbn\s*:?/i, '').replace(/[\s-]/g, '').toUpperCase();
  if (/^97[89]\d{10}$/.test(s)) return digitoOk(s) ? s : null;
  if (!/^\d{9}[\dX]$/.test(s) || [...s].reduce((t, c, i) => t + (c === 'X' ? 10 : Number(c)) * (10 - i), 0) % 11) return null;
  const b = '978' + s.slice(0, 9), d = [...b].reduce((t, c, i) => t + Number(c) * (i % 2 ? 3 : 1), 0);
  return b + ((10 - (d % 10)) % 10);
}
const L = ['3211', '2221', '2122', '1411', '1132', '1231', '1114', '1312', '1213', '3112'].map((p) => [...p].map(Number));
const G = L.map((p) => [...p].reverse());
const PRIMEIRO = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];

/** Larguras das faixas claras e escuras da linha, com a borda calculada entre dois pontos. Começa por uma faixa escura. */
function faixas(v: ArrayLike<number>): number[] {
  const n = v.length, j = Math.max(8, n >> 5), soma = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) soma[i + 1] = soma[i] + v[i];
  const d = (i: number) => { const a = Math.max(0, i - j), b = Math.min(n, i + j + 1); return v[i] - (soma[b] - soma[a]) / (b - a); };
  const o: number[] = []; let ant = d(0), ultima = 0, comecou = false;
  for (let i = 1; i < n; i++) {
    const x = d(i);
    if ((ant < 0) !== (x < 0)) { const p = i - 1 + ant / (ant - x); if (comecou) o.push(p - ultima); else comecou = x < 0; ultima = p; }
    ant = x;
  }
  return o;
}
const numero = (f: number[], i: number, comG: boolean): [number, boolean] | null => {
  const t = f[i] + f[i + 1] + f[i + 2] + f[i + 3]; let melhor = 9, segundo = 9, r: [number, boolean] | null = null;
  for (let g = 0; g < (comG ? 2 : 1); g++) for (let k = 0; k < 10; k++) {
    const p = (g ? G : L)[k]; let e = 0; for (let q = 0; q < 4; q++) e += Math.abs((f[i + q] * 7) / t - p[q]);
    if (e < melhor) { segundo = melhor; melhor = e; r = [k, !!g]; } else if (e < segundo) segundo = e;
  }
  return melhor < 1.7 && segundo - melhor > .12 ? r : null;
};
function decodificar(f: number[]): string | null {
  for (let i = 0; i + 59 <= f.length; i += 2) {
    let t = 0; for (let k = 0; k < 59; k++) t += f[i + k];
    const m = t / 95, um = (k: number) => f[i + k] > m * .35 && f[i + k] < m * 1.9;
    if (![0, 1, 2, 27, 28, 29, 30, 31, 56, 57, 58].every(um)) continue;
    let s = '', par = '', ok = true;
    for (let k = 0; k < 12 && ok; k++) { const a = i + (k < 6 ? 3 + k * 4 : 8 + k * 4), x = f[a] + f[a + 1] + f[a + 2] + f[a + 3], r = Math.abs(x / m - 7) < 1.6 ? numero(f, a, k < 6) : null; if (r) { s += r[0]; if (k < 6) par += r[1] ? 'G' : 'L'; } else ok = false; }
    const p = ok ? PRIMEIRO.indexOf(par) : -1;
    if (p >= 0 && digitoOk(p + s)) return p + s;
  }
  return null;
}
/** Procura um ISBN em várias linhas da imagem (RGBA), nos dois sentidos. */
export function lerCodigo(px: ArrayLike<number>, l: number, a: number, linhas = 15): string | null {
  const v = new Float32Array(l);
  for (let n = 0; n < linhas; n++) {
    // do meio para as pontas: o código costuma estar no centro da mira
    const y = Math.min(a - 3, Math.max(0, Math.round(a / 2 + (n % 2 ? -1 : 1) * Math.ceil(n / 2) * (a / (linhas + 1)))));
    for (let x = 0; x < l; x++) { let s = 0; for (let k = 0; k < 3; k++) { const p = ((y + k) * l + x) * 4; s += px[p] * 3 + px[p + 1] * 6 + px[p + 2]; } v[x] = s; }
    for (const r of n < 7 ? [0, 2, 4] : [0]) {
      // imagem fora de foco: as linhas do meio também são tentadas com o contraste das bordas reforçado
      const w = r ? v.map((c, x) => (x < r || x >= l - r ? c : c * 4 - (v[x - r] + v[x + r]) * 1.5)) : v;
      for (let volta = 0; volta < 2; volta++) { const c = decodificar(faixas(w)); if (c && /^97[89]/.test(c)) return c; w.reverse(); }
    }
  }
  return null;
}

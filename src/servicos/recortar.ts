const FORA = /\b(isbn|copyright|todos os direitos|all rights|cataloga[cç][aã]o|cip-brasil|sum[aá]rio|[ií]ndice|dedicat[oó]ria|agradecimentos|ficha t[eé]cnica|tradu[cç][aã]o de|digitaliza)/i, MAX = 1100;
/** Texto de um pedaço de página, com uma quebra em cada parágrafo. */
export function emParagrafos(n: Node | undefined): string { if (!n) return ''; const c = n.cloneNode(true) as ParentNode & Node; c.querySelectorAll('p,div,h1,h2,h3,h4,h5,h6,li,blockquote,section,tr,br').forEach((e) => { e.before('\n'); e.after('\n'); }); return (c.textContent ?? '').replace(/\s*\n\s*/g, '\n').trim(); }
/** No PDF cada linha impressa vem separada: junta as que são do mesmo parágrafo e desfaz a palavra partida. */
export function juntarLinhas(t: string): string {
  const ls = t.split('\n').map((x) => x.trim()).filter(Boolean), cheia = Math.max(0, ...ls.map((x) => x.length)) * .82; let o = '';
  ls.forEach((x, i) => { const a = ls[i - 1]; if (!a) o = x; else if (/\p{L}-$/u.test(a) && /^\p{Ll}/u.test(x)) o = o.slice(0, -1) + x; else o += (/[.!?…:”"»]$/.test(a) && a.length < cheia ? '\n' : ' ') + x; }); return o;
}
/** Um pedaço que se lê bem sozinho: pula ficha, sumário e páginas quase vazias, e termina no fim de uma frase. */
export function recortar(bruto: string): string | null {
  let t = bruto.replace(/\u00ad/g, '').replace(/[ \t\u00a0]+/g, ' ').replace(/ ?\n ?/g, '\n').trim();
  // o nome do capítulo não faz falta aqui
  if (!FORA.test(t.slice(0, 200))) for (let m; (m = /^([^\n]{1,80})\n/.exec(t)) && !/[.!?…”"»]$/.test(m[1]);) t = t.slice(m[0].length);
  if (t.length < 500 || FORA.test(t.slice(0, 700)) || (t.match(/\.{4,}|\d+\n/g)?.length ?? 0) > 8) return null;
  // precisa parecer texto corrido, não lista nem verso solto
  if ((t.slice(0, MAX).match(/[.!?…]["”»]?\s/g)?.length ?? 0) < 3) return null; if (t.length <= MAX) return t;
  const c = t.slice(0, MAX), f = Math.max(...['. ', '! ', '? ', '… ', '.\n', '” '].map((x) => c.lastIndexOf(x))); return f > 400 ? c.slice(0, f + 1).trim() : `${c.slice(0, c.lastIndexOf(' '))}…`;
}

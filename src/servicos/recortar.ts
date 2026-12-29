const FORA = /\b(isbn|copyright|todos os direitos|all rights|cataloga[cç][aã]o|cip-brasil|sum[aá]rio|[ií]ndice|dedicat[oó]ria|agradecimentos|ficha t[eé]cnica|tradu[cç][aã]o de|digitaliza)/i, MAX = 1100;
/** Um pedaço que se lê bem sozinho: pula ficha, sumário e páginas quase vazias, e termina no fim de uma frase. */
export function recortar(bruto: string): string | null {
  const t = bruto.replace(/\u00ad/g, '').replace(/[ \t\u00a0]+/g, ' ').replace(/ ?\n ?/g, '\n').trim(); if (t.length < 500 || FORA.test(t.slice(0, 700)) || (t.match(/\.{4,}|\d+\n/g)?.length ?? 0) > 8) return null;
  // precisa parecer texto corrido, não lista nem verso solto
  if ((t.slice(0, MAX).match(/[.!?…]["”»]?\s/g)?.length ?? 0) < 3) return null; if (t.length <= MAX) return t;
  const c = t.slice(0, MAX), f = Math.max(...['. ', '! ', '? ', '… ', '.\n', '” '].map((x) => c.lastIndexOf(x))); return f > 400 ? c.slice(0, f + 1).trim() : `${c.slice(0, c.lastIndexOf(' '))}…`;
}

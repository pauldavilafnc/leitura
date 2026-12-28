/** Uma frase do livro: de `c` até `f` nas letras da seção, e o texto como deve ser falado. */
export interface Frase { c: number; f: number; t: string }
const ABREVIA = /(?:^|[\s(“"])(?:Sr|Sra|Srta|Dr|Dra|Prof|Profa|D|Exmo|Ex|pág|págs|p|pp|cap|vol|nº|n|art|fig|séc|Mr|Mrs|Ms|St|[A-ZÀ-Ý])\.\s*$/u, MAIOR = 280;
type Corta = { segment(t: string): Iterable<{ segment: string; index: number }> };
const Segmenter = (Intl as unknown as { Segmenter?: new (l: string, o: { granularity: string }) => Corta }).Segmenter;
function pontos(t: string): number[] {
  const o: number[] = []; if (Segmenter) { for (const x of new Segmenter('pt', { granularity: 'sentence' }).segment(t)) o.push(x.index + x.segment.length); return o; }
  for (const m of t.matchAll(/[.!?…]+["”’»)\]]*\s+/g)) o.push(m.index! + m[0].length); o.push(t.length); return o;
}
/** Corta um parágrafo em frases curtas, para o realce acompanhar a voz de perto. `base` é onde o parágrafo começa na seção. */
export function cortarFrases(t: string, base = 0, emendar = false): Frase[] {
  const o: Frase[] = []; let a = 0;
  const por = (i: number, j: number) => { while (i < j && /\s/.test(t[i])) i++; while (j > i && /\s/.test(t[j - 1])) j--; let s = t.slice(i, j); if (!/[\p{L}\p{N}]/u.test(s)) return; if (emendar) s = s.replace(/(\p{L})-\s+(?=\p{Ll})/gu, '$1'); o.push({ c: base + i, f: base + j, t: s.replace(/\s+/g, ' ').replace(/\u00ad/g, '') }); };
  for (const p of pontos(t)) {
    if (p < t.length && ABREVIA.test(t.slice(a, p))) continue;
    // frase muito longa: divide na pausa mais próxima do limite
    while (p - a > MAIOR) { const j = t.slice(a, a + MAIOR); let k = Math.max(...[';', ':', ',', '—', '–'].map((x) => j.lastIndexOf(x + ' '))) + 1; if (k < 80) k = j.lastIndexOf(' ') + 1; if (k < 40) k = MAIOR; por(a, a + k); a += k; }
    por(a, p); a = p;
  }
  return o;
}
const COMUNS: Record<string, string[]> = { pt: ['que', 'não', 'uma', 'para', 'com', 'os', 'como', 'ele', 'mais', 'dos', 'seu', 'ela', 'foi', 'do', 'da', 'em', 'um', 'é'], en: ['the', 'and', 'of', 'to', 'was', 'that', 'his', 'he', 'with', 'is', 'it', 'she', 'had', 'for', 'you', 'in'], es: ['el', 'los', 'las', 'una', 'con', 'del', 'y', 'por', 'lo', 'su', 'pero', 'había', 'más', 'es', 'en', 'un'] };
/** Palpite do idioma pelas palavras mais comuns. Na dúvida, português. */
export function idiomaDe(t: string): 'pt' | 'en' | 'es' { const ps = t.toLowerCase().match(/\p{L}+/gu) ?? [], n = (l: string) => ps.reduce((s, p) => s + (COMUNS[l].includes(p) ? 1 : 0), 0), pt = n('pt'), en = n('en'), es = n('es'); return en > pt && en > es ? 'en' : es > pt * 1.15 && es > en ? 'es' : 'pt'; }

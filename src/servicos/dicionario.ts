/** Dicionário gratuito: Wikcionário em português, consultado só quando a pessoa pede. */
export interface Classe { nome: string; forma: string; sentidos: string[] }
export interface Verbete { palavra: string; classes: Classe[]; raiz?: Verbete }
export const palavraDe = (s: string) => { const p = s.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, '').replace(/\u00ad/g, ''); return p && p.length <= 40 && p.split(/\s+/).length <= 3 ? p : ''; };
const FORA = /^(etimologia|pron[uú]ncia|ver tamb[ée]m|tradu[çc]|express|verbetes|sin[ôóo]n|ant[ôóo]n|fraseologia|refer|liga[çc]|anagrama|conjuga|hom[óôo]|par[óôo]nimo|cogn|deriva|hip[óôe]|top[ôóo]nimos|no wik|na wik|notas?|descendentes|brasil|portugal|varia|declina|galeria|uso)/i;
/** O texto da página vem com títulos "= Língua =", "== Classe ==" e, embaixo, a palavra em sílabas e os sentidos. */
export function lerVerbete(palavra: string, texto: string): Verbete | null {
  const classes: Classe[] = [], exemplos = new Map<Classe, string[]>(); let pt = false, atual: Classe | null = null;
  for (const bruta of texto.split('\n')) {
    const l = bruta.trim(), m = /^(=+)\s*(.+?)\s*\1$/.exec(l);
    if (m) { if (m[1].length === 1) { pt = /^portugu[êe]s/i.test(m[2]); atual = null; } else if (m[1].length === 2) { atual = pt && !FORA.test(m[2]) ? { nome: m[2].replace(/<[^>]+>/g, ''), forma: '', sentidos: [] } : null; if (atual) classes.push(atual); } else atual = null; continue; }
    if (!l || !atual) continue;
    if (!atual.forma && !atual.sentidos.length && l.length < 90 && (/^[\p{L}-]+(\.[\p{L}-]+)+(,? .*)?$/u.test(l) || /^[\p{L}-]+,? (próprio )?(masculino|feminino|comum|de dois|transitivo|intransitivo|invariável)/iu.test(l))) { atual.forma = l.replace(/,?\s*\(.*\)/g, '').replace(/\./g, '·'); continue; }
    if (atual.sentidos.length >= 5 || l.length > 400 || /[(,]\s*(1[5-9]|20)\d\d\)?\.?\)?$/.test(l) || /:$/.test(l) || /^\d{4},/.test(l) || /^(singular|plural|masculino|feminino)\b/i.test(l)) continue;
    // frase completa, com maiúscula e ponto, é exemplo de uso, não significado
    if (/^[“"']?\p{Lu}.*[.!?…][”"']?$/u.test(l)) { exemplos.set(atual, [...(exemplos.get(atual) ?? []), l].slice(0, 5)); continue; }
    atual.sentidos.push(l.charAt(0).toUpperCase() + l.slice(1));
  }
  for (const c of classes) if (!c.sentidos.length) c.sentidos = exemplos.get(c) ?? []; // há páginas que escrevem o próprio significado assim
  const boas = classes.filter((c) => c.sentidos.length); return boas.length ? { palavra, classes: boas } : null;
}
const guardados = new Map<string, Verbete | null>();
async function pagina(p: string, sinal: AbortSignal): Promise<Verbete | null> {
  const ja = guardados.get(p); if (ja !== undefined) return ja;
  const r = await fetch(`https://pt.wiktionary.org/w/api.php?${new URLSearchParams({ action: 'query', prop: 'extracts', explaintext: '1', redirects: '1', format: 'json', formatversion: '2', origin: '*', titles: p })}`, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: sinal }); if (!r.ok) throw new Error('rede');
  const j = await r.json() as { query?: { pages?: { title: string; extract?: string }[] } }, x = j.query?.pages?.[0], v = x?.extract ? lerVerbete(x.title, x.extract) : null; guardados.set(p, v); return v;
}
/** Formas parecidas que valem a pena tentar quando a palavra não tem página: plural, feminino, com pronome. */
export function parecidas(p: string): string[] {
  const o = [p, p.toLowerCase()], b = p.toLowerCase(), h = b.replace(/-(se|me|te|lhes?|nos|vos|[oa]s?|l[oa]s?|n[oa]s?)$/, ''); if (h !== b) o.push(h);
  if (/ões$|ães$/.test(b)) o.push(b.replace(/(ões|ães)$/, 'ão')); if (/ais$|eis$|óis$|uis$/.test(b)) o.push(b.replace(/is$/, 'l')); if (/ns$/.test(b)) o.push(b.replace(/ns$/, 'm')); if (/[rsz]es$/.test(b)) o.push(b.slice(0, -2)); if (/s$/.test(b)) o.push(b.slice(0, -1)); if (/as?$/.test(b)) o.push(b.replace(/as?$/, 'o'));
  return [...new Set(o)].slice(0, 6);
}
/** null = não está no dicionário. Lança erro sem internet. */
export async function procurar(p: string, sinal: AbortSignal): Promise<Verbete | null> {
  for (const x of parecidas(p)) {
    const v = await pagina(x, sinal); if (!v) continue;
    // "cantava" só diz que é do verbo cantar: traz também o que cantar significa
    const m = /(?:do verbo|plural de|feminino de|partic[íi]pio de)\s+([\p{L}-]+)/iu.exec(v.classes[0].sentidos.join(' ')); if (m && m[1].toLowerCase() !== v.palavra.toLowerCase()) { const raiz = await pagina(m[1].toLowerCase(), sinal).catch(() => null); if (raiz) return { ...v, raiz }; }
    return v;
  }
  return null;
}

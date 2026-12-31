import { ICONES_NOTA } from '../dados/iconesNota';
/** O texto da nota é guardado como texto simples: "- [ ] tarefa", "- item", "**negrito**", "[nome](endereço)" "[[livro:id|título]]" e "[[icone:nome]]".
 * Tamanho e cor da linha são um caractere invisível cada, no começo dela. Aqui o texto vira partes para desenhar. */
export interface Parte { t: 'texto' | 'forte' | 'elo' | 'livro' | 'icone'; /** O que se lê. Num ícone, o sinal que vai no lugar dele fora do aplicativo. */ s: string; icone?: string; url?: string; livro?: string; ini: number; fim: number }
export interface Linha { t: 'texto' | 'tarefa' | 'feita' | 'item'; partes: Parte[]; ini: number; fim: number; /** Onde começa o que se lê, depois das marcas. */ corpo: number; tam: Tam; cor: CorTexto }
export type Tam = '' | 'media' | 'grande';
export const CORES_TEXTO = ['vermelho', 'laranja', 'verde', 'azul', 'violeta'] as const;
export type CorTexto = '' | (typeof CORES_TEXTO)[number];
const ATRIBUTOS = /^([\u2061\u2062]?)([\uFE00-\uFE04]?)/, TAMS: Record<string, Tam> = { '\u2061': 'grande', '\u2062': 'media' };
const tirar = (l: string): [string, string] => { const a = ATRIBUTOS.exec(l)![0]; return [a, l.slice(a.length)]; };
export const atributos = (tam: Tam, cor: CorTexto) => (tam === 'grande' ? '\u2061' : tam === 'media' ? '\u2062' : '') + (cor ? String.fromCharCode(0xfe00 + CORES_TEXTO.indexOf(cor)) : '');
const PEDACO = /\[\[livro:([^\]|\n]+)\|([^\]\n]*)\]\]|\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)|((?:https?:\/\/|www\.)(?:(?!\[\[(?:livro|icone):)[^\s<>"“”])+)|\*\*([^*\n]+)\*\*|\[\[icone:([a-z]+)\]\]/gi;
/** Ponto ou parêntese no fim da frase não faz parte do endereço. */
function aparar(u: string) { for (;;) { const f = u[u.length - 1]; if (/[.,;:!?'…]/.test(f) || (f === ')' && !u.includes('(')) || (f === ']' && !u.includes('['))) u = u.slice(0, -1); else return u; } }
export function endereco(s: string): string | null {
  const x = s.trim(); if (!x || /\s/.test(x)) return null;
  try { const u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(x) && !/^[^/]+:\d/.test(x) ? x : `https://${x}`); return /^https?:$/.test(u.protocol) && /[^.]\.[^.]/.test(u.hostname) ? (/^https?:/i.test(x) ? x : `https://${x}`) : null; } catch { return null; }
}
export function lerPartes(s: string, base = 0): Parte[] {
  const o: Parte[] = []; let fim = 0; const solto = (ate: number) => { if (ate > fim) o.push({ t: 'texto', s: s.slice(fim, ate), ini: base + fim, fim: base + ate }); };
  for (const m of s.matchAll(PEDACO)) {
    const i = m.index!; if (i < fim) continue; let n = m[0].length, p: Omit<Parte, 'ini' | 'fim'> | null = null;
    if (m[1]) p = { t: 'livro', s: m[2], livro: m[1] };
    else if (m[7]) { const k = ICONES_NOTA[m[7]]; if (k) p = { t: 'icone', s: k.e, icone: m[7] }; }
    else if (m[6] !== undefined) p = { t: 'forte', s: m[6] };
    else if (m[4]) p = { t: 'elo', s: m[3], url: m[4] };
    else { const u = aparar(m[5]), url = endereco(u); if (url) { n = u.length; p = { t: 'elo', s: '', url }; } }
    if (!p) continue; solto(i); o.push({ ...p, ini: base + i, fim: base + i + n }); fim = i + n;
  }
  solto(s.length); return o;
}
const MARCA = /^(\s*)[-*•] (?:\[([ xX])\] )?/;
export function lerTexto(s: string): Linha[] {
  let ini = 0; return s.split('\n').map((l) => { const [a, r] = tirar(l), m = MARCA.exec(r), k = a.length + (m ? m[0].length : 0), [, tm, cr] = ATRIBUTOS.exec(l)!, x: Linha = { t: !m ? 'texto' : m[2] === undefined ? 'item' : m[2] === ' ' ? 'tarefa' : 'feita', partes: lerPartes(l.slice(k), ini + k), ini, fim: ini + l.length, corpo: ini + k, tam: TAMS[tm] ?? '', cor: cr ? CORES_TEXTO[cr.charCodeAt(0) - 0xfe00] : '' }; ini += l.length + 1; return x; });
}
export const virarTarefa = (s: string, l: Linha) => s.slice(0, l.ini) + s.slice(l.ini, l.fim).replace(/\[([ xX])\]/, (_, v: string) => (v === ' ' ? '[x]' : '[ ]')) + s.slice(l.fim);
/** Texto do link como fica guardado: só o endereço, ou nome e endereço. */
export const escreverElo = (nome: string, url: string) => { const n = nome.replace(/[[\]\n]/g, ' ').replace(/\s+/g, ' ').trim(); return n ? `[${n}](${url.replace(/\)/g, '%29')})` : url; };
/** Liga ou desliga a marca no começo de cada linha escolhida. Devolve o texto e a nova seleção. */
export function marcarLinhas(s: string, a: number, b: number, marca: '- [ ] ' | '- '): [string, number, number] {
  const i = s.lastIndexOf('\n', a - 1) + 1, f = s.indexOf('\n', b) < 0 ? s.length : s.indexOf('\n', b), ls = s.slice(i, f).split('\n'), tem = (l: string) => { const m = MARCA.exec(tirar(l)[1]); return !!m && (m[2] !== undefined) === (marca === '- [ ] '); }, solta = ls.every(tem);
  const novo = ls.map((l) => { const [x, r] = tirar(l); return x + (solta ? '' : marca) + r.replace(MARCA, ''); }).join('\n'); return [s.slice(0, i) + novo + s.slice(f), Math.max(i, a + novo.split('\n')[0].length - ls[0].length), i + novo.length - (f - b)];
}
/** Enter numa lista abre o próximo item; Enter num item vazio sai da lista. */
export function continuarLista(antes: string, s: string, cursor: number): [string, number] | null {
  if (s.length !== antes.length + 1 || s[cursor - 1] !== '\n' || antes !== s.slice(0, cursor - 1) + s.slice(cursor)) return null;
  const i = s.lastIndexOf('\n', cursor - 2) + 1, [x, l] = tirar(s.slice(i, cursor - 1)), m = MARCA.exec(l); if (!m && !x) return null;
  if (m && l.length === m[0].length) return [s.slice(0, i) + x + s.slice(cursor), i + x.length];
  const k = !m ? x : x + (m[2] === undefined ? m[0] : m[0].replace(/\[[xX]\]/, '[ ]')); return [s.slice(0, cursor) + k + s.slice(cursor), cursor + k.length];
}
/** Muda o tamanho ou a cor de cada linha escolhida. */
export function formatarLinhas(s: string, a: number, b: number, p: { tam?: Tam; cor?: CorTexto }): [string, number, number] {
  const i = s.lastIndexOf('\n', a - 1) + 1, f = s.indexOf('\n', b) < 0 ? s.length : s.indexOf('\n', b), ls = lerTexto(s.slice(i, f)), velhas = s.slice(i, f).split('\n');
  const novas = velhas.map((l, k) => atributos(p.tam ?? ls[k].tam, p.cor ?? ls[k].cor) + tirar(l)[1]), n = novas.join('\n'); return [s.slice(0, i) + n + s.slice(f), Math.max(i, a + novas[0].length - velhas[0].length), i + n.length - (f - b)];
}
export const escreverLivro = (id: string, titulo: string) => `[[livro:${id}|${titulo.replace(/[[\]|\n]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 160)}]]`;
export const escreverIcone = (n: string) => `[[icone:${n}]]`;
/** "#" seguido do que a pessoa digitou até o cursor, na mesma linha. */
export function comandoLivro(s: string, cursor: number): { ini: number; fim: number; termo: string } | null { const i = s.lastIndexOf('\n', cursor - 1) + 1, m = /(?:^|[\s\]\u2061\u2062\uFE00-\uFE04])#([^#\n]{0,28})$/.exec(s.slice(i, cursor)); return m && !/^\s/.test(m[1]) ? { ini: cursor - m[1].length - 1, fim: cursor, termo: m[1].trim() } : null; }
/** Para copiar e enviar: sem as marcas internas. */
export const textoLimpo = (s: string) => lerTexto(s).map((l) => ({ texto: '', item: '• ', tarefa: '☐ ', feita: '☑ ' })[l.t] + l.partes.map((p) => (p.t === 'elo' ? (p.s ? `${p.s}: ${p.url}` : s.slice(p.ini, p.fim)) : p.s)).join('')).join('\n');
/** Endereço curto e legível, para quando não dá para saber o título do site. */
export function nomeCurto(url: string) { try { const u = new URL(url), c = decodeURI(u.pathname).replace(/\/$/, ''); return u.hostname.replace(/^www\./, '') + c; } catch { return url; } }

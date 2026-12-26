/** O texto da nota é guardado como texto simples: "- [ ] tarefa", "- item", "**negrito**" e "[nome](endereço)". Aqui ele vira partes para desenhar. */
export interface Parte { t: 'texto' | 'forte' | 'elo'; s: string; url?: string; ini: number; fim: number }
export interface Linha { t: 'texto' | 'tarefa' | 'feita' | 'item'; partes: Parte[]; ini: number; fim: number }
const PEDACO = /\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)|((?:https?:\/\/|www\.)[^\s<>"“”]+)|\*\*([^*\n]+)\*\*/gi;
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
    if (m[4] !== undefined) p = { t: 'forte', s: m[4] };
    else if (m[2]) p = { t: 'elo', s: m[1], url: m[2] };
    else { const u = aparar(m[3]), url = endereco(u); if (url) { n = u.length; p = { t: 'elo', s: '', url }; } }
    if (!p) continue; solto(i); o.push({ ...p, ini: base + i, fim: base + i + n }); fim = i + n;
  }
  solto(s.length); return o;
}
const MARCA = /^(\s*)[-*•] (?:\[([ xX])\] )?/;
export function lerTexto(s: string): Linha[] {
  let ini = 0; return s.split('\n').map((l) => { const m = MARCA.exec(l), k = m ? m[0].length : 0, x: Linha = { t: !m ? 'texto' : m[2] === undefined ? 'item' : m[2] === ' ' ? 'tarefa' : 'feita', partes: lerPartes(l.slice(k), ini + k), ini, fim: ini + l.length }; ini += l.length + 1; return x; });
}
export const virarTarefa = (s: string, l: Linha) => s.slice(0, l.ini) + s.slice(l.ini, l.fim).replace(/\[([ xX])\]/, (_, v: string) => (v === ' ' ? '[x]' : '[ ]')) + s.slice(l.fim);
/** Texto do link como fica guardado: só o endereço, ou nome e endereço. */
export const escreverElo = (nome: string, url: string) => { const n = nome.replace(/[[\]\n]/g, ' ').replace(/\s+/g, ' ').trim(); return n ? `[${n}](${url.replace(/\)/g, '%29')})` : url; };
/** Liga ou desliga a marca no começo de cada linha escolhida. Devolve o texto e a nova seleção. */
export function marcarLinhas(s: string, a: number, b: number, marca: '- [ ] ' | '- '): [string, number, number] {
  const i = s.lastIndexOf('\n', a - 1) + 1, f = s.indexOf('\n', b) < 0 ? s.length : s.indexOf('\n', b), ls = s.slice(i, f).split('\n'), tem = (l: string) => { const m = MARCA.exec(l); return !!m && (m[2] !== undefined) === (marca === '- [ ] '); }, tirar = ls.every(tem);
  const novo = ls.map((l) => (tirar ? '' : marca) + l.replace(MARCA, '')).join('\n'); return [s.slice(0, i) + novo + s.slice(f), Math.max(i, a + novo.split('\n')[0].length - ls[0].length), i + novo.length - (f - b)];
}
/** Enter numa lista abre o próximo item; Enter num item vazio sai da lista. */
export function continuarLista(antes: string, s: string, cursor: number): [string, number] | null {
  if (s.length !== antes.length + 1 || s[cursor - 1] !== '\n' || antes !== s.slice(0, cursor - 1) + s.slice(cursor)) return null;
  const i = s.lastIndexOf('\n', cursor - 2) + 1, l = s.slice(i, cursor - 1), m = MARCA.exec(l); if (!m) return null;
  if (l.length === m[0].length) return [s.slice(0, i) + s.slice(cursor), i];
  const k = m[2] === undefined ? m[0] : m[0].replace(/\[[xX]\]/, '[ ]'); return [s.slice(0, cursor) + k + s.slice(cursor), cursor + k.length];
}
/** Para copiar e enviar: sem as marcas internas. */
export const textoLimpo = (s: string) => lerTexto(s).map((l) => ({ texto: '', item: '• ', tarefa: '☐ ', feita: '☑ ' })[l.t] + l.partes.map((p) => (p.t === 'elo' ? (p.s ? `${p.s}: ${p.url}` : s.slice(p.ini, p.fim)) : p.s)).join('')).join('\n');
/** Endereço curto e legível, para quando não dá para saber o título do site. */
export function nomeCurto(url: string) { try { const u = new URL(url), c = decodeURI(u.pathname).replace(/\/$/, ''); return u.hostname.replace(/^www\./, '') + c; } catch { return url; } }

import { emParagrafos } from '../../servicos/recortar';
import { decodificar } from '../../servicos/zip';
import { totalDeLetras, type Indice, type ItemSumario, type LivroAberto, type Metadados } from '../tipos';
import { nLetras } from './limpar';

const CAPITULO = /^(cap[ií]tulo|chapter|parte|livro|pr[óo]logo|ep[ií]logo|introdu[çc][ãa]o|pref[áa]cio)\b.{0,70}$/i, ROMANO = /^[IVXLC]{1,7}\.?$/;
/** Separa em parágrafos. Se o texto vem quebrado em linhas curtas, junta as linhas de volta. */
export function paragrafos(t: string): string[] {
  t = t.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b\u000e-\u001f]/g, '');
  const linhas = t.split('\n'), vazias = linhas.filter((l) => !l.trim()).length, cheias = linhas.length - vazias;
  const porBloco = vazias > 0 && cheias / vazias < 25 && linhas.some((l, i) => i && l.trim() && linhas[i - 1].trim());
  const ps = porBloco ? t.split(/\n[ \t\f]*\n+/).map((b) => (b.split('\n').filter((l) => l.trim()).every((l) => l.trim().length < 48) && b.includes('\n') ? b.trim() : b.replace(/-\n(?=[a-zà-ú])/g, '').replace(/\s*\n\s*/g, ' ').trim())) : linhas.map((l) => l.trim());
  return ps.filter(Boolean);
}
function blocos(ps: string[]): { ps: string[]; titulo: string }[] {
  const r: { ps: string[]; titulo: string }[] = []; let n = 0;
  for (const p of ps) { const cap = CAPITULO.test(p) || ROMANO.test(p); if (!r.length || cap || n + p.length > 36_000) { r.push({ ps: [], titulo: cap ? p : '' }); n = 0; } r[r.length - 1].ps.push(p); n += p.length; }
  return r;
}
const montar = (b: { ps: string[]; titulo: string }) => { const f = document.createDocumentFragment(); b.ps.forEach((p, i) => { const e = document.createElement(!i && b.titulo ? 'h2' : 'p'); if (p.includes('\n')) e.className = 'verso'; e.textContent = p; f.append(e); }); return f; };
const ler = async (blob: Blob) => blocos(paragrafos(decodificar(await blob.arrayBuffer())));

export async function indexarTxt(blob: Blob): Promise<Indice> {
  const bs = await ler(blob); if (!bs.length) throw new Error('Esse arquivo de texto está vazio.');
  const secoes = bs.map((b, i) => ({ h: '', parte: i, n: nLetras(montar(b)) })), sumario: ItemSumario[] = bs.flatMap((b, s) => (b.titulo ? [{ t: b.titulo, nivel: 0, s, c: 0 }] : []));
  return { secoes, sumario, total: totalDeLetras(secoes) };
}
export const dadosTxt = (nome: string): Metadados => { const [a, b] = nome.replace(/\.txt$/i, '').replace(/_/g, ' ').split(/\s+-\s+/); return { titulo: (b ?? a).trim(), autor: b ? a.trim() : '', descricao: '', editora: '', genero: '', ano: null, capa: null }; };
export async function abrirTxt(blob: Blob, indice: Indice): Promise<LivroAberto> {
  const bs = await ler(blob);
  return { formato: 'txt', indice, async pintar(el, s) { el.className = 'conteudo'; el.replaceChildren(montar(bs[s])); }, limpar: (el) => el.replaceChildren(), texto: async (s) => montar(bs[s]).textContent ?? '', corrido: async (s) => emParagrafos(montar(bs[s])), ancora: async () => null, fechar() { bs.length = 0; } };
}

import { textoLimpo } from './textoNota';
import type { Estado } from '../estado/loja';
import type { Marca } from '../leitor/tipos';
import { diasEntre, num, somarDias, tempoBonito } from './datas';
import type { Dia, Livro, Sessao } from '../tipos/modelos';
export interface Trecho { id: string; texto: string; livro: string; rota: string }
const sorte = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); return (h ^ (h >>> 13)) >>> 0; };
/** Destaques dos livros e notas do tipo frase: tudo que a própria pessoa guardou. */
export function trechosGuardados(e: Pick<Estado, 'livros' | 'marcas' | 'notas'>): Trecho[] {
  const nome = (id: string | null) => e.livros.find((l) => l.id === id)?.titulo ?? '';
  return [...e.marcas.filter((m) => m.tipo === 'destaque' && m.texto.trim().length > 24 && nome(m.livroId)).map((m) => ({ id: m.id, texto: m.texto.replace(/\s+/g, ' ').trim(), livro: nome(m.livroId), rota: `/ler/${m.livroId}?m=${m.id}` })),
    ...e.notas.filter((n) => n.tipo === 'frase' && !n.arquivada && n.texto.trim()).map((n) => ({ id: n.id, texto: textoLimpo(n.texto).replace(/\s+/g, ' ').trim(), livro: nome(n.livroId) || n.titulo, rota: `/nota/${n.id}` }))];
}
/** O mesmo trecho o dia todo, mesmo guardando outros, e nunca o de ontem quando há escolha. */
export function trechoDoDia(l: Trecho[], dia: Dia): Trecho | null {
  const um = (x: Trecho[], d: Dia) => x.reduce<Trecho | null>((a, t) => (!a || sorte(d + t.id) < sorte(d + a.id) ? t : a), null), ontem = um(l, somarDias(dia, -1)); return um(l.length > 1 ? l.filter((t) => t !== ontem) : l, dia);
}
/* ---------- resumo do livro terminado ---------- */
export interface Fato { valor: string; nome: string }
export function fatosDoLivro(l: Livro, sessoes: Sessao[]): Fato[] {
  const min = sessoes.filter((s) => s.livroId === l.id).reduce((t, s) => t + s.minutos, 0), o: Fato[] = [];
  if (l.paginas) o.push({ valor: num(l.paginas), nome: l.paginas === 1 ? 'página' : 'páginas' });
  if (l.inicio && l.fim) { const d = diasEntre(l.inicio, l.fim) + 1; if (d > 0) o.push({ valor: num(d), nome: d === 1 ? 'dia' : 'dias' }); }
  if (min) o.push({ valor: tempoBonito(min).replace(' min', 'min').replace(' h', 'h'), nome: 'de leitura' });
  return o;
}
/** Trechos que cabem na imagem: favoritos, depois os comentados, depois os outros. */
export const trechosDoLivro = (id: string, marcas: Marca[]) => marcas.filter((m) => m.livroId === id && m.tipo === 'destaque').map((m) => ({ m, t: m.texto.replace(/\s+/g, ' ').trim() })).filter((x) => x.t.length > 20 && x.t.length <= 260).sort((a, b) => Number(b.m.favorito) - Number(a.m.favorito) || Number(!!b.m.nota) - Number(!!a.m.nota) || a.m.s - b.m.s || a.m.c - b.m.c).map((x) => x.t);
export const nomeDaImagem = (t: string) => `Ravenhall ${t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w -]+/g, '').replace(/\s+/g, ' ').trim().slice(0, 50)}`.trim() + '.jpg';

import type { Livro, Sessao, Dia } from '../tipos/modelos';
import { diasEntre, hoje, somarDias } from './datas';

/** 0 a 100, ou null quando o total de páginas ainda não foi informado. */
export function porcentagem(l: Pick<Livro, 'paginas' | 'paginaAtual'>): number | null {
  if (!l.paginas) return null;
  return Math.min(100, Math.max(0, (l.paginaAtual / l.paginas) * 100));
}
/** 35,7% — nunca arredonda para 100% antes de terminar. */
export function textoPorcentagem(l: Pick<Livro, 'paginas' | 'paginaAtual'>): string {
  const p = porcentagem(l);
  if (p === null) return 'sem total';
  const v = p === 100 ? 100 : Math.min(99.9, Math.round(p * 10) / 10);
  return `${v.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`;
}
export const paginasRestantes = (l: Pick<Livro, 'paginas' | 'paginaAtual'>) => (l.paginas ? Math.max(0, l.paginas - l.paginaAtual) : null);

/** Páginas por dia. Correções para trás descontam, mas um dia nunca fica negativo. */
export function paginasPorDia(sessoes: Sessao[]): Map<Dia, number> {
  const m = new Map<Dia, number>();
  for (const s of sessoes) m.set(s.dia, (m.get(s.dia) ?? 0) + s.ate - s.de);
  for (const [d, n] of m) if (n <= 0) m.delete(d);
  return m;
}
/** Dias seguidos com leitura. O dia de hoje ainda em branco não quebra a sequência. */
export function sequencia(dias: Map<Dia, number>, ref: Dia = hoje()): number {
  let d = dias.has(ref) ? ref : somarDias(ref, -1), n = 0;
  while (dias.has(d)) { n++; d = somarDias(d, -1); }
  return n;
}
export interface Ritmo { porDia: number; diasRestantes: number | null; minutos: number; porHora: number | null }
export function ritmoDoLivro(l: Livro, sessoes: Sessao[]): Ritmo {
  const minhas = sessoes.filter((s) => s.livroId === l.id);
  const lidas = Math.max(0, minhas.reduce((t, s) => t + s.ate - s.de, 0));
  const minutos = minhas.reduce((t, s) => t + s.minutos, 0);
  const comTempo = minhas.filter((s) => s.minutos > 0 && s.ate > s.de);
  const minT = comTempo.reduce((t, s) => t + s.minutos, 0);
  const porHora = minT >= 10 ? (comTempo.reduce((t, s) => t + s.ate - s.de, 0) / minT) * 60 : null;
  if (!lidas) return { porDia: 0, diasRestantes: null, minutos, porHora };
  const primeiro = minhas.reduce((d, s) => (s.dia < d ? s.dia : d), minhas[0].dia);
  const ate = l.status === 'concluido' && l.fim && l.fim >= primeiro ? l.fim : hoje();
  const porDia = lidas / (diasEntre(primeiro, ate) + 1);
  const resta = paginasRestantes(l);
  return { porDia, minutos, porHora, diasRestantes: resta && l.status === 'lendo' ? Math.ceil(resta / porDia) : null };
}
export interface Resumo { lendo: number; concluidos: number; quero: number; paginas: number; hoje: number; sequencia: number }
export function resumir(livros: Livro[], sessoes: Sessao[]): Resumo {
  const dias = paginasPorDia(sessoes);
  const n = (s: Livro['status']) => livros.filter((l) => l.status === s).length;
  return {
    lendo: n('lendo'), concluidos: n('concluido'), quero: n('quero'),
    paginas: livros.reduce((t, l) => t + l.paginaAtual, 0),
    hoje: dias.get(hoje()) ?? 0, sequencia: sequencia(dias),
  };
}

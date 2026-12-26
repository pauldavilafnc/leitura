import type { Ajustes, Livro, Sessao, Dia } from '../tipos/modelos';
import { diasEntre, hoje, paraData, somarDias } from './datas';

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

/* ---------- metas e estatísticas: tudo sai dos registros reais ---------- */
type Metas = Pick<Ajustes, 'metaDiaria' | 'metaSemanal' | 'historicoMetas'>;
/** A meta que valia naquele dia, mesmo que ela tenha mudado depois. */
export function metaNoDia(a: Metas, dia: Dia): { diaria: number; semanal: number } {
  let r: { diaria: number; semanal: number } | null = null, ult = '';
  for (const h of a.historicoMetas) if (h.desde <= dia && h.desde >= ult) { r = h; ult = h.desde; }
  return r ?? { diaria: a.metaDiaria, semanal: a.metaSemanal };
}
/** Domingo da semana. */
export const inicioDaSemana = (dia: Dia) => somarDias(dia, -paraData(dia).getDay());
export function paginasNaSemana(dias: Map<Dia, number>, ref: Dia = hoje()): number { const d = inicioDaSemana(ref); let t = 0; for (let i = 0; i < 7; i++) t += dias.get(somarDias(d, i)) ?? 0; return t; }

export interface Ponto { chave: string; rotulo: string; nome: string; valor: number }
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
export function porDia(dias: Map<Dia, number>, n: number, ref: Dia = hoje()): Ponto[] {
  return Array.from({ length: n }, (_, i) => { const d = somarDias(ref, i - n + 1), [, m, x] = d.split('-').map(Number); return { chave: d, rotulo: String(x), nome: `${x} de ${MESES[m - 1]}`, valor: dias.get(d) ?? 0 }; });
}
export function porMes(dias: Map<Dia, number>, n = 12, ref: Dia = hoje()): Ponto[] {
  const [a, m] = ref.split('-').map(Number), soma = new Map<string, number>(); for (const [d, v] of dias) soma.set(d.slice(0, 7), (soma.get(d.slice(0, 7)) ?? 0) + v);
  return Array.from({ length: n }, (_, i) => { const k = a * 12 + m - 1 - (n - 1 - i), ano = Math.floor(k / 12), mes = k % 12, chave = `${ano}-${String(mes + 1).padStart(2, '0')}`; return { chave, rotulo: MESES[mes], nome: `${MESES[mes]} de ${ano}`, valor: soma.get(chave) ?? 0 }; });
}
export interface Panorama { paginas: number; minutos: number; diasLidos: number; mediaPorDia: number; concluidos: number; metasDia: number; metasSemana: number; semanas: number; recorde: { dia: Dia; paginas: number } | null; maiorSequencia: number }
/** Resumo de um período. `desde` nulo = tudo. A média usa todos os dias do período desde o primeiro registro. */
export function panorama(livros: Livro[], sessoes: Sessao[], a: Metas, desde: Dia | null, ref: Dia = hoje()): Panorama {
  const s = sessoes.filter((x) => x.dia <= ref && (!desde || x.dia >= desde)), dias = paginasPorDia(s), lista = [...dias].sort((x, y) => (x[0] < y[0] ? -1 : 1));
  const paginas = lista.reduce((t, [, v]) => t + v, 0), minutos = s.reduce((t, x) => t + x.minutos, 0);
  const primeiro = sessoes.reduce<Dia | null>((m, x) => (!m || x.dia < m ? x.dia : m), null), ini = primeiro && desde && desde > primeiro ? desde : primeiro, total = ini && ini <= ref ? diasEntre(ini, ref) + 1 : 0;
  const semanas = new Map<Dia, number>(); for (const [d, v] of lista) { const k = inicioDaSemana(d); semanas.set(k, (semanas.get(k) ?? 0) + v); }
  let maior = 0, atual = 0, ant = ''; for (const [d] of lista) { atual = ant && somarDias(ant, 1) === d ? atual + 1 : 1; maior = Math.max(maior, atual); ant = d; }
  const comMeta = [...semanas].filter(([d]) => metaNoDia(a, somarDias(d, 6)).semanal > 0), rec = lista.reduce<[Dia, number] | null>((m, x) => (!m || x[1] > m[1] ? x : m), null);
  return {
    paginas, minutos, diasLidos: lista.length, mediaPorDia: total ? paginas / total : 0, concluidos: livros.filter((l) => l.status === 'concluido' && (!desde || (l.fim !== null && l.fim >= desde))).length,
    metasDia: lista.filter(([d, v]) => v >= metaNoDia(a, d).diaria).length, metasSemana: comMeta.filter(([d, v]) => v >= metaNoDia(a, somarDias(d, 6)).semanal).length, semanas: comMeta.length,
    recorde: rec && { dia: rec[0], paginas: rec[1] }, maiorSequencia: maior,
  };
}
export function porGenero(livros: Livro[], max = 6): { nome: string; valor: number }[] {
  const m = new Map<string, { nome: string; valor: number }>(); for (const l of livros) { const g = l.genero.trim() || 'Sem gênero', k = g.toLowerCase(), x = m.get(k); if (x) x.valor++; else m.set(k, { nome: g, valor: 1 }); }
  const o = [...m.values()].sort((a, b) => b.valor - a.valor || a.nome.localeCompare(b.nome, 'pt-BR')); if (o.length <= max) return o;
  return [...o.slice(0, max - 1), { nome: 'Outros', valor: o.slice(max - 1).reduce((t, x) => t + x.valor, 0) }];
}

/** Quando a pessoa mexeu pela última vez no livro. */
export const ultimaVez = (l: Livro, s: Sessao[]) => s.reduce((m, x) => (x.livroId === l.id ? Math.max(m, x.quando) : m), 0) || l.atualizadoEm;
/** Livros em leitura, do mais recente para o mais antigo. */
export const lendoAgora = (livros: Livro[], s: Sessao[]) => livros.filter((l) => l.status === 'lendo').map((l) => ({ l, q: ultimaVez(l, s) })).sort((a, b) => b.q - a.q).map((x) => x.l);
export const ultimoLido = (livros: Livro[], s: Sessao[]): Livro | undefined => lendoAgora(livros, s)[0];

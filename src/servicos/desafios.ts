import type { Dia, Livro, Sessao, TipoDesafio } from '../tipos/modelos';
import { corrida, diasContados, perfeitas, vezes, TROFEUS_SEMANAS, type Registro, type Semana } from './jornada';
import { paginasPorDia } from './calculos';
import { num, somarDias } from './datas';
/**
 * Conquistas. Os planos com prazo e livros, que existiram até a 2.19, continuam guardados no banco e no backup (`desafios`), mas não aparecem mais:
 * o registro do dia, em jornada.ts, tomou o lugar deles.
 */
export interface Tipo { id: TipoDesafio; nome: string; prazo: string }
export const TIPOS: Tipo[] = [
  { id: 'semana', nome: 'Uma semana', prazo: '7 dias' }, { id: 'mes', nome: 'Um mês', prazo: '30 dias' }, { id: 'trimestre', nome: 'Três meses', prazo: '90 dias' }, { id: 'semestre', nome: 'Seis meses', prazo: '180 dias' }, { id: 'ano', nome: 'Um ano', prazo: '365 dias' },
];
/* ---------- conquistas ---------- */
export type IdConquista = 'paginas' | 'livros' | 'sequencia' | 'horas' | 'trechos' | 'generos' | 'trofeus' | 'maratona' | 'coruja' | 'madrugador' | 'palavras' | 'perfeita' | 'constante' | 'presenca' | 'segredo';
export interface Conquista { id: IdConquista; /** Só aparece depois de ganha. */ secreta?: boolean; nome: string; niveis: number[]; diz: (n: number) => string }
const um = (n: number, s: string, p: string) => `${n.toLocaleString('pt-BR')} ${n === 1 ? s : p}`;
export const CONQUISTAS: Conquista[] = [
  { id: 'paginas', nome: 'Devorador de páginas', niveis: [100, 1000, 5000, 15000], diz: (n) => `Ler ${um(n, 'página', 'páginas')}` },
  { id: 'livros', nome: 'Contador de histórias', niveis: [1, 5, 15, 50], diz: (n) => `Terminar ${um(n, 'livro', 'livros')}` },
  { id: 'sequencia', nome: 'Chama acesa', niveis: [3, 7, 30, 100], diz: (n) => `Ler ${n} dias seguidos` },
  { id: 'horas', nome: 'Horas de sossego', niveis: [5, 25, 100, 300], diz: (n) => `Somar ${n} horas de leitura` },
  { id: 'trechos', nome: 'Caçador de frases', niveis: [1, 25, 100, 300], diz: (n) => `Destacar ${um(n, 'trecho', 'trechos')}` },
  { id: 'generos', nome: 'Viajante de mundos', niveis: [2, 5, 10], diz: (n) => `Terminar livros de ${n} gêneros` },
  { id: 'trofeus', nome: 'Guardião da estante', niveis: [1, 3, 5], diz: (n) => `Ganhar ${um(n, 'troféu', 'troféus')}` },
  { id: 'perfeita', nome: 'Semana perfeita', niveis: [1, 4, 12], diz: (n) => (n === 1 ? 'Ler os 7 dias de uma semana' : `Fazer ${n} semanas perfeitas`) },
  { id: 'constante', nome: 'Sem pular semana', niveis: [4, 12, 26], diz: (n) => `Fazer ${n} semanas seguidas valerem` },
  { id: 'presenca', nome: 'Presença marcada', niveis: [1, 10, 50, 200], diz: (n) => `Registrar ${um(n, 'dia', 'dias')}` },
  { id: 'maratona', nome: 'Maratonista', niveis: [100], diz: (n) => `Ler ${n} páginas em um dia` },
  { id: 'coruja', nome: 'Coruja', niveis: [1], diz: () => 'Ler entre meia-noite e 4h' },
  { id: 'madrugador', nome: 'Primeira luz', niveis: [1], diz: () => 'Ler entre 5h e 7h' },
  { id: 'segredo', secreta: true, nome: 'Amigo do corvo', niveis: [1000, 5000, 15000], diz: (n) => `Fazer ${num(n)} pontos no jogo do corvo` },
  { id: 'palavras', nome: 'Com suas palavras', niveis: [10], diz: (n) => `Escrever ${n} notas` },
];
interface Fonte { livros: Livro[]; sessoes: Sessao[]; marcas: { tipo: string }[]; notas: unknown[]; ajustes?: { corvoRecorde?: number }; semanas: Semana[]; registro?: Registro }
/** Quanto a pessoa já tem de cada uma, sempre a partir dos registros reais. */
export function medidas(e: Fonte): Record<IdConquista, number> {
  const dias = paginasPorDia(e.sessoes), fins = e.livros.filter((l) => l.status === 'concluido'); let maior = 0, n = 0, ant = ''; for (const d of [...dias.keys()].sort()) { n = ant && somarDias(ant, 1) === d ? n + 1 : 1; maior = Math.max(maior, n); ant = d; }
  const naHora = (a: number, b: number) => Number(e.sessoes.some((s) => { if (s.ate <= s.de) return false; const h = new Date(s.quando).getHours(); return h >= a && h < b; }));
  return { paginas: [...dias.values()].reduce((t, x) => t + x, 0), livros: fins.length, sequencia: maior, horas: Math.floor(e.sessoes.reduce((t, s) => t + s.minutos, 0) / 60), trechos: e.marcas.filter((m) => m.tipo === 'destaque').length,
    generos: new Set(fins.map((l) => l.genero.trim().toLowerCase()).filter(Boolean)).size, trofeus: TROFEUS_SEMANAS.reduce((t, x) => t + vezes(x.id, e.semanas.length), 0), perfeita: perfeitas(e.semanas, diasContados(e.sessoes, e.registro)), constante: corrida(e.semanas), presenca: e.registro?.dias.length ?? 0,
    maratona: Math.max(0, ...dias.values()), coruja: naHora(0, 4), madrugador: naHora(5, 7), palavras: e.notas.length, segredo: e.ajustes?.corvoRecorde ?? 0 };
}
export const chaveDe = (id: IdConquista, nivel: number) => `${id}-${nivel}`;
export type Guardadas = Record<string, Dia>;
/** Níveis alcançados que ainda não estavam guardados. O que já foi ganho nunca se perde. */
export function novasConquistas(m: Record<IdConquista, number>, ja: Guardadas): { c: Conquista; nivel: number }[] { return CONQUISTAS.flatMap((c) => c.niveis.flatMap((n, i) => (m[c.id] >= n && !ja[chaveDe(c.id, i + 1)] ? [{ c, nivel: i + 1 }] : []))); }
export const nivelDe = (c: Conquista, ja: Guardadas) => c.niveis.reduce((m, _, i) => (ja[chaveDe(c.id, i + 1)] ? i + 1 : m), 0);

import type { Dia, Sessao, TipoDesafio } from '../tipos/modelos';
import { diasEntre, somarDias } from './datas';
/**
 * A pessoa lê um pouco e registra o dia. Dos dias registrados saem as semanas, e das semanas, os troféus. Uma semana são sete dias a partir de um dia em que a pessoa leu, e vale
 * quando quatro deles têm leitura. Semana ruim não soma, mas nada volta ao zero. O que já valeu fica guardado para sempre.
 */
export const PRECISA = 4;
export interface Semana { inicio: Dia; /** Dia em que ela passou a valer. */ feita: Dia }
export interface Jornada { semanas: Semana[]; /** Quantas semanas já foram comemoradas na entrega de troféu. */ visto: number; registro?: Registro }
/** Dias em que a pessoa apertou o botão. Antes de `desde` (a versão 2.20) bastava ler, e aqueles dias continuam valendo. */
export interface Registro { desde: Dia; dias: Dia[] }
export interface Trofeu { id: TipoDesafio; semanas: number; trofeu: string; /** a Pluma, o Tomo */ artigo: 'a' | 'o'; frase: string }
export const TROFEUS_SEMANAS: Trofeu[] = [
  { id: 'semana', semanas: 1, trofeu: 'Pluma de Bronze', artigo: 'a', frase: 'A primeira semana é a mais difícil' },
  { id: 'mes', semanas: 4, trofeu: 'Lua de Prata', artigo: 'a', frase: 'Um mês de boa companhia' },
  { id: 'trimestre', semanas: 13, trofeu: 'Tomo de Ouro', artigo: 'o', frase: 'Três meses: já virou hábito' },
  { id: 'semestre', semanas: 26, trofeu: 'Cálice de Ametista', artigo: 'o', frase: 'Meio ano entre páginas' },
  { id: 'ano', semanas: 52, trofeu: 'Coroa de Ravenhall', artigo: 'a', frase: 'Um ano inteiro de leitura' },
];
export const trofeuDe = (t: TipoDesafio) => TROFEUS_SEMANAS.find((x) => x.id === t)!;
const VOLTA = 52, fimDa = (s: Pick<Semana, 'inicio'>) => somarDias(s.inicio, 6);

/** Dias com alguma leitura: páginas, ou pelo menos cinco minutos. */
export function diasLidos(sessoes: Sessao[]): Dia[] {
  const m = new Map<Dia, { p: number; t: number }>(); for (const s of sessoes) { const x = m.get(s.dia) ?? { p: 0, t: 0 }; x.p += s.ate - s.de; x.t += s.minutos; m.set(s.dia, x); }
  return [...m].filter(([, x]) => x.p > 0 || x.t >= 5).map(([d]) => d).sort();
}
/** Dias que contam para as semanas: lidos e registrados. */
export const diasContados = (sessoes: Sessao[], r?: Registro): Dia[] => diasLidos(sessoes).filter((d) => !r || d < r.desde || r.dias.includes(d));
/** Lidos e ainda sem registro. Ontem ainda pode ser registrado hoje, para ninguém perder o dia por ter dormido com o livro na mão. */
export const semRegistro = (sessoes: Sessao[], r: Registro | undefined, hoje: Dia): Dia[] => (r ? diasLidos(sessoes).filter((d) => d >= r.desde && d <= hoje && d >= somarDias(hoje, -1) && !r.dias.includes(d)) : []);
/** Dias seguidos até hoje. Se hoje ainda está em aberto, vale até ontem. */
export function seguidos(dias: Dia[], hoje: Dia): number { const l = new Set(dias); let d = l.has(hoje) ? hoje : somarDias(hoje, -1), n = 0; while (l.has(d)) { n++; d = somarDias(d, -1); } return n; }
export interface Atual { inicio: Dia; fim: Dia; lidos: Dia[]; vale: boolean }
/** Refaz as semanas pelos dias lidos, sem mexer nas já guardadas. Só desfaz a que passou a valer hoje e perdeu a leitura. */
export function contarSemanas(todos: Dia[], guardadas: Semana[], hoje: Dia): { semanas: Semana[]; atual: Atual | null } {
  const ds = todos.filter((d) => d <= hoje), dentro = (a: Dia, b: Dia) => ds.filter((d) => d >= a && d <= b), g = guardadas.filter((s) => s.feita !== hoje || dentro(s.inicio, fimDa(s)).length >= PRECISA), o = [...g]; let aberta: Dia | null = null;
  for (let i = 0; i < ds.length;) {
    const d = ds[i], s = g.find((x) => d >= x.inicio && d <= fimDa(x)); let ate = s ? fimDa(s) : somarDias(d, 6);
    if (!s) { if (g.some((x) => x.inicio > d && x.inicio <= ate)) ate = d; else { const l = dentro(d, ate); if (l.length >= PRECISA) o.push({ inicio: d, feita: l[PRECISA - 1] }); if (ate >= hoje) aberta = d; } }
    while (i < ds.length && ds[i] <= ate) i++;
  }
  o.sort((a, b) => (a.inicio < b.inicio ? -1 : 1)); const v = o.find((s) => hoje >= s.inicio && hoje <= fimDa(s)), ini = v?.inicio ?? aberta;
  return { semanas: o, atual: ini ? { inicio: ini, fim: somarDias(ini, 6), lidos: dentro(ini, somarDias(ini, 6)), vale: !!v } : null };
}
export interface Ritmo { /** Dias de leitura que faltam para valer. */ falta: number; /** Dias que ainda dá para ler, contando hoje se hoje está em branco. */ restam: number; leuHoje: boolean; /** Se pular o próximo dia, a semana não fecha. */ decide: boolean; possivel: boolean }
export function ritmoDaSemana(a: Atual, hoje: Dia): Ritmo { const falta = a.vale ? 0 : Math.max(0, PRECISA - a.lidos.length), leuHoje = a.lidos.includes(hoje), restam = diasEntre(hoje, a.fim) + (leuHoje ? 0 : 1); return { falta, restam, leuHoje, decide: falta > 0 && falta === restam, possivel: falta <= restam }; }

/** Quantas vezes cada troféu foi ganho. Depois da Coroa, a contagem recomeça e os cinco podem ser ganhos de novo. */
export const vezes = (t: TipoDesafio, total: number) => Math.floor(total / VOLTA) + (total % VOLTA >= trofeuDe(t).semanas ? 1 : 0);
/** Dia em que o troféu foi ganho pela última vez. */
export const ganhoEm = (t: TipoDesafio, s: Semana[]): Dia | null => { const n = vezes(t, s.length); return n ? s[(n - 1) * VOLTA + trofeuDe(t).semanas - 1].feita : null; };
export interface Proximo { t: Trofeu; feitas: number; faltam: number; parte: number; /** Até quando ele chega, se nenhuma semana falhar. */ ate: Dia }
export function proximo(s: Semana[], atual: Atual | null, hoje: Dia): Proximo {
  const feitas = s.length % VOLTA, t = TROFEUS_SEMANAS.find((x) => x.semanas > feitas)!, faltam = t.semanas - feitas, meio = atual && !atual.vale ? Math.min(PRECISA - 1, atual.lidos.length) / PRECISA : 0;
  // conta com a semana aberta só enquanto ela ainda pode valer
  const serve = atual && !atual.vale && ritmoDaSemana(atual, hoje).possivel, ini = !atual ? hoje : serve ? atual.inicio : somarDias(atual.fim, 1);
  return { t, feitas, faltam, parte: (feitas + meio) / t.semanas, ate: somarDias(ini, 7 * faltam - 1) };
}
/** Troféus ganhos entre duas contagens, do menor para o maior. */
export const novosTrofeus = (antes: number, agora: number): Trofeu[] => (agora <= antes ? [] : TROFEUS_SEMANAS.filter((t) => vezes(t.id, agora) > vezes(t.id, antes)));
/** Semanas em que houve leitura nos sete dias. */
export const perfeitas = (s: Semana[], dias: Dia[]) => { const l = new Set(dias); return s.filter((x) => [0, 1, 2, 3, 4, 5, 6].every((n) => l.has(somarDias(x.inicio, n)))).length; };
/** Maior corrida de semanas que valeram sem pular nenhuma. Até dois dias de respiro entre uma e outra. */
export function corrida(s: Semana[]): number { let m = 0, n = 0; s.forEach((x, i) => { n = i && diasEntre(s[i - 1].inicio, x.inicio) <= 9 ? n + 1 : 1; m = Math.max(m, n); }); return m; }
const encosta = (a: Semana, b: Semana) => Math.abs(diasEntre(a.inicio, b.inicio)) < 7;
export const juntarJornadas = (a: Jornada, b: Jornada): Jornada => ({ semanas: [...a.semanas, ...b.semanas.filter((x) => !a.semanas.some((y) => encosta(x, y)))].sort((x, y) => (x.inicio < y.inicio ? -1 : 1)), visto: Math.max(a.visto, b.visto), ...((a.registro ?? b.registro) && { registro: { desde: a.registro?.desde ?? b.registro!.desde, dias: [...new Set([...(a.registro?.dias ?? []), ...(b.registro?.dias ?? [])])].sort() } }) });
export const semSobrar = (l: Semana[]) => l.sort((x, y) => (x.inicio < y.inicio ? -1 : 1)).reduce<Semana[]>((o, x) => (o.length && encosta(o[o.length - 1], x) ? o : [...o, x]), []);

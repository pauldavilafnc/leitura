import type { Estado } from '../estado/loja';
import type { Dia, Livro, Sessao, TipoAviso } from '../tipos/modelos';
import { inicioDaSemana, lendoAgora, metaNoDia, paginasPorDia, paginasRestantes, sequencia } from './calculos';
import { diaDe, diasEntre, num, paraData, somarDias, tempoBonito } from './datas';
import { abertos, andamento } from './desafios';
import { contarSemanas, diasLidos, proximo, PRECISA, type Atual, type Proximo } from './jornada';
import { BACKUP, LER, LER_SEM, MARCO, PLANO, preencher, QUASE, SEMANA, SEQUENCIA, VOLTA, type Recado } from './recados';
import { trechoDoDia, trechosGuardados } from './trechos';
/**
 * Avisos automáticos. Daqui sai a agenda dos próximos dois meses, supondo que a pessoa não leia mais nada:
 * como toda leitura acontece com o aplicativo aberto, a agenda é refeita a cada uma. O Android só toca na hora.
 */
export interface Aviso { quando: number; tipo: TipoAviso; titulo: string; texto: string; rota: string }
const MARCOS = [7, 14, 30, 50, 100, 200, 365], minutos = (d: Date) => d.getHours() * 60 + d.getMinutes();
/** Horário em que a pessoa costuma começar a ler, em minutos do dia. Sem quatro dias de leitura para olhar, 20:30. */
export function horaDeLer(sessoes: Sessao[], agora = new Date()): { min: number; conhecida: boolean } {
  const desde = agora.getTime() - 60 * 864e5, vistos = new Set<string>(), l: number[] = [], dias = new Set<Dia>();
  for (const s of sessoes) { if (s.quando < desde || s.ate <= s.de) continue; const d = new Date(s.quando - s.minutos * 60_000), m = minutos(d), k = `${s.dia}-${d.getHours()}`; if (vistos.has(k)) continue; vistos.add(k); dias.add(s.dia); l.push(m); }
  if (dias.size < 4) return { min: 1230, conhecida: false };
  // a janela de duas horas com mais leituras, dando a volta na meia-noite
  let melhor: number[] = []; for (const a of l) { const j = l.map((m) => (m - a + 1440) % 1440).filter((x) => x < 120); if (j.length > melhor.length) melhor = j.map((x) => x + a); }
  const m = melhor.sort((a, b) => a - b)[Math.floor(melhor.length / 2)] % 1440;
  // de madrugada ninguém quer barulho: vale o fim da noite anterior
  return { min: m < 300 ? 1320 : Math.min(1320, Math.max(480, Math.round(m / 5) * 5)), conhecida: true };
}
export const horaEscrita = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const sorteio = (s: string, n: number) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return ((h ^ (h >>> 13)) >>> 0) % n; };
const curto = (t: string, n = 60) => (t.length > n ? `${t.slice(0, n - 1).trim()}…` : t), paginas = (n: number) => `${num(n)} ${n === 1 ? 'página' : 'páginas'}`;
const rotaDe = (l?: Livro) => (!l ? '/biblioteca' : l.arquivo ? `/ler/${l.id}` : `/livro/${l.id}`);
const naHoraDe = (dia: Dia, min: number) => { const d = paraData(dia); d.setHours(Math.floor(min / 60), min % 60, 0, 0); return d.getTime(); };
/** Em que dias sem ler o recado de volta aparece. */
export const passosDeVolta = (primeiro: number) => [primeiro, ...[7, 14, 30, 60].filter((x) => x > primeiro + 2)];

type Dados = Pick<Estado, 'livros' | 'sessoes' | 'marcas' | 'notas' | 'lembretes' | 'perfil' | 'ajustes'> & Partial<Pick<Estado, 'desafios' | 'jornada'>>;
export function montarAgenda(e: Dados, agora = new Date()): Aviso[] {
  const { ajustes: a, livros, sessoes } = e, liga = (t: TipoAviso) => a.avisos.ativos && a.avisos.tipos[t] !== false; if (!a.avisos.ativos || !e.perfil) return [];
  const hj = diaDe(agora), dias = paginasPorDia(sessoes), ultima = [...dias.keys()].reduce<Dia | null>((m, d) => (!m || d > m ? d : m), null), base = ultima ?? diaDe(new Date(e.perfil.criadoEm)), seq = ultima ? sequencia(dias, ultima) : 0;
  const l = lendoAgora(livros, sessoes)[0], resta = l ? paginasRestantes(l) : null, hora = horaDeLer(sessoes, agora).min, passos = passosDeVolta(a.avisos.voltaDias), nome = e.perfil.nome.trim().split(/\s+/)[0];
  const v = { n: nome, l: curto(l?.titulo ?? ''), p: num(l?.paginaAtual ?? 0), f: paginas(resta ?? 0), d: String(seq), e: String(seq + 1) }, um = (r: Recado[], dia: Dia): Recado => preencher(r[sorteio(dia, r.length)], v), o: Aviso[] = [];
  const jr = contarSemanas(diasLidos(sessoes), e.jornada?.semanas ?? [], hj), prox = proximo(jr.semanas, jr.atual, hj), temPlano = liga('plano');
  const frases = liga('trecho') ? trechosGuardados(e) : [];
  for (let i = 0; i <= 62; i++) {
    const dia = somarDias(hj, i), falta = diasEntre(base, dia), semana = paraData(dia).getDay(), por = (tipo: TipoAviso, min: number, [titulo, texto]: Recado, rota: string) => { const quando = naHoraDe(dia, min); if (quando <= agora.getTime()) return false; o.push({ quando, tipo, titulo, texto, rota }); return true; };
    if (frases.length && i < 14) { const t = trechoDoDia(frases, dia); if (t) por('trecho', 540, [t.livro ? curto(t.livro) : 'Trecho do dia', `“${curto(t.texto, 220)}”`], t.rota); }
    const doPlano = temPlano && planoDoDia(e, dia, falta, nome), noPlano = !!doPlano && por('plano', doPlano.min ?? hora, doPlano.recado, doPlano.rota);
    const daSemana = liga('desafio') && !noPlano && livros.length > 0 && jr.atual && semanaNoDia(jr.atual, prox, dia, nome, liga('volta') && passos.includes(falta)), noDesafio = noPlano || (!!daSemana && por('desafio', hora, daSemana, rotaDe(l)));
    // no máximo um dos outros por dia, o mais importante
    const tentar: (() => boolean)[] = [];
    if (!noDesafio && liga('volta') && livros.length && passos.includes(falta)) tentar.push(() => { const g = VOLTA.find((x) => falta <= x.ate)!; return por('volta', hora, um(l ? g.com : g.sem, dia), rotaDe(l)); });
    if (liga('semana') && semana === 0 && i < 8) { const s = resumoDaSemana(e, somarDias(dia, -7)); if (s) tentar.push(() => por('semana', 600, s, '/estatisticas')); }
    if (liga('marcos') && falta === 1 && MARCOS.includes(seq)) tentar.push(() => por('marcos', 570, um(MARCO, dia), rotaDe(l)));
    if (!noDesafio && liga('sequencia') && falta === 1 && seq >= 3) tentar.push(() => por('sequencia', hora, um(SEQUENCIA, dia), rotaDe(l)) || por('sequencia', 1260, um(SEQUENCIA, dia), rotaDe(l)));
    if (!noDesafio && liga('quase') && falta === 2 && l && resta && resta <= Math.max(20, (l.paginas ?? 0) * .1)) tentar.push(() => por('quase', hora, um(QUASE, dia), rotaDe(l)));
    if (!noDesafio && liga('hora') && livros.length && falta < (liga('volta') ? a.avisos.voltaDias : 7) && !e.lembretes.some((x) => x.ativo && x.dias.includes(semana))) {
      const lidas = dias.get(dia) ?? 0, meta = metaNoDia(a, dia).diaria; if (lidas < meta) tentar.push(() => por('hora', hora, lidas ? [`Faltam ${paginas(meta - lidas)} para a meta`, l ? `Hoje já foram ${num(lidas)}. “${v.l}” ajuda a fechar.` : `Hoje já foram ${num(lidas)}. Falta pouco!`] : um(l ? LER : LER_SEM, dia), rotaDe(l)));
    }
    if (liga('backup') && !a.copiaCada && a.ultimoBackup && livros.length && diasEntre(diaDe(new Date(a.ultimoBackup)), dia) === 30) tentar.push(() => por('backup', 660, um(BACKUP, dia), '/ajustes/dados'));
    tentar.some((f) => f());
  }
  return o.sort((x, y) => x.quando - y.quando);
}
/** No máximo dois por semana: quando sobra só um dia de folga e no dia que decide. Lida ou perdida, silêncio. */
function semanaNoDia(a: Atual, p: Proximo, dia: Dia, nome: string, soDecide: boolean): Recado | null {
  const falta = PRECISA - a.lidos.length, restam = diasEntre(dia, a.fim) + 1; if (a.vale || falta <= 0 || dia > a.fim || a.lidos.includes(dia) || (restam !== falta && (soDecide || restam !== falta + 1))) return null;
  const x = emQueDia(a.fim, dia), r = restam === falta ? (p.faltam === 1 ? SEMANA.decideTrofeu : SEMANA.decide) : SEMANA.perto;
  return preencher(r[sorteio(dia, r.length)], { n: nome, t: `${p.t.artigo} ${p.t.trofeu}`, f: `${falta} ${falta === 1 ? 'dia' : 'dias'}`, w: x, x: x.replace(/^(em|no|na) /, '') }).map((t) => t.replace(/Faltam 1 dia/g, 'Falta 1 dia').replace(/faltam 1 dia/g, 'falta 1 dia')) as Recado;
}
/** O recado do plano naquele dia: marcos do prazo sempre; o combinado do dia, só para quem pediu lembrete. */
function planoDoDia(e: Dados, dia: Dia, semLer: number, nome: string): { min?: number; recado: Recado; rota: string } | null {
  const ds = e.desafios ?? [], fim = ds.find((d) => !d.ganhoEm && somarDias(d.fim, 1) === dia), d = abertos(ds, dia)[0]; if (!d && !fim) return null;
  const x = d ?? fim!, a = andamento(x, e.livros, e.sessoes, dia), l = a.hoje?.livro ?? null, resta = Math.max(0, a.total - a.lidas), dura = diasEntre(x.inicio, x.fim) + 1, q = diasEntre(dia, x.fim) + 1, rota = `/plano/${x.id}`;
  const um = (r: Recado[]) => preencher(r[sorteio(dia, r.length)], { n: nome, l: curto(l?.titulo ?? ''), p: num(l?.paginaAtual ?? 0), g: paginas(Math.max(1, (a.hoje?.paginas ?? 1) - (a.hoje?.lidas ?? 0))), r: paginas(resta), q: String(q), c: String(Math.floor(a.parte * 100)), k: paginas(a.lidas) });
  if (!d) return { min: 660, recado: um(PLANO.fim), rota }; if (dia === d.inicio && !d.lembrar) return null;
  const min = d.lembrar ? Number(d.lembrar.slice(0, 2)) * 60 + Number(d.lembrar.slice(3)) : undefined, marco = q === 1 ? PLANO.ultimo : q === 3 && dura > 7 ? PLANO.reta : q === 7 && dura > 60 ? PLANO.reta : dura > 7 && diasEntre(d.inicio, dia) === Math.floor(dura / 2) ? PLANO.meio : null;
  if (marco) return { min, recado: um(marco), rota };
  if (!d.lembrar || !a.hoje || a.hoje.livre || !l || a.hoje.lidas >= a.hoje.paginas || semLer > 14) return null; return { min, recado: um(PLANO.dia), rota };
}
/** A semana que começa naquele domingo, em uma notificação. Sem leitura, não há o que contar. */
export function resumoDaSemana(e: Pick<Estado, 'sessoes' | 'livros'>, dia: Dia): Recado | null {
  const ini = inicioDaSemana(dia), fim = somarDias(ini, 6), dentro = (d: Dia | null) => !!d && d >= ini && d <= fim, dias = paginasPorDia(e.sessoes), soma = (de: Dia) => { let t = 0, n = 0; for (let i = 0; i < 7; i++) { const x = dias.get(somarDias(de, i)) ?? 0; t += x; if (x) n++; } return { t, n }; };
  const s = soma(ini), antes = soma(somarDias(ini, -7)).t; if (!s.t) return null;
  const min = e.sessoes.filter((x) => dentro(x.dia)).reduce((t, x) => t + x.minutos, 0), fins = e.livros.filter((x) => x.status === 'concluido' && dentro(x.fim)).length, dif = s.t - antes;
  const partes = [`${s.n} ${s.n === 1 ? 'dia lido' : 'dias lidos'}`, ...(min ? [tempoBonito(min)] : []), ...(fins ? [`${fins} ${fins === 1 ? 'livro terminado' : 'livros terminados'}`] : [])];
  return [`Sua semana: ${paginas(s.t)} 📚`, `${partes.join(', ')}.${antes && dif > 0 ? ` ${num(dif)} a mais que na anterior!` : ''} Boa semana nova!`];
}

/* ---------- previsão de término ---------- */
export interface Previsao { dias: number; dia: Dia; porDia: number }
/** Pelo ritmo das últimas duas semanas neste livro, contando os dias parados; sem leitura recente, não arrisca. */
export function prever(l: Livro, sessoes: Sessao[], ref: Dia): Previsao | null {
  const resta = paginasRestantes(l), minhas = sessoes.filter((s) => s.livroId === l.id); if (l.status !== 'lendo' || !resta || !minhas.length) return null;
  const primeiro = minhas.reduce((d, s) => (s.dia < d ? s.dia : d), minhas[0].dia), desde = primeiro > somarDias(ref, -13) ? primeiro : somarDias(ref, -13), lidas = minhas.filter((s) => s.dia >= desde && s.dia <= ref).reduce((t, s) => t + s.ate - s.de, 0); if (lidas <= 0) return null;
  // hoje ainda está em aberto: não conta como dia parado
  const total = diasEntre(desde, ref) + (minhas.some((s) => s.dia === ref) || desde === ref ? 1 : 0), porDia = lidas / Math.max(1, total), dias = Math.ceil(resta / porDia); return dias > 730 ? null : { dias, dia: somarDias(ref, dias), porDia };
}
/** "na quinta", "em 12 de janeiro". */
export function emQueDia(dia: Dia, ref: Dia): string {
  const n = diasEntre(ref, dia), d = paraData(dia); if (n <= 0) return 'hoje'; if (n === 1) return 'amanhã';
  if (n < 7) { const s = d.toLocaleDateString('pt-BR', { weekday: 'long' }).replace('-feira', ''); return `${d.getDay() === 0 || d.getDay() === 6 ? 'no' : 'na'} ${s}`; }
  return `em ${d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', ...(n > 180 && { year: 'numeric' }) }).replace(/^1 de/, '1º de')}`;
}
/** Páginas por dia para acabar até a data, contando hoje e a própria data. */
export const porDiaAte = (l: Livro, prazo: Dia, ref: Dia): number | null => { const r = paginasRestantes(l), n = diasEntre(ref, prazo) + 1; return !r || n < 1 ? null : Math.ceil(r / n); };

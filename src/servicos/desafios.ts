import type { Desafio, Dia, ItemDesafio, Livro, Sessao, TipoDesafio } from '../tipos/modelos';
import { paginasPorDia } from './calculos';
import { diaDe, diasEntre, paraData, somarDias } from './datas';
/**
 * Desafio: um prazo, um tempo de leitura por dia e uma lista de livros. Daqui saem as datas previstas, o que ler hoje,
 * se está no ritmo e quando o troféu é ganho. Nada depende de tela nem do banco.
 */
export interface Tipo { id: TipoDesafio; nome: string; prazo: string; trofeu: string; /** a Pluma, o Tomo */ artigo: 'a' | 'o'; frase: string }
export const TIPOS: Tipo[] = [
  { id: 'semana', nome: 'Semanal', prazo: '7 dias', trofeu: 'Pluma de Bronze', artigo: 'a', frase: 'Um empurrão para começar' },
  { id: 'mes', nome: 'Mensal', prazo: '1 mês', trofeu: 'Lua de Prata', artigo: 'a', frase: 'Um ou dois livros, sem pressa' },
  { id: 'trimestre', nome: 'Trimestral', prazo: '3 meses', trofeu: 'Tomo de Ouro', artigo: 'o', frase: 'Uma pilha que vira hábito' },
  { id: 'semestre', nome: 'Semestral', prazo: '6 meses', trofeu: 'Cálice de Ametista', artigo: 'o', frase: 'Meio ano em boa companhia' },
  { id: 'ano', nome: 'Anual', prazo: '1 ano', trofeu: 'Coroa de Ravenhall', artigo: 'a', frase: 'O maior de todos' },
];
export const tipoDe = (t: TipoDesafio) => TIPOS.find((x) => x.id === t)!;
const MESES: Record<Exclude<TipoDesafio, 'semana'>, number> = { mes: 1, trimestre: 3, semestre: 6, ano: 12 };
/** Último dia do desafio. Um mês a partir de 31 de janeiro termina no fim de fevereiro. */
export function fimDe(t: TipoDesafio, inicio: Dia): Dia {
  if (t === 'semana') return somarDias(inicio, 6); const d = paraData(inicio), dia = d.getDate(), x = new Date(d.getFullYear(), d.getMonth() + MESES[t], 1, 12), ultimo = new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate();
  if (dia > ultimo) { x.setDate(ultimo); return diaDe(x); } x.setDate(dia); return somarDias(diaDe(x), -1);
}

/* ---------- ritmo ---------- */
/** Sem leitura cronometrada, uma velocidade tranquila. A tela avisa que é uma estimativa. */
export const PADRAO = 40;
export interface Velocidade { porHora: number; base: 'livro' | 'geral' | 'padrao' }
const medir = (s: Sessao[]) => { const v = s.filter((x) => x.minutos > 0 && x.ate > x.de), m = v.reduce((t, x) => t + x.minutos, 0); return { m, h: m ? (v.reduce((t, x) => t + x.ate - x.de, 0) / m) * 60 : 0 }; };
const prender = (n: number) => Math.min(200, Math.max(8, n));
/** Páginas por hora: do próprio livro, se já houver meia hora nele; senão, do conjunto das leituras. */
export function velocidade(sessoes: Sessao[], livroId?: string): Velocidade {
  if (livroId) { const l = medir(sessoes.filter((s) => s.livroId === livroId)); if (l.m >= 30) return { porHora: prender(l.h), base: 'livro' }; }
  const g = medir(sessoes); return g.m >= 30 ? { porHora: prender(g.h), base: 'geral' } : { porHora: PADRAO, base: 'padrao' };
}
export const minutosPara = (paginas: number, porHora: number) => (paginas / porHora) * 60;

/* ---------- plano ---------- */
/** Dias de leitura entre as duas datas, contando as pontas. */
export function diasDeLeitura(de: Dia, ate: Dia, dias: number[]): number { let n = 0; for (let d = de; d <= ate; d = somarDias(d, 1)) if (dias.includes(paraData(d).getDay())) n++; return n; }
export interface Parte { id: string; /** Páginas que faltam. */ resta: number; porHora: number }
export interface Plano { linhas: { id: string; inicio: Dia; fim: Dia; minutos: number }[]; total: number; /** Quando tudo termina; nulo se passar de três anos. */ fim: Dia | null }
/** Um livro depois do outro, no tempo por dia escolhido. */
export function planejar(partes: Parte[], minutos: number, dias: number[], inicio: Dia): Plano {
  const total = partes.reduce((t, p) => t + minutosPara(p.resta, p.porHora), 0), linhas: Plano['linhas'] = []; if (!minutos || !dias.length) return { linhas, total, fim: null };
  const limite = somarDias(inicio, 1100); let dia = inicio, livre = minutos; const proximo = () => { do dia = somarDias(dia, 1); while (!dias.includes(paraData(dia).getDay())); livre = minutos; };
  if (!dias.includes(paraData(dia).getDay())) proximo();
  for (const p of partes) {
    let m = minutosPara(p.resta, p.porHora); if (livre < .5) proximo(); const de = dia, tudo = m;
    while (m > livre + .01) { m -= livre; proximo(); if (dia > limite) return { linhas, total, fim: null }; } livre -= m; linhas.push({ id: p.id, inicio: de, fim: dia, minutos: tudo });
  }
  return { linhas, total, fim: linhas.length ? dia : inicio };
}
/** Minutos por dia para caber no prazo, arredondados para cima de 5 em 5. */
export function minutosQueCabem(total: number, inicio: Dia, fim: Dia, dias: number[]): number { const n = diasDeLeitura(inicio, fim, dias); return n ? Math.max(5, Math.ceil(total / n / 5) * 5) : 0; }
/** Se o último livro não cabe inteiro, até que página dá para chegar. Nulo se nem começa ou se já cabe. */
export function ateOndeDa(partes: (Parte & { de: number })[], minutos: number, inicio: Dia, fim: Dia, dias: number[]): number | null {
  let livre = diasDeLeitura(inicio, fim, dias) * minutos; const u = partes[partes.length - 1]; if (!u) return null;
  for (const p of partes.slice(0, -1)) livre -= minutosPara(p.resta, p.porHora); const n = Math.floor((livre / 60) * u.porHora); return n < 5 || n >= u.resta ? null : u.de + n;
}

/* ---------- andamento ---------- */
export type Situacao = 'ganho' | 'folga' | 'ritmo' | 'apertado' | 'dificil' | 'encerrado';
export interface Linha { item: ItemDesafio; livro: Livro | null; pagina: number; previsto: Dia | null }
export interface Andamento {
  linhas: Linha[]; lidas: number; total: number; /** 0 a 1, em páginas. */ parte: number; feitos: number; situacao: Situacao;
  /** Dias até o fim, contando hoje. */ faltamDias: number; /** Quando tudo termina, no tempo combinado. */ previsto: Dia | null; /** Minutos por dia que agora são precisos. */ precisa: number;
  hoje: { livro: Livro | null; paginas: number; lidas: number; livre: boolean } | null;
}
export function andamento(d: Desafio, livros: Livro[], sessoes: Sessao[], hoje: Dia): Andamento {
  const linhas: Linha[] = d.itens.map((item) => { const livro = livros.find((l) => l.id === item.livroId) ?? null; return { item, livro, pagina: item.feito ? item.ate : Math.min(item.ate, Math.max(item.de, livro?.paginaAtual ?? item.de)), previsto: null }; });
  const total = linhas.reduce((t, l) => t + Math.max(1, l.item.ate - l.item.de), 0), lidas = linhas.reduce((t, l) => t + (l.item.feito ? Math.max(1, l.item.ate - l.item.de) : l.pagina - l.item.de), 0), feitos = linhas.filter((l) => l.item.feito).length;
  const falta = linhas.filter((l) => !l.item.feito), ids = new Set(d.itens.map((i) => i.livroId)), lidasHoje = Math.max(0, sessoes.reduce((t, s) => (s.dia === hoje && ids.has(s.livroId) ? t + s.ate - s.de : t), 0)), faltamDias = Math.max(0, diasEntre(hoje, d.fim) + 1);
  const base = { linhas, lidas, total, parte: Math.min(1, lidas / Math.max(1, total)), feitos, faltamDias };
  if (d.ganhoEm) return { ...base, parte: 1, situacao: 'ganho', previsto: null, precisa: 0, hoje: null };
  if (hoje > d.fim) return { ...base, situacao: 'encerrado', previsto: null, precisa: 0, hoje: null };
  const partes = falta.map((l) => ({ id: l.item.livroId, resta: Math.max(0, l.item.ate - l.pagina), porHora: velocidade(sessoes, l.item.livroId).porHora })), leuHoje = lidasHoje > 0;
  // o que falta é planejado a partir do próximo dia livre: se hoje já teve leitura, a partir de amanhã
  const p = planejar(partes, d.minutos, d.dias, leuHoje ? somarDias(hoje, 1) : hoje); p.linhas.forEach((x) => { const l = falta.find((y) => y.item.livroId === x.id); if (l) l.previsto = x.fim; });
  const atual = falta[0]?.livro ?? falta.find((l) => l.livro)?.livro ?? null, vel = atual ? velocidade(sessoes, atual.id).porHora : PADRAO, livre = !d.dias.includes(paraData(hoje).getDay());
  const inicioDoDia = p.total + minutosPara(lidasHoje, vel), diasHoje = diasDeLeitura(hoje, d.fim, d.dias), precisa = diasHoje ? inicioDoDia / diasHoje : inicioDoDia, k = precisa / d.minutos;
  const situacao: Situacao = k <= .8 ? 'folga' : k <= 1.12 ? 'ritmo' : k <= 2 ? 'apertado' : 'dificil', restaHoje = partes[0] ? partes[0].resta + lidasHoje : lidasHoje;
  // com folga, o combinado do dia continua sendo o tempo escolhido; apertado, sobe só até o que ainda é razoável
  const meta = Math.max(1, Math.min(partes.reduce((t, x) => t + x.resta, 0) + lidasHoje, Math.round((Math.min(d.minutos * 1.5, Math.max(d.minutos, precisa)) / 60) * vel)));
  return { ...base, situacao, previsto: p.fim, precisa: Math.ceil(precisa), hoje: { livro: atual, paginas: Math.max(1, partes.length === 1 ? Math.min(meta, restaHoje) : meta), lidas: lidasHoje, livre } };
}
/** Marca os livros cumpridos e o troféu. Devolve a mesma lista quando nada mudou. */
export function conferir(ds: Desafio[], livros: Livro[], hoje: Dia): Desafio[] {
  let mudou = false; const o = ds.map((d) => {
    if (d.ganhoEm && d.ganhoEm !== hoje) return d; // troféu de outro dia não se perde mais
    const itens = d.itens.map((i): ItemDesafio => {
      const l = livros.find((x) => x.id === i.livroId); if (!l) return i;
      const fez = l.status === 'concluido' || l.paginaAtual >= i.ate, dia = l.status === 'concluido' && l.fim && l.fim >= d.inicio && l.fim <= hoje ? l.fim : hoje;
      if (fez && !i.feito) return dia <= d.fim ? { ...i, feito: dia } : i;
      // "marquei sem querer": volta atrás enquanto o desafio está aberto
      return !fez && i.feito && !(d.fim < hoje) ? { ...i, feito: null } : i;
    });
    const tudo = itens.length > 0 && itens.every((i) => i.feito), ganhoEm = tudo ? d.ganhoEm ?? itens.reduce<Dia>((m, i) => (i.feito! > m ? i.feito! : m), d.inicio) : null;
    if (ganhoEm === d.ganhoEm && itens.every((i, k) => i === d.itens[k])) return d; mudou = true; return { ...d, itens, ganhoEm, visto: ganhoEm ? d.visto : false };
  });
  return mudou ? o : ds;
}
export const aberto = (d: Desafio, hoje: Dia) => !d.ganhoEm && hoje <= d.fim;
export const abertos = (ds: Desafio[], hoje: Dia) => ds.filter((d) => aberto(d, hoje)).sort((a, b) => (a.fim < b.fim ? -1 : a.fim > b.fim ? 1 : b.criadoEm - a.criadoEm));
export const ganhos = (ds: Desafio[], t: TipoDesafio) => ds.filter((d) => d.ganhoEm && d.tipo === t).length;

/* ---------- conquistas ---------- */
export type IdConquista = 'paginas' | 'livros' | 'sequencia' | 'horas' | 'trechos' | 'generos' | 'trofeus' | 'maratona' | 'coruja' | 'madrugador' | 'palavras' | 'folga' | 'colecao';
export interface Conquista { id: IdConquista; nome: string; niveis: number[]; diz: (n: number) => string }
const um = (n: number, s: string, p: string) => `${n.toLocaleString('pt-BR')} ${n === 1 ? s : p}`;
export const CONQUISTAS: Conquista[] = [
  { id: 'paginas', nome: 'Devorador de páginas', niveis: [100, 1000, 5000, 15000], diz: (n) => `Ler ${um(n, 'página', 'páginas')}` },
  { id: 'livros', nome: 'Contador de histórias', niveis: [1, 5, 15, 50], diz: (n) => `Terminar ${um(n, 'livro', 'livros')}` },
  { id: 'sequencia', nome: 'Chama acesa', niveis: [3, 7, 30, 100], diz: (n) => `Ler ${n} dias seguidos` },
  { id: 'horas', nome: 'Horas de sossego', niveis: [5, 25, 100, 300], diz: (n) => `Somar ${n} horas de leitura` },
  { id: 'trechos', nome: 'Caçador de frases', niveis: [1, 25, 100, 300], diz: (n) => `Destacar ${um(n, 'trecho', 'trechos')}` },
  { id: 'generos', nome: 'Viajante de mundos', niveis: [2, 5, 10], diz: (n) => `Terminar livros de ${n} gêneros` },
  { id: 'trofeus', nome: 'Guardião da estante', niveis: [1, 5, 12], diz: (n) => `Ganhar ${um(n, 'troféu', 'troféus')}` },
  { id: 'colecao', nome: 'Coleção completa', niveis: [5], diz: () => 'Ter os cinco troféus diferentes' },
  { id: 'folga', nome: 'Antes da hora', niveis: [1], diz: () => 'Vencer um desafio com um quarto do prazo sobrando' },
  { id: 'maratona', nome: 'Maratonista', niveis: [100], diz: (n) => `Ler ${n} páginas em um dia` },
  { id: 'coruja', nome: 'Coruja', niveis: [1], diz: () => 'Ler entre meia-noite e 4h' },
  { id: 'madrugador', nome: 'Primeira luz', niveis: [1], diz: () => 'Ler entre 5h e 7h' },
  { id: 'palavras', nome: 'Com suas palavras', niveis: [10], diz: (n) => `Escrever ${n} notas` },
];
interface Fonte { livros: Livro[]; sessoes: Sessao[]; marcas: { tipo: string }[]; notas: unknown[]; desafios: Desafio[] }
/** Quanto a pessoa já tem de cada uma, sempre a partir dos registros reais. */
export function medidas(e: Fonte): Record<IdConquista, number> {
  const dias = paginasPorDia(e.sessoes), fins = e.livros.filter((l) => l.status === 'concluido'), g = e.desafios.filter((d) => d.ganhoEm); let maior = 0, n = 0, ant = ''; for (const d of [...dias.keys()].sort()) { n = ant && somarDias(ant, 1) === d ? n + 1 : 1; maior = Math.max(maior, n); ant = d; }
  const naHora = (a: number, b: number) => Number(e.sessoes.some((s) => { if (s.ate <= s.de) return false; const h = new Date(s.quando).getHours(); return h >= a && h < b; }));
  return { paginas: [...dias.values()].reduce((t, x) => t + x, 0), livros: fins.length, sequencia: maior, horas: Math.floor(e.sessoes.reduce((t, s) => t + s.minutos, 0) / 60), trechos: e.marcas.filter((m) => m.tipo === 'destaque').length,
    generos: new Set(fins.map((l) => l.genero.trim().toLowerCase()).filter(Boolean)).size, trofeus: g.length, colecao: new Set(g.map((d) => d.tipo)).size, folga: Number(g.some((d) => diasEntre(d.ganhoEm!, d.fim) >= (diasEntre(d.inicio, d.fim) + 1) / 4)),
    maratona: Math.max(0, ...dias.values()), coruja: naHora(0, 4), madrugador: naHora(5, 7), palavras: e.notas.length };
}
export const chaveDe = (id: IdConquista, nivel: number) => `${id}-${nivel}`;
export type Guardadas = Record<string, Dia>;
/** Níveis alcançados que ainda não estavam guardados. O que já foi ganho nunca se perde. */
export function novasConquistas(m: Record<IdConquista, number>, ja: Guardadas): { c: Conquista; nivel: number }[] { return CONQUISTAS.flatMap((c) => c.niveis.flatMap((n, i) => (m[c.id] >= n && !ja[chaveDe(c.id, i + 1)] ? [{ c, nivel: i + 1 }] : []))); }
export const nivelDe = (c: Conquista, ja: Guardadas) => c.niveis.reduce((m, _, i) => (ja[chaveDe(c.id, i + 1)] ? i + 1 : m), 0);

/** O Momento de foco: uma respiração curta antes de abrir o livro. Aqui só as escolhas e as contas, sem tela nem som. */
export type EstiloFoco = 'vitral' | 'pena';
export type Guia = 'mulher' | 'mulher2' | 'homem' | 'nenhuma';
export type RitmoFoco = 'calmo' | 'leve' | 'longo' | 'par' | 'suspiro' | 'suave' | 'quadrado' | 'meu';
export type MusicaFoco = 'nenhuma' | 'vitral' | 'aurora' | 'profundo' | 'sinos' | 'harpa' | 'relaxante' | 'piano';
export type SomFoco = 'nenhum' | 'chuva' | 'tempestade' | 'mar' | 'riacho' | 'passaros' | 'vento' | 'noite' | 'gotas' | 'lareira';
/** O som curto de quando a respiração vira: no topo, na dobra e no começo de cada pausa. */
/** O som que enche junto com o peito e esvazia junto com ele. Guia até de olhos fechados. */
export type Sopro = 'nenhum' | 'onda' | 'brisa' | 'coral' | 'tigela';
export type Toque = 'nenhum' | 'tigela' | 'arpejo' | 'cristal' | 'sino' | 'triangulo' | 'caixinha' | 'gota';
export interface PrefsFoco { estilo: EstiloFoco; minutos: 1 | 3 | 5; /** Quantidade escolhida a dedo; 0 segue os minutos. */ ciclos: number; ritmo: RitmoFoco; /** Os tempos de "Do seu jeito". */ meu: Tempos; guia: Guia; volGuia: number; soInicio: boolean; sopro: Sopro; toque: Toque; /** Vale para o som da respiração e para os toques. */ volToque: number; musica: MusicaFoco; volMusica: number; som: SomFoco; volSom: number; vibrar: boolean }
export const FOCO_PADRAO: PrefsFoco = { estilo: 'vitral', minutos: 3, ciclos: 0, ritmo: 'calmo', meu: { entra: 4, topo: 0, sai: 6, fundo: 0 }, guia: 'mulher', volGuia: 80, soInicio: false, sopro: 'onda', toque: 'tigela', volToque: 60, musica: 'vitral', volMusica: 50, som: 'nenhum', volSom: 50, vibrar: false };
export const GUIAS: { id: Guia; nome: string }[] = [{ id: 'mulher', nome: 'Feminina 1' }, { id: 'mulher2', nome: 'Feminina 2' }, { id: 'homem', nome: 'Masculina' }, { id: 'nenhuma', nome: 'Sem voz' }];
export const MUSICAS_FOCO: { id: MusicaFoco; nome: string }[] = [{ id: 'nenhuma', nome: 'Nenhuma' }, { id: 'vitral', nome: 'Vitral' }, { id: 'aurora', nome: 'Aurora' }, { id: 'profundo', nome: 'Profundo' }, { id: 'sinos', nome: 'Sinos' }, { id: 'harpa', nome: 'Harpa' }, { id: 'relaxante', nome: 'Kalimba' }, { id: 'piano', nome: 'Piano' }];
export const SONS_FOCO: { id: SomFoco; nome: string }[] = [{ id: 'nenhum', nome: 'Nenhum' }, { id: 'mar', nome: 'Mar' }, { id: 'chuva', nome: 'Chuva' }, { id: 'tempestade', nome: 'Trovoada' }, { id: 'riacho', nome: 'Riacho' }, { id: 'passaros', nome: 'Pássaros' }, { id: 'vento', nome: 'Vento' }, { id: 'noite', nome: 'Grilos' }, { id: 'gotas', nome: 'Gotas' }, { id: 'lareira', nome: 'Lareira' }];
export const TOQUES: { id: Toque; nome: string }[] = [{ id: 'nenhum', nome: 'Nenhum' }, { id: 'tigela', nome: 'Tigela' }, { id: 'arpejo', nome: 'Arpejo' }, { id: 'cristal', nome: 'Cristal' }, { id: 'sino', nome: 'Sino' }, { id: 'triangulo', nome: 'Triângulo' }, { id: 'caixinha', nome: 'Caixinha' }, { id: 'gota', nome: 'Gota' }];
export const SOPROS: { id: Sopro; nome: string }[] = [{ id: 'nenhum', nome: 'Nenhum' }, { id: 'onda', nome: 'Onda' }, { id: 'brisa', nome: 'Brisa' }, { id: 'coral', nome: 'Coral' }, { id: 'tigela', nome: 'Tigela' }];
export type Fase = 'entra' | 'mais' | 'topo' | 'sai' | 'fundo';
export interface Tempos { entra: number; topo: number; sai: number; fundo: number }
/** Segundos de cada parte. `mais` é a segunda puxada curta do suspiro. Nas de fábrica, soltar nunca é mais curto do que puxar, e as pausas são curtas. */
export interface Ritmo extends Tempos { id: RitmoFoco; nome: string; mais: number; dica: string }
const R = (id: RitmoFoco, nome: string, entra: number, mais: number, topo: number, sai: number, fundo: number, dica: string): Ritmo => ({ id, nome, entra, mais, topo, sai, fundo, dica });
export const RITMOS: Ritmo[] = [R('calmo', 'Calma', 4, 0, 0, 6, 0, 'Soltar mais longo que puxar. Para todo dia.'), R('leve', 'Leve', 3, 0, 0, 4, 0, 'Curta e fácil. Boa para a primeira vez.'), R('par', 'Equilíbrio', 5, 0, 0, 5, 0, 'Puxar e soltar no mesmo tempo.'), R('longo', 'Longa', 5, 0, 0, 7, 0, 'Mais lenta, para quem já pegou o jeito.'), R('suspiro', 'Suspiro', 3, 1, 0, 6, 0, 'Puxe, puxe mais um pouco e solte devagar.'), R('suave', 'Pausa suave', 4, 0, 2, 6, 2, 'Com dois descansos curtos. Sem forçar.'), R('quadrado', 'Caixa', 4, 0, 4, 4, 4, 'Quatro partes iguais. Segure sem forçar.')];
export const ritmoDe = (p: PrefsFoco): Ritmo => RITMOS.find((r) => r.id === p.ritmo) ?? R('meu', 'Do seu jeito', p.meu.entra, 0, p.meu.topo, p.meu.sai, p.meu.fundo, 'Os tempos que você escolheu.');
export const ORDEM: Fase[] = ['entra', 'mais', 'topo', 'sai', 'fundo'];
export const voltaDe = (r: Ritmo) => r.entra + r.mais + r.topo + r.sai + r.fundo;
export const temposDe = (r: Ritmo) => ORDEM.flatMap((f) => r[f] || []);
export const ciclosDe = (p: PrefsFoco) => p.ciclos || Math.max(1, Math.round((p.minutos * 60) / voltaDe(ritmoDe(p))));

export interface Instante { ciclo: number; fase: Fase; /** Segundos que faltam na fase, contados como quem conta nos dedos. */ conta: number; dura: number; /** Ar nos pulmões, de 0 a 1. */ ar: number; acabou: boolean }
/** O que acontece `t` segundos depois da primeira inspiração. Tudo na tela e no som sai daqui, então nada descompassa. */
export function instante(t: number, r: Ritmo, ciclos: number): Instante {
  const c = voltaDe(r); if (t >= c * ciclos) return { ciclo: ciclos, fase: r.fundo ? 'fundo' : 'sai', conta: 0, dura: 0, ar: 0, acabou: true };
  const d = Math.max(0, t) % c; let fim = 0, fase: Fase = 'entra'; for (const f of ORDEM) { if (!r[f]) continue; fase = f; fim += r[f]; if (d < fim) break; }
  return { ciclo: Math.floor(Math.max(0, t) / c) + 1, fase, conta: Math.max(1, Math.ceil(fim - d - 1e-6)), dura: r[fase], ar: arEm(d, r), acabou: false };
}
/** Até onde o peito enche na primeira puxada do suspiro. */
export const PRIMEIRA = .74;
const reta = (x: number, r: Ritmo) => { const c = voltaDe(r), d = ((x % c) + c) % c, cheio = r.mais ? PRIMEIRA : 1, a = r.entra + r.mais, b = a + r.topo; return d < r.entra ? (d / r.entra) * cheio : d < a ? cheio + ((d - r.entra) / r.mais) * (1 - cheio) : d < b ? 1 : d < b + r.sai ? 1 - (d - b) / r.sai : 0; };
/** Sobe e desce em ritmo constante, como o ar, com as dobras bem arredondadas: a média de uma janela de quase um segundo. */
export function arEm(d: number, r: Ritmo): number { let s = 0; for (let k = -8; k <= 8; k++) s += reta(d + k * .055, r); return s / 17; }

/** As falas gravadas, com os mesmos nomes dos arquivos em public/sons/voz/{f,f2,m}. Todas existem nas três vozes. */
export const FALAS = ['relaxe', 'foque', 'inspire', 'mais', 'segure1', 'segure', 'expire', 'solte', 'assim', 'ombros', 'mente', 'vez', 'bem', 'leitura', 'calma'] as const;
export type Fala = (typeof FALAS)[number];
/** O que a voz diz quando uma fase começa, e quantos segundos depois. Uma palavra por fase; as frases maiores aparecem uma vez só, e apenas onde cabem no tempo de soltar o ar. */
export function falasDe(ciclo: number, fase: Fase, r: Ritmo, ciclos: number, soInicio: boolean): [Fala, number][] {
  if (soInicio && ciclo > 3) return [];
  if (fase !== 'sai') return [[({ entra: 'inspire', mais: 'mais', topo: ciclo === 1 && r.topo > 1 ? 'segure1' : 'segure', fundo: 'assim' } as const)[fase], 0]];
  if (soInicio || r.sai < 4) return [['expire', 0]];
  if (ciclos > 3 && ciclo === ciclos - 1) return [['expire', 0], ['vez', r.sai - 1.9]];
  if (ciclos > 7 && ciclo === Math.round(ciclos * .35)) return [['expire', 0], ['ombros', 2]];
  if (ciclos > 11 && r.sai > 5 && ciclo === Math.round(ciclos * .65)) return [['mente', 0]];
  return [[ciclo % 4 ? 'expire' : 'solte', 0]];
}
export const MAX_CICLOS = 60;
const um = <T,>(v: unknown, l: readonly { id: T }[], p: T): T => (l.some((x) => x.id === v) ? (v as T) : p), vol = (v: unknown, p: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(100, Math.round(v))) : p);
/** Aceita o que vier de backup, da conta ou de versão antiga e devolve escolhas que existem. */
export function arrumarFoco(x: unknown): PrefsFoco {
  const a = (x && typeof x === 'object' ? x : {}) as Partial<Record<keyof PrefsFoco, unknown>>, P = FOCO_PADRAO;
  const sino = (a.guia as unknown) === 'sino', m = (a.meu && typeof a.meu === 'object' ? a.meu : {}) as Partial<Tempos>, seg = (v: unknown, min: number, max: number, d: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(min, Math.min(max, Math.round(v))) : d); // até a 2.28, o sino era uma das guias
  return { estilo: a.estilo === 'pena' ? 'pena' : 'vitral', minutos: a.minutos === 1 || a.minutos === 5 ? a.minutos : 3, ciclos: seg(a.ciclos, 0, MAX_CICLOS, 0), ritmo: a.ritmo === 'meu' ? 'meu' : um(a.ritmo, RITMOS, P.ritmo), meu: { entra: seg(m.entra, 2, 10, P.meu.entra), topo: seg(m.topo, 0, 6, 0), sai: seg(m.sai, 2, 12, P.meu.sai), fundo: seg(m.fundo, 0, 6, 0) }, guia: sino ? 'nenhuma' : um(a.guia, GUIAS, P.guia), volGuia: vol(a.volGuia, P.volGuia), soInicio: a.soInicio === true, sopro: um(a.sopro, SOPROS, P.sopro), toque: sino && a.toque === undefined ? 'sino' : um(a.toque, TOQUES, P.toque), volToque: vol(a.volToque, P.volToque), musica: um(a.musica, MUSICAS_FOCO, P.musica), volMusica: vol(a.volMusica, P.volMusica), som: um(a.som, SONS_FOCO, P.som), volSom: vol(a.volSom, P.volSom), vibrar: a.vibrar === true };
}

/** O Momento de foco: uma respiração curta antes de abrir o livro. Aqui só as escolhas e as contas, sem tela nem som. */
export type EstiloFoco = 'vitral' | 'pena';
export type Guia = 'mulher' | 'homem' | 'nenhuma';
export type RitmoFoco = 'leve' | 'calmo' | 'longo' | 'suave' | 'quadrado';
export type MusicaFoco = 'nenhuma' | 'vitral' | 'sinos' | 'harpa' | 'relaxante' | 'piano';
export type SomFoco = 'nenhum' | 'chuva' | 'mar' | 'riacho' | 'passaros' | 'vento' | 'noite' | 'gotas' | 'lareira';
/** O som curto de quando a respiração vira: no topo, na dobra e no começo de cada pausa. */
export type Toque = 'nenhum' | 'cristal' | 'sino' | 'triangulo' | 'caixinha' | 'gota';
export interface PrefsFoco { estilo: EstiloFoco; minutos: 1 | 3 | 5; ritmo: RitmoFoco; guia: Guia; volGuia: number; soInicio: boolean; toque: Toque; volToque: number; musica: MusicaFoco; volMusica: number; som: SomFoco; volSom: number; vibrar: boolean }
export const FOCO_PADRAO: PrefsFoco = { estilo: 'vitral', minutos: 3, ritmo: 'calmo', guia: 'mulher', volGuia: 80, soInicio: false, toque: 'cristal', volToque: 40, musica: 'vitral', volMusica: 50, som: 'nenhum', volSom: 50, vibrar: false };
export const GUIAS: { id: Guia; nome: string }[] = [{ id: 'mulher', nome: 'Feminina' }, { id: 'homem', nome: 'Masculina' }, { id: 'nenhuma', nome: 'Sem voz' }];
export const MUSICAS_FOCO: { id: MusicaFoco; nome: string }[] = [{ id: 'nenhuma', nome: 'Nenhuma' }, { id: 'vitral', nome: 'Vitral' }, { id: 'sinos', nome: 'Sinos' }, { id: 'harpa', nome: 'Harpa' }, { id: 'relaxante', nome: 'Kalimba' }, { id: 'piano', nome: 'Piano' }];
export const SONS_FOCO: { id: SomFoco; nome: string }[] = [{ id: 'nenhum', nome: 'Nenhum' }, { id: 'mar', nome: 'Mar' }, { id: 'chuva', nome: 'Chuva' }, { id: 'riacho', nome: 'Riacho' }, { id: 'passaros', nome: 'Pássaros' }, { id: 'vento', nome: 'Vento' }, { id: 'noite', nome: 'Grilos' }, { id: 'gotas', nome: 'Gotas' }, { id: 'lareira', nome: 'Lareira' }];
export const TOQUES: { id: Toque; nome: string }[] = [{ id: 'nenhum', nome: 'Nenhum' }, { id: 'cristal', nome: 'Cristal' }, { id: 'sino', nome: 'Sino' }, { id: 'triangulo', nome: 'Triângulo' }, { id: 'caixinha', nome: 'Caixinha' }, { id: 'gota', nome: 'Gota' }];
export type Fase = 'entra' | 'topo' | 'sai' | 'fundo';
/** Segundos de cada parte. Nas contínuas, soltar dura sempre mais do que puxar; as com pausa são curtas e nunca vêm ligadas de fábrica. */
export interface Ritmo { id: RitmoFoco; nome: string; entra: number; topo: number; sai: number; fundo: number }
export const RITMOS: Ritmo[] = [{ id: 'leve', nome: 'Leve', entra: 3, topo: 0, sai: 4, fundo: 0 }, { id: 'calmo', nome: 'Calmo', entra: 4, topo: 0, sai: 6, fundo: 0 }, { id: 'longo', nome: 'Longo', entra: 5, topo: 0, sai: 7, fundo: 0 }, { id: 'suave', nome: 'Suave', entra: 4, topo: 2, sai: 6, fundo: 2 }, { id: 'quadrado', nome: 'Igual', entra: 4, topo: 4, sai: 4, fundo: 4 }];
export const comPausa = (r: Ritmo) => r.topo > 0;
export const ritmoDe = (p: PrefsFoco) => RITMOS.find((r) => r.id === p.ritmo)!;
export const voltaDe = (r: Ritmo) => r.entra + r.topo + r.sai + r.fundo;
export const ciclosDe = (p: PrefsFoco) => Math.round((p.minutos * 60) / voltaDe(ritmoDe(p)));
const ORDEM: Fase[] = ['entra', 'topo', 'sai', 'fundo'];

export interface Instante { ciclo: number; fase: Fase; /** Segundos que faltam na fase, contados como quem conta nos dedos. */ conta: number; dura: number; /** Ar nos pulmões, de 0 a 1. */ ar: number; acabou: boolean }
/** O que acontece `t` segundos depois da primeira inspiração. Tudo na tela e no som sai daqui, então nada descompassa. */
export function instante(t: number, r: Ritmo, ciclos: number): Instante {
  const c = voltaDe(r); if (t >= c * ciclos) return { ciclo: ciclos, fase: r.fundo ? 'fundo' : 'sai', conta: 0, dura: 0, ar: 0, acabou: true };
  const d = Math.max(0, t) % c; let fim = 0, fase: Fase = 'entra'; for (const f of ORDEM) { if (!r[f]) continue; fase = f; fim += r[f]; if (d < fim) break; }
  return { ciclo: Math.floor(Math.max(0, t) / c) + 1, fase, conta: Math.max(1, Math.ceil(fim - d - 1e-6)), dura: r[fase], ar: arEm(d, r), acabou: false };
}
const reta = (x: number, r: Ritmo) => { const c = voltaDe(r), d = ((x % c) + c) % c; return d < r.entra ? d / r.entra : d < r.entra + r.topo ? 1 : d < r.entra + r.topo + r.sai ? 1 - (d - r.entra - r.topo) / r.sai : 0; };
/** Sobe e desce em ritmo constante, como o ar, com as dobras arredondadas: a média de uma janelinha de pouco mais de meio segundo. */
export function arEm(d: number, r: Ritmo): number { let s = 0; for (let k = -6; k <= 6; k++) s += reta(d + k * .055, r); return s / 13; }

/** Poucas palavras. A voz que ainda não tem uma delas fica quieta, e o texto na tela continua. */
export type Fala = 'relaxe' | 'foque' | 'inspire' | 'expire' | 'segure1' | 'segure' | 'bem';
export const FALAS: Fala[] = ['inspire', 'expire'];
export function falaDe(ciclo: number, fase: Fase, soInicio: boolean): Fala | null { if (soInicio && ciclo > 3) return null; return fase === 'entra' ? 'inspire' : fase === 'sai' ? 'expire' : ciclo === 1 && fase === 'topo' ? 'segure1' : 'segure'; }
const um = <T,>(v: unknown, l: readonly { id: T }[], p: T): T => (l.some((x) => x.id === v) ? (v as T) : p), vol = (v: unknown, p: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(100, Math.round(v))) : p);
/** Aceita o que vier de backup, da conta ou de versão antiga e devolve escolhas que existem. */
export function arrumarFoco(x: unknown): PrefsFoco {
  const a = (x && typeof x === 'object' ? x : {}) as Partial<Record<keyof PrefsFoco, unknown>>, P = FOCO_PADRAO;
  const sino = (a.guia as unknown) === 'sino'; // até a 2.28, o sino era uma das guias
  return { estilo: a.estilo === 'pena' ? 'pena' : 'vitral', minutos: a.minutos === 1 || a.minutos === 5 ? a.minutos : 3, ritmo: um(a.ritmo, RITMOS, P.ritmo), guia: sino ? 'nenhuma' : um(a.guia, GUIAS, P.guia), volGuia: vol(a.volGuia, P.volGuia), soInicio: a.soInicio === true, toque: sino && a.toque === undefined ? 'sino' : um(a.toque, TOQUES, P.toque), volToque: vol(a.volToque, P.volToque), musica: um(a.musica, MUSICAS_FOCO, P.musica), volMusica: vol(a.volMusica, P.volMusica), som: um(a.som, SONS_FOCO, P.som), volSom: vol(a.volSom, P.volSom), vibrar: a.vibrar === true };
}

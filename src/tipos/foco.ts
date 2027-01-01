/** O Momento de foco: uma respiração curta antes de abrir o livro. Aqui só as escolhas e as contas, sem tela nem som. */
export type EstiloFoco = 'vitral' | 'pena';
export type Guia = 'mulher' | 'homem' | 'sino' | 'nenhuma';
export type RitmoFoco = 'leve' | 'calmo' | 'longo';
export type MusicaFoco = 'nenhuma' | 'vitral' | 'sinos' | 'harpa' | 'relaxante' | 'piano';
export type SomFoco = 'nenhum' | 'chuva' | 'mar' | 'riacho' | 'vento' | 'noite' | 'lareira';
export interface PrefsFoco { estilo: EstiloFoco; minutos: 1 | 3 | 5; ritmo: RitmoFoco; guia: Guia; volGuia: number; menos: boolean; musica: MusicaFoco; volMusica: number; som: SomFoco; volSom: number; vibrar: boolean }
export const FOCO_PADRAO: PrefsFoco = { estilo: 'vitral', minutos: 3, ritmo: 'calmo', guia: 'mulher', volGuia: 80, menos: true, musica: 'vitral', volMusica: 50, som: 'nenhum', volSom: 50, vibrar: false };
export const GUIAS: { id: Guia; nome: string }[] = [{ id: 'mulher', nome: 'Voz feminina' }, { id: 'homem', nome: 'Voz masculina' }, { id: 'sino', nome: 'Só um sino' }, { id: 'nenhuma', nome: 'Silêncio' }];
export const MUSICAS_FOCO: { id: MusicaFoco; nome: string }[] = [{ id: 'nenhuma', nome: 'Nenhuma' }, { id: 'vitral', nome: 'Vitral' }, { id: 'sinos', nome: 'Sinos' }, { id: 'harpa', nome: 'Harpa' }, { id: 'relaxante', nome: 'Kalimba' }, { id: 'piano', nome: 'Piano' }];
export const SONS_FOCO: { id: SomFoco; nome: string }[] = [{ id: 'nenhum', nome: 'Nenhum' }, { id: 'chuva', nome: 'Chuva' }, { id: 'mar', nome: 'Mar' }, { id: 'riacho', nome: 'Riacho' }, { id: 'vento', nome: 'Vento' }, { id: 'noite', nome: 'Grilos' }, { id: 'lareira', nome: 'Lareira' }];
/** Nenhum ritmo pede para prender o ar, e soltar é sempre um pouco mais longo do que puxar. */
export const RITMOS: { id: RitmoFoco; nome: string; entra: number; sai: number }[] = [{ id: 'leve', nome: 'Leve', entra: 3, sai: 4 }, { id: 'calmo', nome: 'Calmo', entra: 4, sai: 6 }, { id: 'longo', nome: 'Longo', entra: 5, sai: 7 }];
export const ritmoDe = (p: PrefsFoco) => RITMOS.find((r) => r.id === p.ritmo)!;
export const ciclosDe = (p: PrefsFoco) => { const r = ritmoDe(p); return Math.round((p.minutos * 60) / (r.entra + r.sai)); };

export interface Instante { ciclo: number; fase: 'entra' | 'sai'; /** Segundos que faltam na fase, contados como quem conta nos dedos. */ conta: number; /** Ar nos pulmões, de 0 a 1. */ ar: number; acabou: boolean }
/** O que acontece `t` segundos depois da primeira inspiração. Tudo na tela e no som sai daqui, então nada descompassa. */
export function instante(t: number, entra: number, sai: number, ciclos: number): Instante {
  const c = entra + sai; if (t >= c * ciclos) return { ciclo: ciclos, fase: 'sai', conta: 0, ar: 0, acabou: true };
  const d = Math.max(0, t) % c, dentro = d < entra, falta = dentro ? entra - d : c - d;
  return { ciclo: Math.floor(Math.max(0, t) / c) + 1, fase: dentro ? 'entra' : 'sai', conta: Math.max(1, Math.ceil(falta - 1e-6)), ar: arEm(d, entra, sai), acabou: false };
}
export const arEm = (d: number, entra: number, sai: number) => (d < entra ? .5 - .5 * Math.cos((Math.PI * d) / entra) : .5 + .5 * Math.cos((Math.PI * (d - entra)) / sai));

export type Fala = 'abre1' | 'abre2' | 'inspire1' | 'inspire2' | 'expire1' | 'expire2' | 'volta1' | 'volta2' | 'volta3' | 'volta4' | 'fim1' | 'fim2';
export const FALAS: Fala[] = ['abre1', 'abre2', 'inspire1', 'inspire2', 'expire1', 'expire2', 'volta1', 'volta2', 'volta3', 'volta4', 'fim1', 'fim2'];
/** O lembrete de voltar a atenção chega de cinco em cinco respirações, ao soltar o ar, e nunca na última. */
export function falaDe(ciclo: number, fase: 'entra' | 'sai', ciclos: number, menos: boolean): Fala | null {
  if (fase === 'sai' && ciclo % 5 === 4 && ciclo < ciclos) return `volta${(Math.floor(ciclo / 5) % 4) + 1}` as Fala;
  if (menos && ciclo > 6 && ciclo < ciclos) return null;
  return fase === 'entra' ? (ciclo === 2 ? 'inspire2' : 'inspire1') : ciclo === 2 ? 'expire2' : 'expire1';
}
const um = <T,>(v: unknown, l: readonly { id: T }[], p: T): T => (l.some((x) => x.id === v) ? (v as T) : p), vol = (v: unknown, p: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(100, Math.round(v))) : p);
/** Aceita o que vier de backup, da conta ou de versão antiga e devolve escolhas que existem. */
export function arrumarFoco(x: unknown): PrefsFoco {
  const a = (x && typeof x === 'object' ? x : {}) as Partial<Record<keyof PrefsFoco, unknown>>, P = FOCO_PADRAO;
  return { estilo: a.estilo === 'pena' ? 'pena' : 'vitral', minutos: a.minutos === 1 || a.minutos === 5 ? a.minutos : 3, ritmo: um(a.ritmo, RITMOS, P.ritmo), guia: um(a.guia, GUIAS, P.guia), volGuia: vol(a.volGuia, P.volGuia), menos: a.menos !== false, musica: um(a.musica, MUSICAS_FOCO, P.musica), volMusica: vol(a.volMusica, P.volMusica), som: um(a.som, SONS_FOCO, P.som), volSom: vol(a.volSom, P.volSom), vibrar: a.vibrar === true };
}

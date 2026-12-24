import { useSyncExternalStore } from 'react';
/** Cronômetro para livros de papel. Fica no aparelho, então sobrevive a fechar o aplicativo. */
export interface Cronometro { livroId: string; desde: number | null; acumulado: number }
const CHAVE = 'cronometro', ouvintes = new Set<() => void>();
const ler = (): Cronometro | null => { try { const c = JSON.parse(localStorage.getItem(CHAVE) ?? 'null') as Cronometro | null; return c && typeof c.livroId === 'string' && Number.isFinite(c.acumulado) ? c : null; } catch { return null; } };
let atual = ler();
const por = (c: Cronometro | null) => { atual = c; try { if (c) localStorage.setItem(CHAVE, JSON.stringify(c)); else localStorage.removeItem(CHAVE); } catch { /* segue só na memória */ } ouvintes.forEach((f) => f()); };
export const useCronometro = () => useSyncExternalStore((f) => { ouvintes.add(f); return () => ouvintes.delete(f); }, () => atual);
export const iniciar = (livroId: string) => por({ livroId, desde: Date.now(), acumulado: 0 });
export const segundos = (c: Cronometro) => Math.max(0, Math.floor((c.acumulado + (c.desde ? Date.now() - c.desde : 0)) / 1000));
export const pausar = () => { if (atual?.desde) por({ ...atual, acumulado: atual.acumulado + Date.now() - atual.desde, desde: null }); };
export const retomar = () => { if (atual && !atual.desde) por({ ...atual, desde: Date.now() }); };
export const encerrar = (livroId?: string) => { if (atual && (!livroId || atual.livroId === livroId)) por(null); };
export const relogio = (s: number) => `${s >= 3600 ? Math.floor(s / 3600) + ':' : ''}${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

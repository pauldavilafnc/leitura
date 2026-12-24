import { useSyncExternalStore } from 'react';
/**
 * Navegação pelo endereço (#/caminho?f=folha). As folhas (painéis que sobem) também entram no
 * histórico, então o botão Voltar do Android fecha o painel em vez de sair do aplicativo.
 */
export interface Rota { partes: string[]; folha: string; consulta: URLSearchParams; caminho: string }
function interpretar(): Rota {
  const bruto = location.hash.replace(/^#/, '') || '/';
  const [caminho, q = ''] = bruto.split('?');
  const consulta = new URLSearchParams(q);
  return { caminho, partes: caminho.split('/').filter(Boolean).map((p) => { try { return decodeURIComponent(p); } catch { return p; } }), folha: consulta.get('f') ?? '', consulta };
}
let rota = interpretar();
const ouvintes = new Set<() => void>();
const avisar = () => { rota = interpretar(); ouvintes.forEach((f) => f()); };
addEventListener('popstate', avisar);
addEventListener('hashchange', avisar);

const nivel = () => ((history.state as { n?: number } | null)?.n ?? 0);
export function ir(caminho: string) { if ('#' + caminho === location.hash) return; history.pushState({ n: nivel() + 1 }, '', '#' + caminho); avisar(); }
export function trocar(caminho: string) { history.replaceState({ n: nivel() }, '', '#' + caminho); avisar(); }
export function voltar(reserva = '/') { if (nivel() > 0) history.back(); else trocar(reserva); }
const comFolha = (f: string) => { const q = new URLSearchParams(rota.consulta); if (f) q.set('f', f); else q.delete('f'); const s = q.toString(); return rota.caminho + (s ? '?' + s : ''); };
export const abrirFolha = (f: string) => (rota.folha ? trocar(comFolha(f)) : ir(comFolha(f)));
export const fecharFolha = () => { if (rota.folha) voltar(comFolha('')); };
/** Rota do momento, para quem precisa ler depois de uma espera. */
export const rotaAtual = () => rota;
export const useRota = () => useSyncExternalStore((f) => { ouvintes.add(f); return () => ouvintes.delete(f); }, () => rota);

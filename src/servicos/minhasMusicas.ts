import { useSyncExternalStore } from 'react';
import { gravarChave, ler } from '../db/banco';
/** Música que a pessoa trouxe: áudios do celular, guardados no aparelho, e um link. Não vão para o backup, para ele não ficar enorme. */
export interface Faixa { id: string; nome: string; blob: Blob }
export interface Minhas { faixas: Faixa[]; link: string }
const VAZIA: Minhas = { faixas: [], link: '' }, ouvintes = new Set<() => void>(); let atual: Minhas | null = null, abrindo: Promise<void> | null = null;
const mudou = (m: Minhas) => { atual = m; ouvintes.forEach((f) => f()); };
const abrir = () => (abrindo ??= ler<Minhas>('chaves', 'minhasMusicas').then((m) => mudou(m ?? VAZIA)).catch(() => mudou(VAZIA)));
/** Nulo enquanto carrega. */
export const useMinhas = () => useSyncExternalStore((f) => { ouvintes.add(f); void abrir(); return () => { ouvintes.delete(f); }; }, () => atual);
const guardar = async (p: Partial<Minhas>) => { await abrir(); const n = { ...atual!, ...p }; await gravarChave('minhasMusicas', n); mudou(n); };
export const LIMITE = 30, PESO = 80 * 1024 * 1024;
const ehAudio = (f: File) => f.type.startsWith('audio/') || /\.(mp3|m4a|aac|ogg|opus|wav|flac|weba)$/i.test(f.name);
/** Guarda os áudios escolhidos e diz quantos ficaram de fora. */
export async function porFaixas(fs: File[]): Promise<{ entraram: number; fora: number }> {
  await abrir(); const cabem = LIMITE - atual!.faixas.length, bons = fs.filter((f) => ehAudio(f) && f.size <= PESO).slice(0, cabem);
  // copia os bytes: o arquivo original pode sair do lugar depois
  const novas: Faixa[] = []; for (const f of bons) novas.push({ id: crypto.randomUUID(), nome: f.name.replace(/\.[^.]+$/, '').slice(0, 120), blob: new Blob([await f.arrayBuffer()], { type: f.type || 'audio/mpeg' }) });
  if (novas.length) await guardar({ faixas: [...atual!.faixas, ...novas] }); return { entraram: novas.length, fora: fs.length - novas.length };
}
export const tirarFaixa = (id: string) => guardar({ faixas: atual!.faixas.filter((f) => f.id !== id) });
export const porLink = (link: string) => guardar({ link });

export type LinkMusica = { de: 'youtube'; video: string; lista: string } | { de: 'spotify'; url: string };
/** Entende os endereços que o YouTube e o Spotify dão em "Compartilhar". */
export function lerLink(s: string): LinkMusica | null {
  const cru = /https?:\/\/\S+/i.exec(s)?.[0] ?? s.trim(), m = /^spotify:(track|album|playlist|artist|episode|show):(\w+)$/.exec(cru); if (m) return { de: 'spotify', url: `https://open.spotify.com/${m[1]}/${m[2]}` };
  let u: URL; try { u = new URL(/^https?:/i.test(cru) ? cru : `https://${cru}`); } catch { return null; }
  const h = u.hostname.replace(/^(www|m|music)\./, ''), p = u.pathname.split('/').filter(Boolean);
  if (h === 'youtu.be' || h === 'youtube.com') {
    const v = h === 'youtu.be' ? p[0] : u.searchParams.get('v') ?? (/^(shorts|live|embed)$/.test(p[0] ?? '') ? p[1] : ''), l = u.searchParams.get('list') ?? '', video = /^[\w-]{11}$/.test(v ?? '') ? v! : '', lista = /^[\w-]{10,60}$/.test(l) && !/^(WL|LL)$/.test(l) ? l : '';
    return video || lista ? { de: 'youtube', video, lista } : null;
  }
  if (h === 'open.spotify.com' || h === 'spotify.link' || h === 'spotify.app.link') return p.length ? { de: 'spotify', url: `https://${u.hostname}${u.pathname}` } : null;
  return null;
}
export const enderecoVideo = (l: Extract<LinkMusica, { de: 'youtube' }>) => (l.video ? `https://www.youtube.com/watch?v=${l.video}${l.lista ? `&list=${l.lista}` : ''}` : `https://www.youtube.com/playlist?list=${l.lista}`);

import { useEffect, useState } from 'react';
import type { Capa, Livro } from '../tipos/modelos';
import { ler } from '../db/banco';
/** Endereços temporários das capas. Guarda só as mais recentes para poupar memória. */
const LIMITE = 90;
const cache = new Map<string, Promise<string | null>>();
const soltar = (chave: string) => { cache.get(chave)?.then((u) => u && URL.revokeObjectURL(u)); cache.delete(chave); };

function urlCapa(id: string, versao: number, tam: 'mini' | 'cheia') {
  const chave = `${id}|${versao}|${tam}`;
  let p = cache.get(chave);
  if (p) { cache.delete(chave); cache.set(chave, p); return p; }
  p = ler<Capa>('capas', id).then((c) => (c ? URL.createObjectURL(c[tam]) : null)).catch(() => null);
  cache.set(chave, p);
  if (cache.size > LIMITE) soltar(cache.keys().next().value!);
  return p;
}
export function esquecerCapas(id?: string) { for (const k of [...cache.keys()]) if (!id || k.startsWith(id + '|')) soltar(k); }

export function useCapa(l: Pick<Livro, 'id' | 'capa'>, tam: 'mini' | 'cheia'): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let vivo = true; setUrl(null);
    if (l.capa) urlCapa(l.id, l.capa, tam).then((u) => { if (vivo) setUrl(u); });
    return () => { vivo = false; };
  }, [l.id, l.capa, tam]);
  return url;
}
export function useUrl(b: Blob | null | undefined): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => { if (!b) { setUrl(null); return; } const u = URL.createObjectURL(b); setUrl(u); return () => URL.revokeObjectURL(u); }, [b]);
  return url;
}

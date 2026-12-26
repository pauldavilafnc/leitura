import { useEffect, useState } from 'react';
import { gravarChave, ler } from '../db/banco';
import { android } from './nativo';
/** Título e logo dos sites citados nas notas. Só o próprio site é consultado, e o resultado fica guardado no aparelho. */
export interface Elo { t: string; i: string; q: number }
const DIA = 864e5, conhecidos = new Map<string, Elo>(), indo = new Set<string>(), ouvintes = new Set<() => void>(); let aberto: Promise<void> | null = null, fila = Promise.resolve();
const abrir = () => (aberto ??= ler<Record<string, Elo>>('chaves', 'links').then((o) => { for (const [k, v] of Object.entries(o ?? {})) conhecidos.set(k, v); }).catch(() => undefined));
const guardar = () => { const l = [...conhecidos].sort((a, b) => b[1].q - a[1].q).slice(0, 200); return gravarChave('links', Object.fromEntries(l)).catch(() => undefined); };

let vez = 0;
async function baixar(url: string, max: number): Promise<{ b: Blob; url: string } | null> {
  if (android) {
    if (!android.buscar) return null; const id = `b${++vez}`;
    return new Promise((ok) => {
      const fim = (r: { b: Blob; url: string } | null) => { clearTimeout(t); removeEventListener('android-busca', f); ok(r); }, t = setTimeout(() => fim(null), 20000);
      const f = (e: Event) => { const d = (e as CustomEvent<{ id: string; dados: string; tipo: string; url: string }>).detail; if (d.id !== id) return; try { fim(d.dados ? { b: new Blob([Uint8Array.from(atob(d.dados), (c) => c.charCodeAt(0))], { type: d.tipo }), url: d.url } : null); } catch { fim(null); } };
      addEventListener('android-busca', f); android!.buscar!(id, url, max);
    });
  }
  // no navegador, a maioria dos sites não deixa outro site ler a página: aí fica o endereço, com a logo pedida direto
  try { const r = await fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(9000) }); if (!r.ok) return null; const b = await r.blob(); return b.size > max * 4 ? null : { b, url: r.url || url }; } catch { return null; }
}
async function comoTexto(b: Blob) { const d = await b.arrayBuffer(), c = /charset=["']?([\w-]+)/i.exec(b.type)?.[1] ?? /<meta[^>]+charset=["']?([\w-]+)/i.exec(new TextDecoder('latin1').decode(d.slice(0, 2048)))?.[1] ?? 'utf-8'; try { return new TextDecoder(c).decode(d); } catch { return new TextDecoder().decode(d); } }
async function miniatura(b: Blob): Promise<string> {
  const u = URL.createObjectURL(b);
  try { const i = new Image(); i.src = u; await i.decode(); const c = document.createElement('canvas'), n = 64, w = i.naturalWidth || n, h = i.naturalHeight || n, k = Math.min(n / w, n / h); c.width = c.height = n; c.getContext('2d')!.drawImage(i, (n - w * k) / 2, (n - h * k) / 2, w * k, h * k); return c.toDataURL('image/png'); } catch { return ''; } finally { URL.revokeObjectURL(u); }
}
async function descobrir(url: string): Promise<Elo> {
  const o: Elo = { t: '', i: '', q: Date.now() }, p = await baixar(url, 400_000); let base = url; const icones: string[] = [];
  if (p && /html|^$/.test(p.b.type)) {
    base = p.url; const d = new DOMParser().parseFromString(await comoTexto(p.b), 'text/html'), meta = (n: string) => d.querySelector(`meta[property="${n}"],meta[name="${n}"]`)?.getAttribute('content');
    o.t = (d.querySelector('title')?.textContent || meta('og:title') || '').replace(/\s+/g, ' ').trim().slice(0, 140);
    const peso = (l: Element) => (/apple/.test(l.getAttribute('rel') ?? '') ? 60 : parseInt(l.getAttribute('sizes') ?? '') || 20);
    [...d.querySelectorAll('link[rel~="icon" i],link[rel="apple-touch-icon" i]')].sort((a, b) => Math.abs(peso(a) - 64) - Math.abs(peso(b) - 64)).slice(0, 2).forEach((l) => { try { icones.push(new URL(l.getAttribute('href') ?? '', base).href); } catch { /* endereço quebrado */ } });
  }
  icones.push(new URL('/favicon.ico', base).href);
  for (const u of icones) { const b = u.startsWith('data:') ? { b: await (await fetch(u)).blob() } : await baixar(u, 300_000); if (b && (o.i = await miniatura(b.b))) return o; }
  if (!android) o.i = icones[0]; return o;
}
export function useElo(url: string): Elo | undefined {
  const [, mexeu] = useState(0);
  useEffect(() => {
    const f = () => mexeu((n) => n + 1); ouvintes.add(f);
    void abrir().then(() => {
      f(); const c = conhecidos.get(url); if (indo.has(url) || !navigator.onLine || (c && Date.now() - c.q < (c.t && c.i ? 30 : 1) * DIA)) return; indo.add(url);
      fila = fila.then(async () => { try { const n = await descobrir(url), a = conhecidos.get(url); conhecidos.set(url, { t: n.t || a?.t || '', i: n.i || a?.i || '', q: n.q }); await guardar(); } catch { /* fica o endereço */ } finally { indo.delete(url); ouvintes.forEach((x) => x()); } });
    });
    return () => { ouvintes.delete(f); };
  }, [url]);
  return conhecidos.get(url);
}

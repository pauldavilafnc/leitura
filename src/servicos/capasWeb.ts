/**
 * Capas do catálogo guardadas no aparelho. A primeira vez vem da internet; depois aparecem na hora, até sem conexão.
 * O nome não começa com `app-leitura-` para o service worker não apagar o depósito ao trocar de versão.
 */
const DEPOSITO = 'capas-catalogo', LIMITE = 160, prontas = new Map<string, string>(), pedindo = new Set<string>();
/** Endereços que já apareceram nesta visita: o navegador tem a imagem, então ela não precisa esperar para ser mostrada. */
const vistas = new Set<string>();
const abrir = async () => (typeof caches === 'undefined' ? null : caches.open(DEPOSITO).catch(() => null));
export const daqui = (url: string) => prontas.get(url) ?? url;
export const jaVeio = (url: string) => prontas.has(url) || vistas.has(url);
let aquecido: Promise<void> | null = null;
/** Lê o depósito uma vez, antes de o Explorar aparecer. */
export const aquecerCapas = () => (aquecido ??= (async () => {
  try { const c = await abrir(); if (!c) return; const ks = await c.keys(); await Promise.all(ks.slice(0, Math.max(0, ks.length - LIMITE)).map((k) => c.delete(k))); await Promise.all(ks.slice(-LIMITE).map(async (k) => { const r = await c.match(k); if (r) prontas.set(k.url, URL.createObjectURL(await r.blob())); })); } catch { /* sem depósito, as capas vêm da internet */ }
})());
/** Guarda uma capa que acabou de aparecer. Só as pequenas: a grande vai para a biblioteca se o livro for adicionado. */
export async function guardarCapa(url: string) {
  vistas.add(url); if (!/-M\.jpg$/.test(url) || prontas.has(url) || pedindo.has(url)) return; pedindo.add(url);
  try { const c = await abrir(); if (!c || (await c.match(url))) return; const r = await fetch(url, { credentials: 'omit' }), b = r.ok ? await r.blob() : null; if (b && b.size > 900) await c.put(url, new Response(b, { headers: { 'Content-Type': b.type || 'image/jpeg' } })); } catch { /* sem espaço ou sem permissão da base: fica como antes */ } finally { pedindo.delete(url); }
}

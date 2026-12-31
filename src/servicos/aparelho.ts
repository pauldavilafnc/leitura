import { android, salvarNoAndroid } from './nativo';
/** Conversa com o navegador: salvar arquivo, instalar, armazenamento protegido, vibração. */
interface PedidoInstalar extends Event { prompt(): Promise<void>; userChoice: Promise<{ outcome: string }> }
interface PonteClaude { use(n: 'downloads'): Promise<{ save(a: { filename: string; data: Blob }): Promise<unknown> } | null> }
declare global { interface Window { claude?: PonteClaude } const __PREVIA__: boolean }

/** Na prévia em página única não há instalação nem service worker. */
export const PREVIA = __PREVIA__;

/** Devolve false se a pessoa desistiu de escolher a pasta. */
export async function salvarArquivo(nome: string, dados: Blob): Promise<boolean> {
  if (android) return salvarNoAndroid(android, nome, dados);
  if (window.claude?.use) {
    const d = await window.claude.use('downloads');
    if (!d) throw new Error('Esta prévia não consegue baixar arquivos.');
    await d.save({ filename: nome, data: dados }); return true;
  }
  const url = URL.createObjectURL(dados), a = document.createElement('a');
  a.href = url; a.download = nome; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return true;
}
let pedido: PedidoInstalar | null = null;
const ouvintes = new Set<() => void>();
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); pedido = e as PedidoInstalar; ouvintes.forEach((f) => f()); });
addEventListener('appinstalled', () => { pedido = null; ouvintes.forEach((f) => f()); });
export const assinarInstalacao = (f: () => void) => { ouvintes.add(f); return () => { ouvintes.delete(f); }; };
export const podeInstalar = () => !!pedido;
export const instalado = () => matchMedia('(display-mode: standalone)').matches;
export async function instalar() { const p = pedido; if (!p) return false; await p.prompt(); const r = await p.userChoice; pedido = null; ouvintes.forEach((f) => f()); return r.outcome === 'accepted'; }

/** Pede ao Chrome para não apagar os dados quando faltar espaço. */
export async function protegerDados() { try { return (await navigator.storage?.persisted?.()) || (await navigator.storage?.persist?.()) || false; } catch { return false; } }
export async function espacoUsado(): Promise<number | null> { try { return (await navigator.storage.estimate()).usage ?? null; } catch { return null; } }
export const vibrar = (ms = 12) => { try { if (android) { android.vibrar(ms); return; } navigator.vibrate?.(ms); } catch { /* sem suporte */ } };

export function registrarSW(aoAtualizar: (aplicar: () => void) => void) {
  if (PREVIA || android || !('serviceWorker' in navigator)) return;
  const tinha = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('./sw.js').then((r) => {
    const ver = (w: ServiceWorker | null) => w?.addEventListener('statechange', () => {
      if (w.state === 'installed' && navigator.serviceWorker.controller) aoAtualizar(() => w.postMessage('atualizar'));
    });
    if (r.waiting && navigator.serviceWorker.controller) aoAtualizar(() => r.waiting?.postMessage('atualizar'));
    r.addEventListener('updatefound', () => ver(r.installing));
  }).catch((e) => console.warn('Service worker indisponível', e));
  let recarregou = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (tinha && !recarregou) { recarregou = true; location.reload(); } });
}
/** Troca a cópia guardada do site pela publicada e recarrega. Os dados da pessoa não moram nessa cópia. */
export async function atualizarSite() {
  try {
    const r = await navigator.serviceWorker?.getRegistration(); if (!r) { location.reload(); return; } await r.update();
    const w = r.waiting ?? r.installing; if (!w) { location.reload(); return; }
    if (w.state === 'installing') await new Promise<void>((ok) => { const t = setTimeout(ok, 30_000); w.addEventListener('statechange', () => { clearTimeout(t); ok(); }); });
    w.postMessage('atualizar'); setTimeout(() => location.reload(), 2500);
  } catch { location.reload(); }
}

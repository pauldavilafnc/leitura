import type { Orientacao } from '../leitor/tipos';
import { android } from './nativo';
/** Tela cheia, trava de rotação e tela acesa. Tudo aqui depende do navegador e pode ser recusado. */
export const temTelaCheia = () => !!android || !!document.documentElement.requestFullscreen;
export const emTelaCheia = () => (android ? android.emTelaCheia() : !!document.fullscreenElement);
export async function alternarTelaCheia() { if (android) android.telaCheia(!android.emTelaCheia()); else if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); }
export function sairTelaCheia() { if (android) { if (android.emTelaCheia()) android.telaCheia(false); } else if (document.fullscreenElement) void document.exitFullscreen().catch(() => 0); }
type Trava = { lock?(o: string): Promise<void>; unlock?(): void };
export async function travarOrientacao(o: Orientacao): Promise<boolean> {
  if (android) { android.orientacao(o); return true; }
  const t = screen.orientation as unknown as Trava | undefined;
  try { if (o === 'auto') { t?.unlock?.(); return true; } if (!t?.lock) return false; await t.lock(o === 'vertical' ? 'portrait' : 'landscape'); return true; } catch { return false; }
}
/** Enquanto a pessoa lê, a tela fica acesa; dez minutos sem um toque e ela volta a obedecer ao celular. Quem dorme lendo não acorda com o aparelho a zero. */
export function acesaLendo(limite = 10 * 60_000): () => void {
  let soltar: (() => void) | null = null, t = 0; const mexeu = () => { soltar ??= manterAcesa(); clearTimeout(t); t = window.setTimeout(() => { soltar?.(); soltar = null; }, limite); };
  const quais = ['pointerdown', 'keydown', 'android-volume', 'visibilitychange'] as const; quais.forEach((n) => addEventListener(n, mexeu, { passive: true, capture: true })); mexeu();
  return () => { clearTimeout(t); quais.forEach((n) => removeEventListener(n, mexeu, { capture: true })); soltar?.(); };
}
/** Mantém a tela acesa e pede de novo quando a pessoa volta ao aplicativo. Devolve a função que solta. */
export function manterAcesa(): () => void {
  if (android) { const p = android; p.telaAcesa(true); return () => p.telaAcesa(false); }
  let trava: { release(): Promise<void> } | null = null, vivo = true;
  const pedir = async () => { try { if (!document.hidden && vivo) trava = await navigator.wakeLock.request('screen'); } catch { trava = null; } };
  void pedir(); document.addEventListener('visibilitychange', pedir);
  return () => { vivo = false; document.removeEventListener('visibilitychange', pedir); void trava?.release().catch(() => 0); };
}

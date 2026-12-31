import { android } from './nativo';
/** Meio minuto sem toque nem rolagem e os enfeites param: ondas, brilhos e o corvo só voltam quando a pessoa volta.
 * Uma tela que se mexe sozinha obriga o aparelho a redesenhar sem parar, e é aí que a bateria vai embora.
 * Com a economia de bateria do celular ligada, a espera cai para 10 segundos; nenhuma animação é desligada. */
const espera = () => (android?.economia?.() ? 10_000 : 30_000), raiz = document.documentElement; let t = 0, ultimo = 0;
export const descansando = () => 'descanso' in raiz.dataset;
export function vigiarDescanso() {
  const armar = () => { const e = espera(); t = window.setTimeout(() => { const falta = ultimo + e - Date.now(); if (falta > 50) armar(); else { t = 0; raiz.dataset.descanso = ''; } }, Math.max(50, ultimo + e - Date.now())); };
  const mexeu = () => { ultimo = Date.now(); if (descansando()) delete raiz.dataset.descanso; if (!t) armar(); };
  const quais = ['pointerdown', 'scroll', 'keydown', 'hashchange', 'visibilitychange'] as const; quais.forEach((n) => addEventListener(n, mexeu, { passive: true, capture: true })); mexeu();
  return () => { clearTimeout(t); t = 0; quais.forEach((n) => removeEventListener(n, mexeu, { capture: true })); delete raiz.dataset.descanso; };
}

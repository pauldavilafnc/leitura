/** Meio minuto sem toque nem rolagem e os enfeites param: ondas, brilhos e o corvo só voltam quando a pessoa volta.
 * Uma tela que se mexe sozinha obriga o aparelho a redesenhar sem parar, e é aí que a bateria vai embora. */
const ESPERA = 30_000, raiz = document.documentElement; let t = 0, ultimo = 0;
export const descansando = () => 'descanso' in raiz.dataset;
export function vigiarDescanso() {
  const armar = () => { t = window.setTimeout(() => { const falta = ultimo + ESPERA - Date.now(); if (falta > 50) armar(); else { t = 0; raiz.dataset.descanso = ''; } }, Math.max(50, ultimo + ESPERA - Date.now())); };
  const mexeu = () => { ultimo = Date.now(); if (descansando()) delete raiz.dataset.descanso; if (!t) armar(); };
  const quais = ['pointerdown', 'scroll', 'keydown', 'hashchange', 'visibilitychange'] as const; quais.forEach((n) => addEventListener(n, mexeu, { passive: true, capture: true })); mexeu();
  return () => { clearTimeout(t); t = 0; quais.forEach((n) => removeEventListener(n, mexeu, { capture: true })); delete raiz.dataset.descanso; };
}

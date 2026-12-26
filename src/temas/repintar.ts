/**
 * Só no aplicativo. O WebView redesenha apenas o pedaço da tela que mudou e, em algumas placas gráficas, perde ou suja o
 * resto do bloco (no Moto G06 aparecem quadrados coloridos). Quando a tela sossega depois de uma mudança, este arquivo pede
 * um desenho completo: troca a cor de fundo da página por outra igualmente invisível, e todos os blocos são refeitos inteiros.
 */
export function repintarDepoisDeMudar(raiz: HTMLElement) {
  let espera = 0, par = false, primeira = 0;
  const virando = () => { const a = document.querySelector<HTMLElement>('.aba'); return !!a && a.style.visibility === 'visible'; };
  const pintar = () => { espera = 0; primeira = 0; if (document.hidden) return; if (virando()) { espera = window.setTimeout(pintar, 300); return; } par = !par; raiz.style.backgroundColor = par ? 'rgb(0 0 0 / .004)' : 'rgb(40 0 40 / .004)'; };
  // animação contínua não pode adiar para sempre
  const pedir = () => { const agora = performance.now(); primeira ||= agora; clearTimeout(espera); espera = window.setTimeout(pintar, agora - primeira > 900 ? 0 : 160); };
  raiz.style.minHeight = '100vh';
  const o = new MutationObserver((l) => { if (l.some((m) => m.target !== raiz || m.type === 'childList')) pedir(); });
  o.observe(raiz, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class', 'hidden', 'open', 'aria-checked', 'aria-current', 'data-indo'] });
  new MutationObserver(pedir).observe(document.body, { childList: true });
  new MutationObserver(pedir).observe(document.documentElement, { attributes: true, attributeFilter: ['data-tema', 'data-vidro', 'data-fundo', 'style'] });
  document.addEventListener('visibilitychange', pedir); document.addEventListener('load', pedir, true); for (const n of ['transitionend', 'pointerup', 'pointercancel']) document.addEventListener(n, pedir); addEventListener('android-volta', pedir);
}

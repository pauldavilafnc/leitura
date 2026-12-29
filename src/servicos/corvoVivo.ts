/**
 * O que o corvo faz na tela inicial. Cada ato é uma sequência curta de posição, giro e opacidade sobre as camadas da arte;
 * entre um e outro nada roda.
 */
export interface Partes { todo: HTMLElement; cab: HTMLElement; asa: HTMLElement; solto: HTMLElement; palpebra: (q: number) => void }
export type Ato = 'asas' | 'pulo' | 'curioso' | 'bica' | 'passo' | 'cochilo' | 'susto' | 'zanga' | 'chegada';
const SUAVE = 'cubic-bezier(.45, 0, .2, 1)', anima = (e: Element, q: Keyframe[], duration: number, o: KeyframeAnimationOptions = {}) => { const a = e.animate(q, { duration, easing: 'ease-in-out', ...o }); a.id = 'ato'; return a; };
const asas = (p: Partes, vezes = 3, graus = 15, ms = 150) => anima(p.asa, Array.from({ length: vezes * 2 + 1 }, (_, i) => ({ rotate: `${i % 2 ? graus * (i > vezes ? .8 : 1) : i && i < vezes * 2 ? 2 : 0}deg` })), vezes * 2 * ms);
const salto = (p: Partes, alto = 13, ms = 560, x = 0) => anima(p.todo, [{ translate: '0 0', scale: '1 1' }, { translate: '0 0', scale: '1.05 .93', offset: .2 }, { translate: `${x * .6}% ${-alto}%`, scale: '.97 1.04', offset: .5 }, { translate: `${x}% 0`, scale: '1.05 .94', offset: .8 }, { translate: `${x}% 0`, scale: '1 1' }], ms);
/** Uma pena que desce balançando e some. */
export function pena(onde: HTMLElement, x = 30, y = 45) {
  const e = document.createElement('i'); e.className = 'pena-solta'; e.style.left = `${x}%`; e.style.top = `${y}%`; e.innerHTML = '<svg viewBox="0 0 12 30" width="9" height="23"><path d="M6 1c4 5 5 13 1.500 21L6.500 29h-1L5 22C.8 14 2 6 6 1z" fill="#2b2145"/><path d="M6 4v23" stroke="#8d79c9" stroke-width=".8"/></svg>'; onde.append(e);
  const l = Math.random() < .5 ? -1 : 1; anima(e, [{ opacity: 0, transform: 'translate(0, 0) rotate(20deg)' }, { opacity: 1, transform: `translate(${-9 * l}px, 9px) rotate(${-50 * l}deg)`, offset: .15 }, { transform: `translate(${10 * l}px, 26px) rotate(${35 * l}deg)`, offset: .4 }, { transform: `translate(${-9 * l}px, 44px) rotate(${-45 * l}deg)`, offset: .65 }, { opacity: 1, offset: .8 }, { opacity: 0, transform: `translate(${5 * l}px, 66px) rotate(${20 * l}deg)` }], 2600).onfinish = () => e.remove();
}
function sono(onde: HTMLElement) { [0, 1, 2].forEach((i) => { const e = document.createElement('i'); e.className = 'sono'; e.textContent = 'z'; e.style.fontSize = `${11 + i * 3}px`; onde.append(e); anima(e, [{ opacity: 0, transform: 'translate(0, 0)' }, { opacity: .9, offset: .25 }, { opacity: 0, transform: `translate(${-10 - i * 5}px, -26px)` }], 1900, { delay: 700 + i * 800, fill: 'backwards' }).onfinish = () => e.remove(); }); }
/** Faz o ato e devolve quanto ele dura, em milissegundos. */
export function agir(p: Partes, ato: Ato, espera: (ms: number, f: () => void) => void): number {
  switch (ato) {
    case 'asas': asas(p, 4); anima(p.todo, [0, -1, 1, -1, 1, 0].map((r) => ({ rotate: `${r * 1.2}deg` })), 1100); pena(p.solto); return 1300;
    case 'pulo': salto(p); asas(p, 2, 13, 120); return 700;
    case 'curioso': { const l = Math.random() < .5 ? -1 : 1; anima(p.cab, [{ rotate: '0deg' }, { rotate: `${7 * l}deg`, offset: .14 }, { rotate: `${7 * l}deg`, offset: .5 }, { rotate: `${-5 * l}deg`, offset: .62 }, { rotate: `${-5 * l}deg`, offset: .88 }, { rotate: '0deg' }], 2500, { easing: SUAVE }); return 2600; }
    case 'bica': anima(p.cab, [{ rotate: '0deg', translate: '0 0' }, { rotate: '-4deg', translate: '0 -1%', offset: .12 }, { rotate: '9deg', translate: '1% 2.500%', offset: .3 }, { rotate: '-2deg', translate: '0 0', offset: .48 }, { rotate: '9deg', translate: '1% 2.500%', offset: .66 }, { rotate: '0deg', translate: '0 0' }], 980); anima(p.todo, [0, 0, 2.5, 0, 2.5, 0].map((r) => ({ rotate: `${r}deg` })), 980); return 1100;
    case 'passo': { // um pulinho para o lado, olha em volta e volta para o lugar
      const a = salto(p, 6, 420, -12); a.onfinish = () => { anima(p.todo, [{ translate: '-12% 0' }, { translate: '-12% 0' }], 900).onfinish = () => { anima(p.todo, [{ translate: '-12% 0' }, { translate: '-6% -6%', offset: .5 }, { translate: '0 0' }], 420); }; }; espera(500, () => anima(p.cab, [{ rotate: '0deg' }, { rotate: '-6deg', offset: .3 }, { rotate: '-6deg', offset: .7 }, { rotate: '0deg' }], 800)); return 1900; }
    case 'cochilo': { p.palpebra(1); espera(260, () => p.palpebra(2)); espera(700, () => p.palpebra(3)); anima(p.cab, [{ rotate: '0deg', translate: '0 0' }, { rotate: '5deg', translate: '0 1.800%', offset: .2 }, { rotate: '3.500deg', translate: '0 1.200%', offset: .45 }, { rotate: '6deg', translate: '0 2.200%', offset: .7 }, { rotate: '5deg', translate: '0 1.800%', offset: .96 }, { rotate: '0deg', translate: '0 0' }], 4200); sono(p.solto); espera(4050, () => { p.palpebra(0); agir(p, 'susto', espera); }); return 5000; }
    case 'susto': salto(p, 7, 380); asas(p, 2, 17, 90); pena(p.solto, 24, 40); return 700;
    case 'zanga': p.palpebra(3); anima(p.cab, [0, -5, 4, -4, 3, 0].map((r) => ({ rotate: `${r}deg` })), 620); espera(1500, () => p.palpebra(0)); return 1900;
    case 'chegada': anima(p.todo, [{ opacity: 0, translate: '34% -52%', rotate: '-7deg' }, { opacity: 1, translate: '16% -26%', rotate: '-4deg', offset: .4 }, { translate: '0 0', rotate: '0deg', scale: '1 1', offset: .78 }, { translate: '0 0', scale: '1.05 .94', offset: .88 }, { translate: '0 0', scale: '1 1' }], 950, { easing: 'ease-out' }); asas(p, 4, 20, 100); espera(700, () => pena(p.solto, 60, 20)); return 1100;
  }
}
/** Sorteia o próximo ato sem repetir o último. De madrugada ele tem sono; com a meta cumprida, fica animado. */
export function sortear(ultimo: Ato | '', hora: number, feliz: boolean): Ato {
  const l: Ato[] = ['asas', 'curioso', 'bica', 'passo', 'pulo', 'curioso']; if (hora >= 21 || hora < 6) l.push('cochilo', 'cochilo', 'cochilo'); else l.push('cochilo'); if (feliz) l.push('pulo', 'pulo', 'asas');
  const x = l.filter((a) => a !== ultimo); return x[Math.floor(Math.random() * x.length)];
}
export const parar = (p: Partes) => { for (const e of [p.todo, p.cab, p.asa]) for (const a of e.getAnimations()) if (a.id === 'ato') a.cancel(); p.solto.replaceChildren(); };

import { movimentoLigado } from '../temas/aplicar';
/**
 * Um gesto curto por toque, com o jeito de cada ícone: a bússola gira, a pena escreve, as torres crescem.
 * Um único ouvinte cuida do aplicativo todo. Usa `translate`, `rotate` e `scale`, que somam com o que o estilo já faz,
 * e não roda com as animações desligadas nos Ajustes ou no aparelho.
 */
type Gesto = { q: Keyframe[]; ms: number; eixo?: string; curva?: string };
const MOLA = 'cubic-bezier(.3, 1.5, .5, 1)', SUAVE = 'cubic-bezier(.45, 0, .2, 1)';
const giro = (g: number, ms = 560): Gesto => ({ q: [{ rotate: '0deg' }, { rotate: `${g}deg` }], ms, curva: SUAVE }), empurra = (x: number, y = 0): Gesto => ({ q: [{ translate: '0 0' }, { translate: `${x}px ${y}px`, offset: .4 }, { translate: '0 0' }], ms: 320 });
const balanca = (g: number, eixo = '50% 50%', ms = 560): Gesto => ({ q: [0, g, -g * .8, g * .5, -g * .25, 0].map((x) => ({ rotate: `${x}deg` })), ms, eixo }), folheia: Gesto = { q: [{ scale: '1 1' }, { scale: '.12 1.06', offset: .45 }, { scale: '1 1' }], ms: 420, curva: SUAVE };
const pulo: Gesto = { q: [{ translate: '0 0', scale: '1 1' }, { translate: '0 1px', scale: '1.14 .8', offset: .2 }, { translate: '0 -7px', scale: '.92 1.1', offset: .52 }, { translate: '0 0', scale: '1.08 .92', offset: .82 }, { translate: '0 0', scale: '1 1' }], ms: 480, eixo: '50% 100%' };
const batida: Gesto = { q: [1, 1.28, .94, 1.14, 1].map((x) => ({ scale: String(x) })), ms: 520 }, estalo: Gesto = { q: [{ scale: '.72' }, { scale: '1.14', offset: .55 }, { scale: '1' }], ms: 300 };
const escreve: Gesto = { q: [{ translate: '0 0', rotate: '0deg' }, { translate: '-4px 1px', rotate: '-12deg' }, { translate: '0 2px', rotate: '6deg' }, { translate: '3px 1px', rotate: '-8deg' }, { translate: '5px 0', rotate: '4deg' }, { translate: '0 0', rotate: '0deg' }], ms: 620, eixo: '20% 90%' };
const pisca: Gesto = { q: [{ scale: '1', rotate: '0deg' }, { scale: '.5', rotate: '-36deg', offset: .3 }, { scale: '1.25', rotate: '14deg', offset: .68 }, { scale: '1', rotate: '0deg' }], ms: 480 };
const GESTOS: Record<string, Gesto> = {
  // navegação
  'n-inicio': pulo, 'n-livros': folheia, 'n-notas': escreve, 'n-lembretes': balanca(20, '50% 8%'), 'n-desafios': pulo, 'n-mais': giro(90, 380), 'n-ajustes': giro(90, 460),
  // botões
  coracao: batida, estrela: pisca, faisca: pisca, sino: balanca(18, '50% 15%'), lapis: escreve, livro: folheia, livros: folheia, relogio: giro(360, 620), mundo: giro(360, 700), desfazer: giro(-360, 520), sol: giro(90, 460), lua: balanca(22), lixo: balanca(10, '50% 100%', 420), caixa: empurra(0, 4), fixar: pulo, mais: giro(90, 340), ajustes: giro(90, 460), trofeu: pulo, coroa: pulo, chama: pulo,
  voltar: empurra(-5), seta: empurra(4), abaixo: empurra(0, 3), cima: empurra(0, -3), paraCima: empurra(0, -4), enviar: empurra(4, -3), baixar: empurra(0, 4), subir: empurra(0, -4), busca: balanca(14), cadeado: balanca(10, '50% 20%', 420), foto: estalo, gota: pulo, marcador: empurra(0, 3),
};
function tocar(e: Element, g: Gesto, espera = 0) {
  for (const a of e.getAnimations()) if (a.id === 'gesto') a.cancel(); // novo toque recomeça, nunca empilha
  const s = (e as HTMLElement).style, antes = s.transformOrigin; if (g.eixo) s.transformOrigin = g.eixo;
  const a = e.animate(g.q, { duration: g.ms, easing: 'linear', delay: espera, fill: 'backwards' }); a.id = 'gesto'; if (g.curva ?? (g.q.length < 4 && MOLA)) (a.effect as KeyframeEffect).updateTiming({ easing: g.curva ?? 'ease-in-out' }); a.onfinish = a.oncancel = () => { if (g.eixo) s.transformOrigin = antes; };
}
const cresce: Gesto = { q: [{ scale: '1 .25' }, { scale: '1 1.12', offset: .65 }, { scale: '1 1' }], ms: 420 };
/** Só a agulha gira: passa do ponto, volta e assenta, como numa bússola de verdade. O disco em volta é redondo e parece parado. */
const agulha: Gesto = { q: [{ rotate: '0deg' }, { rotate: '232deg', offset: .42 }, { rotate: '152deg', offset: .62 }, { rotate: '196deg', offset: .8 }, { rotate: '174deg', offset: .92 }, { rotate: '180deg' }], ms: 900 };
export function animarToque(alvo: Element) {
  const b = alvo.closest('button, a, [role=button]'); if (!b || (b as HTMLButtonElement).disabled || !movimentoLigado()) return;
  if (b.closest('.leitor-palco, .pin-teclas, .calendario')) return;
  // figuras que respondem inteiras
  const figura = b.querySelector('.tinteiro-vivo, .tinteiro, .trofeu, .medalha'); if (figura && !b.closest('.escolha')) { tocar(figura, figura.matches('.medalha') ? { ...folheia, ms: 520 } : figura.matches('.tinteiro, .tinteiro-vivo') ? balanca(9, '50% 95%', 700) : pulo); return; }
  // num botão com texto e seta no fim, quem se mexe é o primeiro ícone
  const i = b.querySelector<SVGElement>('svg[data-i]'); if (!i) return; const n = i.dataset.i!;
  if (n === 'n-estatisticas') { i.querySelectorAll('path').forEach((x, k) => tocar(x, cresce, k * 70)); return; }
  if (n === 'n-explorar') { const a = i.querySelector('.agulha'); if (a) tocar(a, agulha); return; }
  tocar(i, GESTOS[n] ?? estalo);
}
export const ligarGestos = () => document.addEventListener('click', (e) => { if (e.target instanceof Element) animarToque(e.target); }, { capture: true, passive: true });

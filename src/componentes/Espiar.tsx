import { useEffect, useRef, type ReactNode } from 'react';
/**
 * Segurar uma opção esconde o painel e deixa só ela sobre a página, para ver o efeito no texto.
 * Nos botões, segurar já aplica a opção; nos deslizantes, vale enquanto o dedo arrasta.
 */
export function Espiar({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const raiz = ref.current!, folha = raiz.closest('dialog')!, corpo = raiz.closest<HTMLElement>('.folha-corpo')!; let espera = 0, repete = 0, alvo: HTMLElement | null = null, x = 0, y = 0, engolir = false;
    const mostrar = () => { if (!alvo) return; alvo.dataset.naMao = ''; folha.dataset.espiando = ''; };
    const parar = () => { clearTimeout(espera); clearInterval(repete); espera = repete = 0; if (alvo) delete alvo.dataset.naMao; delete folha.dataset.espiando; alvo = null; };
    const descer = (e: PointerEvent) => {
      const el = e.target as HTMLElement, grupo = el.closest<HTMLElement>('[data-previa]'); parar(); engolir = false; if (!grupo) return; alvo = grupo; x = e.clientX; y = e.clientY;
      const b = el.closest('button'), faixa = el.closest('input[type=range]');
      espera = window.setTimeout(() => {
        mostrar(); if (faixa || !b) return; b.click(); engolir = true;
        if (grupo.classList.contains('tamanho')) repete = window.setInterval(() => { engolir = false; b.click(); engolir = true; }, 420);
      }, faixa ? 140 : 320);
    };
    // rolar o painel com o dedo não é segurar
    const mover = (e: PointerEvent) => { if (!alvo || 'espiando' in folha.dataset || (e.target as HTMLElement).closest('input[type=range]')) return; if (Math.hypot(e.clientX - x, e.clientY - y) > 9) parar(); };
    const clique = (e: MouseEvent) => { if (engolir && e.isTrusted) { engolir = false; e.preventDefault(); e.stopPropagation(); } };
    const menu = (e: Event) => { if ((e.target as HTMLElement).closest('[data-previa]')) e.preventDefault(); };
    raiz.addEventListener('pointerdown', descer); raiz.addEventListener('pointermove', mover); raiz.addEventListener('click', clique, true); raiz.addEventListener('contextmenu', menu); addEventListener('pointerup', parar); addEventListener('pointercancel', parar); corpo.addEventListener('scroll', () => { if (!('espiando' in folha.dataset)) parar(); }, { passive: true });
    return () => { parar(); removeEventListener('pointerup', parar); removeEventListener('pointercancel', parar); };
  }, []);
  return <div className="espiar" ref={ref}>{children}</div>;
}

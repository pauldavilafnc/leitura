import { useEffect, useRef } from 'react';
import { movimentoLigado } from '../temas/aplicar';
import { CORVO } from '../temas/sprites';
/**
 * O mascote, em camadas: corpo que respira, cabeça que inclina, pupilas que passeiam e pálpebras em quatro quadros.
 * Só transformações baratas; nada é redesenhado a cada quadro.
 */
export function Corvo({ tam = 160, busto = false, olhosFechados = false, reage = false, className = '' }: { tam?: number; busto?: boolean; olhosFechados?: boolean; reage?: boolean; className?: string }) {
  const cab = useRef<HTMLSpanElement>(null), pal = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    let t = 0; const lid = (q: number) => { pal.current!.style.backgroundPositionY = `${(q / 3) * 100}%`; }, c = cab.current!, espera = (ms: number, f: () => void) => { t = window.setTimeout(f, ms); };
    const seq = (l: [number, number][], fim?: () => void) => { const [q, ms] = l[0]; lid(q); espera(ms, () => (l.length > 1 ? seq(l.slice(1), fim) : fim?.())); };
    if (olhosFechados) { c.style.setProperty('--olhar', '0'); if (movimentoLigado()) seq([[1, 45], [2, 45], [3, 0]]); else lid(3); return () => clearTimeout(t); }
    lid(0); if (!movimentoLigado()) return;
    const piscar: [number, number][] = [[1, 40], [2, 35], [3, 85], [2, 40], [1, 40], [0, 0]];
    const olhar = (x: number, g: number) => { c.style.setProperty('--olhar', String(x)); c.style.setProperty('--gira', `${g}deg`); };
    let vez = 0; const ciclo = () => espera(1700 + Math.random() * 2400, () => {
      if (document.hidden) { ciclo(); return; } vez++;
      if (vez % 3 === 1) { const l = Math.random() < .6 ? -1 : 1; olhar(l, l * 1.6); espera(1500 + Math.random() * 900, () => { olhar(0, 0); ciclo(); }); } else seq(vez % 5 === 0 ? [...piscar.slice(0, 5), [0, 90], ...piscar] : piscar, ciclo);
    });
    if (reage) { olhar(.4, -2.4); espera(700, () => { olhar(0, 0); seq(piscar, ciclo); }); } else ciclo();
    return () => { clearTimeout(t); olhar(0, 0); };
  }, [olhosFechados, reage]);
  const cx = (p: { x: number; y: number; l: number; a: number }) => ({ left: `${p.x}%`, top: `${p.y}%`, width: `${p.l}%`, height: `${p.a}%` });
  return (
    <span className={`corvo${busto ? ' busto' : ''}${reage ? ' reage' : ''} ${className}`} role="img" aria-label="Corvo do Ravenhall" style={{ width: tam }}><span className="corvo-todo">
      <img className="corvo-corpo" src={CORVO.corpo} alt="" draggable={false} /><span className="corvo-cabeca" ref={cab}><img src={CORVO.cabeca} alt="" draggable={false} />{CORVO.pupilas.map((p) => <img key={p.url} className="corvo-pupila" src={p.url} alt="" style={{ ...cx(p), '--eixo': `${p.eixo}deg` } as never} />)}<span ref={pal} className="corvo-palpebras" style={{ ...cx(CORVO.palpebras), backgroundImage: `url("${CORVO.palpebras.url}")` }} /></span></span></span>);
}

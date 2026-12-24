import { useEffect, useRef } from 'react';
import { movimentoLigado } from '../temas/aplicar';
import { CONFIG } from '../config';
import { SPRITES } from '../temas/sprites';
export type Pose = 'ola' | 'busto' | 'lendo' | 'curioso' | 'feliz';
const N = 9; // quadros na tira: 0 neutro, 1 e 2 piscada, 3 a 8 movimento da cabeça

/**
 * O corvo é um modelo 3D renderizado em quadros. Aqui só trocamos o quadro visível de tempos em tempos,
 * o que gasta quase nada de processador em celulares simples.
 */
export function Corvo({ pose, tam = 160, olhosFechados = false, className = '', rotulo }: { pose: Pose; tam?: number; olhosFechados?: boolean; className?: string; rotulo?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current!; let t = 0;
    const por = (q: number) => { el.style.backgroundPositionX = `${(q / (N - 1)) * 100}%`; };
    if (olhosFechados) { por(1); t = window.setTimeout(() => por(2), 55); return () => clearTimeout(t); }
    por(0);
    if (!movimentoLigado()) return;
    const tocar = (lista: [number, number][], fim: () => void) => { const [q, ms] = lista[0]; por(q); t = window.setTimeout(() => (lista.length > 1 ? tocar(lista.slice(1), fim) : fim()), ms); };
    const piscar: [number, number][] = [[1, 45], [2, 90], [1, 50], [0, 0]];
    const mexer: [number, number][] = [3, 4, 5, 6, 7].map((q): [number, number] => [q, 60]).concat([[8, 1400 + Math.random() * 1200]], [7, 6, 5, 4, 3].map((q): [number, number] => [q, 60]), [[0, 0]]);
    const bater: [number, number][] = [3, 5, 7, 8, 7, 5, 3, 0, 3, 5, 7, 8, 7, 5, 3, 0].map((q): [number, number] => [q, 55]);
    let vez = 0;
    const ciclo = () => { t = window.setTimeout(() => {
      if (document.hidden) return ciclo();
      vez++; tocar(pose === 'feliz' ? (vez % 2 ? bater : piscar) : vez % 3 === 2 ? mexer : piscar, ciclo);
    }, pose === 'feliz' ? 500 + Math.random() * 1200 : 1800 + Math.random() * 2600); };
    ciclo();
    return () => clearTimeout(t);
  }, [pose, olhosFechados]);
  return <span ref={ref} className={`corvo pose-${pose} ${className}`} role="img" aria-label={rotulo ?? `${CONFIG.mascote}, o corvo`} style={{ width: tam, height: tam * 1.2, backgroundImage: `url("${SPRITES[pose]}")` }} />;
}

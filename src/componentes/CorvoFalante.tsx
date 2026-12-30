import { useEffect, useRef, useState } from 'react';
import { FRASES } from '../dados/frases';
import { Corvo } from './Corvo';
/** A ordem é embaralhada uma vez, para nenhuma frase voltar antes de todas passarem. */
let fila: number[] = [];
const proxima = (ultima: number) => { if (!fila.length) { fila = FRASES.map((_, i) => i).filter((i) => i !== ultima); for (let i = fila.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [fila[i], fila[j]] = [fila[j], fila[i]]; } } return fila.pop()!; };
/** O corvo do Início: um toque nele e vem uma frase; outro toque, nele ou em qualquer lugar, e ela some. */
export function CorvoFalante({ feliz }: { feliz: boolean }) {
  const [n, setN] = useState(-1), ultima = useRef(-1), f = FRASES[n];
  const tocar = () => setN(n >= 0 ? -1 : (ultima.current = proxima(ultima.current)));
  useEffect(() => {
    if (n < 0) return; const t = setTimeout(() => setN(-1), 6000 + FRASES[n].t.length * 75);
    const fora = (e: PointerEvent) => { if (!(e.target as Element).closest?.('.corvo-toque')) setN(-1); }; addEventListener('pointerdown', fora, { passive: true });
    return () => { clearTimeout(t); removeEventListener('pointerdown', fora); };
  }, [n]);
  return <><Corvo tam={86} vivo feliz={feliz} aoTocar={tocar} /><div className="corvo-voz" role="status">{f && <span key={n} className="balao"><q>{f.t}</q><small>{f.a}, <cite>{f.o}</cite></small></span>}</div></>;
}

import { useEffect, useRef, useState } from 'react';
import { FRASES } from '../dados/frases';
import { Corvo } from './Corvo';
/** A ordem é embaralhada uma vez, para nenhuma frase voltar antes de todas passarem. */
let fila: number[] = [];
const proxima = (ultima: number) => { if (!fila.length) { fila = FRASES.map((_, i) => i).filter((i) => i !== ultima); for (let i = fila.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [fila[i], fila[j]] = [fila[j], fila[i]]; } } return fila.pop()!; };
/** O corvo do Início: um toque e ele recita um clássico. O balão some sozinho ou com um toque. */
export function CorvoFalante({ feliz }: { feliz: boolean }) {
  const [n, setN] = useState(-1), [vez, setVez] = useState(0), t = useRef(0); useEffect(() => () => clearTimeout(t.current), []);
  const falar = () => { const k = proxima(n); setN(k); setVez((v) => v + 1); clearTimeout(t.current); t.current = window.setTimeout(() => setN(-1), 4200 + FRASES[k].t.length * 65); }, f = FRASES[n];
  return <><Corvo tam={86} vivo feliz={feliz} aoTocar={falar} /><div className="corvo-voz" role="status">{f && <button key={vez} type="button" className="balao" aria-label="Fechar frase" onClick={() => { clearTimeout(t.current); setN(-1); }}><q>{f.t}</q><small>{f.a}, <cite>{f.o}</cite></small></button>}</div></>;
}

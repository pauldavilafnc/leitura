import { useEffect, useId, useRef, useState } from 'react';
import { movimentoLigado } from '../temas/aplicar';
import { Faisca } from './Trofeu';
/** O tinteiro enche conforme as páginas lidas no dia. É o símbolo da meta diária. */
export function Tinteiro({ nivel, tam = 108 }: { nivel: number; tam?: number }) {
  const id = useId(), n = Math.min(1, Math.max(0, nivel)), y = 96 - n * 56;
  const vidro = 'M34 34h32v7c0 3 2 4.500 5 6 11 5 17 13 17 25v14c0 9-6 14-15 14H27c-9 0-15-5-15-14V72c0-12 6-20 17-25 3-1.500 5-3 5-6z';
  return (
    <svg className="tinteiro" width={tam} height={tam} viewBox="0 0 100 106" aria-hidden="true">
      <defs>
        <clipPath id={id + 'c'}><path d="M37 34h26v8c0 4 3 6 6 7.500 10 5 15 12 15 23v13c0 7-4.500 10.500-12 10.500H28c-7.500 0-12-3.500-12-10.500v-13c0-11 5-18 15-23 3-1.500 6-3.500 6-7.500z" /></clipPath>
        <linearGradient id={id + 't'} x1="0" y1="0" x2="1" y2="1"><stop stopColor="var(--cor)" /><stop offset="1" stopColor="var(--cor2)" /></linearGradient>
        <linearGradient id={id + 'v'} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff" stopOpacity=".75" /><stop offset=".45" stopColor="#fff" stopOpacity=".12" /><stop offset="1" stopColor="#fff" stopOpacity=".38" /></linearGradient>
      </defs>
      <ellipse cx="50" cy="101" rx="36" ry="4" fill="var(--tinta)" opacity=".16" />
      <path d={vidro} fill={`url(#${id}v)`} />
      <g clipPath={`url(#${id}c)`}>
        <g className="tinta" style={{ transform: `translateY(${n > 0 ? y : 104}px)` }}>
          <path className="onda onda2" d="M-100 3q12.500-6 25 0t25 0 25 0 25 0 25 0 25 0 25 0 25 0v90h-200z" fill={`url(#${id}t)`} opacity=".45" />
          <path className="onda" d="M-100 5q12.500 5 25 0t25 0 25 0 25 0 25 0 25 0 25 0 25 0v90h-200z" fill={`url(#${id}t)`} />
        </g>
      </g>
      <path d={vidro} fill="none" stroke="var(--tinta)" strokeOpacity=".28" strokeWidth="1.200" />
      <path d="M20 72c0-8 4-13 10-17" stroke="#fff" strokeWidth="3.500" strokeLinecap="round" fill="none" opacity=".85" /><path d="M19.500 81v4" stroke="#fff" strokeWidth="3.500" strokeLinecap="round" opacity=".7" />
      <rect x="30" y="25" width="40" height="10" rx="4" fill="var(--cor)" /><rect x="33" y="27" width="22" height="2.500" rx="1.200" fill="#fff" opacity=".5" />
      <path d="M36 25v-7c0-3 2-5 5-5h18c3 0 5 2 5 5v7z" fill="var(--cor2)" /><path d="M41 21v-3c0-1 .7-2 2-2h5" stroke="#fff" strokeWidth="2" strokeLinecap="round" fill="none" opacity=".55" />
    </svg>
  );
}
/** O tinteiro com vida: bolhas sobem pela tinta, um reflexo passa no vidro e faíscas saem dele. Só posição e opacidade. */
export function TinteiroVivo({ nivel, tam = 108 }: { nivel: number; tam?: number }) {
  const n = Math.min(1, Math.max(0, nivel)), sobe = n * 53 - 4; // até perto da superfície, em centésimos da figura
  return <span className="tinteiro-vivo" style={{ width: tam, height: tam }} aria-hidden="true"><Tinteiro nivel={nivel} tam={tam} />
    {sobe > 6 && [[36, 7.5, 0], [60, 5.5, 2.1], [48, 6.5, 4]].map(([x, t, d]) => <i key={d} className="bolha" style={{ left: `${x}%`, width: `${t}%`, height: `${t}%`, animationDelay: `${d}s`, '--sobe': `${-(sobe * tam) / 100}px` } as never} />)}
    <i className="reflexo" />{[[6, 28, 21, 1.2], [84, 18, 17, 4.6]].map(([x, y, t, d]) => <Faisca key={d} x={x} y={y} t={(t * tam) / 100} d={d} />)}</span>;
}
/** Mostrador com 60 marcas: cada marca vale 1/60 do livro. */
export function Mostrador({ valor, texto, sub }: { valor: number; texto: string; sub: string }) {
  const [k, setK] = useState(() => (movimentoLigado() ? 0 : 1)), [vez, setVez] = useState(0), caixa = useRef<HTMLButtonElement>(null);
  // conta de zero até o valor quando aparece na tela, e de novo a cada toque
  useEffect(() => {
    if (!movimentoLigado()) { setK(1); return; } let q = 0, ini = 0; setK(0); const f = (t: number) => { ini ||= t; const x = Math.min(1, (t - ini) / 1100); setK(1 - (1 - x) ** 3); if (x < 1) q = requestAnimationFrame(f); };
    const o = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { o.disconnect(); q = requestAnimationFrame(f); } }, { threshold: .4 }); o.observe(caixa.current!); return () => { o.disconnect(); cancelAnimationFrame(q); };
  }, [vez, valor]);
  const cheias = valor >= 100 ? 60 : Math.floor((valor / 100) * 60), acesas = Math.round(cheias * k), casas = /,\d/.test(texto) ? 1 : 0, mostra = k >= 1 || !/%$/.test(texto) ? texto : `${(valor * k).toFixed(casas).replace('.', ',')}%`;
  return (
    <button type="button" ref={caixa} className="mostrador" data-pronto={k >= 1} aria-label={`${texto}, ${sub}`} onClick={() => setVez((n) => n + 1)}><svg viewBox="0 0 160 160" aria-hidden="true">{Array.from({ length: 60 }, (_, i) => <line key={i} x1="80" x2="80" y1={i % 5 ? 11 : 7} y2="19" className={i < acesas ? `acesa${i === cheias - 1 && k >= 1 ? ' ponta' : ''}` : ''} transform={`rotate(${i * 6} 80 80)`} />)}<circle cx="80" cy="80" r="50" /></svg><span><b>{mostra}</b><small>{sub}</small></span></button>
  );
}

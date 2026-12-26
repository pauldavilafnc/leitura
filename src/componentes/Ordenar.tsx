import { useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { vibrar } from '../servicos/aparelho';
import { Icone } from './Icone';
/** Lista que se reorganiza arrastando pelas barrinhas. Com teclado, setas para cima e para baixo. */
export function Ordenar<T extends string>({ itens, nome, mudar, children }: { itens: T[]; nome: (t: T) => string; mudar: (o: T[]) => void; children: (t: T) => ReactNode }) {
  const lista = useRef<HTMLUListElement>(null), [m, setM] = useState<{ de: number; para: number; dy: number; h: number; y0: number; max: number } | null>(null), atual = useRef(m), por = (x: typeof m) => { atual.current = x; setM(x); };
  const trocar = (de: number, para: number) => { const o = [...itens], [x] = o.splice(de, 1); o.splice(para, 0, x); return o; };
  const pegar = (e: PointerEvent<HTMLButtonElement>, i: number) => { if (e.button) return; e.currentTarget.setPointerCapture(e.pointerId); const li = lista.current!.children; por({ de: i, para: i, dy: 0, y0: e.clientY, h: li[0].getBoundingClientRect().height, max: li.length - 1 }); vibrar(); };
  const mover = (e: PointerEvent) => { const a = atual.current; if (!a) return; const dy = Math.max(-a.de * a.h, Math.min((a.max - a.de) * a.h, e.clientY - a.y0)), para = a.de + Math.round(dy / a.h); if (para !== a.para) vibrar(6); por({ ...a, dy, para }); };
  const soltar = () => { const a = atual.current; if (!a) return; por(null); if (a.para !== a.de) mudar(trocar(a.de, a.para)); };
  const tecla = (e: KeyboardEvent, i: number) => { const d = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0; if (!d) return; e.preventDefault(); if (i + d >= 0 && i + d < itens.length) mudar(trocar(i, i + d)); };
  return <ul className="ordenar" ref={lista} data-movendo={m ? '' : undefined}>{itens.map((s, i) => { const y = !m ? 0 : i === m.de ? m.dy : m.de < i && i <= m.para ? -m.h : m.para <= i && i < m.de ? m.h : 0;
    return <li key={s} className={m?.de === i ? 'na-mao' : ''} style={y ? { transform: `translateY(${y}px)` } : undefined}>{children(s)}<button type="button" className="pega" aria-label={`Mover ${nome(s)}`} aria-roledescription="arrastável" onPointerDown={(e) => pegar(e, i)} onPointerMove={mover} onPointerUp={soltar} onPointerCancel={() => por(null)} onContextMenu={(e) => e.preventDefault()} onKeyDown={(e) => tecla(e, i)}><Icone n="pega" t={24} /></button></li>; })}</ul>;
}

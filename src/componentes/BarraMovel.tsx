import { useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
interface Lugar { /** Centro da barra, em fração da tela: continua valendo se o celular deitar. */ x: number; y: number }
const GUARDADO = 'barra-trecho', lerLugar = (): Lugar | null => { try { const l = JSON.parse(localStorage.getItem(GUARDADO) ?? '') as Lugar; return l.x >= 0 && l.x <= 1 && l.y >= 0 && l.y <= 1 ? l : null; } catch { return null; } };
/** A barra do trecho escolhido. Sozinha, ela foge do trecho; arrastada, fica onde a pessoa deixou e lembra o lugar. */
export function BarraMovel({ emCima, children }: { emCima: boolean; children: ReactNode }) {
  const el = useRef<HTMLDivElement>(null), [lugar, setLugar] = useState(lerLugar), mao = useRef<{ x: number; y: number; r: DOMRect; anda: boolean } | null>(null), engole = useRef(false);
  const por = (l: Lugar) => { const e = el.current!, m = 8; e.style.left = `${Math.max(m, Math.min(innerWidth - e.offsetWidth - m, l.x * innerWidth - e.offsetWidth / 2))}px`; e.style.top = `${Math.max(m, Math.min(innerHeight - e.offsetHeight - m, l.y * innerHeight - e.offsetHeight / 2))}px`; };
  // a barra muda de tamanho em "Mais": confere de novo se cabe
  useLayoutEffect(() => { if (!lugar) return; const f = () => por(lugar), o = new ResizeObserver(f); f(); o.observe(el.current!); addEventListener('resize', f); return () => { o.disconnect(); removeEventListener('resize', f); }; }, [lugar]);
  useLayoutEffect(() => { if (lugar && !mao.current?.anda) por(lugar); }); // no mesmo quadro em que o conteúdo muda
  const mover = (e: PointerEvent<HTMLDivElement>) => {
    const m = mao.current; if (!m) return; const dx = e.clientX - m.x, dy = e.clientY - m.y; if (!m.anda) { if (Math.hypot(dx, dy) < 8) return; m.anda = engole.current = true; e.currentTarget.setPointerCapture(e.pointerId); }
    e.currentTarget.style.translate = `${Math.max(4 - m.r.left, Math.min(innerWidth - 4 - m.r.right, dx))}px ${Math.max(4 - m.r.top, Math.min(innerHeight - 4 - m.r.bottom, dy))}px`;
  };
  const soltar = () => {
    const m = mao.current, e = el.current!; mao.current = null; if (!m?.anda) return; const r = e.getBoundingClientRect(), l = { x: (r.left + r.width / 2) / innerWidth, y: (r.top + r.height / 2) / innerHeight }; e.style.translate = ''; setLugar(l); if (lugar) por(l);
    try { localStorage.setItem(GUARDADO, JSON.stringify(l)); } catch { /* vale só agora */ } setTimeout(() => { engole.current = false; });
  };
  return <div ref={el} className={`leitor-selecao${lugar ? ' solta' : emCima ? ' em-cima' : ''}`} role="toolbar" aria-label="Trecho selecionado" onPointerDown={(e) => { e.preventDefault(); mao.current ??= { x: e.clientX, y: e.clientY, r: e.currentTarget.getBoundingClientRect(), anda: false }; }} onPointerMove={mover} onPointerUp={(e) => { mover(e); soltar(); }} onPointerCancel={soltar} onClickCapture={(e: { preventDefault(): void; stopPropagation(): void }) => { if (engole.current) { e.preventDefault(); e.stopPropagation(); } }}><i className="sel-alca" aria-hidden="true" />{children}</div>;
}

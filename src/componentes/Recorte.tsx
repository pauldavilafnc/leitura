import { useEffect, useRef, useState, type PointerEvent as PE } from 'react';
import { useUrl } from '../servicos/capas';
import type { Corte } from '../servicos/imagem';
/** Ajuste da imagem: arrastar com um dedo, ampliar com dois ou pelo controle. */
export function Recorte({ imagem, proporcao, redondo, usar }: { imagem: Blob; proporcao: number; redondo?: boolean; usar: (c: Corte) => Promise<void> }) {
  const url = useUrl(imagem), quadro = useRef<HTMLDivElement>(null), [dim, setDim] = useState<{ l: number; a: number } | null>(null);
  const [c, setC] = useState<Corte>({ zoom: 1, x: .5, y: .5 }), [indo, setIndo] = useState(false);
  const dedos = useRef(new Map<number, { x: number; y: number }>());
  const [L, setL] = useState(0);
  useEffect(() => { const o = new ResizeObserver(() => setL(quadro.current?.clientWidth ?? 0)); o.observe(quadro.current!); return () => o.disconnect(); }, []);
  const A = L / proporcao, esc = dim ? Math.max(L / dim.l, A / dim.a) * c.zoom : 0;
  const prender = (n: Corte): Corte => {
    if (!dim) return n;
    const zoom = Math.min(5, Math.max(1, n.zoom)), e = Math.max(L / dim.l, A / dim.a) * zoom, mx = L / 2 / (dim.l * e), my = A / 2 / (dim.a * e);
    return { zoom, x: Math.min(1 - mx, Math.max(mx, n.x)), y: Math.min(1 - my, Math.max(my, n.y)) };
  };
  const mover = (e: PE) => {
    const d = dedos.current, antes = d.get(e.pointerId); if (!antes || !dim) return;
    const agora = { x: e.clientX, y: e.clientY }, outro = [...d].find(([id]) => id !== e.pointerId)?.[1];
    d.set(e.pointerId, agora);
    if (outro) { const r = Math.hypot(agora.x - outro.x, agora.y - outro.y) / Math.max(1, Math.hypot(antes.x - outro.x, antes.y - outro.y)); setC((v) => prender({ ...v, zoom: v.zoom * r })); }
    else setC((v) => prender({ ...v, x: v.x - (agora.x - antes.x) / (dim.l * esc), y: v.y - (agora.y - antes.y) / (dim.a * esc) }));
  };
  const soltar = (e: PE) => dedos.current.delete(e.pointerId);
  return (
    <div className="recorte">
      <div ref={quadro} className={`recorte-quadro${redondo ? ' redonda' : ''}`} style={{ aspectRatio: String(proporcao) }} onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); dedos.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); }} onPointerMove={mover} onPointerUp={soltar} onPointerCancel={soltar}>
        {url && <img src={url} alt="Imagem em ajuste" draggable={false} onLoad={(e) => setDim({ l: e.currentTarget.naturalWidth, a: e.currentTarget.naturalHeight })} style={dim ? { width: dim.l * esc, height: dim.a * esc, transform: `translate(${L / 2 - c.x * dim.l * esc}px, ${A / 2 - c.y * dim.a * esc}px)` } : { opacity: 0 }} />}
      </div>
      <label className="deslizante">Ampliar<input type="range" min={1} max={5} step={.01} value={c.zoom} onChange={(e) => { const zoom = Number(e.currentTarget.value); setC((v) => prender({ ...v, zoom })); }} /></label>
      <button className="botao cor" disabled={!dim || indo} onClick={async () => { setIndo(true); try { await usar(c); } finally { setIndo(false); } }}>{indo ? 'Preparando…' : 'Usar imagem'}</button>
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import { useFoto } from '../servicos/fotos';
import type { FotoNota } from '../tipos/modelos';
import { Icone } from './Icone';
const Foto = ({ f, tam }: { f: FotoNota; tam: 'mini' | 'cheia' }) => { const u = useFoto(f.id, tam); return u ? <img src={u} alt="" draggable={false} decoding="async" /> : null; };
/** Fotos no alto da nota: uma ocupa a largura toda, duas dividem a linha e, daí em diante, três por linha. */
export function FotosNota({ fotos, abrir, mais = 0 }: { fotos: FotoNota[]; abrir?: (i: number) => void; mais?: number }) {
  return <span className="fotos-nota" data-n={Math.min(3, fotos.length)}>{fotos.map((f, i) => { const s = fotos.length === 1 ? { aspectRatio: String(Math.min(2.2, Math.max(.8, f.l / f.a))) } : undefined, tam = fotos.length === 1 && abrir ? 'cheia' : 'mini'; return abrir ? <button type="button" key={f.id} style={s} aria-label={`Foto ${i + 1}`} onClick={() => abrir(i)}><Foto f={f} tam={tam} /></button> : <span key={f.id} style={s}><Foto f={f} tam="mini" />{mais > 0 && i === fotos.length - 1 && <i>+{mais}</i>}</span>; })}</span>;
}
/** Foto em tela cheia. Arrastar para o lado passa para a outra. */
export function VerFotos({ fotos, i, fechar, tirar }: { fotos: FotoNota[]; i: number; fechar: () => void; tirar: (f: FotoNota) => void }) {
  const ref = useRef<HTMLDialogElement>(null), faixa = useRef<HTMLDivElement>(null), [n, setN] = useState(i), atual = Math.min(n, fotos.length - 1);
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); faixa.current!.scrollLeft = i * faixa.current!.clientWidth; document.documentElement.style.overflow = 'hidden'; return () => { d.close(); document.documentElement.style.overflow = ''; }; }, []);
  useEffect(() => { if (!fotos.length) fechar(); }, [fotos.length]);
  return <dialog ref={ref} className="ver-fotos" aria-label="Fotos da nota" onCancel={(e) => { e.preventDefault(); fechar(); }}>
    <div ref={faixa} className="ver-faixa" onScroll={(e) => setN(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>{fotos.map((f) => <span key={f.id}><Foto f={f} tam="cheia" /></span>)}</div>
    <div className="ver-topo"><button className="redondo" aria-label="Fechar" onClick={fechar}><Icone n="fechar" /></button>{fotos.length > 1 && <span>{atual + 1} de {fotos.length}</span>}<button className="redondo" aria-label="Tirar foto da nota" onClick={() => fotos[atual] && tirar(fotos[atual])}><Icone n="lixo" /></button></div></dialog>;
}

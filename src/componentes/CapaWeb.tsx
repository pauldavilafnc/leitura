import { useEffect, useRef, useState } from 'react';
import { descobrir, guardadoDe } from '../servicos/catalogo';
import type { Escolhido } from '../dados/selecao';
import { Capa } from './Capa';
/** Capa vinda da internet por cima da ilustrada: enquanto não chega, ou se não existir, a ilustrada fica. */
export function CapaWeb({ url, titulo, autor, tam }: { url: string; titulo: string; autor: string; tam?: 'cheia' }) {
  const [pronta, setPronta] = useState(''), src = tam === 'cheia' ? url.replace(/-M\.jpg$/, '-L.jpg') : url;
  return <span className="capa-web" aria-hidden="true"><Capa livro={{ id: '', capa: 0, titulo, autor }} tam={tam} />{src && <img src={src} alt="" loading={tam ? 'eager' : 'lazy'} decoding="async" referrerPolicy="no-referrer" draggable={false} data-indo={pronta !== src || undefined} onLoad={(e) => { if (e.currentTarget.naturalWidth > 20) setPronta(src); }} />}</span>;
}
/** Livro da seleção: só pergunta pela capa quando aparece na tela. */
export function CapaEscolhida({ livro }: { livro: Escolhido }) {
  const ref = useRef<HTMLSpanElement>(null), [url, setUrl] = useState(guardadoDe(livro.id)?.c ?? '');
  useEffect(() => {
    if (url) return; let visivel = false, vivo = true, pedindo = false;
    const o = new IntersectionObserver(([e]) => { visivel = e.isIntersecting; if (visivel && !pedindo) { pedindo = true; descobrir(livro, () => vivo && visivel).then((g) => vivo && setUrl(g.c), () => { /* fica a ilustrada */ }).finally(() => { pedindo = false; }); } });
    o.observe(ref.current!); return () => { vivo = false; o.disconnect(); };
  }, [livro.id]);
  return <span ref={ref} className="capa-ver"><CapaWeb url={url} titulo={livro.titulo} autor={livro.autor} /></span>;
}

import { useEffect, useRef, useState } from 'react';
import { descobrir, guardadoDe } from '../servicos/catalogo';
import { aquecerCapas, daqui, guardarCapa, jaVeio } from '../servicos/capasWeb';
import type { Escolhido } from '../dados/selecao';
import { Capa } from './Capa';
/** Capa vinda da internet por cima da ilustrada: enquanto não chega, ou se não existir, a ilustrada fica. A grande entra por cima da pequena. */
export function CapaWeb({ url, titulo, autor, tam }: { url: string; titulo: string; autor: string; tam?: 'cheia' }) {
  const grande = tam === 'cheia' ? url.replace(/-M\.jpg$/, '-L.jpg') : url, camadas = !url ? [] : grande !== url && jaVeio(url) ? [url, grande] : [grande];
  return <span className="capa-web" aria-hidden="true"><Capa livro={{ id: '', capa: 0, titulo, autor }} tam={tam} />{camadas.map((u) => <Imagem key={u} url={u} ja={!!tam} />)}</span>;
}
function Imagem({ url, ja }: { url: string; ja: boolean }) {
  const [pronta, setPronta] = useState(() => jaVeio(url)), [src, setSrc] = useState(() => daqui(url));
  // o app abriu direto no Explorar: a capa guardada entra assim que a leitura do aparelho termina
  useEffect(() => { let vivo = true; if (src === url && !pronta) void aquecerCapas().then(() => { const d = daqui(url); if (vivo && d !== url) setSrc(d); }); return () => { vivo = false; }; }, []);
  return <img src={src} alt="" loading={ja || src !== url ? 'eager' : 'lazy'} decoding={pronta ? 'sync' : 'async'} referrerPolicy="no-referrer" draggable={false} data-indo={!pronta || undefined} onError={() => { if (src !== url) { setPronta(false); setSrc(url); } }} onLoad={(e) => { if (e.currentTarget.naturalWidth > 20) { setPronta(true); void guardarCapa(url); } }} />;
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

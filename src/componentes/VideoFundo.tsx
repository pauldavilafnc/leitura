import { useEffect, useRef, useState } from 'react';
import { enderecoVideo, lerLink } from '../servicos/minhasMusicas';
import { Icone } from './Icone';
const DE_FORA = 'https://www.youtube-nocookie.com';
/** O tocador oficial do YouTube, sempre à vista, embaixo do texto. Só é baixado quando a pessoa escolhe um link. */
export function VideoFundo({ url, volume, fechar }: { url: string; volume: number; fechar: () => void }) {
  const l = lerLink(url), quadro = useRef<HTMLIFrameElement>(null), vol = useRef(volume), [erro, setErro] = useState(!navigator.onLine); vol.current = volume;
  const mandar = (func: string, args: unknown[] = []) => quadro.current?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args }), DE_FORA);
  useEffect(() => mandar('setVolume', [volume]), [volume]);
  useEffect(() => {
    const f = (e: MessageEvent) => { if (e.origin !== DE_FORA || e.source !== quadro.current?.contentWindow || typeof e.data !== 'string') return; try { const d = JSON.parse(e.data) as { event: string }; if (d.event === 'onError') setErro(true); else if (d.event === 'onReady') mandar('setVolume', [vol.current]); } catch { /* recado de outra coisa */ } };
    addEventListener('message', f); return () => removeEventListener('message', f);
  }, []);
  if (l?.de !== 'youtube') return null;
  const q = new URLSearchParams({ autoplay: '1', playsinline: '1', rel: '0', loop: '1', enablejsapi: '1', origin: location.origin, ...(l.lista ? { listType: 'playlist', list: l.lista } : { playlist: l.video }) });
  return <aside className="video-fundo" aria-label="Vídeo do YouTube">
    {erro ? <p role="status">{navigator.onLine ? 'Este vídeo não toca fora do YouTube.' : 'Sem internet para tocar o vídeo.'}</p> : <iframe ref={quadro} src={`${DE_FORA}/embed/${l.video || 'videoseries'}?${q}`} title="Tocador do YouTube" allow="autoplay; encrypted-media" referrerPolicy="strict-origin-when-cross-origin" onLoad={() => quadro.current?.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }), DE_FORA)} />}
    <div><button className="redondo" aria-label="Fechar o vídeo" onClick={fechar}><Icone n="fechar" t={20} /></button><button className="redondo" aria-label="Abrir no YouTube" onClick={() => window.open(enderecoVideo(l), '_blank', 'noopener,noreferrer')}><Icone n="enviar" t={20} /></button></div></aside>;
}

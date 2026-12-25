import { useEffect, useRef, useState } from 'react';
import { trocar } from '../nav/rota';
import { lerCodigo, lerIsbn } from '../servicos/isbn';
import { vibrar } from '../servicos/aparelho';
import { Topo } from '../componentes/Pecas';
import { Icone } from '../componentes/Icone';

interface Detector { detect(f: CanvasImageSource): Promise<{ rawValue: string }[]> }
type ComLuz = MediaTrackConstraintSet & { torch?: boolean; focusMode?: string };
/** Lê o código de barras do livro pela câmera. A imagem não sai do aparelho. */
export function Escanear() {
  const video = useRef<HTMLVideoElement>(null), trilha = useRef<MediaStreamTrack | null>(null);
  const [erro, setErro] = useState(''), [luz, setLuz] = useState<boolean | null>(null), [vez, setVez] = useState(0), [digitado, setDigitado] = useState(''), [ruim, setRuim] = useState(false);
  const achou = (i: string) => trocar(`/explorar/isbn-${i}`);
  useEffect(() => {
    let vivo = true, fluxo: MediaStream | null = null, espera = 0, antes = '', ligando = false, negado = false; setErro(''); setLuz(null);
    const parar = () => { clearTimeout(espera); fluxo?.getTracks().forEach((t) => t.stop()); fluxo = null; trilha.current = null; };
    const ligar = async () => {
      if (fluxo || ligando || negado || !vivo || document.hidden) return; ligando = true;
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new DOMException('', 'NotFoundError');
        const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } } });
        if (!vivo || document.hidden) { s.getTracks().forEach((t) => t.stop()); return; }
        fluxo = s; const t = trilha.current = s.getVideoTracks()[0], c = (t.getCapabilities?.() ?? {}) as { torch?: boolean; focusMode?: string[] };
        if (c.focusMode?.includes('continuous')) void t.applyConstraints({ advanced: [{ focusMode: 'continuous' } as ComLuz] }).catch(() => { /* foco padrão */ });
        if (c.torch) setLuz(false);
        const v = video.current!; v.srcObject = s; await v.play(); procurar();
      } catch (e) {
        if (!vivo) return; const n = (e as DOMException).name; negado = n !== 'AbortError';
        if (n !== 'AbortError') setErro(n === 'NotAllowedError' ? 'O Ravenhall está sem permissão para usar a câmera. Libere nas permissões do aplicativo ou digite o número.' : n === 'NotReadableError' ? 'A câmera está em uso por outro aplicativo.' : 'Não encontrei uma câmera neste aparelho. Digite o número que fica junto ao código de barras.');
      } finally { ligando = false; if (vivo && !fluxo && !negado && !document.hidden) espera = window.setTimeout(() => void ligar(), 300); }
    };
    const q = document.createElement('canvas'), g = q.getContext('2d', { willReadFrequently: true })!;
    const Nativo = (window as unknown as { BarcodeDetector?: { new (o: { formats: string[] }): Detector; getSupportedFormats(): Promise<string[]> } }).BarcodeDetector; let nativo: Detector | null = null;
    void Nativo?.getSupportedFormats().then((f) => { if (f.includes('ean_13')) nativo = new Nativo({ formats: ['ean_13'] }); }, () => { /* fica o leitor próprio */ });
    const procurar = async () => {
      const v = video.current; if (!vivo || !fluxo || !v) return;
      if (v.videoWidth) {
        // só a faixa do meio da imagem, onde está a mira
        const l = Math.min(1280, v.videoWidth), k = v.videoWidth / l, a = Math.round(Math.min(v.videoHeight, v.videoWidth * .7) / k);
        q.width = l; q.height = a; g.drawImage(v, 0, (v.videoHeight - a * k) / 2, v.videoWidth, a * k, 0, 0, l, a);
        let c = lerCodigo(g.getImageData(0, 0, l, a).data, l, a);
        if (!c && nativo) try { c = (await nativo.detect(q)).map((x) => lerIsbn(x.rawValue)).find(Boolean) ?? null; } catch { nativo = null; }
        if (!vivo) return;
        // duas leituras iguais, para nunca abrir o livro errado
        if (c && c === antes) { vibrar(); parar(); achou(c); return; }
        if (c) antes = c;
      }
      espera = window.setTimeout(() => void procurar(), 110);
    };
    const visivel = () => (document.hidden ? parar() : void ligar());
    void ligar(); document.addEventListener('visibilitychange', visivel);
    return () => { vivo = false; document.removeEventListener('visibilitychange', visivel); parar(); };
  }, [vez]);
  const acender = () => { const v = !luz; trilha.current?.applyConstraints({ advanced: [{ torch: v } as ComLuz] }).then(() => setLuz(v), () => setLuz(null)); };
  return (
    <main className="pagina escanear"><Topo titulo="Escanear" reserva="/explorar">{luz !== null && !erro && <button className={`redondo${luz ? ' aceso' : ''}`} aria-pressed={luz} aria-label="Lanterna" onClick={acender}><Icone n="sol" /></button>}</Topo>
      {erro ? <div className="nada" role="alert"><p>{erro}</p><button className="botao vidro" onClick={() => setVez(vez + 1)}>Tentar de novo</button></div>
        : <><div className="mira"><video ref={video} playsInline muted aria-label="Imagem da câmera" /><i aria-hidden="true" /></div><p className="folha-texto centro">Aponte para o código de barras do livro.</p></>}
      <form className="digitar" onSubmit={(e) => { e.preventDefault(); const i = lerIsbn(digitado); if (i) achou(i); else setRuim(true); }}>
        <label className="campo"><span>Ou digite o ISBN</span><input inputMode="text" autoComplete="off" maxLength={24} value={digitado} aria-invalid={ruim} onChange={(e) => { setDigitado(e.currentTarget.value); setRuim(false); }} />{ruim && <em className="erro-campo">Confira os números: são 10 ou 13.</em>}</label><button className="botao vidro" disabled={!digitado.trim()}>Buscar</button></form>
    </main>);
}

import { useEffect, useRef } from 'react';
import { movimentoLigado } from '../temas/aplicar';
import { ASA, CORVO, OLHOS } from '../temas/sprites';
import { agir, parar, sortear, type Ato, type Partes } from '../servicos/corvoVivo';
import { descansando } from '../servicos/descanso';
import { vibrar } from '../servicos/aparelho';
/**
 * O mascote, em camadas: corpo que respira, cabeça que inclina, pupilas que passeiam e pálpebras em quatro quadros.
 * Só transformações baratas; nada é redesenhado a cada quadro.
 * Com `vivo`, na tela inicial, ele também tem o que fazer: levanta as asas, dá pulinhos, cochila, olha para onde a pessoa toca.
 * Com `parado`, quem manda nele é a tela.
 */
let jaChegou = false;
export function Corvo({ tam = 160, busto = false, olhosFechados = false, reage = false, vivo = false, feliz = false, aoTocar, parado = false, className = '' }: { aoTocar?: () => void; vivo?: boolean; feliz?: boolean; parado?: boolean; tam?: number; busto?: boolean; olhosFechados?: boolean; reage?: boolean; className?: string }) {
  const cab = useRef<HTMLSpanElement>(null), pal = useRef<HTMLSpanElement>(null), todo = useRef<HTMLSpanElement>(null), asa = useRef<HTMLImageElement>(null), solto = useRef<HTMLSpanElement>(null), tocar = useRef<() => void>(() => undefined), alegre = useRef(feliz); alegre.current = feliz; const ouvinte = useRef(aoTocar); ouvinte.current = aoTocar;
  useEffect(() => {
    let t = 0; const pl = pal.current!, lid = (q: number) => { pl.style.backgroundPositionY = `${(q / 3) * 100}%`; }, c = cab.current!, espera = (ms: number, f: () => void) => { t = window.setTimeout(f, ms); };
    const seq = (l: [number, number][], fim?: () => void) => { const [q, ms] = l[0]; lid(q); espera(ms, () => (l.length > 1 ? seq(l.slice(1), fim) : fim?.())); };
    if (olhosFechados) { c.style.setProperty('--olhar', '0'); if (movimentoLigado()) seq([[1, 45], [2, 45], [3, 0]]); else lid(3); return () => clearTimeout(t); }
    lid(0); if (parado || !movimentoLigado()) return;
    const piscar: [number, number][] = [[1, 40], [2, 35], [3, 85], [2, 40], [1, 40], [0, 0]];
    const olhar = (x: number, g: number) => { c.style.setProperty('--olhar', String(x)); c.style.setProperty('--gira', `${g}deg`); };
    let vez = 0; const ciclo = () => espera(1700 + Math.random() * 2400, () => {
      if (document.hidden) { ciclo(); return; } vez++;
      if (vez % 3 === 1) { const l = Math.random() < .6 ? -1 : 1; olhar(l, l * 1.6); espera(1500 + Math.random() * 900, () => { olhar(0, 0); ciclo(); }); } else seq(vez % 5 === 0 ? [...piscar.slice(0, 5), [0, 90], ...piscar] : piscar, ciclo);
    });
    if (vivo) return viver({ todo: todo.current!, cab: c, asa: asa.current!, solto: solto.current!, palpebra: lid }, olhar, () => alegre.current, tocar);
    if (reage) { olhar(.4, -2.4); espera(700, () => { olhar(0, 0); seq(piscar, ciclo); }); } else ciclo();
    return () => { clearTimeout(t); olhar(0, 0); };
  }, [olhosFechados, reage, vivo, parado]);
  const cx = (p: { x: number; y: number; l: number; a: number }) => ({ left: `${p.x}%`, top: `${p.y}%`, width: `${p.l}%`, height: `${p.a}%` });
  return (
    <span className={`corvo${busto ? ' busto' : ''}${reage ? ' reage' : ''}${vivo ? ' vivo' : ''} ${className}`} role="img" aria-label="Corvo do Ravenhall" style={{ width: tam }}><span className="corvo-todo" ref={todo}>
      <img className="corvo-corpo" src={CORVO.corpo} alt="" draggable={false} /><img ref={asa} className="corvo-asa" src={ASA.url} alt="" draggable={false} style={cx(ASA)} /><span className="corvo-cabeca" ref={cab}><img src={CORVO.cabeca} alt="" draggable={false} />{CORVO.pupilas.map((p) => <img key={p.url} className="corvo-pupila" src={p.url} alt="" style={{ ...cx(p), '--eixo': `${p.eixo}deg` } as never} />)}<span ref={pal} className="corvo-palpebras" style={{ ...cx(CORVO.palpebras), backgroundImage: `url("${CORVO.palpebras.url}")` }} /></span></span>{vivo && <span className="corvo-toque" onClick={() => { tocar.current(); ouvinte.current?.(); }} />}{vivo && <span className="corvo-solto" ref={solto} aria-hidden="true" />}</span>);
}
const PISCAR: [number, number][] = [[1, 40], [2, 35], [3, 85], [2, 40], [1, 40], [0, 0]];
/** A rotina na tela inicial: piscadas e olhares curtos entre um ato e outro. Fora da vista ou com a tela apagada, ele espera. */
function viver(p: Partes, olhar: (x: number, g: number) => void, feliz: () => boolean, tocar: { current: () => void }) {
  const ts = new Set<number>(), espera = (ms: number, f: () => void) => { const t = window.setTimeout(() => { ts.delete(t); f(); }, ms); ts.add(t); }, calar = () => { ts.forEach(clearTimeout); ts.clear(); parar(p); p.palpebra(0); };
  const piscar = () => { let t = 0; for (const [q, ms] of PISCAR) { espera(t, () => p.palpebra(q)); t += ms; } return t + 40; };
  let ultimo: Ato | '' = '', vez = 0, toques: number[] = [], ocupado = false;
  const vejo = () => { if (document.hidden || descansando() || document.querySelector('dialog[open]')) return false; const r = p.todo.getBoundingClientRect(); return r.bottom > 40 && r.top < innerHeight; };
  const fazer = (a: Ato) => { ultimo = a; ocupado = true; espera(agir(p, a, espera), () => { ocupado = false; rotina(); }); };
  const rotina = () => espera(1500 + Math.random() * 1700, () => {
    if (!vejo()) { rotina(); return; } vez++;
    if (vez % 3 === 0) fazer(sortear(ultimo, new Date().getHours(), feliz()));
    else if (vez % 3 === 1) { const l = Math.random() < .6 ? -1 : 1; olhar(l, l * 2.2); espera(1300, () => { olhar(0, 0); rotina(); }); } else espera(piscar(), rotina);
  });
  tocar.current = () => { const n = Date.now(); toques = [...toques.filter((x) => n - x < 2200), n]; vibrar(10); calar(); olhar(0, 0); if (toques.length >= 7) { toques = []; fazer('zanga'); } else fazer(ultimo === 'bica' ? 'asas' : 'bica'); };
  // segue com os olhos o lugar do toque
  const mira = (e: globalThis.PointerEvent) => { if (ocupado || !vejo()) return; const r = p.todo.getBoundingClientRect(), x = Math.max(-1, Math.min(1, (e.clientX - r.left - r.width * .6) / 120)); olhar(x, x * 2.4); espera(1100, () => { if (!ocupado) olhar(0, 0); }); };
  addEventListener('pointerdown', mira, { passive: true }); if (jaChegou) rotina(); else { jaChegou = true; fazer('chegada'); }
  return () => { calar(); olhar(0, 0); removeEventListener('pointerdown', mira); tocar.current = () => undefined; };
}
/** Só os olhos, para o escuro. `--olhar` move as pupilas; `data-aberto` abre e fecha. */
export function Olhos({ tam, aberto = true, className = '' }: { tam: number; aberto?: boolean; className?: string }) {
  const o = OLHOS; return <span className={`olhos ${className}`} data-aberto={aberto} aria-hidden="true" style={{ width: tam }}><img src={o.url} alt="" draggable={false} />{CORVO.pupilas.map((q) => <img key={q.url} className="corvo-pupila" src={q.url} alt="" draggable={false} style={{ left: `${(q.x - o.x) / o.l * 100}%`, top: `${(q.y - o.y) / o.a * 100}%`, width: `${q.l / o.l * 100}%`, height: `${q.a / o.a * 100}%`, '--eixo': `${q.eixo}deg` } as never} />)}</span>;
}

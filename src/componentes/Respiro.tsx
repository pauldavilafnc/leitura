import { useId, type ReactNode } from 'react';
import { arEm } from '../tipos/foco';
/** Quem move as figuras. `por` recebe o ar (0 a 1) e os segundos desde a primeira inspiração. */
export interface Figura { por: (ar: number, t: number) => void }

/* ---------- a rosácea: abre ao inspirar, fecha ao expirar ---------- */
const PETALA = 'M0-44C19-62 27-92 0-132-27-92-19-62 0-44Z', FINA = 'M0-50C8-64 11-86 0-108-11-86-8-64 0-50Z', doze = Array.from({ length: 12 }, (_, i) => i * 30);
export function Rosacea({ ref, children, className = '' }: { ref?: { current: HTMLDivElement | null }; children?: ReactNode; className?: string }) {
  return <div ref={ref} className={`rosacea ${className}`}><i className="rosacea-halo" aria-hidden="true" /><svg className="rosacea-aro" viewBox="-150 -150 300 300" aria-hidden="true" fill="none"><circle r="146" /><circle r="139" />{doze.map((a) => <path key={a} d="M0-139V-146" transform={`rotate(${a + 15})`} />)}</svg>
    <svg className="rosacea-flor" viewBox="-150 -150 300 300" aria-hidden="true"><circle r="134" className="rf-fundo" />{doze.map((a) => <path key={a} d={FINA} className="rf-fina" transform={`rotate(${a + 15})`} />)}{doze.map((a, i) => <path key={a} d={PETALA} className={i % 2 ? 'rf-b' : 'rf-a'} transform={`rotate(${a})`} />)}<circle r="47" className="rf-miolo" /></svg>{children && <div className="rosacea-centro">{children}</div>}</div>;
}
export const moverRosacea = (e: HTMLElement): Figura['por'] => { const flor = e.querySelector<SVGElement>('.rosacea-flor')!, halo = e.querySelector<HTMLElement>('.rosacea-halo')!; return (ar) => { flor.style.transform = `scale(${(.56 + ar * .44).toFixed(4)}) rotate(${(ar * 15).toFixed(2)}deg)`; halo.style.opacity = (.22 + ar * .78).toFixed(3); halo.style.transform = `scale(${(.72 + ar * .28).toFixed(4)})`; }; };

/* ---------- a pena: escreve a linha da respiração ---------- */
const ALTO = 200, VEL = 34;
/** Uma linha comprida, com ciclos de sobra dos dois lados; ela só desliza, nunca é redesenhada. */
function linha(entra: number, sai: number, voltas: number) { const c = entra + sai, L = c * voltas * VEL, p: string[] = []; for (let x = 0; x <= L; x += 7) p.push(`${x} ${(ALTO - arEm((x / VEL) % c, entra, sai) * ALTO).toFixed(1)}`); return { d: `M${p.join('L')}`, L }; }
const voltasDe = (c: number, larg: number) => Math.ceil(larg / 2 / (c * VEL)) * 2 + 1;
export function Pena({ ref, entra, sai, larg = 560, className = '' }: { ref?: { current: HTMLDivElement | null }; entra: number; sai: number; larg?: number; className?: string }) {
  const id = useId(), v = voltasDe(entra + sai, larg), { d, L } = linha(entra, sai, v), caixa = `0 -10 ${L} ${ALTO + 70}`;
  return <div ref={ref} className={`pena ${className}`} data-entra={entra} data-sai={sai} data-voltas={v} aria-hidden="true">
    <div className="pena-lado antes"><svg width={L} height={ALTO + 70} viewBox={caixa}><defs><linearGradient id={id} x2="0" y2="1"><stop className="pf-alto" /><stop offset="1" className="pf-baixo" /></linearGradient></defs><path d={`${d}V${ALTO + 60}H0Z`} fill={`url(#${id})`} /><path d={d} className="pena-tinta" /></svg></div>
    <div className="pena-lado depois"><svg width={L} height={ALTO + 70} viewBox={caixa}><path d={d} className="pena-rascunho" /></svg></div>
    <div className="pena-ponta"><svg width="64" height="92" viewBox="0 0 64 92"><path d="M3 89C9 66 17 47 27 33 34 17 46 7 61 3c2 17-2 33-13 45-9 9-20 15-32 17L6 89.500z" className="pp-vela" /><path d="M6 86C17 58 33 30 58 7" className="pp-haste" /><path d="M20 62l15-5M27 48l17-5M35 35l16-6" className="pp-corte" /><circle cx="4.500" cy="88" r="3.600" className="pp-gota" /></svg></div></div>;
}
export const moverPena = (e: HTMLElement): Figura['por'] => {
  const [a, b] = e.querySelectorAll<SVGElement>('.pena-lado svg'), ponta = e.querySelector<HTMLElement>('.pena-ponta')!, c = Number(e.dataset.entra) + Number(e.dataset.sai), antes = (Number(e.dataset.voltas) - 1) / 2, entra = Number(e.dataset.entra), sai = Number(e.dataset.sai);
  return (ar, t) => { const d = ((t % c) + c) % c, x = -(antes * c + d) * VEL, f = ar - arEm((d + .35) % c, entra, sai); a.style.transform = b.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0)`; ponta.style.transform = `translate3d(0, ${(ALTO - ar * ALTO).toFixed(1)}px, 0) rotate(${(f * 90).toFixed(1)}deg)`; };
};

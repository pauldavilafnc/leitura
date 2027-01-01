import { useId, type ReactNode } from 'react';
import { arEm, voltaDe, type Ritmo } from '../tipos/foco';
/** Quem move as figuras. `por` recebe o ar (0 a 1) e os segundos desde a primeira inspiração; `virou` marca o topo e a dobra com uma onda de luz. */
export interface Figura { por: (ar: number, t: number) => void; virou: () => void }
const onda = (e: Element | null, de: number, ate: number) => () => { if (document.documentElement.dataset.movimento !== 'nao') e?.animate([{ opacity: .6, transform: `scale(${de})` }, { opacity: 0, transform: `scale(${ate})` }], { duration: 2200, easing: 'cubic-bezier(.15, .6, .3, 1)' }); };

/* ---------- a rosácea: três camadas de vidro que abrem ao inspirar e fecham ao expirar ---------- */
/** Uma pétala em ogiva: nasce a `r` do centro, com `a` de altura e `l` de meia largura. */
const petala = (r: number, a: number, l: number) => `M0 ${-r}C${l * .8} ${-(r + a * .2)} ${l * 1.25} ${-(r + a * .6)} 0 ${-(r + a)}C${-l * 1.25} ${-(r + a * .6)} ${-l * .8} ${-(r + a * .2)} 0 ${-r}Z`;
const FORA = petala(42, 106, 25), MEIO = petala(42, 74, 18), DENTRO = petala(43, 40, 8), doze = Array.from({ length: 12 }, (_, i) => i * 30), caixa = '-160 -160 320 320';
export function Rosacea({ ref, children, className = '' }: { ref?: { current: HTMLDivElement | null }; children?: ReactNode; className?: string }) {
  const id = useId(), cor = (n: string) => `url(#${id}${n})`, giro = (d: string, desvio: number, f: string, c: string) => doze.map((a) => <path key={a} d={d} className={c} fill={f} transform={`rotate(${a + desvio})`} />);
  return <div ref={ref} className={`rosacea ${className}`}><i className="rv-halo" aria-hidden="true" /><i className="rv-halo frio" aria-hidden="true" /><i className="rv-onda" aria-hidden="true" />
    <svg className="rv-raios" viewBox={caixa} aria-hidden="true"><defs><radialGradient id={`${id}r`} gradientUnits="userSpaceOnUse" cx="0" cy="0" r="158"><stop offset=".3" stopColor="var(--petala)" stopOpacity=".5" /><stop offset="1" stopColor="var(--petala)" stopOpacity="0" /></radialGradient></defs>{doze.map((a) => <path key={a} d="M-4-50 0-158 4-50Z" fill={cor('r')} transform={`rotate(${a + 15})`} />)}</svg>
    <svg className="rv-c" viewBox={caixa} aria-hidden="true"><defs><radialGradient id={`${id}c`} gradientUnits="userSpaceOnUse" cx="0" cy="0" r="150"><stop offset=".4" stopColor="var(--cor2)" stopOpacity=".7" /><stop offset=".78" stopColor="var(--cor)" stopOpacity=".8" /><stop offset="1" stopColor="var(--petala)" stopOpacity=".95" /></radialGradient></defs>{giro(FORA, 0, cor('c'), 'rv-vidro')}</svg>
    <svg className="rv-b" viewBox={caixa} aria-hidden="true"><defs><radialGradient id={`${id}b`} gradientUnits="userSpaceOnUse" cx="0" cy="0" r="118"><stop offset=".36" stopColor="var(--cor2)" /><stop offset=".66" stopColor="var(--cor)" /><stop offset=".92" stopColor="var(--petala)" /><stop offset="1" stopColor="#f3eaff" /></radialGradient></defs>{giro(MEIO, 15, cor('b'), 'rv-vidro')}</svg>
    <svg className="rv-a" viewBox={caixa} aria-hidden="true"><defs><radialGradient id={`${id}a`} gradientUnits="userSpaceOnUse" cx="0" cy="0" r="84"><stop offset=".48" stopColor="var(--petala2)" stopOpacity=".5" /><stop offset="1" stopColor="var(--petala2)" /></radialGradient></defs>{giro(DENTRO, 0, cor('a'), 'rv-ouro')}</svg>
    <svg className="rv-miolo" viewBox={caixa} aria-hidden="true"><circle r="45" /><circle r="40" className="rv-fio" />{doze.map((a) => <circle key={a} cy="-42.500" r="1.300" className="rv-conta" transform={`rotate(${a + 15})`} />)}</svg>{children && <div className="rosacea-centro">{children}</div>}</div>;
}
export const moverRosacea = (e: HTMLElement): Figura => {
  const q = (c: string) => e.querySelector<HTMLElement>(c)!, a = q('.rv-a'), b = q('.rv-b'), c = q('.rv-c'), raios = q('.rv-raios'), halo = q('.rv-halo'), g = (n: number) => n.toFixed(4);
  // as camadas de dentro abrem um pouco antes das de fora, como uma flor; paradas na pausa, ainda giram bem devagar
  return { virou: onda(q('.rv-onda'), .8, 1.22), por: (ar, t) => { const s = ar * ar * (3 - 2 * ar), cedo = Math.sin(ar * Math.PI / 2), g0 = t * .9; a.style.transform = `scale(${g(.7 + cedo * .3)}) rotate(${g(g0 + cedo * 12)}deg)`; b.style.transform = `scale(${g(.54 + (s * .6 + cedo * .4) * .46)}) rotate(${g(-g0 - s * 16)}deg)`; c.style.transform = `scale(${g(.42 + s * .58)}) rotate(${g(g0 + s * 24)}deg)`; c.style.opacity = g(.45 + s * .55); raios.style.opacity = g(s * .9); raios.style.transform = `scale(${g(.7 + s * .3)}) rotate(${g(t * 1.6)}deg)`; halo.style.opacity = g(.25 + s * .75); halo.style.transform = `scale(${g(.66 + s * .34)})`; } };
};

/* ---------- a linha: um ponto de luz percorre a respiração ---------- */
const ALTO = 230, VEL = 36, SOBRA = 20;
/** Uma linha comprida, com ciclos de sobra dos dois lados; ela só desliza, nunca é redesenhada. */
function linha(r: Ritmo, voltas: number) { const c = voltaDe(r), L = c * voltas * VEL, p: string[] = [], guias: number[] = []; for (let x = 0; x <= L; x += 4) p.push(`${x} ${(ALTO - arEm(x / VEL, r) * ALTO).toFixed(1)}`); for (let v = 0; v < voltas; v++) { let s = v * c; for (const f of ['entra', 'topo', 'sai', 'fundo'] as const) if (r[f]) { guias.push(s * VEL); s += r[f]; } } return { d: `M${p.join('L')}`, L, guias }; }
export function Linha({ ref, ritmo, larg = 560, className = '' }: { ref?: { current: HTMLDivElement | null }; ritmo: Ritmo; larg?: number; className?: string }) {
  const id = useId(), v = Math.ceil(larg / 2 / (voltaDe(ritmo) * VEL)) * 2 + 1, { d, L, guias } = linha(ritmo, v), A = ALTO + SOBRA + 60, caixa = `0 ${-SOBRA} ${L} ${A}`, pontos = guias.map((x) => <path key={x} d={`M${x}-6V${ALTO + 6}`} className="lr-guia" />);
  return <div ref={ref} className={`linha-respiro ${className}`} data-ritmo={ritmo.id} data-volta={voltaDe(ritmo)} data-voltas={v} aria-hidden="true">
    <div className="lr-lado antes"><svg width={L} height={A} viewBox={caixa}><defs><linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="0" y2={ALTO + 40}><stop className="lr-alto" /><stop offset="1" className="lr-baixo" /></linearGradient></defs>{pontos}<path d={`${d}V${ALTO + 40}H0Z`} fill={`url(#${id})`} /><path d={d} className="lr-tinta" /></svg><i className="lr-some" /></div>
    <div className="lr-lado depois"><svg width={L} height={A} viewBox={caixa}>{pontos}<path d={d} className="lr-rascunho" /></svg></div>
    <div className="lr-ponto"><i className="lr-onda" /><i className="lr-brilho" /><i className="lr-nucleo" /></div></div>;
}
export const moverLinha = (e: HTMLElement, r: Ritmo): Figura => {
  const [a, b] = e.querySelectorAll<SVGElement>('.lr-lado svg'), ponto = e.querySelector<HTMLElement>('.lr-ponto')!, brilho = e.querySelector<HTMLElement>('.lr-brilho')!, c = voltaDe(r), antes = (Number(e.dataset.voltas) - 1) / 2;
  return { virou: onda(e.querySelector('.lr-onda'), .3, 1), por: (ar, t) => { const d = ((t % c) + c) % c; a.style.transform = b.style.transform = `translate3d(${(-(antes * c + d) * VEL).toFixed(1)}px, 0, 0)`; ponto.style.transform = `translate3d(0, ${(ALTO - ar * ALTO).toFixed(1)}px, 0)`; brilho.style.transform = `scale(${(.72 + ar * .42).toFixed(3)})`; } };
};
/** Poeira de luz ao fundo: duas folhas de pontinhos que passam devagar. */
const PO = Array.from({ length: 34 }, (_, i) => [(i * 73 + 11) % 360, (i * 149 + 40) % 800, .5 + ((i * 7) % 10) / 9] as const);
export const Poeira = () => <div className="poeira" aria-hidden="true">{[0, 1].map((k) => <svg key={k} viewBox="0 0 360 800" preserveAspectRatio="xMidYMid slice">{PO.filter((_, i) => i % 2 === k).map(([x, y, r]) => <circle key={`${x}${y}`} cx={x} cy={y} r={r} />)}</svg>)}</div>;

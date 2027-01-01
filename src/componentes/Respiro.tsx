import { useId, type ReactNode } from 'react';
import { arEm, ORDEM, voltaDe, type Ritmo } from '../tipos/foco';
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

/* ---------- a linha: um ponto percorre a respiração ---------- */
/** O desenho de uma volta inteira, para os cartões. */
export function Traco({ ritmo }: { ritmo: Ritmo }) { const c = voltaDe(ritmo), L = 64, p = Array.from({ length: 65 }, (_, i) => `${i} ${(21 - arEm((i / L) * c, ritmo) * 18).toFixed(1)}`); return <svg className="traco" viewBox="-2 0 68 24" aria-hidden="true"><path d={`M${p.join('L')}`} /></svg>; }
export function Linha({ ref, className = '' }: { ref?: { current: HTMLDivElement | null }; className?: string }) { return <div ref={ref} className={`linha-respiro ${className}`} aria-hidden="true"><canvas /></div>; }
/** Traço chapado, sem sombra nem brilho: o que passou é cheio e se apaga para trás, o que vem é fino, e cada virada tem um pontinho. */
export const moverLinha = (e: HTMLElement, r: Ritmo): Figura => {
  const tela = e.querySelector('canvas')!, x = tela.getContext('2d')!, c = voltaDe(r), viradas: number[] = []; let soma = 0; for (const f of ORDEM) if (r[f]) { viradas.push(soma); soma += r[f]; }
  // a cor vem do tema; passa por um pixel para virar números, seja qual for o formato
  x.fillStyle = getComputedStyle(e).color; x.fillRect(0, 0, 1, 1); const [vr, vg, vb] = x.getImageData(0, 0, 1, 1).data, cor = (a: number) => `rgba(${vr},${vg},${vb},${a})`, branco = (a: number) => `rgba(255,255,255,${a})`;
  let L = 0, A = 0, k = 1, onda = -9;
  return { virou: () => { onda = performance.now(); }, por: (ar, t) => {
    const w = e.clientWidth, h = e.clientHeight; if (!w) return; if (w !== L || h !== A) { L = w; A = h; k = Math.min(2, devicePixelRatio || 1); tela.width = Math.round(w * k); tela.height = Math.round(h * k); } x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, L, A);
    const g = Math.min(1, h / 190), margem = 30 * g, alto = h - margem * 2, meio = L / 2, vel = Math.max(36 * g, L / 20), X = (q: number) => meio + (q - t) * vel, Y = (v: number) => margem + (1 - v) * alto, de = t - meio / vel - .2, ate = t + meio / vel + .2, y0 = Y(ar);
    const caminho = (a: number, b: number) => { x.beginPath(); for (let q = a; q < b; q += 4 / vel) x.lineTo(X(q), Y(arEm(q, r))); x.lineTo(X(b), Y(arEm(b, r))); };
    // luz rala embaixo da linha: nasce no ponto e some para todos os lados, sem borda
    caminho(de, ate); x.lineTo(L + 20, h); x.lineTo(-20, h); x.closePath(); const v = x.createLinearGradient(0, margem, 0, h); v.addColorStop(0, cor(.26)); v.addColorStop(.9, cor(0)); x.fillStyle = v; x.fill();
    x.globalCompositeOperation = 'destination-in'; const z = x.createLinearGradient(0, 0, L, 0); z.addColorStop(0, 'rgba(0,0,0,0)'); z.addColorStop(.5, 'rgba(0,0,0,1)'); z.addColorStop(.86, 'rgba(0,0,0,0)'); x.fillStyle = z; x.fillRect(0, 0, L, h); x.globalCompositeOperation = 'source-over';
    x.lineJoin = x.lineCap = 'round'; const fr = x.createLinearGradient(meio, 0, L, 0); fr.addColorStop(0, branco(.34)); fr.addColorStop(1, branco(.05)); caminho(t, ate); x.strokeStyle = fr; x.lineWidth = 2 * g; x.stroke();
    const at = x.createLinearGradient(0, 0, meio, 0); at.addColorStop(0, cor(0)); at.addColorStop(.55, cor(.6)); at.addColorStop(1, cor(1)); caminho(de, t); x.strokeStyle = at; x.lineWidth = 4 * g; x.stroke();
    for (let n = Math.floor(de / c); n <= ate / c; n++) for (const q of viradas) { const m = n * c + q, px = X(m), longe = Math.abs(px - meio) / meio; if (longe > 1 || Math.abs(px - meio) < 16 * g) continue; x.beginPath(); x.arc(px, Y(arEm(m, r)), 3.2 * g, 0, 7); x.fillStyle = m < t ? cor(1 - longe) : branco(.6 * (1 - longe)); x.fill(); }
    const pulso = (performance.now() - onda) / 1500; if (pulso < 1) { x.beginPath(); x.arc(meio, y0, (12 + 30 * (1 - (1 - pulso) ** 3)) * g, 0, 7); x.strokeStyle = cor(.55 * (1 - pulso)); x.lineWidth = 1.5; x.stroke(); }
    x.beginPath(); x.arc(meio, y0, (15 + ar * 8) * g, 0, 7); x.fillStyle = cor(.24); x.fill(); x.beginPath(); x.arc(meio, y0, 8 * g, 0, 7); x.fillStyle = '#fff'; x.fill();
  } };
};
/** Poeira ao fundo: poucos pontinhos que passam devagar, longe do meio, onde a pessoa olha. */
const PO = Array.from({ length: 30 }, (_, i) => [(i * 73 + 11) % 360, (i * 149 + 40) % 800, .5 + ((i * 7) % 10) / 12] as const).filter(([x, y]) => Math.abs(x - 180) > 105 || y < 90 || y > 690);
export const Poeira = () => <div className="poeira" aria-hidden="true">{[0, 1].map((k) => <svg key={k} viewBox="0 0 360 800" preserveAspectRatio="xMidYMid slice">{PO.filter((_, i) => i % 2 === k).map(([x, y, r]) => <circle key={`${x}${y}`} cx={x} cy={y} r={r} />)}</svg>)}</div>;

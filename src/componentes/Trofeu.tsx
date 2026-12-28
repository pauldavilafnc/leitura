import { TROFEUS } from '../temas/trofeus';
import type { TipoDesafio } from '../tipos/modelos';
const ESTRELA = 'M12 0c.9 7 4 10.600 12 12-8 1.400-11.100 5-12 12-.9-7-4-10.600-12-12C8 10.600 11.100 7 12 0z';
const BRILHOS = [[18, 20, 15, 0], [80, 14, 20, 1.3], [88, 52, 12, 2.4], [10, 58, 11, 3.2], [52, 4, 12, 4]];
/**
 * O troféu nasce em pedra e vira metal de baixo para cima conforme a leitura avança. `parte` vai de 0 a 1.
 * Com `brilho`, a luz corre pelo relevo e faíscas piscam em volta. Só mudam posição e opacidade: leve até em aparelho simples.
 */
export function Trofeu({ tipo, parte, tam = 120, brilho }: { tipo: TipoDesafio; parte: number; tam?: number; brilho?: boolean }) {
  const t = TROFEUS[tipo], p = Math.min(1, Math.max(0, parte)), alto = p >= 1 ? 100 : p > 0 ? 6 + p * 88 : 0;
  return <span className="trofeu" style={{ width: tam, height: tam * 1.25 }} aria-hidden="true">
    {p < 1 && <img src={t.pedra} alt="" draggable={false} decoding="async" />}
    {p > 0 && <span className="tf-metal" style={{ height: `${alto}%` }}><img src={t.metal} alt="" draggable={false} decoding="async" style={{ height: tam * 1.25 }} /></span>}
    {brilho && p >= 1 && <><span className="tf-luz"><img src={t.luz} alt="" draggable={false} decoding="async" /></span>{BRILHOS.map(([x, y, s, d]) => <svg key={d} className="tf-faisca" viewBox="0 0 24 24" width={(s * tam) / 120} height={(s * tam) / 120} style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${d}s` }}><path d={ESTRELA} fill="#fff6d8" /></svg>)}</>}
  </span>;
}

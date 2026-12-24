import { LETREIRO } from '../temas/letreiro';
import { CONFIG } from '../config';
import { ogiva } from '../temas/castelo';
export const Letreiro = ({ className = '' }: { className?: string }) => <svg className={`letreiro ${className}`} viewBox={`0 0 ${LETREIRO.largura} ${LETREIRO.altura}`} role="img" aria-label={CONFIG.nome} fill="currentColor" fillRule="evenodd">{LETREIRO.letras.map((d, i) => <path key={i} d={d} />)}</svg>;

/** Janela ogival com rendilhado: duas lancetas e uma rosácea, com vidros na cor do tema. */
export function Vitral({ className = '' }: { className?: string }) {
  const pet = [0, 60, 120, 180, 240, 300];
  return (
    <svg className={`vitral ${className}`} viewBox="0 0 200 270" aria-hidden="true" fill="none">
      <path className="vidro-a" d={ogiva(12, 10, 176, 256)} />
      <path className="vidro-b" d={ogiva(24, 116, 70, 146)} /><path className="vidro-c" d={ogiva(106, 116, 70, 146)} />
      {pet.map((a) => <ellipse key={a} className={a % 120 ? 'vidro-b' : 'vidro-c'} cx="100" cy="66" rx="9.500" ry="17" transform={`rotate(${a} 100 82)`} />)}<circle className="vidro-luz" cx="100" cy="82" r="6" />
      <g className="chumbo"><path strokeWidth="5" d={ogiva(6, 4, 188, 264)} /><path strokeWidth="1.200" d={ogiva(14, 13, 172, 253)} /><path strokeWidth="2.500" d={ogiva(24, 116, 70, 150)} /><path strokeWidth="2.500" d={ogiva(106, 116, 70, 150)} /><circle strokeWidth="2.500" cx="100" cy="82" r="36" /><path strokeWidth=".8" d="M59 178v88M141 178v88M24 206h70M24 236h70M106 206h70M106 236h70M59 178 24 206M59 178l35 28M141 178l-35 28M141 178l35 28" /></g>
    </svg>);
}
/** Fecho discreto para telas vazias que não pedem o mascote. */
export const Selo = () => <span className="selo-vazio"><Vitral /></span>;
export const Filete = () => <span className="filete" aria-hidden="true"><i /></span>;

import type { Livro } from '../tipos/modelos';
import { useCapa } from '../servicos/capas';
import { ogiva, VOO } from '../temas/castelo';
type Dados = Pick<Livro, 'id' | 'capa' | 'titulo' | 'autor'>;
const semente = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

export const sementeCapa = (l: Pick<Livro, 'titulo' | 'autor'>) => semente(l.titulo + l.autor);

/** Encadernação de couro usada quando o livro ainda não tem capa. O mesmo título gera sempre a mesma. */
function Desenho({ n, k }: { n: number; k: number }) {
  const v = 5 + (k & 3);
  return <><path className="cp-fio" d="M16 9h72v132H16zM19 12h66v126H19zM16 21q12 0 12-12M88 21q-12 0-12-12M16 129q12 0 12 12M88 129q-12 0-12 12" />
    <g className="cp-motivo" transform="translate(52 96)">
      {n === 0 && <><circle r="23" />{Array.from({ length: v + 3 }, (_, i) => <ellipse key={i} cy="-13" rx="4.200" ry="9" transform={`rotate(${(i * 360) / (v + 3)})`} />)}<circle r="3.500" className="cheio" /></>}
      {n === 1 && <><path d={ogiva(-18, -25, 36, 50)} /><path d={ogiva(-13, -4, 11.500, 29)} /><path d={ogiva(1.500, -4, 11.500, 29)} /><path className="cheio" d="M0-14l5 5-5 5-5-5z" /></>}
      {n === 2 && <><path d="M0-27 19 0 0 27-19 0zM0-19 13 0 0 19-13 0z" /><path className="cheio" d="M0-10 6 0 0 10-6 0z" /></>}
      {n === 3 && <><path className="cheio" d="M5-23A23 23 0 1 0 21 9 18 18 0 0 1 5-23z" /><path className="cheio" d="M12-12l1.500 4 4 1.500-4 1.500-1.500 4-1.500-4-4-1.500 4-1.500z" /></>}
      {n === 4 && <path className="cheio" transform="scale(1.350)" d={VOO} />}
      {n === 5 && <><path d="M0-26v52M-17-9H17" /><path className="cheio" d="M0-26l4 6-4 6-4-6zM0 14l4 6-4 6-4-6zM-17-13l5 4-5 4-3-4zM17-13l3 4-3 4-5-4z" /><circle cy="-9" r="7" /></>}
    </g></>;
}
/** Letra tão grande quanto a maior palavra permitir, para nunca quebrar uma palavra no meio. */
const tamanhoTitulo = (t: string) => Math.max(7, Math.min(t.length > 26 ? 11 : t.length > 18 ? 12.500 : 15.5, 112 / Math.max(1, ...t.split(/\s+/).map((p) => p.length))));
export function Capa({ livro, tam = 'mini', className = '' }: { livro: Dados; tam?: 'mini' | 'cheia'; className?: string }) {
  const url = useCapa(livro, tam);
  const k = sementeCapa(livro);
  return (
    <span className={`capa ${className}`} data-paleta={k % 6}>
      {livro.capa ? (url && <img src={url} alt={`Capa de ${livro.titulo}`} draggable={false} />) : (
        <span className="capa-gerada" role="img" aria-label={`Capa ilustrada: ${livro.titulo}`}>
          <svg viewBox="0 0 100 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><Desenho n={(k >>> 5) % 6} k={k >>> 9} /></svg>
          <b style={{ fontSize: `calc(${tamanhoTitulo(livro.titulo)}cqw / var(--escala, 1))` }}>{livro.titulo}</b><i>{livro.autor}</i>
        </span>
      )}
    </span>
  );
}

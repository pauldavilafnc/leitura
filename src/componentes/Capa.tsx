import type { Livro } from '../tipos/modelos';
import { useCapa } from '../servicos/capas';
type Dados = Pick<Livro, 'id' | 'capa' | 'titulo' | 'autor'>;
const semente = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

/** Desenhos usados quando o livro ainda não tem foto de capa. O mesmo título gera sempre a mesma capa. */
function Desenho({ n, k }: { n: number; k: number }) {
  const r = (i: number) => ((k >> (i * 3)) & 7) / 7;
  if (n === 0) return <><circle cx={26 + r(0) * 48} cy={56} r={24} fill="var(--c2)" /><path d={`M0 74 Q25 ${60 + r(1) * 12} 50 74 T100 74V150H0z`} fill="var(--c3)" /><path d={`M0 92 Q25 ${80 + r(2) * 10} 50 92 T100 92V150H0z`} fill="var(--c1)" opacity=".75" /></>;
  if (n === 1) return <>{[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M${-10 + i * 9} 150C${20 + i * 9} 100 ${-5 + i * 14} 80 ${40 + i * 12} 22`} stroke={i % 2 ? 'var(--c2)' : 'var(--c3)'} strokeWidth={5 - i * .5} fill="none" />)}</>;
  if (n === 2) return <><path d="M22 150V70a28 28 0 0 1 56 0v80z" fill="var(--c3)" /><path d="M33 150V74a17 17 0 0 1 34 0v76z" fill="var(--c2)" /><circle cx="50" cy="74" r={5 + r(1) * 4} fill="var(--c1)" /></>;
  if (n === 3) return <>{[0, 1, 2, 3].map((i) => <circle key={i} cx={78 - r(0) * 40} cy="62" r={40 - i * 10} fill={i % 2 ? 'var(--c2)' : 'var(--c3)'} />)}</>;
  return <><path d="M50 30c18 18 26 38 14 62-4 9-10 14-14 26-4-12-10-17-14-26-12-24-4-44 14-62z" fill="var(--c3)" /><path d="M50 36v84M50 58l11-9M50 58l-11-9M50 74l14-11M50 74 36 63M50 90l12-9M50 90l-12-9" stroke="var(--c2)" strokeWidth="1.6" fill="none" /></>;
}
/** Letra tão grande quanto a maior palavra permitir, para nunca quebrar uma palavra no meio. */
const tamanhoTitulo = (t: string) => Math.max(7, Math.min(t.length > 26 ? 12 : 15.5, 112 / Math.max(1, ...t.split(/\s+/).map((p) => p.length))));
export function Capa({ livro, tam = 'mini', className = '' }: { livro: Dados; tam?: 'mini' | 'cheia'; className?: string }) {
  const url = useCapa(livro, tam);
  const k = semente(livro.titulo + livro.autor);
  return (
    <span className={`capa ${className}`} data-paleta={k % 6}>
      {livro.capa ? (url && <img src={url} alt={`Capa de ${livro.titulo}`} draggable={false} />) : (
        <span className="capa-gerada" role="img" aria-label={`Capa ilustrada: ${livro.titulo}`}>
          <svg viewBox="0 0 100 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><Desenho n={(k >> 5) % 5} k={k >> 9} /></svg>
          <b style={{ fontSize: `${tamanhoTitulo(livro.titulo)}cqw` }}>{livro.titulo}</b><i>{livro.autor}</i>
        </span>
      )}
    </span>
  );
}

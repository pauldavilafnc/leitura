import { useEffect, useMemo, useRef, useState } from 'react';
import { num } from '../servicos/datas';
import type { ItemSumario } from '../leitor/tipos';
import { Icone } from './Icone';
interface Grupo { k: number; filhos: number[] }
/** Índice do livro: as partes agrupam seus capítulos, só a parte aberta mostra os dela, e dá para ver o que já passou. */
export function Sumario({ itens, atual, pagina, atualPagina, total, ir }: { itens: ItemSumario[]; /** Posição do capítulo na tela, -1 antes do primeiro. */ atual: number; pagina: (i: ItemSumario) => number; atualPagina: number; total: number; ir: (i: ItemSumario) => void }) {
  const grupos = useMemo(() => { const base = Math.min(...itens.map((i) => i.nivel)), g: Grupo[] = []; itens.forEach((x, k) => { if (x.nivel <= base || !g.length) g.push({ k, filhos: [] }); else g[g.length - 1].filhos.push(k); }); return g; }, [itens]);
  const meu = grupos.findIndex((g) => g.k === atual || g.filhos.includes(atual)), [abertos, setAbertos] = useState<number[]>(() => (itens.length <= 16 ? grupos.map((_, n) => n) : meu >= 0 ? [meu] : [])), lista = useRef<HTMLOListElement>(null);
  useEffect(() => { const t = setTimeout(() => lista.current?.querySelector('[aria-current]')?.scrollIntoView({ block: 'center' }), 60); return () => clearTimeout(t); }, []);
  const estado = (k: number) => (k === atual ? 'atual' : k < atual ? 'lido' : 'falta');
  const item = (k: number, extra = '') => <button className={`sm-item ${extra}`} aria-current={k === atual ? 'true' : undefined} onClick={() => ir(itens[k])}><i className="sm-ponto">{k < atual && <Icone n="ok" t={11} />}</i><span>{itens[k].t}</span><small>{num(pagina(itens[k]))}</small></button>;
  const agora = itens[atual];
  return <div className="pilha"><div className="sm-agora"><small>Você está em</small><b>{agora?.t ?? 'Começo do livro'}</b><i><em style={{ width: `${Math.min(100, (atualPagina / total) * 100)}%` }} /></i><small>Página {num(atualPagina)} de {num(total)}</small></div>
    <ol className="sm" ref={lista}>{grupos.map((g, n) => { const aberto = abertos.includes(n), dentro = g.filhos.includes(atual), lidos = g.filhos.filter((k) => k < atual).length;
      return <li key={g.k} data-estado={dentro ? 'dentro' : estado(g.k)}>{g.filhos.length ? <><div className="sm-parte">{item(g.k, 'forte')}<button className="sm-abre" aria-expanded={aberto} aria-label={`${aberto ? 'Recolher' : 'Mostrar'} capítulos de ${itens[g.k].t}`} onClick={() => setAbertos(aberto ? abertos.filter((x) => x !== n) : [...abertos, n])}><Icone n="abaixo" t={18} /></button></div>
        {!aberto && <p className="sm-conta">{lidos ? `${lidos} de ${g.filhos.length} capítulos` : `${g.filhos.length} ${g.filhos.length === 1 ? 'capítulo' : 'capítulos'}`}</p>}
        {aberto && <ol>{g.filhos.map((k) => <li key={k} data-estado={estado(k)} style={{ paddingLeft: Math.max(0, itens[k].nivel - itens[g.filhos[0]].nivel) * 14 }}>{item(k)}</li>)}</ol>}</> : item(g.k)}</li>; })}</ol></div>;
}

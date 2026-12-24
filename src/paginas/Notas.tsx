import { useDeferredValue, useMemo, useState } from 'react';
import { novoId, useEstado } from '../estado/loja';
import { abrirFolha, fecharFolha, ir, rotaAtual, trocar, useRota } from '../nav/rota';
import { TIPOS_NOTA, type Nota, type TipoNota } from '../tipos/modelos';
import { diaBonito, num } from '../servicos/datas';
import { Chave, Folha, Segmentos } from '../componentes/Pecas';
import { Capa } from '../componentes/Capa';
import { Corvo } from '../componentes/Corvo';
import { Icone } from '../componentes/Icone';
const plano = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const novaNota = (q = '') => ir(`/nota/${novoId()}${q}`);

export function Notas() {
  const { notas, marcas, livros, ajustes } = useEstado(), { consulta: c } = useRota(), aba = c.get('aba') === 'trechos' ? 'trechos' : 'notas';
  const tipo = (c.get('t') ?? '') as TipoNota | '', livro = c.get('l') ?? '', tag = c.get('tag') ?? '', fav = c.get('fav') === '1', [q, setQ] = useState(''), dq = useDeferredValue(q);
  const por = (p: Record<string, string>) => { const n = new URLSearchParams(rotaAtual().consulta); for (const [k, v] of Object.entries(p)) if (v) n.set(k, v); else n.delete(k); const s = n.toString(); trocar('/notas' + (s ? '?' + s : '')); };
  const nome = useMemo(() => new Map(livros.map((l) => [l.id, l])), [livros]), termos = plano(dq).split(/\s+/).filter(Boolean), bate = (s: string) => { const p = plano(s); return termos.every((t) => p.includes(t)); };
  const lista = useMemo(() => notas.filter((n) => (!tipo || n.tipo === tipo) && (!livro || (livro === 'sem' ? !n.livroId : n.livroId === livro)) && (!tag || n.tags.includes(tag)) && (!fav || n.favorito) && bate(`${n.titulo} ${n.texto} ${n.tags.join(' ')} ${nome.get(n.livroId ?? '')?.titulo ?? ''}`)).sort((a, b) => b.atualizadoEm - a.atualizadoEm), [notas, tipo, livro, tag, fav, dq, nome]);
  const trechos = useMemo(() => marcas.filter((m) => m.tipo === 'destaque' && (!livro || m.livroId === livro) && (!fav || m.favorito) && bate(`${m.texto} ${m.nota} ${nome.get(m.livroId)?.titulo ?? ''}`)).sort((a, b) => b.criadoEm - a.criadoEm), [marcas, livro, fav, dq, nome]);
  const tags = useMemo(() => [...new Set(notas.flatMap((n) => n.tags))].sort((a, b) => a.localeCompare(b, 'pt-BR')), [notas]), filtros = Number(!!livro) + Number(!!tag) + Number(fav), usados = livros.filter((l) => notas.some((n) => n.livroId === l.id) || marcas.some((m) => m.livroId === l.id && m.tipo === 'destaque'));
  const Item = ({ n }: { n: Nota }) => { const l = n.livroId ? nome.get(n.livroId) : undefined; return <button className="cartao nota" data-tipo={n.tipo} onClick={() => ir(`/nota/${n.id}`)}><span className="nota-topo"><small>{TIPOS_NOTA.find((t) => t.id === n.tipo)!.nome}</small>{n.favorito && <Icone n="coracao" t={16} cheio />}<time>{diaBonito(n.dia)}</time></span>{n.titulo && <b>{n.titulo}</b>}{n.texto && <span className="nota-texto">{n.texto.slice(0, 400)}</span>}{n.tags.length > 0 && <span className="nota-tags">{n.tags.map((t) => <i key={t}>{t}</i>)}</span>}{l && <span className="nota-livro"><Capa livro={l} /><small>{l.titulo}{n.pagina ? `, página ${num(n.pagina)}` : ''}</small></span>}</button>; };
  return (
    <main className="pagina notas"><header className="titulo-linha"><h1 className="titulo-pagina">Notas</h1><button className="botao cor" onClick={() => novaNota(livro && livro !== 'sem' ? `?livro=${livro}` : '')}><Icone n="mais" t={20} />Nova</button></header>
      {!notas.length && !trechos.length && !q && !filtros ? <div className="nada">{ajustes.mascote && <Corvo pose="curioso" tam={200} />}<h2>Nenhuma ideia guardada ainda</h2><p>Escreva um resumo, uma frase que marcou ou o que achou de um livro. Trechos destacados no leitor também aparecem aqui.</p><button className="botao cor" onClick={() => novaNota()}>Escrever nota</button></div> : <>
        <div className="busca-linha"><label className="busca"><Icone n="busca" t={20} /><input type="search" placeholder="Buscar nas notas" aria-label="Buscar nas notas" value={q} onChange={(e) => setQ(e.currentTarget.value)} /></label><button className="redondo" onClick={() => abrirFolha('filtros')} aria-label={filtros ? `Filtros, ${filtros} ativos` : 'Filtros'}><Icone n="filtro" />{filtros > 0 && <i className="bolinha">{filtros}</i>}</button></div>
        <Segmentos rotulo="Mostrar" valor={aba} mudar={(v) => por({ aba: v === 'trechos' ? v : '' })} opcoes={[{ id: 'notas', nome: `Notas (${notas.length})` }, { id: 'trechos', nome: `Trechos (${marcas.filter((m) => m.tipo === 'destaque').length})` }]} />
        {aba === 'notas' ? <><div className="trilho fichas" role="group" aria-label="Tipo de nota"><button aria-pressed={!tipo} onClick={() => por({ t: '' })}>Todas</button>{TIPOS_NOTA.map((t) => <button key={t.id} aria-pressed={tipo === t.id} onClick={() => por({ t: t.id })}>{t.plural}</button>)}</div>
          {lista.length ? <div className="notas-lista">{lista.map((n) => <Item key={n.id} n={n} />)}</div> : <div className="nada"><h2>Nada por aqui</h2><p>Nenhuma nota combina com essa busca e esses filtros.</p></div>}</>
          : trechos.length ? <div className="notas-lista">{trechos.map((m) => { const l = nome.get(m.livroId); return <button key={m.id} className="cartao nota" onClick={() => ir(`/ler/${m.livroId}?m=${m.id}`)}><span className={`trecho tinta-${m.cor}`}>{m.texto}</span>{m.nota && <span className="nota-texto">{m.nota}</span>}{l && <span className="nota-livro"><Capa livro={l} /><small>{l.titulo}, página {num(m.pagina)}</small></span>}</button>; })}</div> : <div className="nada"><h2>Nenhum trecho</h2><p>No leitor, segure o dedo sobre o texto e escolha uma cor.</p></div>}</>}
      <Folha nome="filtros" titulo="Filtros"><div className="pilha">
        <div className="campo"><span>Livro</span><div className="opcoes">{usados.map((l) => <button key={l.id} aria-pressed={livro === l.id} onClick={() => por({ l: livro === l.id ? '' : l.id })}>{l.titulo.slice(0, 32)}</button>)}<button aria-pressed={livro === 'sem'} onClick={() => por({ l: livro === 'sem' ? '' : 'sem' })}>Sem livro</button></div></div>
        {tags.length > 0 && <div className="campo"><span>Etiqueta</span><div className="opcoes">{tags.map((t) => <button key={t} aria-pressed={tag === t} onClick={() => por({ tag: tag === t ? '' : t })}>{t}</button>)}</div></div>}
        <Chave nome="Só favoritas" valor={fav} mudar={(v) => por({ fav: v ? '1' : '' })} /><button className="botao cor" onClick={fecharFolha}>Pronto</button></div></Folha>
    </main>);
}

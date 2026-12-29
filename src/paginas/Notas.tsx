import { useDeferredValue, useMemo, useState } from 'react';
import { novoId, useEstado } from '../estado/loja';
import { abrirFolha, fecharFolha, ir, rotaAtual, trocar, useRota } from '../nav/rota';
import { TIPOS_NOTA, type Nota, type TipoNota } from '../tipos/modelos';
import { diaBonito, num } from '../servicos/datas';
import { Abas, Cabeca, Chave, Folha } from '../componentes/Pecas';
import { Selo } from '../componentes/Ornamentos';
import { TextoNota } from '../componentes/TextoNota';
import { FotosNota } from '../componentes/FotosNota';
import { ListaNotas } from '../componentes/ListaNotas';
import { porLugar } from '../servicos/ordemNotas';
import { textoLimpo } from '../servicos/textoNota';
import { Icone } from '../componentes/Icone';
const plano = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const novaNota = (q = '') => ir(`/nota/${novoId()}${q}`);

export function Notas() {
  const { notas, marcas, livros } = useEstado(), { consulta: c } = useRota(), pedida = c.get('aba'), arquivo = pedida === 'arquivo', aba = pedida === 'trechos' ? 'trechos' : 'notas';
  const tipo = (c.get('t') ?? '') as TipoNota | '', livro = c.get('l') ?? '', tag = c.get('tag') ?? '', fav = c.get('fav') === '1', [q, setQ] = useState(''), dq = useDeferredValue(q);
  const por = (p: Record<string, string>) => { const n = new URLSearchParams(rotaAtual().consulta); for (const [k, v] of Object.entries(p)) if (v) n.set(k, v); else n.delete(k); const s = n.toString(); trocar('/notas' + (s ? '?' + s : '')); };
  const nome = useMemo(() => new Map(livros.map((l) => [l.id, l])), [livros]), termos = plano(dq).split(/\s+/).filter(Boolean), bate = (s: string) => { const p = plano(s); return termos.every((t) => p.includes(t)); };
  const lista = useMemo(() => notas.filter((n) => (arquivo ? !!n.arquivada : !n.arquivada || termos.length > 0) && (!tipo || n.tipo === tipo) && (!livro || (livro === 'sem' ? !n.livroId : n.livroId === livro)) && (!tag || n.tags.includes(tag)) && (!fav || n.favorito) && bate(`${n.titulo} ${textoLimpo(n.texto)} ${n.tags.join(' ')} ${nome.get(n.livroId ?? '')?.titulo ?? ''}`)).sort(porLugar), [notas, arquivo, tipo, livro, tag, fav, dq, nome]);
  const trechos = useMemo(() => marcas.filter((m) => m.tipo === 'destaque' && (!livro || m.livroId === livro) && (!fav || m.favorito) && bate(`${m.texto} ${m.nota} ${nome.get(m.livroId)?.titulo ?? ''}`)).sort((a, b) => b.criadoEm - a.criadoEm), [marcas, livro, fav, dq, nome]);
  const tags = useMemo(() => [...new Set(notas.flatMap((n) => n.tags))].sort((a, b) => a.localeCompare(b, 'pt-BR')), [notas]), filtros = Number(!!livro) + Number(!!tag) + Number(fav), usados = livros.filter((l) => notas.some((n) => n.livroId === l.id) || marcas.some((m) => m.livroId === l.id && m.tipo === 'destaque'));
  const item = (n: Nota) => { const l = n.livroId ? nome.get(n.livroId) : undefined; return <><span className="nota-topo"><small>{TIPOS_NOTA.find((t) => t.id === n.tipo)!.nome}</small>{n.arquivada && !arquivo && <Icone n="caixa" t={16} />}{n.fixada && <Icone n="fixar" t={16} cheio />}{n.favorito && <Icone n="coracao" t={16} cheio />}<time>{diaBonito(n.dia)}</time></span>{!!n.fotos?.length && <FotosNota fotos={n.fotos.slice(0, 3)} mais={n.fotos.length - 3} />}{n.titulo && <b>{n.titulo}</b>}{n.texto && <span className="nota-texto"><TextoNota texto={n.texto.split('\n').slice(0, 8).join('\n').slice(0, 1200)} /></span>}{l && <span className="nota-livro"><small>{l.titulo}{n.pagina ? `, página ${num(n.pagina)}` : ''}</small></span>}</>; };
  return (
    <main className="pagina notas"><Cabeca titulo="Notas" busca={notas.length || trechos.length || q ? { rotulo: 'Buscar nas notas', valor: q, mudar: setQ } : undefined}>{(notas.length > 0 || marcas.length > 0) && <button className={`solto${filtros ? ' aceso' : ''}`} onClick={() => abrirFolha('filtros')} aria-label={filtros ? `Filtros, ${filtros} ativos` : 'Filtros'}><Icone n="filtro" />{filtros > 0 && <i className="bolinha">{filtros}</i>}</button>}<button className="redondo cheio" aria-label="Nova" onClick={() => novaNota(livro && livro !== 'sem' ? `?livro=${livro}` : '')}><Icone n="mais" /></button></Cabeca>
      {!notas.length && !trechos.length && !q && !filtros ? <div className="nada"><Selo /><h2>Páginas em branco</h2><button className="botao cor" onClick={() => novaNota()}>Escrever nota</button></div> : <>
        <Abas rotulo="Tipo de nota" valor={arquivo ? 'arquivo' : aba === 'trechos' ? 'trechos' : tipo || 'todas'} mudar={(v) => por(v === 'trechos' || v === 'arquivo' ? { aba: v, t: '' } : { aba: '', t: v === 'todas' ? '' : v })} opcoes={[{ id: 'todas' as string, nome: 'Todas' }, ...TIPOS_NOTA.map((t) => ({ id: t.id as string, nome: t.plural })), { id: 'trechos', nome: 'Trechos' }, ...(arquivo || notas.some((n) => n.arquivada) ? [{ id: 'arquivo', nome: 'Arquivo' }] : [])]} />
        {aba === 'notas' ? <>
          {lista.length ? <ListaNotas key={arquivo ? 'arquivo' : 'lista'} notas={lista} mover={!arquivo && !termos.length}>{item}</ListaNotas> : <div className="nada"><h2>{arquivo && !termos.length && !filtros ? 'Nada arquivado' : 'Nada encontrado'}</h2></div>}</>
          : trechos.length ? <div className="notas-lista">{trechos.map((m) => { const l = nome.get(m.livroId); return <button key={m.id} className="cartao nota" onClick={() => ir(`/ler/${m.livroId}?m=${m.id}`)}><span className={`trecho tinta-${m.cor}`}>{m.texto}</span>{m.nota && <span className="nota-texto">{m.nota}</span>}{l && <span className="nota-livro"><small>{l.titulo}, página {num(m.pagina)}</small></span>}</button>; })}</div> : <div className="nada"><h2>Nenhum trecho</h2><p>No leitor, segure o dedo sobre o texto e escolha uma cor.</p></div>}</>}
      <Folha nome="filtros" titulo="Filtros"><div className="pilha">
        <div className="campo"><span>Livro</span><div className="opcoes">{usados.map((l) => <button key={l.id} aria-pressed={livro === l.id} onClick={() => por({ l: livro === l.id ? '' : l.id })}>{l.titulo.slice(0, 32)}</button>)}<button aria-pressed={livro === 'sem'} onClick={() => por({ l: livro === 'sem' ? '' : 'sem' })}>Sem livro</button></div></div>
        {tags.length > 0 && <div className="campo"><span>Etiqueta</span><div className="opcoes">{tags.map((t) => <button key={t} aria-pressed={tag === t} onClick={() => por({ tag: tag === t ? '' : t })}>{t}</button>)}</div></div>}
        <Chave nome="Só favoritas" valor={fav} mudar={(v) => por({ fav: v ? '1' : '' })} /><button className="botao cor" onClick={fecharFolha}>Pronto</button></div></Folha>
    </main>);
}

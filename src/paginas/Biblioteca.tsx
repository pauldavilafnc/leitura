import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { ajustar, useEstado } from '../estado/loja';
import { abrirFolha, fecharFolha, ir, rotaAtual, trocar, useRota } from '../nav/rota';
import { STATUS, nomeStatus, type Livro, type StatusLivro } from '../tipos/modelos';
import { porcentagem, textoPorcentagem } from '../servicos/calculos';
import { Barra, Chave, Estrelas, Folha, Segmentos } from '../componentes/Pecas';
import { Capa } from '../componentes/Capa';
import { Corvo } from '../componentes/Corvo';
import { Icone } from '../componentes/Icone';

const plano = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const alfa = new Intl.Collator('pt-BR', { sensitivity: 'base', numeric: true }).compare;
const posStatus = (s: StatusLivro) => STATUS.findIndex((x) => x.id === s);

export function Biblioteca() {
  const { livros, ajustes } = useEstado(), { consulta } = useRota();
  const st = (consulta.get('s') ?? '') as StatusLivro | '', fav = consulta.get('fav') === '1', gen = consulta.get('g') ?? '';
  const [q, setQ] = useState(consulta.get('q') ?? ''), dq = useDeferredValue(q), campo = useRef<HTMLInputElement>(null);
  const por = (p: Record<string, string>) => { const n = new URLSearchParams(rotaAtual().consulta); for (const [k, v] of Object.entries(p)) if (v) n.set(k, v); else n.delete(k); const s = n.toString(); trocar('/biblioteca' + (s ? '?' + s : '')); };
  useEffect(() => { if (consulta.get('busca')) { campo.current?.focus(); por({ busca: '' }); } }, []);
  useEffect(() => { const t = setTimeout(() => { const r = rotaAtual(); if (r.caminho === '/biblioteca' && (r.consulta.get('q') ?? '') !== q) por({ q }); }, 350); return () => clearTimeout(t); }, [q]);

  const lista = useMemo(() => {
    const termos = plano(dq).split(/\s+/).filter(Boolean);
    const f = livros.filter((l) => (!st || l.status === st) && (!fav || l.favorito) && (!gen || l.genero === gen) && termos.every((t) => plano(`${l.titulo} ${l.autor} ${l.genero} ${l.editora}`).includes(t)));
    const o = ajustes.ordem;
    return f.sort((a, b) => (o === 'titulo' ? 0 : o === 'autor' ? alfa(a.autor || '\uffff', b.autor || '\uffff') : o === 'genero' ? alfa(a.genero || '\uffff', b.genero || '\uffff') : o === 'progresso' ? (porcentagem(b) ?? -1) - (porcentagem(a) ?? -1) : o === 'status' ? posStatus(a.status) - posStatus(b.status) : b.criadoEm - a.criadoEm) || alfa(a.titulo, b.titulo));
  }, [livros, st, fav, gen, dq, ajustes.ordem]);
  const generos = useMemo(() => [...new Set(livros.map((l) => l.genero).filter(Boolean))].sort(alfa), [livros]);
  const filtros = Number(fav) + Number(!!gen);
  const abrir = (l: Livro) => ir(`/livro/${l.id}`);

  if (!livros.length) return <main className="pagina"><h1 className="titulo-pagina">Biblioteca</h1><div className="nada">{ajustes.mascote && <Corvo pose="curioso" tam={210} />}<h2>A estante ainda está vazia</h2><p>Cadastre um livro físico ou digital. Leva menos de um minuto.</p><button className="botao cor" onClick={() => ir('/adicionar')}>Adicionar livro</button></div></main>;
  return (
    <main className="pagina biblioteca"><header className="titulo-linha"><h1 className="titulo-pagina">Biblioteca</h1><span>{lista.length === livros.length ? `${livros.length} ${livros.length === 1 ? 'livro' : 'livros'}` : `${lista.length} de ${livros.length}`}</span></header>
      <div className="busca-linha"><label className="busca"><Icone n="busca" t={20} /><input ref={campo} type="search" placeholder="Título, autor ou gênero" aria-label="Buscar na biblioteca" value={q} onChange={(e) => setQ(e.currentTarget.value)} />{q && <button onClick={() => setQ('')} aria-label="Limpar busca"><Icone n="fechar" t={18} /></button>}</label>
        <button className="redondo" onClick={() => abrirFolha('filtros')} aria-label={filtros ? `Filtros, ${filtros} ativos` : 'Filtros e ordem'}><Icone n="filtro" />{filtros > 0 && <i className="bolinha">{filtros}</i>}</button></div>
      <div className="trilho fichas" role="group" aria-label="Status">{[{ id: '' as const, nome: 'Todos' }, ...STATUS].map((s) => <button key={s.id} aria-pressed={st === s.id} onClick={() => por({ s: s.id })}>{s.nome}</button>)}</div>
      <Segmentos rotulo="Exibição" valor={ajustes.visao} mudar={(visao) => ajustar({ visao })} opcoes={[{ id: 'grade', nome: 'Capas', icone: 'grade' }, { id: 'lista', nome: 'Lista', icone: 'lista' }, { id: 'prateleira', nome: 'Estante', icone: 'prateleira' }]} />
      {!lista.length ? <div className="nada">{ajustes.mascote && <Corvo pose="curioso" tam={150} />}<h2>Nada por aqui</h2><p>Nenhum livro combina com essa busca e esses filtros.</p><button className="botao vidro" onClick={() => { setQ(''); trocar('/biblioteca'); }}>Limpar filtros</button></div>
        : ajustes.visao === 'grade' ? <div className="grade">{lista.map((l) => <button key={l.id} className="item-capa" onClick={() => abrir(l)}><span className="com-selo"><Capa livro={l} />{l.favorito && <i className="selo"><Icone n="coracao" t={14} cheio /></i>}{l.status === 'lendo' && l.paginas && <Barra livro={l} />}</span><b>{l.titulo}</b><small>{l.autor || nomeStatus(l.status)}</small></button>)}</div>
        : ajustes.visao === 'lista' ? <ul className="cartao lista">{lista.map((l) => <li key={l.id}><button onClick={() => abrir(l)}><Capa livro={l} /><span className="lista-texto"><b>{l.titulo}</b><small>{l.autor}</small>{l.status === 'lendo' ? <Barra livro={l} /> : l.avaliacao > 0 && <Estrelas valor={l.avaliacao} />}</span><span className="lista-fim"><small>{nomeStatus(l.status)}</small>{l.status !== 'quero' && l.paginas && <b>{textoPorcentagem(l)}</b>}</span></button></li>)}</ul>
        : <Estante livros={lista} abrir={abrir} />}
      <Folha nome="filtros" titulo="Filtros e ordem"><div className="pilha">
        <div className="campo"><span>Ordenar por</span><div className="opcoes">{([['adicao', 'Data de adição'], ['titulo', 'Título'], ['autor', 'Autor'], ['genero', 'Gênero'], ['progresso', 'Progresso'], ['status', 'Status']] as const).map(([id, n]) => <button key={id} aria-pressed={ajustes.ordem === id} onClick={() => ajustar({ ordem: id })}>{n}</button>)}</div></div>
        {ajustes.visao === 'prateleira' && <div className="campo"><span>Separar a estante por</span><Segmentos rotulo="Separar por" valor={ajustes.agrupar} mudar={(agrupar) => ajustar({ agrupar })} opcoes={[{ id: 'status', nome: 'Status' }, { id: 'genero', nome: 'Gênero' }, { id: 'autor', nome: 'Autor' }]} /></div>}
        {generos.length > 0 && <div className="campo"><span>Gênero</span><div className="opcoes">{generos.map((g) => <button key={g} aria-pressed={gen === g} onClick={() => por({ g: gen === g ? '' : g })}>{g}</button>)}</div></div>}
        <Chave nome="Só favoritos" valor={fav} mudar={(v) => por({ fav: v ? '1' : '' })} /><button className="botao cor" onClick={fecharFolha}>Ver {lista.length} {lista.length === 1 ? 'livro' : 'livros'}</button></div></Folha>
    </main>);
}
function Estante({ livros, abrir }: { livros: Livro[]; abrir: (l: Livro) => void }) {
  const por = useEstado().ajustes.agrupar;
  const grupos = new Map<string, Livro[]>();
  for (const l of livros) { const k = por === 'status' ? STATUS.find((s) => s.id === l.status)!.plural : (por === 'genero' ? l.genero : l.autor) || (por === 'genero' ? 'Sem gênero' : 'Sem autor'); grupos.set(k, [...(grupos.get(k) ?? []), l]); }
  const chaves = [...grupos.keys()].sort(por === 'status' ? (a, b) => STATUS.findIndex((s) => s.plural === a) - STATUS.findIndex((s) => s.plural === b) : alfa);
  return <div className="estante">{chaves.map((k) => <section key={k}><h2>{k}<small>{grupos.get(k)!.length}</small></h2><div className="tabua"><div className="trilho">{grupos.get(k)!.map((l) => <button key={l.id} onClick={() => abrir(l)} aria-label={`${l.titulo}, ${l.autor}`}><Capa livro={l} /></button>)}</div></div></section>)}</div>;
}

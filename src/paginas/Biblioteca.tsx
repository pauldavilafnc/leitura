import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { ajustar, useEstado } from '../estado/loja';
import { abrirFolha, fecharFolha, ir, rotaAtual, trocar, useRota } from '../nav/rota';
import { STATUS, type Livro, type StatusLivro, type Visao } from '../tipos/modelos';
import { porcentagem, textoPorcentagem } from '../servicos/calculos';
import { Abas, Barra, Cabeca, Chave, Folha, Segmentos } from '../componentes/Pecas';
import { Capa } from '../componentes/Capa';
import { Selo } from '../componentes/Ornamentos';
import { Corvo } from '../componentes/Corvo';
import { Icone, type NomeIcone } from '../componentes/Icone';

const plano = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const alfa = new Intl.Collator('pt-BR', { sensitivity: 'base', numeric: true }).compare;
const posStatus = (s: StatusLivro) => STATUS.findIndex((x) => x.id === s);

const FILTROS: { id: StatusLivro | ''; nome: string; icone: NomeIcone }[] = [{ id: '', nome: 'Todos', icone: 'livro' }, { id: 'lendo', nome: 'Lendo', icone: 'marcador' }, { id: 'quero', nome: 'Quero ler', icone: 'relogio' }, { id: 'pausado', nome: 'Pausados', icone: 'pausa' }, { id: 'concluido', nome: 'Lidos', icone: 'ok' }, { id: 'abandonado', nome: 'Abandonados', icone: 'fechar' }];

const VISTAS: { id: Visao; nome: string; icone: NomeIcone }[] = [{ id: 'grade', nome: 'Capas', icone: 'grade' }, { id: 'lista', nome: 'Lista', icone: 'lista' }, { id: 'prateleira', nome: 'Estante', icone: 'livros' }];

export function Biblioteca() {
  const { livros, ajustes } = useEstado(), { consulta } = useRota();
  const st = (consulta.get('s') ?? '') as StatusLivro | '', fav = consulta.get('fav') === '1', gen = consulta.get('g') ?? '';
  const [q, setQ] = useState(consulta.get('q') ?? ''), dq = useDeferredValue(q), [busca] = useState(!!consulta.get('busca'));
  const por = (p: Record<string, string>) => { const n = new URLSearchParams(rotaAtual().consulta); for (const [k, v] of Object.entries(p)) if (v) n.set(k, v); else n.delete(k); const s = n.toString(); trocar('/biblioteca' + (s ? '?' + s : '')); };
  useEffect(() => { if (busca) por({ busca: '' }); }, []);
  useEffect(() => { const t = setTimeout(() => { const r = rotaAtual(); if (r.caminho === '/biblioteca' && (r.consulta.get('q') ?? '') !== q) por({ q }); }, 350); return () => clearTimeout(t); }, [q]);

  // os três modos tomam o lugar dos botões do topo; escolher ou tocar fora traz os botões de volta
  const [vendo, setVendo] = useState(false), vistas = useRef<HTMLDivElement>(null);
  useEffect(() => { if (!vendo) return; const f = (e: Event) => { if (e instanceof KeyboardEvent ? e.key === 'Escape' : !vistas.current?.contains(e.target as Node)) setVendo(false); }; document.addEventListener('pointerdown', f); document.addEventListener('keydown', f); return () => { document.removeEventListener('pointerdown', f); document.removeEventListener('keydown', f); }; }, [vendo]);

  const lista = useMemo(() => {
    const termos = plano(dq).split(/\s+/).filter(Boolean);
    const f = livros.filter((l) => (!st || l.status === st) && (!fav || l.favorito) && (!gen || l.genero === gen) && termos.every((t) => plano(`${l.titulo} ${l.autor} ${l.genero} ${l.editora}`).includes(t)));
    const o = ajustes.ordem;
    return f.sort((a, b) => (o === 'titulo' ? 0 : o === 'autor' ? alfa(a.autor || '\uffff', b.autor || '\uffff') : o === 'genero' ? alfa(a.genero || '\uffff', b.genero || '\uffff') : o === 'progresso' ? (porcentagem(b) ?? -1) - (porcentagem(a) ?? -1) : o === 'status' ? posStatus(a.status) - posStatus(b.status) : b.criadoEm - a.criadoEm) || alfa(a.titulo, b.titulo));
  }, [livros, st, fav, gen, dq, ajustes.ordem]);
  const generos = useMemo(() => [...new Set(livros.map((l) => l.genero).filter(Boolean))].sort(alfa), [livros]);
  const filtros = Number(fav) + Number(!!gen);
  const abrir = (l: Livro) => ir(`/livro/${l.id}`);

  if (!livros.length) return <main className="pagina"><h1 className="titulo-pagina">Biblioteca</h1><div className="nada">{ajustes.mascote ? <Corvo tam={180} /> : <Selo />}<h2>Estantes vazias</h2><button className="botao cor" onClick={() => ir('/explorar')}>Explorar livros</button><button className="botao texto" onClick={() => ir('/adicionar')}>Adicionar livro</button></div></main>;
  return (
    <main className="pagina biblioteca"><Cabeca titulo="Biblioteca" antes={<button className="solto" aria-label={`Exibição: ${VISTAS.find((v) => v.id === ajustes.visao)!.nome}`} onClick={() => setVendo(true)}><Icone n={VISTAS.find((v) => v.id === ajustes.visao)!.icone} /></button>}
      troca={vendo && <div className="vistas" ref={vistas} role="radiogroup" aria-label="Exibição">{VISTAS.map((v) => <button key={v.id} role="radio" aria-checked={ajustes.visao === v.id} aria-label={v.nome} onClick={() => { void ajustar({ visao: v.id }); setVendo(false); }}><Icone n={v.icone} t={21} /></button>)}</div>} busca={{ rotulo: 'Buscar na biblioteca', valor: q, mudar: setQ, aberta: busca }}><button className={`solto${filtros ? ' aceso' : ''}`} onClick={() => abrirFolha('filtros')} aria-label={filtros ? `Filtros, ${filtros} ativos` : 'Filtros e ordem'}><Icone n="filtro" />{filtros > 0 && <i className="bolinha">{filtros}</i>}</button><button className="solto" aria-label="Adicionar livro" onClick={() => ir('/adicionar')}><Icone n="mais" /></button></Cabeca>
      <div className="barra-lista"><Abas className="pilulas" rotulo="Status" valor={st} mudar={(s) => por({ s })} opcoes={FILTROS} /></div>
      {lista.length > 0 && lista.length < livros.length && <small className="contagem" role="status">{lista.length} de {livros.length}</small>}
      {!lista.length ? <div className="nada"><h2>Nada encontrado</h2><button className="botao vidro" onClick={() => { setQ(''); trocar('/biblioteca'); }}>Limpar filtros</button></div>
        : ajustes.visao === 'grade' ? <div className="grade">{lista.map((l) => <button key={l.id} className="item-capa" aria-label={`${l.titulo}${l.autor ? `, ${l.autor}` : ''}`} onClick={() => abrir(l)}><span className="com-selo"><Capa livro={l} />{l.favorito && <i className="selo"><Icone n="coracao" t={12} cheio /></i>}{l.status === 'lendo' && l.paginas && <Barra livro={l} />}</span><span className="placa"><b>{l.titulo}</b><Icone n="seta" t={14} /></span></button>)}</div>
        : ajustes.visao === 'lista' ? <ul className="cartao lista">{lista.map((l) => <li key={l.id}><button onClick={() => abrir(l)}><Capa livro={l} /><span className="lista-texto"><b>{l.titulo}</b><small>{l.autor}</small>{l.status === 'lendo' && l.paginas && <Barra livro={l} />}</span>{l.status === 'lendo' && l.paginas && <b className="lista-fim">{textoPorcentagem(l)}</b>}{l.status === 'concluido' && <Icone n="ok" t={20} />}</button></li>)}</ul>
        : <Estante livros={lista} abrir={abrir} />}
      <Folha nome="filtros" titulo="Organizar"><div className="pilha">
        <div className="campo"><span>Ordem</span><div className="opcoes">{([['adicao', 'Data de adição'], ['titulo', 'Título'], ['autor', 'Autor'], ['genero', 'Gênero'], ['progresso', 'Progresso'], ['status', 'Status']] as const).map(([id, n]) => <button key={id} aria-pressed={ajustes.ordem === id} onClick={() => ajustar({ ordem: id })}>{n}</button>)}</div></div>
        {ajustes.visao === 'prateleira' && <div className="campo"><span>Separar por</span><Segmentos rotulo="Separar por" valor={ajustes.agrupar} mudar={(agrupar) => ajustar({ agrupar })} opcoes={[{ id: 'status', nome: 'Status' }, { id: 'genero', nome: 'Gênero' }, { id: 'autor', nome: 'Autor' }]} /></div>}
        {generos.length > 0 && <div className="campo"><span>Gênero</span><div className="opcoes">{generos.map((g) => <button key={g} aria-pressed={gen === g} onClick={() => por({ g: gen === g ? '' : g })}>{g}</button>)}</div></div>}
        <Chave nome="Só favoritos" valor={fav} mudar={(v) => por({ fav: v ? '1' : '' })} /><button className="botao cor" onClick={fecharFolha}>Pronto</button></div></Folha>
    </main>);
}
function Estante({ livros, abrir }: { livros: Livro[]; abrir: (l: Livro) => void }) {
  const por = useEstado().ajustes.agrupar;
  const grupos = new Map<string, Livro[]>();
  for (const l of livros) { const k = por === 'status' ? STATUS.find((s) => s.id === l.status)!.plural : (por === 'genero' ? l.genero : l.autor) || (por === 'genero' ? 'Sem gênero' : 'Sem autor'); grupos.set(k, [...(grupos.get(k) ?? []), l]); }
  const chaves = [...grupos.keys()].sort(por === 'status' ? (a, b) => STATUS.findIndex((s) => s.plural === a) - STATUS.findIndex((s) => s.plural === b) : alfa);
  return <div className="estante">{chaves.map((k) => <section key={k}><h2>{k}</h2><div className="tabua"><div className="trilho">{grupos.get(k)!.map((l) => <button key={l.id} onClick={() => abrir(l)} aria-label={`${l.titulo}, ${l.autor}`}><Capa livro={l} /></button>)}</div></div></section>)}</div>;
}

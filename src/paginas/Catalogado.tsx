import { useEffect, useState } from 'react';
import { aoMudarStatus, avisar, novoId, salvarLivro, tentar, useEstado } from '../estado/loja';
import { abrirFolha, fecharFolha, ir } from '../nav/rota';
import { STATUS, nomeStatus, type Livro, type StatusLivro } from '../tipos/modelos';
import { baixarCapa, detalhar, edicoes, emPortugues, naBiblioteca, rapida, type Edicao, type Ficha } from '../servicos/catalogo';
import { nPaginas, num } from '../servicos/datas';
import { vibrar } from '../servicos/aparelho';
import { Folha, Topo } from '../componentes/Pecas';
import { CapaViva, Comecar } from '../componentes/LivroAberto';
import { CapaWeb } from '../componentes/CapaWeb';
import { Icone } from '../componentes/Icone';

/** Página de um livro do Explorar, antes de ele entrar na biblioteca. */
export function Catalogado({ id }: { id: string }) {
  const { livros } = useEstado();
  const [f, setF] = useState<Ficha | null>(() => rapida(id)), [fase, setFase] = useState<'indo' | 'pronto' | 'nada' | 'erro'>('indo'), [erro, setErro] = useState(''), [vez, setVez] = useState(0), [ed, setEd] = useState<Edicao | null>(null), [salvando, setSalvando] = useState(false);
  useEffect(() => { let vivo = true; setFase('indo'); detalhar(id, (x) => vivo && setF(x)).then((x) => vivo && setFase(x ? 'pronto' : 'nada'), (e: Error) => { if (vivo) { setErro(e.message); setFase('erro'); } }); return () => { vivo = false; }; }, [id, vez]);
  const isbn = id.startsWith('isbn-') ? id.slice(5) : '';
  if (!f) return <main className="pagina"><Topo titulo="" reserva="/explorar" />{fase === 'indo' ? <p className="procurando" role="status">Procurando o livro…</p>
    : <div className="nada" role="alert"><h2>{fase === 'erro' ? 'Não deu para abrir' : 'Livro não encontrado'}</h2><p>{fase === 'erro' ? erro : `A base ainda não tem ${isbn ? `o ISBN ${isbn}` : 'este livro'}.`}</p>{fase === 'erro' ? <button className="botao cor" onClick={() => setVez(vez + 1)}>Tentar de novo</button> : <button className="botao cor" onClick={() => ir('/adicionar')}>Cadastrar por conta própria</button>}</div>}</main>;
  const v: Ficha = ed ? { ...f, titulo: ed.titulo || f.titulo, capa: ed.capa || f.capa, editora: ed.editora, ano: ed.ano, paginas: ed.paginas, isbn: ed.isbn } : f;
  const meu = naBiblioteca(livros, f) ?? naBiblioteca(livros, v);
  const ficha = ([['Páginas', v.paginas ? num(v.paginas) : ''], ['Editora', v.editora], ['Ano', v.ano ? String(v.ano) : ''], ['ISBN', v.isbn]] as const).filter(([, x]) => x);
  const adicionar = async (status: StatusLivro) => {
    if (salvando) return; setSalvando(true);
    await tentar(async () => {
      const base: Livro = { id: novoId(), titulo: v.titulo.slice(0, 300), autor: v.autor.slice(0, 300), descricao: v.sinopse, genero: '', editora: v.editora.slice(0, 200), ano: v.ano, paginas: v.paginas, paginaAtual: 0, inicio: null, fim: null, status: 'quero', avaliacao: 0, favorito: false, observacoes: '', tipo: 'fisico', capa: 0, criadoEm: Date.now(), atualizadoEm: 0, ...(v.isbn && { isbn: v.isbn }), ...(v.obra && { obra: v.obra }) };
      const l = { ...base, ...aoMudarStatus(base, status) }; if (status === 'concluido' && l.paginas) l.paginaAtual = l.paginas;
      await salvarLivro(l, (await baixarCapa(v.capa)) ?? undefined); vibrar(); fecharFolha(); avisar(`“${l.titulo}” entrou na biblioteca`);
    });
    setSalvando(false);
  };
  return (
    <main className="pagina detalhe catalogado"><Topo titulo="" reserva="/explorar" />
      <section className="detalhe-topo"><CapaViva key={id} livro={{ id: '', capa: 0, titulo: v.titulo, autor: v.autor }} web={v.capa} pagina={v.sinopse ? { tipo: 'sinopse', texto: v.sinopse } : fase === 'indo' ? null : { tipo: 'nada', texto: '' }} ajuda={fase === 'erro' ? <small>Sem resposta da base. Confira a internet.</small> : null}
        fim={<>{v.sinopse && !emPortugues(v.sinopse) && <small>Sinopse disponível só em outro idioma.</small>}{meu ? <Comecar livro={meu} /> : <><button className="lv-comecar" data-pinta disabled={salvando} onClick={() => void adicionar('lendo')}>Começar a acompanhar</button><button className="lv-link" disabled={salvando} onClick={() => void adicionar('quero')}>Guardar para ler depois</button></>}</>} /><h1>{v.titulo}</h1>{v.autor && <p>{v.autor}</p>}
        <div className="botoes-ler">{meu ? <button className="botao vidro" onClick={() => ir(`/livro/${meu.id}`)}><Icone n="ok" t={20} />{nomeStatus(meu.status)}, abrir na biblioteca</button> : <button className="botao cor" onClick={() => abrirFolha('estante')}><Icone n="mais" t={20} />Adicionar à biblioteca</button>}</div></section>
      {fase === 'indo' && !v.sinopse && <p className="procurando" role="status">Buscando detalhes…</p>}
      {fase === 'erro' && <div className="nada" role="alert"><p>{erro}</p><button className="botao vidro" onClick={() => setVez(vez + 1)}>Tentar de novo</button></div>}
      {(v.sinopse || ficha.length > 0) && <section className="cartao ficha-web">{v.sinopse && <Sinopse key={v.sinopse} texto={v.sinopse} />}{ficha.length > 0 && <dl>{ficha.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>}</section>}
      {f.obra && !meu && <button className="botao texto" onClick={() => abrirFolha('edicoes')}>Escolher outra edição</button>}
      <Folha nome="estante" titulo="Adicionar à biblioteca"><div className="pilha escolha" aria-busy={salvando}>{STATUS.map((s) => <button key={s.id} className="linha" disabled={salvando} onClick={() => void adicionar(s.id)}><span className="linha-texto"><b>{s.nome}</b></span><Icone n="seta" t={18} /></button>)}</div></Folha>
      <Folha nome="edicoes" titulo="Edições em português">{f.obra && <Edicoes obra={f.obra} atual={ed?.id ?? f.edicao} titulo={f.titulo} autor={f.autor} usar={(e) => { setEd(e); fecharFolha(); }} />}</Folha>
    </main>);
}
function Sinopse({ texto }: { texto: string }) {
  const longa = texto.length > 420, [toda, setToda] = useState(!longa), pt = emPortugues(texto);
  return <div className="sinopse"><p className="corrido" lang={pt ? undefined : 'en'}>{toda ? texto : texto.slice(0, texto.lastIndexOf(' ', 360)) + '…'}</p>{!pt && <small>Sinopse disponível só em outro idioma.</small>}{longa && !toda && <button className="botao texto" onClick={() => setToda(true)}>Ler mais</button>}</div>;
}
function Edicoes({ obra, atual, titulo, autor, usar }: { obra: string; atual?: string; titulo: string; autor: string; usar: (e: Edicao) => void }) {
  const [l, setL] = useState<Edicao[] | null>(null), [erro, setErro] = useState('');
  useEffect(() => { let vivo = true; edicoes(obra).then((x) => vivo && setL(x), (e: Error) => vivo && setErro(e.message)); return () => { vivo = false; }; }, [obra]);
  if (erro) return <p className="folha-texto" role="alert">{erro}</p>;
  if (!l) return <p className="procurando" role="status">Procurando edições…</p>;
  if (!l.length) return <p className="folha-texto">A base não tem edições em português deste livro.</p>;
  return <ul className="lista">{l.map((e) => <li key={e.id}><button aria-pressed={e.id === atual} onClick={() => usar(e)}><CapaWeb url={e.capa} titulo={e.titulo || titulo} autor={autor} /><span className="lista-texto"><b>{e.editora || e.titulo || titulo}</b><small>{[e.ano, e.paginas && nPaginas(e.paginas)].filter(Boolean).join(', ')}</small></span>{e.id === atual && <Icone n="ok" t={20} />}</button></li>)}</ul>;
}

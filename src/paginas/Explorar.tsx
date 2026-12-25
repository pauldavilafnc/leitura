import { useEffect, useRef, useState } from 'react';
import { ir, rotaAtual, trocar, useRota } from '../nav/rota';
import { buscaPronta, buscar, type Achado } from '../servicos/catalogo';
import { lerIsbn } from '../servicos/isbn';
import { CLIMAS, SELECAO, VITRINES, type Escolhido } from '../dados/selecao';
import { Abas, Cabeca } from '../componentes/Pecas';
import { CapaEscolhida, CapaWeb } from '../componentes/CapaWeb';
import { Icone } from '../componentes/Icone';

const abrir = (id: string) => ir(`/explorar/${encodeURIComponent(id)}`);
export function Explorar() {
  const { consulta } = useRota(), clima = consulta.get('c') ?? '';
  const [q, setQ] = useState(consulta.get('q') ?? ''), termo = q.trim();
  const por = (p: Record<string, string>) => { const n = new URLSearchParams(rotaAtual().consulta); for (const [k, v] of Object.entries(p)) if (v) n.set(k, v); else n.delete(k); const s = n.toString(); trocar('/explorar' + (s ? '?' + s : '')); };
  const enviar = () => { const i = lerIsbn(termo); if (i) abrir(`isbn-${i}`); };
  return (
    <main className="pagina explorar"><Cabeca titulo="Explorar"><button className="solto" aria-label="Adicionar por conta própria" onClick={() => ir('/adicionar')}><Icone n="mais" /></button></Cabeca>
      <form className="procurar" role="search" onSubmit={(e) => { e.preventDefault(); (document.activeElement as HTMLElement | null)?.blur(); enviar(); }}>
        <label className="busca"><Icone n="busca" t={20} /><input type="search" enterKeyHint="search" autoComplete="off" placeholder="Título, autor ou ISBN" aria-label="Buscar livros" value={q} onChange={(e) => setQ(e.currentTarget.value)} />{q && <button type="button" onClick={() => { setQ(''); por({ q: '' }); }} aria-label="Limpar busca"><Icone n="fechar" t={18} /></button>}</label>
        <button type="button" className="redondo cheio quadrado" aria-label="Escanear código de barras" onClick={() => ir('/explorar/escanear')}><Icone n="codigo" /></button></form>
      {termo.length > 2 ? <Resultados q={termo} guardar={(v) => por({ q: v })} /> : <>
        <Abas rotulo="Clima" valor={clima} mudar={(c) => por({ c })} opcoes={[{ id: '', nome: 'Tudo' }, ...CLIMAS]} />
        {clima ? <div className="grade">{SELECAO.filter((l) => l.tags.includes(clima)).map((l) => <Escolha key={l.id} l={l} />)}</div>
          : VITRINES.map(([tag, nome]) => <section key={tag} className="vitrine"><h2>{nome}</h2><div className="trilho">{SELECAO.filter((l) => l.tags.includes(tag)).map((l) => <Escolha key={l.id} l={l} />)}</div></section>)}</>}
    </main>);
}
const Escolha = ({ l }: { l: Escolhido }) => <button className="item-capa" aria-label={`${l.titulo}, ${l.autor}`} onClick={() => abrir(l.id)}><CapaEscolhida livro={l} /></button>;

function Resultados({ q, guardar }: { q: string; guardar: (q: string) => void }) {
  const [r, setR] = useState<{ q: string; lista: Achado[] } | null>(() => { const l = buscaPronta(q); return l ? { q, lista: l } : null; }), [erro, setErro] = useState(''), [vez, setVez] = useState(0), atual = useRef(q), isbn = lerIsbn(q);
  atual.current = q;
  useEffect(() => {
    if (isbn) return; setErro('');
    const pronta = buscaPronta(q); if (pronta) { setR({ q, lista: pronta }); guardar(q); return; }
    const t = setTimeout(() => { buscar(q).then((lista) => { if (atual.current === q) { setR({ q, lista }); if (rotaAtual().caminho === '/explorar') guardar(q); } }, (e: Error) => { if (atual.current === q) setErro(e.message); }); }, 600);
    return () => clearTimeout(t);
  }, [q, vez]);
  if (isbn) return <button className="cartao linha achado-isbn" onClick={() => abrir(`isbn-${isbn}`)}><span className="linha-texto"><b>Ver o livro deste ISBN</b><small>{isbn}</small></span><Icone n="seta" t={18} /></button>;
  if (erro) return <div className="nada" role="alert"><h2>Não deu para buscar</h2><p>{erro}</p><button className="botao vidro" onClick={() => setVez(vez + 1)}>Tentar de novo</button></div>;
  if (!r) return <p className="procurando" role="status">Procurando…</p>;
  if (!r.lista.length && r.q === q) return <div className="nada"><h2>Nada encontrado</h2><p>Tente só o título ou só o autor.</p><button className="botao vidro" onClick={() => ir('/adicionar')}>Cadastrar por conta própria</button></div>;
  return <ul className="cartao lista" aria-busy={r.q !== q} aria-label="Livros encontrados">{r.lista.map((l) => <li key={l.id}><button onClick={() => abrir(l.id)}><CapaWeb url={l.capa} titulo={l.titulo} autor={l.autor} /><span className="lista-texto"><b>{l.titulo}</b><small>{l.autor}</small></span>{l.ano && <small className="lista-ano">{l.ano}</small>}</button></li>)}</ul>;
}

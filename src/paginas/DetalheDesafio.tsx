import { avisar, excluirDesafio, salvarDesafio, tentar, useEstado } from '../estado/loja';
import { ir, trocar, abrirFolha } from '../nav/rota';
import { emQueDia } from '../servicos/avisos';
import { diaBonito, hoje, nPaginas, num } from '../servicos/datas';
import { andamento, tipoDe } from '../servicos/desafios';
import { Confirmar, Topo } from '../componentes/Pecas';
import { Capa } from '../componentes/Capa';
import { mandarTrofeu, resumoDoTrofeu } from '../componentes/Entrega';
import { Icone } from '../componentes/Icone';
import { Selo } from '../componentes/Ornamentos';
import { Trofeu } from '../componentes/Trofeu';
import { faltam, ritmoEmTexto } from './Desafios';

export function DetalheDesafio({ id }: { id: string }) {
  const { desafios, livros, sessoes, perfil } = useEstado(), d = desafios.find((x) => x.id === id), dia = hoje();
  if (!d) return <main className="pagina"><Topo titulo="Desafio" reserva="/desafios" /><div className="nada"><Selo /><h2>Esse desafio não existe mais</h2><button className="botao cor" onClick={() => trocar('/desafios')}>Ver desafios</button></div></main>;
  const a = andamento(d, livros, sessoes, dia), t = tipoDe(d.tipo), h = a.hoje, l = h?.livro, feito = !!h && h.lidas >= h.paginas, sumiu = a.linhas.some((x) => !x.livro && !x.item.feito), vivo = !!h;
  return <main className="pagina detalhe-desafio"><Topo titulo="" reserva="/desafios">{vivo && <button className="redondo" aria-label="Ajustar desafio" onClick={() => ir(`/desafio/novo?id=${d.id}`)}><Icone n="lapis" /></button>}<button className="redondo" aria-label="Excluir desafio" onClick={() => abrirFolha('desistir')}><Icone n="lixo" /></button></Topo>
    <section className="desafio-topo"><span className={`palco-trofeu${d.ganhoEm ? ' aceso' : ''}`}><Trofeu tipo={d.tipo} parte={a.parte} tam={210} brilho={!!d.ganhoEm} /></span><h1>{t.trofeu}</h1><p>{d.ganhoEm ? `Ganho em ${diaBonito(d.ganhoEm).toLowerCase()}` : a.situacao === 'encerrado' ? `Terminou em ${diaBonito(d.fim).toLowerCase()}` : `${faltam(a.faltamDias)}, até ${diaBonito(d.fim).toLowerCase()}`}</p>
      {!d.ganhoEm && <div className="desafio-parte"><strong>{Math.floor(a.parte * 100)}%</strong><span className="barra grossa" role="progressbar" aria-label="Andamento do desafio" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.floor(a.parte * 100)}><span style={{ transform: `scaleX(${a.parte})` }} /></span><small>{num(a.lidas)} de {nPaginas(a.total)}</small></div>}
      {d.ganhoEm && <p className="entrega-resumo">{resumoDoTrofeu(d)}</p>}</section>
    {h && <section className="cartao hoje-desafio"><div><small>{h.livre ? 'Hoje é seu dia livre' : 'Leitura de hoje'}</small><strong>{feito ? 'Feita!' : <>{num(h.lidas)}<i> de {nPaginas(h.paginas)}</i></>}</strong><p>{ritmoEmTexto(a, d)}{a.previsto && a.previsto <= d.fim ? `. Você termina ${emQueDia(a.previsto, dia)}.` : '.'}</p></div>{l && <button className="botao cor" onClick={() => ir(l.arquivo ? `/ler/${l.id}` : `/desafio/${id}?f=progresso&livro=${l.id}`)}>{l.arquivo ? 'Ler agora' : 'Registrar'}</button>}</section>}
    {a.situacao === 'dificil' && <button className="botao vidro" onClick={() => ir(`/desafio/novo?id=${d.id}`)}>Ajustar tempo e livros</button>}
    {a.situacao === 'encerrado' && <section className="cartao pilha centro"><p className="corrido">Desta vez não deu, e tudo bem: {a.lidas ? `você leu ${nPaginas(a.lidas)}${a.feitos ? ` e cumpriu ${a.feitos} de ${d.itens.length}` : ''}. Isso ninguém tira.` : 'a estante continua aqui.'}</p><button className="botao cor" onClick={() => ir(`/desafio/novo?de=${d.id}`)}>Tentar de novo</button></section>}
    <section className="bloco"><h2>{d.itens.length === 1 ? 'Livro' : 'Livros'}</h2><ol className="cartao trilha-livros">{a.linhas.map(({ item: i, livro, pagina, previsto }) => { const k = i.feito ? 1 : (pagina - i.de) / Math.max(1, i.ate - i.de); return <li key={i.livroId} className={i.feito ? 'feito' : ''}><button disabled={!livro} onClick={() => ir(`/livro/${i.livroId}`)}><Capa livro={livro ?? { id: '', capa: 0, titulo: i.titulo, autor: i.autor }} /><span className="lista-texto"><b>{i.titulo}</b><small>{i.feito ? `Cumprido ${diaBonito(i.feito).toLowerCase()}` : !livro ? 'Saiu da sua estante' : vivo && previsto ? `Termina ${emQueDia(previsto, dia)}` : `Página ${num(pagina)} de ${num(i.ate)}`}</small>{!i.feito && <span className="barra" aria-hidden="true"><span style={{ transform: `scaleX(${k})` }} /></span>}</span>{i.feito && <Icone n="ok" t={22} />}</button></li>; })}</ol>{vivo && sumiu && <button className="botao vidro" onClick={() => ir(`/desafio/novo?id=${d.id}`)}>Trocar o livro que saiu</button>}</section>
    {d.ganhoEm && <div className="lado-a-lado"><button className="botao vidro" onClick={() => void tentar(() => mandarTrofeu(d, perfil?.nome ?? ''))}>Compartilhar</button><button className="botao cor" onClick={() => ir(`/desafio/novo?t=${d.tipo}`)}>Novo desafio</button></div>}
    {vivo && <p className="nota-conta">{d.minutos} min por dia{d.lembrar ? `, lembrete às ${d.lembrar}` : ', sem lembrete'}</p>}
    <Confirmar nome="desistir" titulo={d.ganhoEm ? 'Excluir este troféu?' : 'Excluir este desafio?'} texto={d.ganhoEm ? 'O troféu sai da estante. Seus livros e leituras ficam.' : 'Seus livros e páginas lidas ficam como estão.'} botao="Excluir" fazer={() => void tentar(async () => { await excluirDesafio(d.id); trocar('/desafios'); avisar('Desafio excluído', 'ok', { nome: 'Desfazer', fazer: () => void tentar(() => salvarDesafio(d)) }); })} />
  </main>;
}

import { useEstado, aoMudarStatus, avisar, desfazerUltima, excluirLivro, mudarLivro, novoId, tentar, tirarDoLixo } from '../estado/loja';
import { abrirFolha, fecharFolha, ir, trocar } from '../nav/rota';
import { STATUS, nomeStatus } from '../tipos/modelos';
import { paginasRestantes, porcentagem, ritmoDoLivro, textoPorcentagem } from '../servicos/calculos';
import { diaBonito, num, tempoBonito } from '../servicos/datas';
import { Confirmar, Estrelas, Folha, Mais, Topo } from '../componentes/Pecas';
import { CapaDaEstante } from '../componentes/LivroAberto';
import { Icone } from '../componentes/Icone';
import { Prazo } from '../componentes/Prazo';
import { noFim } from '../componentes/Progresso';
import { Importar } from '../componentes/Importar';
import { Mostrador } from '../componentes/Tinteiro';
import { iniciar, useCronometro } from '../servicos/cronometro';
import { textoLimpo } from '../servicos/textoNota';
import { Selo } from '../componentes/Ornamentos';

export function DetalheLivro({ id }: { id: string }) {
  const crono = useCronometro();
  const { livros, sessoes, marcas, notas } = useEstado(), l = livros.find((x) => x.id === id);
  if (!l) return <main className="pagina"><Topo titulo="Livro" reserva="/biblioteca" /><div className="nada"><Selo /><h2>Esse livro não está na estante</h2><button className="botao cor" onClick={() => trocar('/biblioteca')}>Abrir biblioteca</button></div></main>;
  const r = ritmoDoLivro(l, sessoes), resta = paginasRestantes(l), minhas = sessoes.filter((s) => s.livroId === id).sort((a, b) => b.quando - a.quando);
  const fatos: [string, string][] = [];
  if (resta !== null && l.status !== 'concluido') fatos.push(['Faltam', `${num(resta)} ${resta === 1 ? 'página' : 'páginas'}`]);
  if (l.inicio) fatos.push(['Início', diaBonito(l.inicio)]);
  if (l.fim) fatos.push(['Conclusão', diaBonito(l.fim)]);
  if (r.minutos) fatos.push(['Tempo', tempoBonito(r.minutos)]);
  if (r.porDia) fatos.push(['Ritmo', `${num(r.porDia, 1)} por dia`]);
  if (r.porHora) fatos.push(['Velocidade', `${num(r.porHora)} por hora`]);
  const ficha = ([['Gênero', l.genero], ['Editora', l.editora], ['Ano', l.ano ? String(l.ano) : ''], ['Páginas', l.paginas ? num(l.paginas) : ''], ['Formato', l.arquivo ? (/\.(\w{2,5})$/.exec(l.arquivo.nome)?.[1] ?? l.arquivo.formato).toUpperCase() : l.tipo === 'fisico' ? 'Livro físico' : 'Digital']] as const).filter(([, v]) => v);
  const dele = notas.filter((n) => n.livroId === id).sort((a, b) => b.atualizadoEm - a.atualizadoEm), trechos = marcas.filter((m) => m.livroId === id).sort((a, b) => a.s - b.s || a.c - b.c);
  return (
    <main className="pagina detalhe"><Topo titulo="" reserva="/biblioteca"><button className={`redondo${l.favorito ? ' aceso' : ''}`} aria-pressed={l.favorito} aria-label="Favorito" onClick={() => void tentar(() => mudarLivro(id, { favorito: !l.favorito }))}><Icone n="coracao" cheio={l.favorito} /></button><button className="redondo" onClick={() => ir(`/editar/${id}`)} aria-label="Editar"><Icone n="lapis" /></button></Topo>
      <section className="detalhe-topo"><CapaDaEstante key={id} livro={l} /><h1>{l.titulo}</h1>{l.autor && <p>{l.autor}</p>}<Estrelas valor={l.avaliacao} mudar={(avaliacao) => void tentar(() => mudarLivro(id, { avaliacao }))} /><button className="botao vidro status" data-status={l.status} onClick={() => abrirFolha('status')}>{nomeStatus(l.status)}<Icone n="abaixo" t={18} /></button></section>
      <section className="progresso"><Mostrador valor={porcentagem(l) ?? 0} texto={l.paginas ? textoPorcentagem(l) : num(l.paginaAtual)} sub={l.paginas ? `${num(l.paginaAtual)} de ${num(l.paginas)}` : 'página atual'} /><div className="botoes-ler">{noFim(l) && <button className="botao cor" onClick={() => ir(`/livro/${id}?f=terminou&livro=${id}`)}><Icone n="ok" t={20} />Terminei o livro</button>}{l.arquivo && <button className={`botao ${noFim(l) ? 'vidro' : 'cor'}`} onClick={() => ir(`/ler/${id}`)}><Icone n="livro" t={20} />{l.status === 'concluido' ? 'Ler de novo' : l.paginaAtual ? 'Continuar lendo' : 'Ler agora'}</button>}<button className={`botao ${l.arquivo ? 'vidro' : 'cor'}`} onClick={() => ir(`/livro/${id}?f=progresso&livro=${id}`)}>{l.status === 'concluido' ? 'Corrigir página' : 'Registrar leitura'}</button>{l.status === 'concluido' && <button className="botao vidro" onClick={() => ir(`/livro/${id}?f=resumo&livro=${id}`)}>Resumo em imagem</button>}{!l.arquivo && <div className="lado-a-lado">{l.status !== 'concluido' && crono?.livroId !== id && <button className="botao vidro" onClick={() => iniciar(id)}><Icone n="relogio" t={18} />Cronometrar</button>}<Importar para={l} compacto pronto={() => undefined} /></div>}{l.status !== 'concluido' && <button className="botao texto" onClick={() => ir(`/foco?livro=${id}`)}><Icone n="vitral" t={19} />Respirar antes de ler</button>}</div></section>
      <Prazo livro={l} />
      <section className="cartao gavetas">
        <Mais titulo="Detalhes">{fatos.length + ficha.length > 0 && <dl>{[...fatos, ...ficha].map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>}{l.descricao && <p className="corrido">{l.descricao}</p>}{l.observacoes && <p className="corrido">{l.observacoes}</p>}</Mais>
        {dele.length > 0 ? <Mais titulo="Notas" aberto><ul className="lista-marcas">{dele.map((n) => <li key={n.id}><button onClick={() => ir(`/nota/${n.id}`)}><b>{n.titulo || textoLimpo(n.texto).slice(0, 60) || 'Foto'}</b></button></li>)}</ul><button className="botao texto" onClick={() => ir(`/nota/${novoId()}?livro=${id}`)}><Icone n="mais" t={18} />Nova nota</button></Mais> : <button className="linha" onClick={() => ir(`/nota/${novoId()}?livro=${id}`)}><span className="linha-texto"><b>Nova nota</b></span><Icone n="mais" t={18} /></button>}
        {trechos.length > 0 && <Mais titulo="Trechos e marcas"><ul className="lista-marcas">{trechos.slice(0, 60).map((m) => <li key={m.id}><button onClick={() => ir(`/ler/${id}?m=${m.id}`)}><span className={`trecho tinta-${m.tipo === 'destaque' ? m.cor : 'nada'}`}>{m.texto || 'Página marcada'}</span>{m.nota && <span>{m.nota}</span>}<small>Página {num(m.pagina)}{m.favorito && ', favorita'}</small></button></li>)}</ul></Mais>}
        {minhas.length > 0 && <Mais titulo="Histórico"><div className="historico"><ol>{minhas.slice(0, 40).map((s) => <li key={s.id}><time>{diaBonito(s.dia)}</time><span>{s.de} até {s.ate}{s.minutos > 0 && <small>{tempoBonito(s.minutos)}</small>}</span><b>{s.ate >= s.de ? `+${s.ate - s.de}` : `−${s.de - s.ate}`}</b></li>)}</ol><button className="botao texto" onClick={() => abrirFolha('desfazer')}><Icone n="desfazer" t={18} />Desfazer última</button></div></Mais>}
      </section>
      <button className="botao texto perigosa" onClick={() => abrirFolha('excluir')}><Icone n="lixo" t={18} />Excluir livro</button>
      <Folha nome="status" titulo="Status de leitura"><div className="pilha escolha">{STATUS.map((s) => <button key={s.id} className="linha" aria-pressed={l.status === s.id} onClick={() => void tentar(async () => { if (s.id === 'concluido' && l.status !== 'concluido' && l.paginas && l.paginaAtual < l.paginas) { trocar(`/livro/${id}?f=progresso&livro=${id}`); avisar('Toque em “Terminei o livro” para concluir'); return; } await mudarLivro(id, aoMudarStatus(l, s.id)); fecharFolha(); })}><span className="linha-texto"><b>{s.nome}</b></span>{l.status === s.id && <Icone n="ok" />}</button>)}</div></Folha>
      <Confirmar nome="desfazer" titulo="Desfazer a última atualização?" texto={minhas[0] ? `O livro volta para a página ${minhas[0].de}.` : ''} botao="Desfazer" fazer={() => void tentar(async () => { await desfazerUltima(id); fecharFolha(); })} />
      <Confirmar nome="excluir" titulo="Excluir este livro?" texto={<>“{l.titulo}” vai para a lixeira com arquivo, marcas e histórico, e some de vez em 30 dias. Suas notas ficam.</>} botao="Excluir" fazer={() => void tentar(async () => { const x = await excluirLivro(id); trocar('/biblioteca'); avisar('Livro na lixeira', 'ok', { nome: 'Desfazer', fazer: () => void tentar(() => tirarDoLixo(x)) }); })} />
    </main>);
}

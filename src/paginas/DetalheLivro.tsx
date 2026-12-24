import { useEstado, aoMudarStatus, avisar, desfazerUltima, excluirLivro, mudarLivro, novoId, tentar } from '../estado/loja';
import { abrirFolha, fecharFolha, ir, trocar } from '../nav/rota';
import { STATUS, nomeStatus } from '../tipos/modelos';
import { paginasRestantes, porcentagem, ritmoDoLivro, textoPorcentagem } from '../servicos/calculos';
import { diaBonito, hoje, num, somarDias, tempoBonito } from '../servicos/datas';
import { Confirmar, Estrelas, Folha, Topo } from '../componentes/Pecas';
import { Capa } from '../componentes/Capa';
import { Icone } from '../componentes/Icone';
import { Importar } from '../componentes/Importar';
import { Mostrador } from '../componentes/Tinteiro';
import { iniciar, useCronometro } from '../servicos/cronometro';
import { Corvo } from '../componentes/Corvo';

export function DetalheLivro({ id }: { id: string }) {
  const crono = useCronometro();
  const { livros, sessoes, marcas, notas } = useEstado(), l = livros.find((x) => x.id === id);
  if (!l) return <main className="pagina"><Topo titulo="Livro" reserva="/biblioteca" /><div className="nada"><Corvo pose="curioso" tam={170} /><h2>Esse livro não está na estante</h2><button className="botao cor" onClick={() => trocar('/biblioteca')}>Abrir biblioteca</button></div></main>;
  const r = ritmoDoLivro(l, sessoes), resta = paginasRestantes(l), minhas = sessoes.filter((s) => s.livroId === id).sort((a, b) => b.quando - a.quando);
  const fatos: [string, string][] = [];
  if (resta !== null && l.status !== 'concluido') fatos.push(['Faltam', `${num(resta)} ${resta === 1 ? 'página' : 'páginas'}`]);
  if (l.inicio) fatos.push(['Início', diaBonito(l.inicio)]);
  if (l.fim) fatos.push(['Conclusão', diaBonito(l.fim)]);
  if (r.minutos) fatos.push(['Tempo de leitura', tempoBonito(r.minutos)]);
  if (r.porDia) fatos.push(['Ritmo', `${num(r.porDia, 1)} páginas por dia`]);
  if (r.porHora) fatos.push(['Velocidade', `${num(r.porHora)} páginas por hora`]);
  if (r.diasRestantes) fatos.push(['Previsão de término', diaBonito(somarDias(hoje(), r.diasRestantes))]);
  const ficha = ([['Gênero', l.genero], ['Editora', l.editora], ['Ano', l.ano ? String(l.ano) : ''], ['Páginas', l.paginas ? num(l.paginas) : ''], ['Formato', l.arquivo ? (/\.(\w{2,5})$/.exec(l.arquivo.nome)?.[1] ?? l.arquivo.formato).toUpperCase() : l.tipo === 'fisico' ? 'Livro físico' : 'Digital']] as const).filter(([, v]) => v);
  return (
    <main className="pagina detalhe"><Topo titulo="" reserva="/biblioteca"><button className={`redondo${l.favorito ? ' aceso' : ''}`} aria-pressed={l.favorito} aria-label="Favorito" onClick={() => void tentar(() => mudarLivro(id, { favorito: !l.favorito }))}><Icone n="coracao" cheio={l.favorito} /></button><button className="redondo" onClick={() => ir(`/editar/${id}`)} aria-label="Editar"><Icone n="lapis" /></button></Topo>
      <section className="detalhe-topo"><Capa livro={l} tam="cheia" /><h1>{l.titulo}</h1>{l.autor && <p>{l.autor}</p>}<Estrelas valor={l.avaliacao} mudar={(avaliacao) => void tentar(() => mudarLivro(id, { avaliacao }))} /><button className="botao vidro status" data-status={l.status} onClick={() => abrirFolha('status')}>{nomeStatus(l.status)}<Icone n="abaixo" t={18} /></button></section>
      <section className="cartao progresso"><Mostrador valor={porcentagem(l) ?? 0} texto={l.paginas ? textoPorcentagem(l) : num(l.paginaAtual)} sub={l.paginas ? `${num(l.paginaAtual)} de ${num(l.paginas)}` : 'página atual'} />{fatos.length > 0 && <dl>{fatos.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>}<div className="botoes-ler">{l.arquivo && <button className="botao cor" onClick={() => ir(`/ler/${id}`)}><Icone n="livro" t={20} />{l.status === 'concluido' ? 'Ler de novo' : l.paginaAtual ? 'Continuar lendo' : 'Ler agora'}</button>}<button className={`botao ${l.arquivo ? 'vidro' : 'cor'}`} onClick={() => ir(`/livro/${id}?f=progresso&livro=${id}`)}>{l.status === 'concluido' ? 'Corrigir página' : 'Registrar leitura'}</button>{!l.arquivo && l.status !== 'concluido' && crono?.livroId !== id && <button className="botao vidro" onClick={() => iniciar(id)}><Icone n="relogio" t={18} />Cronometrar leitura</button>}{!l.arquivo && <Importar para={l} compacto pronto={() => undefined} />}</div></section>
      <section className="cartao ficha"><h2>Sobre o livro</h2><dl>{ficha.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>{l.descricao && <p className="corrido">{l.descricao}</p>}{l.observacoes && <><h3>Observações</h3><p className="corrido">{l.observacoes}</p></>}</section>
      <section className="cartao"><div className="titulo-linha"><h2>Notas</h2><button className="botao texto" onClick={() => ir(`/nota/${novoId()}?livro=${id}`)}><Icone n="mais" t={18} />Nova nota</button></div>{notas.some((n) => n.livroId === id) ? <ul className="lista-marcas">{notas.filter((n) => n.livroId === id).sort((a, b) => b.atualizadoEm - a.atualizadoEm).map((n) => <li key={n.id}><button onClick={() => ir(`/nota/${n.id}`)}><b>{n.titulo || n.texto.slice(0, 60)}</b><small>{diaBonito(n.dia)}{n.pagina ? `, página ${num(n.pagina)}` : ''}</small></button></li>)}</ul> : <p className="folha-texto">Resumos, frases e opiniões sobre este livro ficam aqui.</p>}</section>
      {marcas.some((m) => m.livroId === id) && <section className="cartao"><h2>Trechos e marcas</h2><ul className="lista-marcas">{marcas.filter((m) => m.livroId === id).sort((a, b) => a.s - b.s || a.c - b.c).slice(0, 60).map((m) => <li key={m.id}><button onClick={() => ir(`/ler/${id}?m=${m.id}`)}><span className={`trecho tinta-${m.tipo === 'destaque' ? m.cor : 'nada'}`}>{m.texto || 'Página marcada'}</span>{m.nota && <span>{m.nota}</span>}<small>Página {num(m.pagina)}{m.favorito && ', favorita'}</small></button></li>)}</ul></section>}
      {minhas.length > 0 && <section className="cartao historico"><div className="titulo-linha"><h2>Histórico</h2><button className="botao texto" onClick={() => abrirFolha('desfazer')}><Icone n="desfazer" t={18} />Desfazer última</button></div><ol>{minhas.slice(0, 40).map((s) => <li key={s.id}><time>{diaBonito(s.dia)}</time><span>{s.de} até {s.ate}{s.minutos > 0 && <small>{tempoBonito(s.minutos)}</small>}</span><b>{s.ate >= s.de ? `+${s.ate - s.de}` : `−${s.de - s.ate}`}</b></li>)}</ol></section>}
      <button className="botao texto perigosa" onClick={() => abrirFolha('excluir')}><Icone n="lixo" t={18} />Excluir livro</button>
      <Folha nome="status" titulo="Status de leitura"><div className="pilha escolha">{STATUS.map((s) => <button key={s.id} className="linha" aria-pressed={l.status === s.id} onClick={() => void tentar(async () => { if (s.id === 'concluido' && l.status !== 'concluido' && l.paginas && l.paginaAtual < l.paginas) { trocar(`/livro/${id}?f=progresso&livro=${id}`); avisar('Toque em “Terminei o livro” para concluir'); return; } await mudarLivro(id, aoMudarStatus(l, s.id)); fecharFolha(); })}><span className="linha-texto"><b>{s.nome}</b></span>{l.status === s.id && <Icone n="ok" />}</button>)}</div></Folha>
      <Confirmar nome="desfazer" titulo="Desfazer a última atualização?" texto={minhas[0] ? `O livro volta para a página ${minhas[0].de}.` : ''} botao="Desfazer" fazer={() => void tentar(async () => { await desfazerUltima(id); fecharFolha(); })} />
      <Confirmar nome="excluir" titulo="Excluir este livro?" texto={<>“{l.titulo}” sai da biblioteca junto com o arquivo, a capa, as marcas e o histórico de leitura. Suas notas continuam em Notas. Isso não pode ser desfeito.</>} botao="Excluir" fazer={() => void tentar(async () => { await excluirLivro(id); trocar('/biblioteca'); avisar('Livro excluído'); })} />
    </main>);
}

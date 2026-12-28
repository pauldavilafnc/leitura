import { useState } from 'react';
import type { Livro } from '../tipos/modelos';
import { mudarLivro, registrarProgresso, tentar, useEstado, avisar, desfazerUltima, pegar } from '../estado/loja';
import { fecharFolha, trocar, useRota } from '../nav/rota';
import { Barra, Contador, Estrelas, Folha } from './Pecas';
import { hoje, nPaginas } from '../servicos/datas';
import { paginasPorDia, textoPorcentagem } from '../servicos/calculos';
import { vibrar } from '../servicos/aparelho';
import { encerrar } from '../servicos/cronometro';
import { Corvo } from './Corvo';
import { Capa } from './Capa';
import { ResumoLivro } from './ResumoLivro';

/** Folhas de progresso, válidas em qualquer tela: ?f=progresso&livro=ID e ?f=festa&livro=ID */
export function FolhasProgresso() {
  const { consulta } = useRota(), { livros } = useEstado();
  const livro = livros.find((l) => l.id === consulta.get('livro'));
  if (!livro) return null;
  return <><Folha nome="progresso" titulo="Registrar leitura"><Formulario key={livro.id} livro={livro} /></Folha><Folha nome="festa" titulo={livro.status === 'concluido' ? 'Livro concluído' : 'Meta do dia batida'}><Festa livro={livro} /></Folha>{livro.status === 'concluido' && <Folha nome="resumo" titulo="Resumo do livro"><ResumoLivro livro={livro} /></Folha>}</>;
}
function Formulario({ livro }: { livro: Livro }) {
  const { caminho, consulta } = useRota();
  const [pagina, setPagina] = useState(livro.paginaAtual), [min, setMin] = useState(Math.min(1440, Number(consulta.get('min')) || 0)), [total, setTotal] = useState(livro.paginas ?? 0), [indo, setIndo] = useState(false);
  const previsto = { titulo: livro.titulo, paginas: total || null, paginaAtual: pagina }, dif = pagina - livro.paginaAtual;
  const salvar = async (p: number) => {
    setIndo(true);
    await tentar(async () => {
      if (!livro.paginas && total) await mudarLivro(livro.id, { paginas: total });
      const r = await registrarProgresso(livro.id, p, min); encerrar(livro.id); vibrar();
      if (r.terminou || r.bateuMeta) trocar(`${caminho}?f=festa&livro=${livro.id}`);
      else { fecharFolha(); avisar(`Página ${p} registrada`, 'ok', { nome: 'Desfazer', fazer: () => void tentar(() => desfazerUltima(livro.id)) }); }
    });
    setIndo(false);
  };
  return (
    <div className="pilha">
      <div className="livro-linha"><Capa livro={livro} /><div><b className="titulo-livro">{livro.titulo}</b><small>{livro.autor}</small></div><strong className="grande">{textoPorcentagem(previsto)}</strong></div>
      <Barra livro={previsto} grossa />
      <div className="campo"><span>Página atual</span><Contador rotulo="Página atual" valor={pagina} mudar={setPagina} max={total || 99999} passos={[1, 10]} /></div>
      {!livro.paginas && <div className="campo"><span>Total de páginas</span><input inputMode="numeric" aria-label="Total de páginas" value={total || ''} onChange={(e) => setTotal(Number(e.currentTarget.value.replace(/\D/g, '').slice(0, 5)) || 0)} /></div>}
      <div className="campo"><span>Minutos</span><Contador rotulo="Minutos lendo" valor={min} mudar={setMin} max={1440} passos={[5, 15]} /></div>
      {dif !== 0 && <p className="folha-texto centro">{dif > 0 ? `${dif} ${dif === 1 ? 'página lida' : 'páginas lidas'}` : `${-dif} ${dif === -1 ? 'página' : 'páginas'} a menos`}</p>}
      <button className="botao cor" disabled={indo || (dif === 0 && !min) || (!!total && pagina > total)} onClick={() => salvar(pagina)}>Salvar</button>
      {!!total && livro.status !== 'concluido' && pagina < total && <button className="botao vidro" disabled={indo} onClick={() => salvar(total)}>Terminei o livro</button>}
    </div>);
}
function Festa({ livro }: { livro: Livro }) {
  const { caminho } = useRota(), { ajustes, sessoes } = useEstado(), lidas = paginasPorDia(sessoes).get(hoje()) ?? 0, fim = livro.status === 'concluido';
  return (
    <div className="pilha festa">{ajustes.mascote && <Corvo tam={190} reage />}
      <p className="festa-frase">{fim ? `Você terminou “${livro.titulo}”.` : `${nPaginas(lidas)} hoje. Meta cumprida.`}</p>
      {fim && <div className="campo centro"><span>Que nota ele merece?</span><Estrelas valor={livro.avaliacao} mudar={(n) => void tentar(() => mudarLivro(livro.id, { avaliacao: n }))} /></div>}
      {fim && <button className="botao vidro" onClick={() => trocar(`${caminho}?f=resumo&livro=${livro.id}`)}>Resumo em imagem</button>}
      <button className="botao cor" onClick={fecharFolha}>Continuar</button>
      {fim && pegar().sessoes.some((s) => s.livroId === livro.id) && <button className="botao texto" onClick={() => { void tentar(() => desfazerUltima(livro.id)); fecharFolha(); }}>Marquei sem querer, desfazer</button>}
    </div>);
}

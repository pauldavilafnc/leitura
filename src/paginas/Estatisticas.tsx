import { useMemo, useState, type ReactNode } from 'react';
import { useEstado } from '../estado/loja';
import { ir } from '../nav/rota';
import { inicioDaSemana, metaNoDia, paginasPorDia, panorama, porDia, porGenero, porMes, sequencia } from '../servicos/calculos';
import { diaBonito, hoje, num, paraData, somarDias, tempoBonito } from '../servicos/datas';
import { Barras, Calendario, Colunas, Evolucao } from '../componentes/Grafico';
import { Abas, Mais } from '../componentes/Pecas';
import { Selo } from '../componentes/Ornamentos';
const dias = (n: number) => `${n} ${n === 1 ? 'dia' : 'dias'}`;
type Periodo = 'semana' | 'mes' | 'ano' | 'tudo';
const PERIODOS: { id: Periodo; nome: string }[] = [{ id: 'semana', nome: 'Semana' }, { id: 'mes', nome: 'Mês' }, { id: 'ano', nome: 'Ano' }, { id: 'tudo', nome: 'Tudo' }];
export function Estatisticas() {
  const { livros, sessoes, ajustes } = useEstado(), [per, setPer] = useState<Periodo>('mes');
  const d = useMemo(() => {
    const ref = hoje(), dias = paginasPorDia(sessoes), dom = inicioDaSemana(ref), desde = per === 'semana' ? dom : per === 'mes' ? `${ref.slice(0, 7)}-01` : per === 'ano' ? `${ref.slice(0, 4)}-01-01` : null, p = panorama(livros, sessoes, ajustes, desde), prim = [...dias.keys()].sort()[0] ?? ref;
    const meses = per === 'ano' ? Number(ref.slice(5, 7)) : Math.min(36, Math.max(6, (Number(ref.slice(0, 4)) - Number(prim.slice(0, 4))) * 12 + Number(ref.slice(5, 7)) - Number(prim.slice(5, 7)) + 1));
    return { p, seq: sequencia(dias), pontos: per === 'semana' ? porDia(dias, 7, somarDias(dom, 6)).map((x, i) => ({ ...x, rotulo: 'DSTQQSS'[i] })) : per === 'mes' ? porDia(dias, Number(ref.slice(8, 10))) : porMes(dias, meses), cal: porDia(dias, 7 * 17 + paraData(ref).getDay() + 1) };
  }, [livros, sessoes, ajustes, per]);
  if (!sessoes.length) return <main className="pagina"><h1 className="titulo-pagina">Estatísticas</h1><div className="nada"><Selo /><h2>Nada para medir ainda</h2><button className="botao cor" onClick={() => ir(livros.length ? '/biblioteca' : '/adicionar')}>{livros.length ? 'Abrir biblioteca' : 'Adicionar livro'}</button></div></main>;
  const diario = per === 'semana' || per === 'mes', { p } = d, tiles: [string, ReactNode][] = [['Páginas', num(p.paginas)], ['Tempo', p.minutos ? tempoBonito(p.minutos) : '0 min'], ['Livros', num(p.concluidos)], ['Por dia', num(p.mediaPorDia, 1)]];
  return (
    <main className="pagina estatisticas"><h1 className="titulo-pagina">Estatísticas</h1>
      <Abas rotulo="Período" valor={per} mudar={setPer} opcoes={PERIODOS} />
      <section className="cartao numeros" aria-label="Resumo do período">{tiles.map(([n, v]) => <div key={n}><strong>{v}</strong><small>{n}</small></div>)}</section>
      <Colunas key={`c${per}`} titulo={diario ? 'Páginas por dia' : 'Páginas por mês'} pontos={d.pontos} meta={diario ? ajustes.metaDiaria : undefined} />
      <Calendario pontos={d.cal} meta={(x) => metaNoDia(ajustes, x).diaria} />
      <section className="cartao gavetas"><Mais titulo="Marcas pessoais"><dl><div><dt>Sequência atual</dt><dd>{dias(d.seq)}</dd></div><div><dt>Maior sequência</dt><dd>{dias(p.maiorSequencia)}</dd></div><div><dt>Dias com leitura</dt><dd>{num(p.diasLidos)}</dd></div><div><dt>Metas do dia</dt><dd>{num(p.metasDia)}</dd></div>{p.semanas > 0 && <div><dt>Metas da semana</dt><dd>{num(p.metasSemana)} de {num(p.semanas)}</dd></div>}{p.recorde && <div><dt>Recorde</dt><dd>{num(p.recorde.paginas)}, {diaBonito(p.recorde.dia).toLowerCase()}</dd></div>}</dl></Mais>
        <Mais titulo="Evolução"><Evolucao key={`e${per}`} titulo="Evolução" pontos={d.pontos.filter((x) => x.chave <= hoje())} /></Mais>
        <Mais titulo="Gêneros"><Barras titulo="Livros por gênero" itens={porGenero(livros)} unidade={['livro', 'livros']} /></Mais></section>
    </main>);
}

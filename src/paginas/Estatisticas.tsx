import { useMemo, useState, type ReactNode } from 'react';
import { useEstado } from '../estado/loja';
import { ir } from '../nav/rota';
import { metaNoDia, paginasPorDia, panorama, porDia, porGenero, porMes, sequencia } from '../servicos/calculos';
import { diaBonito, hoje, num, paraData, somarDias, tempoBonito } from '../servicos/datas';
import { Barras, Calendario, Colunas, Evolucao } from '../componentes/Grafico';
import { Segmentos } from '../componentes/Pecas';
import { Corvo } from '../componentes/Corvo';
type Periodo = '30' | 'ano' | 'tudo';
export function Estatisticas() {
  const { livros, sessoes, ajustes } = useEstado(), [per, setPer] = useState<Periodo>('30');
  const d = useMemo(() => {
    const ref = hoje(), dias = paginasPorDia(sessoes), desde = per === '30' ? somarDias(ref, -29) : per === 'ano' ? `${ref.slice(0, 4)}-01-01` : null, p = panorama(livros, sessoes, ajustes, desde), prim = [...dias.keys()].sort()[0] ?? ref;
    const meses = per === 'ano' ? Number(ref.slice(5, 7)) : Math.min(36, Math.max(6, (Number(ref.slice(0, 4)) - Number(prim.slice(0, 4))) * 12 + Number(ref.slice(5, 7)) - Number(prim.slice(5, 7)) + 1));
    return { p, seq: sequencia(dias), pontos: per === '30' ? porDia(dias, 30) : porMes(dias, meses), cal: porDia(dias, 7 * 17 + paraData(ref).getDay() + 1) };
  }, [livros, sessoes, ajustes, per]);
  if (!sessoes.length) return <main className="pagina"><h1 className="titulo-pagina">Estatísticas</h1><div className="nada">{ajustes.mascote && <Corvo pose="lendo" tam={220} />}<h2>Os números nascem da leitura</h2><p>Leia no aplicativo ou registre a página de um livro. Os gráficos aparecem aqui.</p><button className="botao cor" onClick={() => ir(livros.length ? '/biblioteca' : '/adicionar')}>{livros.length ? 'Abrir biblioteca' : 'Adicionar livro'}</button></div></main>;
  const { p } = d, tiles: [string, ReactNode, string?][] = [['Páginas lidas', num(p.paginas)], ['Tempo de leitura', p.minutos ? tempoBonito(p.minutos) : '0 min'], ['Livros concluídos', num(p.concluidos)], ['Média por dia', num(p.mediaPorDia, 1), 'páginas'], ['Metas do dia', num(p.metasDia), p.metasDia === 1 ? 'dia alcançado' : 'dias alcançados'], p.semanas ? ['Metas da semana', `${num(p.metasSemana)} de ${num(p.semanas)}`] : ['Dias com leitura', num(p.diasLidos)]];
  return (
    <main className="pagina estatisticas"><h1 className="titulo-pagina">Estatísticas</h1>
      <Segmentos rotulo="Período" valor={per} mudar={setPer} opcoes={[{ id: '30', nome: '30 dias' }, { id: 'ano', nome: 'Este ano' }, { id: 'tudo', nome: 'Tudo' }]} />
      <section className="numeros" aria-label="Resumo do período">{tiles.map(([n, v, s]) => <div key={n} className="cartao"><small>{n}</small><strong>{v}</strong>{s && <small>{s}</small>}</div>)}</section>
      <Colunas key={`c${per}`} titulo={per === '30' ? 'Páginas por dia' : 'Páginas por mês'} pontos={d.pontos} meta={per === '30' ? ajustes.metaDiaria : undefined} />
      <Evolucao key={`e${per}`} titulo="Evolução" pontos={d.pontos} />
      <Calendario pontos={d.cal} meta={(x) => metaNoDia(ajustes, x).diaria} />
      <Barras titulo="Livros por gênero" itens={porGenero(livros)} unidade={['livro', 'livros']} />
      <section className="cartao ficha"><h2>Marcas pessoais</h2><dl><div><dt>Sequência atual</dt><dd>{d.seq} {d.seq === 1 ? 'dia' : 'dias'}</dd></div><div><dt>Maior sequência no período</dt><dd>{p.maiorSequencia} {p.maiorSequencia === 1 ? 'dia' : 'dias'}</dd></div>{p.recorde && <div><dt>Dia com mais páginas</dt><dd>{num(p.recorde.paginas)}, {diaBonito(p.recorde.dia).toLowerCase()}</dd></div>}</dl></section>
    </main>);
}

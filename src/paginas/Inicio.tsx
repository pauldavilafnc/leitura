import type { ReactNode } from 'react';
import { useEstado } from '../estado/loja';
import { abrirFolha, ir } from '../nav/rota';
import { ordemInicio } from '../tipos/modelos';
import { proxima, quando } from '../servicos/lembretes';
import { hoje, diaBonito, nPaginas, num, paraData, saudacao, somarDias, tempoBonito } from '../servicos/datas';
import { trechoDoDia, trechosGuardados } from '../servicos/trechos';
import { lendoAgora, paginasNaSemana, paginasPorDia, resumir, textoPorcentagem } from '../servicos/calculos';
import { Avatar, Barra } from '../componentes/Pecas';
import { Capa } from '../componentes/Capa';
import { CorvoFalante } from '../componentes/CorvoFalante';
import { Livro3D } from '../componentes/Livro3D';
import { BotaoTema } from '../componentes/Aparencia';
import { Rosacea } from '../componentes/Respiro';
import { Icone } from '../componentes/Icone';
import { IconeSolido } from '../componentes/IconeSolido';
import { CartaoTrofeu } from './Desafios';
import { TutorialInicio } from '../componentes/Tutorial';
import { TinteiroVivo } from '../componentes/Tinteiro';
import type { Livro } from '../tipos/modelos';

const abrirProgresso = (l: Livro) => ir(`/?f=progresso&livro=${l.id}`);

export function Inicio() {
  const { perfil, livros, sessoes, ajustes, lembretes, marcas, notas } = useEstado(), trecho = trechoDoDia(trechosGuardados({ livros, marcas, notas }), hoje());
  const prox = lembretes.flatMap((l) => { const d = proxima(l); return d ? [{ l, d }] : []; }).sort((a, b) => a.d.getTime() - b.d.getTime())[0];
  const r = resumir(livros, sessoes), dias = paginasPorDia(sessoes), meta = ajustes.metaDiaria;
  const lendo = lendoAgora(livros, sessoes).slice(0, 8);
  const recentes = [...livros].sort((a, b) => b.criadoEm - a.criadoEm).slice(0, 12), favoritos = livros.filter((l) => l.favorito);
  const frase = !livros.length ? 'As estantes esperam o primeiro livro.' : r.hoje >= meta ? 'Meta de hoje cumprida.' : '';

  const secoes: Record<string, ReactNode> = {
    continuar: lendo.length ? (
      <section key="continuar" className="continuar" aria-label="Continuar lendo"><div className="trilho">{lendo.map((l) => (
        <article key={l.id} className="destaque"><button className="destaque-capa" onClick={() => ir(`/livro/${l.id}`)} aria-label={`Abrir ${l.titulo}`}><Livro3D livro={l} /></button>
          <div className="destaque-texto"><h2>{l.titulo}</h2><div className="destaque-num"><strong>{textoPorcentagem(l)}</strong><span>{l.paginas ? `${num(l.paginaAtual)} de ${num(l.paginas)}` : `página ${num(l.paginaAtual)}`}</span></div><Barra livro={l} /><button className="botao claro" onClick={() => (l.arquivo ? ir(`/ler/${l.id}`) : abrirProgresso(l))}>{l.arquivo ? 'Continuar' : 'Registrar'}</button></div></article>))}</div></section>
    ) : (
      <section key="continuar" className="destaque vazio"><div className="destaque-texto"><h2>{livros.length ? 'Nenhum livro em andamento' : 'Comece pela sua estante'}</h2><button className="botao claro" onClick={() => ir(livros.length ? '/biblioteca' : '/adicionar')}>{livros.length ? 'Abrir biblioteca' : 'Adicionar livro'}</button></div></section>),
    foco: <button key="foco" className="cartao convite-foco" onClick={() => ir('/foco')}><Rosacea className="viva" /><span><b>Momento de foco</b><small>Respire antes de ler</small></span><Icone n="seta" t={18} /></button>,
    trecho: trecho && <button key="trecho" className="cartao trecho-dia" aria-label={`Trecho do dia, de ${trecho.livro}`} onClick={() => ir(trecho.rota)}><q>{trecho.texto.replace(/^["“”«»]+|["“”«»]+$/g, '')}</q>{trecho.livro && <small>{trecho.livro}</small>}</button>,
    meta: (
      <button key="meta" className="cartao meta" onClick={() => abrirFolha('meta')}><TinteiroVivo nivel={r.hoje / meta} tam={78} /><span><strong>{num(r.hoje)}<i> de {num(meta)}</i></strong><small>{r.hoje === 1 ? 'página hoje' : 'páginas hoje'}</small><span className="barra grossa" aria-hidden="true"><span style={{ transform: `scaleX(${Math.min(1, r.hoje / meta)})` }} /></span>{ajustes.metaSemanal > 0 && <small className="meta-semana">{num(paginasNaSemana(dias))} de {num(ajustes.metaSemanal)} na semana</small>}</span></button>),
    desafio: <CartaoTrofeu key="desafio" />,
    resumo: (
      <section key="resumo" className="cartao resumo" aria-label="Resumo">{([['Lendo', r.lendo, 'lendo'], ['Lidos', r.concluidos, 'concluido'], ['Quero ler', r.quero, 'quero']] as const).map(([n, v, s]) => <button key={s} onClick={() => ir(`/biblioteca?s=${s}`)}><strong>{num(v)}</strong><small>{n}</small></button>)}<div><strong>{num(r.paginas)}</strong><small>{r.paginas === 1 ? 'Página' : 'Páginas'}</small></div></section>),
    lembretes: prox && <button key="lembretes" className="cartao proximo" onClick={() => ir('/lembretes')}><Icone n="sino" t={20} /><b>{prox.l.titulo}</b><small>{quando(prox.d)}</small></button>,
    recentes: recentes.length > 0 && <Fila key="recentes" titulo="Recentes" livros={recentes} />,
    favoritos: favoritos.length > 0 && <Fila key="favoritos" titulo="Favoritos" livros={favoritos} />,
    atividade: sessoes.length > 0 && (
      <section key="atividade" className="bloco"><h2>Atividade</h2><ul className="cartao atividade">{[...sessoes].sort((a, b) => b.quando - a.quando).slice(0, 3).map((s) => { const l = livros.find((x) => x.id === s.livroId); return l && <li key={s.id}><button onClick={() => ir(`/livro/${l.id}`)}><Capa livro={l} /><span><b>{l.titulo}</b><small>{s.ate > s.de ? nPaginas(s.ate - s.de) : s.ate < s.de ? 'Correção' : s.minutos ? tempoBonito(s.minutos) : 'Mesma página'}</small></span><time>{diaBonito(s.dia)}</time></button></li>; })}</ul></section>),
  };
  return (
    <main className="pagina inicio">{ajustes.novato && <TutorialInicio />}<header className="ola"><button className="ola-avatar" onClick={() => ir('/ajustes')} aria-label="Ajustes"><Avatar tam={48} /></button><h1><small>{saudacao()}</small>{perfil?.nome}</h1><button className="solto" onClick={() => ir('/desafios')} aria-label="Troféus, conquistas e seu dia"><IconeSolido n="desafios" t={22} /></button><button className="solto" onClick={() => ir('/lembretes')} aria-label="Notificações e lembretes"><IconeSolido n="lembretes" t={22} />{prox && <i className="ponto-aviso" />}</button><BotaoTema /></header>
      <div className={`poleiro${ajustes.mascote ? '' : ' so-texto'}`}><section className="semana" aria-label="Sequência"><p><strong>{r.sequencia}</strong> {r.sequencia === 1 ? 'dia seguido' : 'dias seguidos'}{frase && <small>{frase}</small>}</p>
        <ol aria-label="Últimos 7 dias">{[6, 5, 4, 3, 2, 1, 0].map((n) => { const d = somarDias(hoje(), -n), p = dias.get(d) ?? 0; return <li key={d} className={`${p ? 'leu' : ''}${n ? '' : ' hoje'}`} aria-label={`${diaBonito(d)}: ${nPaginas(p)}`}><span aria-hidden="true">{'DSTQQSS'[paraData(d).getDay()]}</span><Icone n="gota" t={20} cheio={!!p} /></li>; })}</ol></section>{ajustes.mascote && <CorvoFalante feliz={r.hoje >= meta} />}</div>
      {ordemInicio(ajustes).filter((s) => !ajustes.secoesOcultas.includes(s)).map((s) => secoes[s])}
    </main>);
}
const Fila = ({ titulo, livros }: { titulo: string; livros: Livro[] }) => <section className="bloco"><h2>{titulo}</h2><div className="trilho fila">{livros.map((l) => <button key={l.id} className="item-capa" aria-label={l.titulo} onClick={() => ir(`/livro/${l.id}`)}><Capa livro={l} /></button>)}</div></section>;

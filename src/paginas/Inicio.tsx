import type { ReactNode } from 'react';
import { useEstado } from '../estado/loja';
import { abrirFolha, ir } from '../nav/rota';
import { ordemInicio } from '../tipos/modelos';
import { proxima, quando } from '../servicos/lembretes';
import { hoje, diaBonito, num, paraData, saudacao, somarDias } from '../servicos/datas';
import { paginasPorDia, resumir, textoPorcentagem } from '../servicos/calculos';
import { Avatar, Barra } from '../componentes/Pecas';
import { Capa } from '../componentes/Capa';
import { Corvo } from '../componentes/Corvo';
import { Icone } from '../componentes/Icone';
import { Tinteiro } from '../componentes/Tinteiro';
import type { Livro, Sessao } from '../tipos/modelos';

const abrirProgresso = (l: Livro) => ir(`/?f=progresso&livro=${l.id}`);
const ultima = (l: Livro, s: Sessao[]) => s.reduce((m, x) => (x.livroId === l.id ? Math.max(m, x.quando) : m), 0) || l.atualizadoEm;

export function Inicio() {
  const { perfil, livros, sessoes, ajustes, lembretes } = useEstado();
  const prox = lembretes.flatMap((l) => { const d = proxima(l); return d ? [{ l, d }] : []; }).sort((a, b) => a.d.getTime() - b.d.getTime())[0];
  const r = resumir(livros, sessoes), dias = paginasPorDia(sessoes), meta = ajustes.metaDiaria;
  const lendo = livros.filter((l) => l.status === 'lendo').sort((a, b) => ultima(b, sessoes) - ultima(a, sessoes));
  const recentes = [...livros].sort((a, b) => b.criadoEm - a.criadoEm).slice(0, 12), favoritos = livros.filter((l) => l.favorito);
  const frase = !livros.length ? 'Sua estante está esperando o primeiro livro.' : r.hoje >= meta ? 'Meta de hoje batida. O resto é prazer.' : r.hoje ? `Faltam ${meta - r.hoje} páginas para a meta de hoje.` : r.sequencia ? `Leia hoje e chegue a ${r.sequencia + 1} dias seguidos.` : lendo[0] ? 'Que tal algumas páginas hoje?' : 'Escolha um livro para começar.';

  const secoes: Record<string, ReactNode> = {
    continuar: lendo.length ? (
      <section key="continuar" className="continuar" aria-label="Continuar lendo"><div className="trilho">{lendo.map((l) => (
        <article key={l.id} className="destaque"><button className="destaque-capa" onClick={() => ir(`/livro/${l.id}`)} aria-label={`Abrir ${l.titulo}`}><Capa livro={l} tam="cheia" /></button>
          <div className="destaque-texto"><small>Continuar lendo</small><h2>{l.titulo}</h2><p>{l.autor}</p><div className="destaque-num"><strong>{textoPorcentagem(l)}</strong><span>{l.paginas ? `página ${num(l.paginaAtual)} de ${num(l.paginas)}` : `página ${num(l.paginaAtual)}`}</span></div><Barra livro={l} /><button className="botao claro" onClick={() => (l.arquivo ? ir(`/ler/${l.id}`) : abrirProgresso(l))}>{l.arquivo ? 'Continuar' : 'Registrar leitura'}</button></div></article>))}</div></section>
    ) : (
      <section key="continuar" className="destaque vazio"><div className="destaque-texto"><h2>{livros.length ? 'Nenhum livro em andamento' : 'Comece pela sua estante'}</h2><p>{livros.length ? 'Abra um livro da biblioteca e mude para “Lendo”.' : 'Cadastre o livro que está na sua cabeceira agora.'}</p><button className="botao claro" onClick={() => ir(livros.length ? '/biblioteca' : '/adicionar')}>{livros.length ? 'Abrir biblioteca' : 'Adicionar livro'}</button></div></section>),
    meta: (
      <section key="meta" className="dupla"><button className="cartao meta" onClick={() => abrirFolha('meta')}><Tinteiro nivel={r.hoje / meta} /><span><small>Meta de hoje</small><strong>{num(r.hoje)}<i> de {num(meta)}</i></strong><small>páginas</small></span></button>
        <div className="cartao sequencia"><small>Sequência</small><strong>{r.sequencia}<i> {r.sequencia === 1 ? 'dia' : 'dias'}</i></strong><ol aria-label="Últimos 7 dias">{[6, 5, 4, 3, 2, 1, 0].map((n) => { const d = somarDias(hoje(), -n), p = dias.get(d) ?? 0; return <li key={d} className={p ? 'leu' : ''} aria-label={`${diaBonito(d)}: ${p} páginas`}><Icone n="gota" t={20} cheio={!!p} /><span>{'DSTQQSS'[paraData(d).getDay()]}</span></li>; })}</ol></div></section>),
    resumo: (
      <section key="resumo" className="resumo" aria-label="Resumo">{([['Lendo', r.lendo, 'lendo', 'livro'], ['Concluídos', r.concluidos, 'concluido', 'ok'], ['Quero ler', r.quero, 'quero', 'marcador']] as const).map(([n, v, s, ic]) => <button key={s} className="cartao" onClick={() => ir(`/biblioteca?s=${s}`)}><Icone n={ic} t={20} /><strong>{num(v)}</strong><small>{n}</small></button>)}<div className="cartao"><Icone n="gota" t={20} /><strong>{num(r.paginas)}</strong><small>{r.paginas === 1 ? 'Página lida' : 'Páginas lidas'}</small></div></section>),
    lembretes: prox && <button key="lembretes" className="cartao proximo" onClick={() => ir('/lembretes')}><span className="linha-icone"><Icone n="sino" t={20} /></span><span><b>{prox.l.titulo}</b><small>{quando(prox.d)}</small></span><Icone n="seta" t={18} /></button>,
    recentes: recentes.length > 0 && <Fila key="recentes" titulo="Últimos adicionados" livros={recentes} />,
    favoritos: favoritos.length > 0 && <Fila key="favoritos" titulo="Favoritos" livros={favoritos} />,
    atividade: sessoes.length > 0 && (
      <section key="atividade" className="bloco"><h2>Atividade recente</h2><ul className="cartao atividade">{[...sessoes].sort((a, b) => b.quando - a.quando).slice(0, 5).map((s) => { const l = livros.find((x) => x.id === s.livroId); return l && <li key={s.id}><button onClick={() => ir(`/livro/${l.id}`)}><Capa livro={l} /><span><b>{l.titulo}</b><small>{s.ate >= s.de ? `${s.ate - s.de} páginas, até a ${s.ate}` : `Correção para a página ${s.ate}`}</small></span><time>{diaBonito(s.dia)}</time></button></li>; })}</ul></section>),
  };
  return (
    <main className="pagina inicio"><header className="ola"><button className="ola-avatar" onClick={() => ir('/ajustes')} aria-label="Perfil e ajustes"><Avatar tam={48} /></button><div><small>{saudacao()},</small><h1>{perfil?.nome}</h1></div><button className="redondo" onClick={() => ir('/lembretes')} aria-label="Metas e lembretes"><Icone n="sino" />{prox && <i className="ponto-aviso" />}</button><button className="redondo" onClick={() => ir('/ajustes')} aria-label="Ajustes"><Icone n="ajustes" /></button></header>
      <div className={`poleiro${ajustes.mascote ? '' : ' so-texto'}`}><p>{frase}</p>{ajustes.mascote && <Corvo pose="curioso" tam={124} />}</div>
      {ordemInicio(ajustes).filter((s) => !ajustes.secoesOcultas.includes(s)).map((s) => secoes[s])}
    </main>);
}
const Fila = ({ titulo, livros }: { titulo: string; livros: Livro[] }) => <section className="bloco"><h2>{titulo}</h2><div className="trilho fila">{livros.map((l) => <button key={l.id} className="item-capa" onClick={() => ir(`/livro/${l.id}`)}><Capa livro={l} /><b>{l.titulo}</b><small>{l.autor}</small></button>)}</div></section>;

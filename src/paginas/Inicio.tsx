import type { ReactNode } from 'react';
import { useEstado } from '../estado/loja';
import { abrirFolha, ir } from '../nav/rota';
import { ordemInicio } from '../tipos/modelos';
import { proxima, quando } from '../servicos/lembretes';
import { hoje, diaBonito, num, saudacao, somarDias } from '../servicos/datas';
import { paginasPorDia, resumir, textoPorcentagem } from '../servicos/calculos';
import { Avatar, Barra } from '../componentes/Pecas';
import { Capa } from '../componentes/Capa';
import { Corvo } from '../componentes/Corvo';
import { Vitral } from '../componentes/Ornamentos';
import { Icone } from '../componentes/Icone';
import { IconeSolido } from '../componentes/IconeSolido';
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
  const frase = !livros.length ? 'As estantes esperam o primeiro livro.' : r.hoje >= meta ? 'Meta de hoje cumprida.' : '';

  const secoes: Record<string, ReactNode> = {
    continuar: lendo.length ? (
      <section key="continuar" className="continuar" aria-label="Continuar lendo"><div className="trilho">{lendo.map((l) => (
        <article key={l.id} className="destaque"><button className="destaque-capa" onClick={() => ir(`/livro/${l.id}`)} aria-label={`Abrir ${l.titulo}`}><Vitral /><Capa livro={l} tam="cheia" /></button>
          <div className="destaque-texto"><h2>{l.titulo}</h2><div className="destaque-num"><strong>{textoPorcentagem(l)}</strong><span>{l.paginas ? `${num(l.paginaAtual)} de ${num(l.paginas)}` : `página ${num(l.paginaAtual)}`}</span></div><Barra livro={l} /><button className="botao claro" onClick={() => (l.arquivo ? ir(`/ler/${l.id}`) : abrirProgresso(l))}>{l.arquivo ? 'Continuar' : 'Registrar leitura'}</button></div></article>))}</div></section>
    ) : (
      <section key="continuar" className="destaque vazio"><div className="destaque-texto"><h2>{livros.length ? 'Nenhum livro em andamento' : 'Comece pela sua estante'}</h2><button className="botao claro" onClick={() => ir(livros.length ? '/biblioteca' : '/adicionar')}>{livros.length ? 'Abrir biblioteca' : 'Adicionar livro'}</button></div></section>),
    meta: (
      <section key="meta" className="dupla"><button className="cartao meta" onClick={() => abrirFolha('meta')}><Tinteiro nivel={r.hoje / meta} /><span><strong>{num(r.hoje)}<i> de {num(meta)}</i></strong><small>páginas hoje</small></span></button>
        <div className="cartao sequencia"><span><strong>{r.sequencia}</strong><small>{r.sequencia === 1 ? 'dia seguido' : 'dias seguidos'}</small></span><ol aria-label="Últimos 7 dias">{[6, 5, 4, 3, 2, 1, 0].map((n) => { const d = somarDias(hoje(), -n), p = dias.get(d) ?? 0; return <li key={d} className={p ? 'leu' : ''} aria-label={`${diaBonito(d)}: ${p} páginas`}><Icone n="gota" t={18} cheio={!!p} /></li>; })}</ol></div></section>),
    resumo: (
      <section key="resumo" className="cartao resumo" aria-label="Resumo">{([['Lendo', r.lendo, 'lendo'], ['Lidos', r.concluidos, 'concluido'], ['Quero ler', r.quero, 'quero']] as const).map(([n, v, s]) => <button key={s} onClick={() => ir(`/biblioteca?s=${s}`)}><strong>{num(v)}</strong><small>{n}</small></button>)}<div><strong>{num(r.paginas)}</strong><small>{r.paginas === 1 ? 'Página' : 'Páginas'}</small></div></section>),
    lembretes: prox && <button key="lembretes" className="cartao proximo" onClick={() => ir('/lembretes')}><Icone n="sino" t={20} /><b>{prox.l.titulo}</b><small>{quando(prox.d)}</small></button>,
    recentes: recentes.length > 0 && <Fila key="recentes" titulo="Recentes" livros={recentes} />,
    favoritos: favoritos.length > 0 && <Fila key="favoritos" titulo="Favoritos" livros={favoritos} />,
    atividade: sessoes.length > 0 && (
      <section key="atividade" className="bloco"><h2>Atividade</h2><ul className="cartao atividade">{[...sessoes].sort((a, b) => b.quando - a.quando).slice(0, 3).map((s) => { const l = livros.find((x) => x.id === s.livroId); return l && <li key={s.id}><button onClick={() => ir(`/livro/${l.id}`)}><Capa livro={l} /><span><b>{l.titulo}</b><small>{s.ate >= s.de ? `${s.ate - s.de} páginas` : 'Correção'}</small></span><time>{diaBonito(s.dia)}</time></button></li>; })}</ul></section>),
  };
  return (
    <main className="pagina inicio"><header className="ola"><button className="ola-avatar" onClick={() => ir('/ajustes?f=perfil')} aria-label="Perfil"><Avatar tam={42} /></button><i /><button className="solto" onClick={() => ir('/lembretes')} aria-label="Metas e lembretes"><IconeSolido n="lembretes" t={22} />{prox && <i className="ponto-aviso" />}</button><button className="solto" onClick={() => ir('/ajustes')} aria-label="Ajustes"><IconeSolido n="ajustes" t={22} /></button></header>
      <div className={`poleiro${ajustes.mascote ? '' : ' so-texto'}`}><div><h1>{saudacao()}, {perfil?.nome}</h1>{frase && <p>{frase}</p>}</div>{ajustes.mascote && <Corvo tam={98} />}</div>
      {ordemInicio(ajustes).filter((s) => !ajustes.secoesOcultas.includes(s)).map((s) => secoes[s])}
    </main>);
}
const Fila = ({ titulo, livros }: { titulo: string; livros: Livro[] }) => <section className="bloco"><h2>{titulo}</h2><div className="trilho fila">{livros.map((l) => <button key={l.id} className="item-capa" aria-label={l.titulo} onClick={() => ir(`/livro/${l.id}`)}><Capa livro={l} /></button>)}</div></section>;

import { calor } from '../servicos/calor';
import { useEffect, useRef, useState, type PointerEvent as PE } from 'react';
import type { Ponto } from '../servicos/calculos';
import { nPaginas, num } from '../servicos/datas';
const teto = (m: number) => { if (m <= 5) return 5; const p = 10 ** Math.floor(Math.log10(m)); return [1, 2, 2.5, 5, 10].map((k) => k * p).find((x) => x >= m)!; };
const Tabela = ({ nome, pontos, unidade }: { nome: string; pontos: Ponto[]; unidade: string }) => <details className="ver-numeros"><summary>Ver números</summary><table><caption className="so-leitor">{nome}</caption><thead><tr><th scope="col">Período</th><th scope="col">{unidade}</th></tr></thead><tbody>{[...pontos].reverse().filter((p) => p.valor).map((p) => <tr key={p.chave}><th scope="row">{p.nome}</th><td>{num(p.valor)}</td></tr>)}</tbody></table></details>;

/** Escolhe o ponto sob o dedo; o valor aparece no topo do gráfico, sem cobrir nada. */
function useDedo(n: number) {
  const [i, setI] = useState<number | null>(null), ref = useRef<HTMLDivElement>(null);
  const de = (e: PE) => { const r = ref.current!.getBoundingClientRect(); setI(Math.max(0, Math.min(n - 1, Math.floor(((e.clientX - r.left) / r.width) * n)))); };
  return { i, ref, props: { onPointerDown: de, onPointerMove: de, tabIndex: 0, onKeyDown: (e: { key: string; preventDefault(): void }) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { e.preventDefault(); setI((x) => Math.max(0, Math.min(n - 1, (x ?? n - 1) + d))); } } } };
}
export function Colunas({ titulo, pontos, meta, unidade = 'Páginas' }: { titulo: string; pontos: Ponto[]; meta?: number; unidade?: string }) {
  const max = teto(Math.max(1, meta ?? 0, ...pontos.map((p) => p.valor))), { i, ref, props } = useDedo(pontos.length), v = i === null ? null : pontos[i], passo = Math.ceil(pontos.length / 8);
  return <section className="cartao grafico"><header><h2>{titulo}</h2><p aria-live="polite">{v ? <><b>{num(v.valor)}</b> em {v.nome}</> : <><b>{num(pontos.reduce((t, p) => t + p.valor, 0))}</b> no período</>}</p></header>
    <div className="colunas" ref={ref} role="group" aria-label={`${titulo}. Use as setas para ver cada valor.`} {...props}><span className="grade-linha" style={{ bottom: '100%' }}><i>{num(max)}</i></span><span className="grade-linha" style={{ bottom: '50%' }}><i>{num(max / 2, 1)}</i></span>{!!meta && <span className="grade-linha linha-meta" style={{ bottom: `${(meta / max) * 100}%` }}><i>meta</i></span>}
      {pontos.map((p, k) => <span key={p.chave} className={`coluna${i === k ? ' vista' : ''}`}><b style={{ height: `${(p.valor / max) * 100}%`, animationDelay: `${k * 9}ms` }} /></span>)}</div>
    <div className="colunas-eixo" aria-hidden="true">{pontos.map((p, k) => <span key={p.chave}>{(pontos.length - 1 - k) % passo === 0 ? p.rotulo : ''}</span>)}</div><Tabela nome={titulo} pontos={pontos} unidade={unidade} /></section>;
}
/** Total acumulado de páginas. */
export function Evolucao({ titulo, pontos }: { titulo: string; pontos: Ponto[] }) {
  let t = 0; const soma = pontos.map((p) => ({ ...p, valor: (t += p.valor) })), max = teto(Math.max(1, t)), n = soma.length, { i, ref, props } = useDedo(n), k = i ?? n - 1, x = (j: number) => ((j + .5) / n) * 100, y = (v: number) => 100 - (v / max) * 100;
  const linha = soma.map((p, j) => `${j ? 'L' : 'M'}${x(j).toFixed(2)} ${y(p.valor).toFixed(2)}`).join('');
  return <section className="cartao grafico"><header><h2>{titulo}</h2><p aria-live="polite"><b>{num(soma[k].valor)}</b> páginas até {soma[k].nome}</p></header>
    <div className="evolucao" ref={ref} role="group" aria-label={`${titulo}. Use as setas para ver cada valor.`} {...props}><span className="grade-linha" style={{ bottom: '100%' }}><i>{num(max)}</i></span><span className="grade-linha" style={{ bottom: '50%' }}><i>{num(max / 2, 1)}</i></span>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path className="area" d={`${linha}L${x(n - 1)} 100L${x(0)} 100z`} /><path className="traco" d={linha} pathLength={1} /></svg>{i !== null && <i className="mira" style={{ left: `${x(k)}%` }} />}<i className="ponto" style={{ left: `${x(k)}%`, top: `${y(soma[k].valor)}%` }} /></div>
    <div className="colunas-eixo" aria-hidden="true">{soma.map((p, j) => <span key={p.chave}>{(n - 1 - j) % Math.ceil(n / 8) === 0 ? p.rotulo : ''}</span>)}</div><Tabela nome={titulo} pontos={soma} unidade="Total" /></section>;
}
export function Barras({ titulo, itens, unidade }: { titulo: string; itens: { nome: string; valor: number }[]; unidade: [string, string] }) {
  const max = Math.max(1, ...itens.map((x) => x.valor));
  return <section className="cartao grafico"><header><h2>{titulo}</h2></header><ul className="barras-h">{itens.map((x) => <li key={x.nome}><span>{x.nome}</span><b>{num(x.valor)} {unidade[x.valor === 1 ? 0 : 1]}</b><i><em style={{ width: `${(x.valor / max) * 100}%` }} /></i></li>)}</ul></section>;
}
/** Calendário das últimas semanas. As cores são sempre as mesmas, para não mudar de sentido com o tema. */
export function Calendario({ pontos, meta }: { pontos: Ponto[]; meta: (dia: string) => number }) {
  const [v, setV] = useState<Ponto | null>(null), rolo = useRef<HTMLDivElement>(null), recorde = Math.max(0, ...pontos.map((p) => p.valor)); useEffect(() => { rolo.current!.scrollLeft = 1e6; }, []);
  return <section className="cartao grafico"><header><h2>Dias de leitura</h2><p aria-live="polite">{v ? <><b>{num(v.valor)}</b> {v.valor === 1 ? 'página' : 'páginas'} em {v.nome}</> : null}</p></header>
    <div className="calendario" ref={rolo}><div>{pontos.map((p) => { const k = calor(p.valor, Math.max(1, meta(p.chave)), recorde); return <button key={p.chave} data-n={k} aria-label={`${p.nome}: ${nPaginas(p.valor)}`} aria-pressed={v?.chave === p.chave} onClick={() => setV(p)} />; })}</div></div>
    <p className="legenda-cal" aria-hidden="true">Menos {[0, 1, 2, 3, 4, 5].map((n) => <i key={n} data-n={n} />)} Mais<span>Amarelo é a meta do dia batida.</span></p></section>;
}

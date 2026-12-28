import { useState } from 'react';
import { avisar, mudarLivro, tentar, useEstado } from '../estado/loja';
import { abrirFolha, fecharFolha } from '../nav/rota';
import { emQueDia, porDiaAte, prever } from '../servicos/avisos';
import { hoje, num } from '../servicos/datas';
import type { Livro } from '../tipos/modelos';
import { Icone } from './Icone';
import { Folha } from './Pecas';
const paginas = (n: number) => `${num(n)} ${n === 1 ? 'página' : 'páginas'} por dia`;
/** Quando o livro termina no ritmo atual e quanto ler para acabar até uma data. */
export function Prazo({ livro: l }: { livro: Livro }) {
  const { sessoes } = useEstado(), dia = hoje(), p = prever(l, sessoes, dia), prazo = l.prazo && l.prazo >= dia ? l.prazo : null, precisa = prazo ? porDiaAte(l, prazo, dia) : null, [x, setX] = useState(prazo ?? ''), cabe = x ? porDiaAte(l, x, dia) : null;
  if (!l.paginas || l.paginaAtual >= l.paginas || l.status === 'concluido' || l.status === 'abandonado') return null;
  const linha = precisa ? <><b>{paginas(precisa)}</b> para terminar {emQueDia(prazo!, dia)}{p && <small>{p.dia <= prazo! ? 'No ritmo atual, dá tempo.' : `No ritmo atual, termina ${emQueDia(p.dia, dia)}.`}</small>}</> : p ? <>No seu ritmo, termina <b>{emQueDia(p.dia, dia)}</b><small>Média de {num(p.porDia, 1)} páginas por dia</small></> : <>Quer terminar até quando?<small>Escolha uma data e veja quanto ler por dia</small></>;
  return <><button className="cartao previsao" onClick={() => { setX(prazo ?? ''); abrirFolha('prazo'); }}><Icone n="agenda" t={22} /><span>{linha}</span><Icone n="seta" t={18} /></button>
    <Folha nome="prazo" titulo="Terminar até"><form className="pilha" onSubmit={(e) => { e.preventDefault(); if (cabe) void tentar(async () => { await mudarLivro(l.id, { prazo: x }); fecharFolha(); avisar('Data marcada'); }); }}><label className="campo"><span>Data</span><input type="date" value={x} min={dia} onChange={(e) => setX(e.currentTarget.value)} /></label><p className="folha-texto" aria-live="polite">{cabe ? <>São <b>{paginas(cabe)}</b>, contando hoje.</> : x ? 'Essa data já passou.' : `Faltam ${num(l.paginas - l.paginaAtual)} páginas.`}</p><button className="botao cor" disabled={!cabe}>Salvar</button>{l.prazo && <button type="button" className="botao texto" onClick={() => void tentar(async () => { await mudarLivro(l.id, { prazo: null }); fecharFolha(); })}>Tirar a data</button>}</form></Folha></>;
}

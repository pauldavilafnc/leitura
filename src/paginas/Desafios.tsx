import { useState } from 'react';
import { useEstado } from '../estado/loja';
import { abrirFolha, fecharFolha, ir, rotaAtual, trocar, useRota } from '../nav/rota';
import { emQueDia } from '../servicos/avisos';
import { ultimoLido } from '../servicos/calculos';
import { hoje, diaBonito, num, paraData, somarDias } from '../servicos/datas';
import { chaveDe, CONQUISTAS, medidas, nivelDe, type Conquista } from '../servicos/desafios';
import { contarSemanas, diasLidos, ganhoEm, PRECISA, proximo, ritmoDaSemana, TROFEUS_SEMANAS, trofeuDe, vezes, type Atual } from '../servicos/jornada';
import type { Dia, TipoDesafio } from '../tipos/modelos';
import { mandarTrofeu } from '../componentes/Entrega';
import { Abas, Cabeca, Folha } from '../componentes/Pecas';
import { Icone } from '../componentes/Icone';
import { Trofeu } from '../componentes/Trofeu';
import { Medalha } from '../componentes/Medalha';
import { tentar } from '../estado/loja';

const semanas = (n: number) => `${num(n)} ${n === 1 ? 'semana' : 'semanas'}`;
/** Semanas, semana aberta e próximo troféu, sempre em dia com as leituras. */
export function useJornada() { const { sessoes, jornada } = useEstado(), dia = hoje(), dias = diasLidos(sessoes), r = contarSemanas(dias, jornada.semanas, dia); return { ...r, p: proximo(r.semanas, r.atual, dia), dia }; }
/** Título e frase da semana: o que falta e até quando. */
export function dizerSemana(a: Atual | null, dia: Dia): [string, string] {
  if (!a) return ['Leia hoje e sua semana começa', `Com ${PRECISA} dias de leitura em 7, ela vale.`]; const r = ritmoDaSemana(a, dia), fecha = emQueDia(a.fim, dia);
  if (a.vale) return a.lidos.length === 7 ? ['Semana perfeita!', 'Você leu todos os dias.'] : ['Esta semana já vale!', dia === a.fim ? 'Amanhã começa outra.' : a.lidos.length + r.restam === 7 ? 'Lendo todos os dias, ela vira perfeita.' : `A próxima começa ${emQueDia(somarDias(a.fim, 1), dia)}.`];
  const f = r.falta === 1 ? 'Falta 1 dia de leitura' : `Faltam ${r.falta} dias de leitura`;
  if (!r.possivel) return ['Esta semana não vai somar', `Sem problema, nada se perde. A próxima começa ${emQueDia(somarDias(a.fim, 1), dia)}.`];
  return [r.decide && !r.leuHoje ? 'Hoje decide a semana' : f, r.decide && !r.leuHoje ? `${f}, e ela fecha ${fecha}.` : `A semana fecha ${fecha}.`];
}
export function DiasDaSemana({ a, dia }: { a: Atual | null; dia: Dia }) {
  const ini = a?.inicio ?? dia; return <ol className={`sete${a?.lidos.length === 7 ? ' perfeita' : ''}`} aria-label={`${a?.lidos.length ?? 0} de ${PRECISA} dias de leitura`}>{[0, 1, 2, 3, 4, 5, 6].map((n) => { const d = somarDias(ini, n), leu = !!a?.lidos.includes(d); return <li key={d} className={`${leu ? 'leu' : d < dia ? 'foi' : ''}${d === dia ? ' hoje' : ''}`} aria-label={`${diaBonito(d)}: ${leu ? 'leu' : d < dia ? 'não leu' : 'em aberto'}`}><span aria-hidden="true">{'DSTQQSS'[paraData(d).getDay()]}</span><i aria-hidden="true">{leu && <Icone n="ok" t={17} />}</i></li>; })}</ol>;
}
/** Cartão da tela inicial. */
export function CartaoTrofeu() {
  const { atual, p, dia } = useJornada(), [t, s] = dizerSemana(atual, dia);
  return <button className="cartao desafio" onClick={() => ir('/desafios')} aria-label={`${p.t.trofeu}, ${p.feitas} de ${semanas(p.t.semanas)}. ${t}`}><Trofeu tipo={p.t.id} parte={p.parte} tam={78} brilho /><span className="desafio-texto"><b>{t}</b><small>{s}</small><DiasDaSemana a={atual} dia={dia} /></span></button>;
}
export function Desafios() {
  const e = useEstado(), { conquistas, livros, sessoes, perfil } = e, { semanas: feitas, atual, p, dia } = useJornada(), { consulta } = useRota(), aba = consulta.get('aba') === 'conquistas' ? 'conquistas' : 'trofeus', [tipo, setTipo] = useState<TipoDesafio>('semana'), [cq, setCq] = useState<Conquista | null>(null);
  const por = (v: string) => { const n = new URLSearchParams(rotaAtual().consulta); if (v === 'conquistas') n.set('aba', v); else n.delete('aba'); const s = n.toString(); trocar('/desafios' + (s ? '?' + s : '')); };
  const m = medidas({ ...e, semanas: feitas }), tenho = CONQUISTAS.filter((c) => nivelDe(c, conquistas)).length, t = trofeuDe(tipo), n = vezes(tipo, feitas.length), quando = ganhoEm(tipo, feitas), [titulo, frase] = dizerSemana(atual, dia), l = ultimoLido(livros, sessoes), noAno = feitas.length % 52;
  const parteDe = (x: { semanas: number }) => Math.min(1, (p.parte * p.t.semanas) / x.semanas);
  return <main className="pagina desafios"><Cabeca titulo="Troféus"><button className="solto" aria-label="Como funciona" onClick={() => abrirFolha('como')}><Icone n="info" /></button></Cabeca>
    <Abas rotulo="Seção" valor={aba} mudar={por} opcoes={[{ id: 'trofeus', nome: 'Troféus' }, { id: 'conquistas', nome: 'Conquistas' }]} />
    {aba === 'trofeus' ? <>
      <section className="proximo-trofeu"><span className="palco-trofeu"><Trofeu tipo={p.t.id} parte={p.parte} tam={188} brilho /></span><h2>{p.t.trofeu}</h2><p><b>{num(p.feitas)}</b> de {semanas(p.t.semanas)}</p><small>Sem pular semana, chega até {emQueDia(p.ate, dia).replace(/^(em|no|na) /, '')}</small></section>
      <section className="cartao semana-cartao" aria-label="Sua semana"><h2>{titulo}</h2><p>{frase}</p><DiasDaSemana a={atual} dia={dia} /><button className="botao cor" onClick={() => ir(!l ? '/biblioteca' : l.arquivo ? `/ler/${l.id}` : `/desafios?f=progresso&livro=${l.id}`)}>{!l ? 'Escolher um livro' : l.arquivo ? 'Ler agora' : 'Registrar leitura'}</button></section>
      <section className="nichos" aria-label="Sua estante de troféus">{TROFEUS_SEMANAS.map((x) => { const g = vezes(x.id, feitas.length); return <button key={x.id} className="nicho" onClick={() => { setTipo(x.id); abrirFolha('trofeu'); }} aria-label={`${x.trofeu}, ${semanas(x.semanas)}${g ? `, ganho ${g} ${g === 1 ? 'vez' : 'vezes'}` : ''}`}><Trofeu tipo={x.id} parte={g ? 1 : parteDe(x)} tam={88} brilho={g > 0} /><span className="nicho-base" aria-hidden="true" />{g > 1 && <i className="nicho-vezes">{g}×</i>}<b>{semanas(x.semanas)}</b></button>; })}</section>
    </> : <><p className="folha-texto centro">{tenho} de {CONQUISTAS.length} brasões</p><div className="brasoes">{CONQUISTAS.map((c) => { const nv = nivelDe(c, conquistas), prox = c.niveis[nv]; return <button key={c.id} className="cartao brasao" onClick={() => { setCq(c); abrirFolha('conquista'); }} aria-label={`${c.nome}, ${nv ? `nível ${nv} de ${c.niveis.length}` : 'ainda não ganha'}`}><Medalha c={c} nivel={nv} /><b>{c.nome}</b>{prox !== undefined ? <><span className="barra" aria-hidden="true"><span style={{ transform: `scaleX(${Math.min(1, m[c.id] / prox)})` }} /></span><small>{num(Math.min(m[c.id], prox))} de {num(prox)}</small></> : <small>Completa</small>}</button>; })}</div></>}
    <Folha nome="trofeu" titulo={t.trofeu}><div className="pilha festa"><span className={`palco-trofeu${n ? ' aceso' : ''}`}><Trofeu tipo={tipo} parte={n ? 1 : parteDe(t)} tam={200} brilho={n > 0} /></span><p className="festa-frase">{t.frase}</p><p className="folha-texto centro">{quando ? `Ganho em ${diaBonito(quando).toLowerCase()}${n > 1 ? `, ${n} vezes` : ''}.` : `${semanas(t.semanas)} de leitura. Faltam ${num(t.semanas - noAno)}.`.replace('Faltam 1.', 'Falta 1.')}</p>{n > 0 ? <button className="botao cor" onClick={() => void tentar(() => mandarTrofeu(tipo, perfil?.nome ?? ''))}>Compartilhar</button> : <button className="botao cor" onClick={fecharFolha}>Fechar</button>}</div></Folha>
    <Folha nome="conquista" titulo={cq?.nome ?? 'Conquista'}>{cq && <div className="pilha festa"><Medalha c={cq} nivel={nivelDe(cq, conquistas)} tam={130} /><ul className="niveis">{cq.niveis.map((x, i) => { const q = conquistas[chaveDe(cq.id, i + 1)]; return <li key={x} className={q ? 'tem' : ''}><Medalha c={cq} nivel={q ? i + 1 : 0} tam={34} /><span><b>{cq.diz(x)}</b><small>{q ? diaBonito(q) : `${num(Math.min(m[cq.id], x))} de ${num(x)}`}</small></span></li>; })}</ul></div>}</Folha>
    <Folha nome="como" titulo="Como funciona"><div className="pilha"><p className="corrido"><b>Leu em 4 dias de 7, a semana vale.</b> É só isso: os troféus vêm das semanas que valeram.</p><ul className="passos"><li>Não precisa iniciar nada. Qualquer livro e qualquer página contam.</li><li>A semana começa no dia em que você lê e fecha 7 dias depois.</li><li>Semana ruim só não soma. Nada volta ao zero.</li><li>O troféu nasce em pedra e vira metal conforme as semanas passam.</li></ul><button className="botao cor" onClick={fecharFolha}>Entendi</button></div></Folha>
  </main>;
}

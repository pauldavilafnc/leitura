import { useState } from 'react';
import { useEstado } from '../estado/loja';
import { abrirFolha, fecharFolha, ir, rotaAtual, trocar, useRota } from '../nav/rota';
import { emQueDia } from '../servicos/avisos';
import { ultimoLido } from '../servicos/calculos';
import { hoje, diaBonito, num, paraData, somarDias } from '../servicos/datas';
import { chaveDe, CONQUISTAS, medidas, nivelDe, type Conquista } from '../servicos/desafios';
import { contarSemanas, diasContados, ganhoEm, PRECISA, proximo, ritmoDaSemana, TROFEUS_SEMANAS, trofeuDe, vezes, type Atual } from '../servicos/jornada';
import type { Dia } from '../tipos/modelos';
import { mandarTrofeu } from '../componentes/Entrega';
import { Abas, Cabeca, Folha } from '../componentes/Pecas';
import { Icone } from '../componentes/Icone';
import { Trofeu } from '../componentes/Trofeu';
import { BotaoRegistro, useRegistro } from '../componentes/Registro';
import type { TipoTrofeu } from '../temas/trofeus';
import { Medalha } from '../componentes/Medalha';
import { tentar } from '../estado/loja';

const foi = (d: Dia) => { const s = diaBonito(d).toLowerCase(); return s === 'hoje' || s === 'ontem' ? s : `em ${s}`; };
const semanas = (n: number) => `${num(n)} ${n === 1 ? 'semana' : 'semanas'}`;
/** Semanas, semana aberta e próximo troféu, sempre em dia com as leituras. */
export function useJornada() { const { sessoes, jornada } = useEstado(), dia = hoje(), dias = diasContados(sessoes, jornada.registro), r = contarSemanas(dias, jornada.semanas, dia); return { ...r, p: proximo(r.semanas, r.atual, dia), dia }; }
/** Título e frase da semana: o que falta e até quando. */
export function dizerSemana(a: Atual | null, dia: Dia): [string, string] {
  if (!a) return ['Leia hoje e sua semana começa', `Com ${PRECISA} dias registrados em 7, ela vale.`]; const r = ritmoDaSemana(a, dia), fecha = emQueDia(a.fim, dia);
  if (a.vale) return a.lidos.length === 7 ? ['Semana perfeita!', 'Você registrou todos os dias.'] : ['Esta semana já vale!', dia === a.fim ? 'Amanhã começa outra.' : a.lidos.length + r.restam === 7 ? 'Registrando todos os dias, ela vira perfeita.' : `A próxima começa ${emQueDia(somarDias(a.fim, 1), dia)}.`];
  const f = r.falta === 1 ? 'Falta 1 dia para valer' : `Faltam ${r.falta} dias para valer`;
  if (!r.possivel) return ['Esta semana não vai somar', `Sem problema, nada se perde. A próxima começa ${emQueDia(somarDias(a.fim, 1), dia)}.`];
  return [r.decide && !r.leuHoje ? 'Hoje decide a semana' : f, r.decide && !r.leuHoje ? `${f}, e ela fecha ${fecha}.` : `A semana fecha ${fecha}.`];
}
export function DiasDaSemana({ a, dia }: { a: Atual | null; dia: Dia }) {
  const ini = a?.inicio ?? dia; return <ol className={`sete${a?.lidos.length === 7 ? ' perfeita' : ''}`} aria-label={`${a?.lidos.length ?? 0} de ${PRECISA} dias registrados`}>{[0, 1, 2, 3, 4, 5, 6].map((n) => { const d = somarDias(ini, n), leu = !!a?.lidos.includes(d); return <li key={d} className={`${leu ? 'leu' : d < dia ? 'foi' : ''}${d === dia ? ' hoje' : ''}`} aria-label={`${diaBonito(d)}: ${leu ? 'registrado' : d < dia ? 'sem registro' : 'em aberto'}`}><span aria-hidden="true">{'DSTQQSS'[paraData(d).getDay()]}</span><i aria-hidden="true">{leu && <Icone n="ok" t={17} />}</i></li>; })}</ol>;
}
/** Cartão da tela inicial. */
export function CartaoTrofeu() {
  const { atual, p, dia } = useJornada(), [t, s] = dizerSemana(atual, dia);
  return <section className="cartao desafio" aria-label="Seu dia"><button className="desafio-abrir" onClick={() => ir('/desafios')} aria-label={`${p.t.trofeu}, ${p.feitas} de ${semanas(p.t.semanas)}. ${t}`}><Trofeu tipo={p.t.id} parte={p.parte} tam={78} brilho /><span className="desafio-texto"><b>{t}</b><small>{s}</small><DiasDaSemana a={atual} dia={dia} /></span></button><BotaoRegistro /><button className="botao ver-premios" onClick={() => ir('/desafios')}><Icone n="trofeu" t={19} />Prêmios e conquistas</button></section>;
}
/** A semana aberta, o botão do dia e, se ainda falta ler, o caminho para o livro. */
export function CartaoSemana() {
  const { livros, sessoes } = useEstado(), { atual, dia } = useJornada(), [titulo, frase] = dizerSemana(atual, dia), r = useRegistro(), l = ultimoLido(livros, sessoes), { caminho } = useRota();
  return <section className="cartao semana-cartao" aria-label="Sua semana"><h2>{titulo}</h2><p>{frase}</p><DiasDaSemana a={atual} dia={dia} />{!r.feito && !r.falta.length && <button className="botao cor" onClick={() => ir(!l ? '/biblioteca' : l.arquivo ? `/ler/${l.id}` : `${caminho}?f=progresso&livro=${l.id}`)}>{!l ? 'Escolher um livro' : l.arquivo ? 'Ler agora' : 'Anotar leitura'}</button>}<BotaoRegistro /></section>;
}
export function Desafios() {
  const e = useEstado(), { conquistas, perfil, jornada } = e, gotas = useRegistro().total, { semanas: feitas, p, dia } = useJornada(), { consulta } = useRota(), aba = consulta.get('aba') === 'conquistas' ? 'conquistas' : 'trofeus', [tipo, setTipo] = useState<TipoTrofeu>('dia'), [cq, setCq] = useState<Conquista | null>(null);
  const por = (v: string) => { const n = new URLSearchParams(rotaAtual().consulta); if (v === 'conquistas') n.set('aba', v); else n.delete('aba'); const s = n.toString(); trocar('/desafios' + (s ? '?' + s : '')); };
  const m = medidas({ ...e, semanas: feitas, registro: jornada.registro }), visiveis = CONQUISTAS.filter((c) => !c.secreta || nivelDe(c, conquistas)), tenho = visiveis.filter((c) => nivelDe(c, conquistas)).length, deDia = tipo === 'dia', t = trofeuDe(deDia ? 'semana' : tipo), n = deDia ? gotas : vezes(tipo, feitas.length), quando = deDia ? jornada.registro?.dias.at(-1) : ganhoEm(tipo, feitas); const noAno = feitas.length % 52;
  const parteDe = (x: { semanas: number }) => Math.min(1, (p.parte * p.t.semanas) / x.semanas);
  return <main className="pagina desafios"><Cabeca titulo="Troféus"><button className="solto" aria-label="Como funciona" onClick={() => abrirFolha('como')}><Icone n="info" /></button></Cabeca>
    <Abas rotulo="Seção" valor={aba} mudar={por} opcoes={[{ id: 'trofeus', nome: 'Troféus' }, { id: 'conquistas', nome: 'Conquistas' }]} />
    {aba === 'trofeus' ? <>
      <section className="proximo-trofeu"><span className="palco-trofeu"><Trofeu tipo={p.t.id} parte={p.parte} tam={188} brilho /></span><h2>{p.t.trofeu}</h2><p><b>{num(p.feitas)}</b> de {semanas(p.t.semanas)}</p><small>Sem pular semana, chega até {emQueDia(p.ate, dia).replace(/^(em|no|na) /, '')}</small></section>
      <CartaoSemana />
      <section className="nichos" aria-label="Sua estante de troféus"><button className="nicho" onClick={() => { setTipo('dia'); abrirFolha('trofeu'); }} aria-label={`Vitral de Bronze, 1 dia${gotas ? `, ganho ${num(gotas)} ${gotas === 1 ? 'vez' : 'vezes'}` : ''}`}><Trofeu tipo="dia" parte={gotas ? 1 : 0} tam={88} brilho={gotas > 0} /><span className="nicho-base" aria-hidden="true" />{gotas > 1 && <i className="nicho-vezes">{num(gotas)}×</i>}<b>1 dia</b></button>{TROFEUS_SEMANAS.map((x) => { const g = vezes(x.id, feitas.length); return <button key={x.id} className="nicho" onClick={() => { setTipo(x.id); abrirFolha('trofeu'); }} aria-label={`${x.trofeu}, ${semanas(x.semanas)}${g ? `, ganho ${g} ${g === 1 ? 'vez' : 'vezes'}` : ''}`}><Trofeu tipo={x.id} parte={g ? 1 : parteDe(x)} tam={88} brilho={g > 0} /><span className="nicho-base" aria-hidden="true" />{g > 1 && <i className="nicho-vezes">{g}×</i>}<b>{semanas(x.semanas)}</b></button>; })}</section>
    </> : <><p className="folha-texto centro">{tenho} de {visiveis.length} brasões</p><div className="brasoes">{visiveis.map((c) => { const nv = nivelDe(c, conquistas), prox = c.niveis[nv]; return <button key={c.id} className="cartao brasao" onClick={() => { setCq(c); abrirFolha('conquista'); }} aria-label={`${c.nome}, ${nv ? `nível ${nv} de ${c.niveis.length}` : 'ainda não ganha'}`}><Medalha c={c} nivel={nv} /><b>{c.nome}</b>{prox !== undefined ? <><span className="barra" aria-hidden="true"><span style={{ transform: `scaleX(${Math.min(1, m[c.id] / prox)})` }} /></span><small>{num(Math.min(m[c.id], prox))} de {num(prox)}</small></> : <small>Completa</small>}</button>; })}</div></>}
    <Folha nome="trofeu" titulo={deDia ? 'Vitral de Bronze' : t.trofeu}><div className="pilha festa"><span className={`palco-trofeu${n ? ' aceso' : ''}`}><Trofeu tipo={tipo} parte={n ? 1 : deDia ? 0 : parteDe(t)} tam={200} brilho={n > 0} /></span><p className="festa-frase">{deDia ? 'Um para cada dia registrado' : t.frase}</p><p className="folha-texto centro">{deDia ? (n ? `${num(n)} ${n === 1 ? 'vitral' : 'vitrais'}. O último ${foi(quando!)}.` : 'Leia um pouco hoje e registre o dia.') : quando ? `Ganho ${foi(quando)}${n > 1 ? `, ${n} vezes` : ''}.` : `${semanas(t.semanas)} de leitura. Faltam ${num(t.semanas - noAno)}.`.replace('Faltam 1.', 'Falta 1.')}</p>{n > 0 ? <button className="botao cor" onClick={() => void tentar(() => mandarTrofeu(tipo, perfil?.nome ?? '', gotas))}>Compartilhar</button> : <button className="botao cor" onClick={fecharFolha}>Fechar</button>}</div></Folha>
    <Folha nome="conquista" titulo={cq?.nome ?? 'Conquista'}>{cq && <div className="pilha festa"><Medalha c={cq} nivel={nivelDe(cq, conquistas)} tam={130} /><ul className="niveis">{cq.niveis.map((x, i) => { const q = conquistas[chaveDe(cq.id, i + 1)]; return <li key={x} className={q ? 'tem' : ''}><Medalha c={cq} nivel={q ? i + 1 : 0} tam={34} /><span><b>{cq.diz(x)}</b><small>{q ? diaBonito(q) : `${num(Math.min(m[cq.id], x))} de ${num(x)}`}</small></span></li>; })}</ul></div>}</Folha>
    <Folha nome="como" titulo="Como funciona"><div className="pilha"><p className="corrido"><b>Leia um pouco e registre o dia.</b> Cada dia registrado vale um Vitral de Bronze.</p><ul className="passos"><li>O botão libera quando você lê no app ou anota a leitura de um livro de papel.</li><li>Com 4 dias registrados em 7, a semana vale. As semanas dão os troféus maiores.</li><li>Esqueceu de registrar? A leitura de ontem ainda vale hoje.</li><li>Semana ruim só não soma. Nada volta ao zero.</li><li>O troféu nasce em pedra e vira metal conforme as semanas passam.</li></ul><button className="botao cor" onClick={fecharFolha}>Entendi</button></div></Folha>
  </main>;
}

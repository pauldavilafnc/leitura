import { useState } from 'react';
import { useEstado } from '../estado/loja';
import { abrirFolha, fecharFolha, ir, rotaAtual, trocar, useRota } from '../nav/rota';
import { hoje, diaBonito, nPaginas, num } from '../servicos/datas';
import { abertos, andamento, chaveDe, CONQUISTAS, ganhos, medidas, nivelDe, TIPOS, tipoDe, type Andamento, type Conquista } from '../servicos/desafios';
import type { Desafio, TipoDesafio } from '../tipos/modelos';
import { Abas, Cabeca, Folha } from '../componentes/Pecas';
import { Icone } from '../componentes/Icone';
import { Trofeu } from '../componentes/Trofeu';
import { Medalha } from '../componentes/Medalha';

export const faltam = (n: number) => (n <= 1 ? 'Último dia' : `Faltam ${num(n)} dias`);
/** Uma frase honesta sobre o ritmo. */
export function ritmoEmTexto(a: Andamento, d: Desafio): string {
  return a.situacao === 'folga' ? 'Você está adiantado' : a.situacao === 'ritmo' ? 'No ritmo certo' : a.situacao === 'apertado' ? `Um pouco atrás: ${num(a.precisa)} min por dia resolvem` : a.situacao === 'dificil' ? 'Ficou apertado. Vale ajustar os livros' : a.situacao === 'encerrado' ? 'O prazo terminou' : `${tipoDe(d.tipo).trofeu} na estante`;
}
export function CartaoDesafio({ d, a }: { d: Desafio; a: Andamento }) {
  const t = tipoDe(d.tipo), h = a.hoje, ok = !!h && h.lidas >= h.paginas;
  return <button className="cartao desafio" onClick={() => ir(`/desafio/${d.id}`)} aria-label={`Desafio ${t.nome.toLowerCase()}, ${Math.floor(a.parte * 100)}% completo`}>
    <Trofeu tipo={d.tipo} parte={a.parte} tam={92} /><span className="desafio-texto"><small>Desafio {t.nome.toLowerCase()}</small><b>{t.trofeu}</b><span className="barra" aria-hidden="true"><span style={{ transform: `scaleX(${a.parte})` }} /></span>
      <span className="desafio-hoje">{h ? (h.livre ? 'Hoje é seu dia livre' : ok ? 'Leitura de hoje feita' : `Hoje: ${nPaginas(h.paginas - h.lidas)}`) : ''}</span><small>{faltam(a.faltamDias)}</small></span></button>;
}
export function Desafios() {
  const e = useEstado(), { desafios, livros, sessoes, conquistas } = e, { consulta } = useRota(), aba = consulta.get('aba') === 'conquistas' ? 'conquistas' : 'desafios', dia = hoje(), vivos = abertos(desafios, dia), [tipo, setTipo] = useState<TipoDesafio>('semana'), [cq, setCq] = useState<Conquista | null>(null);
  const por = (v: string) => { const n = new URLSearchParams(rotaAtual().consulta); if (v === 'conquistas') n.set('aba', v); else n.delete('aba'); const s = n.toString(); trocar('/desafios' + (s ? '?' + s : '')); };
  const m = medidas(e), tenho = CONQUISTAS.filter((c) => nivelDe(c, conquistas)).length, velhos = desafios.filter((d) => !vivos.includes(d)).sort((a, b) => (a.fim < b.fim ? 1 : -1)), t = tipoDe(tipo), n = ganhos(desafios, tipo), vivo = vivos.find((d) => d.tipo === tipo);
  return <main className="pagina desafios"><Cabeca titulo="Desafios"><button className="solto" aria-label="Como funciona" onClick={() => abrirFolha('como')}><Icone n="info" /></button></Cabeca>
    <Abas rotulo="Seção" valor={aba} mudar={por} opcoes={[{ id: 'desafios', nome: 'Troféus' }, { id: 'conquistas', nome: 'Conquistas' }]} />
    {aba === 'desafios' ? <>
      {vivos.map((d) => <CartaoDesafio key={d.id} d={d} a={andamento(d, livros, sessoes, dia)} />)}
      <section className="estante-trofeus" aria-label="Seus troféus">{!vivos.length && <p className="folha-texto centro">Escolha um troféu. Ele começa em pedra e vira metal conforme você lê.</p>}
        <div className="nichos">{TIPOS.map((x) => { const g = ganhos(desafios, x.id), v = vivos.find((d) => d.tipo === x.id); return <button key={x.id} className="nicho" onClick={() => { setTipo(x.id); abrirFolha('trofeu'); }} aria-label={`${x.trofeu}, desafio ${x.nome.toLowerCase()}${g ? `, ganho ${g} ${g === 1 ? 'vez' : 'vezes'}` : v ? ', em andamento' : ''}`}><Trofeu tipo={x.id} parte={g ? 1 : v ? andamento(v, livros, sessoes, dia).parte : 0} tam={88} brilho={g > 0} /><span className="nicho-base" aria-hidden="true" />{g > 1 && <i className="nicho-vezes">{g}×</i>}<b>{x.nome}</b><small>{x.prazo}</small></button>; })}</div></section>
      {velhos.length > 0 && <section className="bloco"><h2>Histórico</h2><ul className="cartao lista velhos">{velhos.map((d) => { const a = andamento(d, livros, sessoes, dia); return <li key={d.id}><button onClick={() => ir(`/desafio/${d.id}`)}><Trofeu tipo={d.tipo} parte={d.ganhoEm ? 1 : a.parte} tam={44} /><span className="lista-texto"><b>{tipoDe(d.tipo).trofeu}</b><small>{d.ganhoEm ? `Ganho em ${diaBonito(d.ganhoEm).toLowerCase()}` : `${a.feitos} de ${d.itens.length} ${d.itens.length === 1 ? 'livro' : 'livros'}`}</small></span><Icone n="seta" t={18} /></button></li>; })}</ul></section>}
    </> : <><p className="folha-texto centro">{tenho} de {CONQUISTAS.length} brasões</p><div className="brasoes">{CONQUISTAS.map((c) => { const nv = nivelDe(c, conquistas), prox = c.niveis[nv]; return <button key={c.id} className="cartao brasao" onClick={() => { setCq(c); abrirFolha('conquista'); }} aria-label={`${c.nome}, ${nv ? `nível ${nv} de ${c.niveis.length}` : 'ainda não ganha'}`}><Medalha c={c} nivel={nv} /><b>{c.nome}</b>{prox !== undefined ? <><span className="barra" aria-hidden="true"><span style={{ transform: `scaleX(${Math.min(1, m[c.id] / prox)})` }} /></span><small>{num(Math.min(m[c.id], prox))} de {num(prox)}</small></> : <small>Completa</small>}</button>; })}</div></>}
    <Folha nome="trofeu" titulo={t.trofeu}><div className="pilha festa"><span className={`palco-trofeu${n ? ' aceso' : ''}`}><Trofeu tipo={tipo} parte={n ? 1 : vivo ? andamento(vivo, livros, sessoes, dia).parte : 0} tam={190} brilho={n > 0} /></span><p className="festa-frase">{t.frase}</p><p className="folha-texto centro">Desafio {t.nome.toLowerCase()}, {t.prazo}.{n > 0 && ` Você já ganhou ${n} ${n === 1 ? 'vez' : 'vezes'}.`}</p>{vivo ? <button className="botao cor" onClick={() => trocar(`/desafio/${vivo.id}`)}>Ver desafio em andamento</button> : <button className="botao cor" onClick={() => trocar(`/desafio/novo?t=${tipo}`)}>Montar desafio</button>}</div></Folha>
    <Folha nome="conquista" titulo={cq?.nome ?? 'Conquista'}>{cq && <div className="pilha festa"><Medalha c={cq} nivel={nivelDe(cq, conquistas)} tam={130} /><ul className="niveis">{cq.niveis.map((x, i) => { const q = conquistas[chaveDe(cq.id, i + 1)]; return <li key={x} className={q ? 'tem' : ''}><Medalha c={cq} nivel={q ? i + 1 : 0} tam={34} /><span><b>{cq.diz(x)}</b><small>{q ? diaBonito(q) : `${num(Math.min(m[cq.id], x))} de ${num(x)}`}</small></span></li>; })}</ul></div>}</Folha>
    <Folha nome="como" titulo="Como funciona"><div className="pilha"><ol className="passos"><li>Escolha um troféu. Cada um tem um prazo, de uma semana a um ano.</li><li>Diga quanto tempo pode ler por dia.</li><li>Escolha livros da sua estante ou peça sugestões por gênero.</li><li>O Ravenhall calcula, pelo seu ritmo, quando cada livro termina e avisa se não couber.</li><li>Leia normalmente. As páginas contam sozinhas, no leitor ou quando você registra um livro de papel.</li></ol><p className="corrido">Terminou todos no prazo? O troféu é seu para sempre. Não deu? Nada se perde: suas páginas continuam contando e dá para tentar de novo com o que faltou.</p><button className="botao cor" onClick={fecharFolha}>Entendi</button></div></Folha>
  </main>;
}

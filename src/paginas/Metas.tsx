import { useState } from 'react';
import { avisar, excluirLembrete, novoId, salvarLembrete, tentar, useEstado } from '../estado/loja';
import { abrirFolha, fecharFolha, ir } from '../nav/rota';
import type { Lembrete } from '../tipos/modelos';
import { arquivoAgenda, DIAS, linkAgenda, proxima, resumoDias } from '../servicos/lembretes';
import { andamento } from '../servicos/desafios';
import { paginasNaSemana, paginasPorDia } from '../servicos/calculos';
import { diaBonito, hoje, num } from '../servicos/datas';
import { salvarArquivo } from '../servicos/aparelho';
import { Cabeca, Folha } from '../componentes/Pecas';
import { TinteiroVivo } from '../componentes/Tinteiro';
import { Permissao } from '../componentes/Permissao';
import { Icone } from '../componentes/Icone';

export function Metas() {
  const { lembretes, sessoes, ajustes, livros, desafios } = useEstado(), planos = [...desafios].sort((a, b) => (a.fim < b.fim ? 1 : -1)), [ed, setEd] = useState<Lembrete | null>(null), dias = paginasPorDia(sessoes), dia = dias.get(hoje()) ?? 0, semana = paginasNaSemana(dias);
  const abrir = (l?: Lembrete) => { setEd(l ?? { id: novoId(), titulo: 'Hora de ler', hora: '21:00', dias: [0, 1, 2, 3, 4, 5, 6], ativo: true, avisadoEm: null, criadoEm: Date.now() }); abrirFolha('lembrete'); };
  const ordem = [...lembretes].sort((a, b) => a.hora.localeCompare(b.hora));
  return (
    <main className="pagina metas"><Cabeca titulo="Metas" />
      <button className="cartao metas-topo" aria-label="Mudar metas" onClick={() => abrirFolha('meta')}><TinteiroVivo nivel={dia / ajustes.metaDiaria} tam={104} /><span className="metas-num"><strong>{num(dia)}<i> de {num(ajustes.metaDiaria)} hoje</i></strong>{ajustes.metaSemanal ? <><strong>{num(semana)}<i> de {num(ajustes.metaSemanal)} na semana</i></strong><span className="barra" role="progressbar" aria-label="Meta da semana" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, Math.floor((semana / ajustes.metaSemanal) * 100))}><span style={{ transform: `scaleX(${Math.min(1, semana / ajustes.metaSemanal)})` }} /></span></> : <strong>{num(semana)}<i> na semana</i></strong>}</span><Icone n="lapis" t={18} /></button>
      <header className="titulo-linha"><h2>Lembretes</h2><button className="redondo cheio" aria-label="Novo" onClick={() => abrir()}><Icone n="mais" /></button></header>
      {ordem.length ? <ul className="cartao lista-lembretes">{ordem.map((l) => { const p = proxima(l); return <li key={l.id} className={l.ativo ? '' : 'parado'}><button className="lembrete" onClick={() => abrir(l)}><strong>{l.hora}</strong><span><b>{l.titulo}</b><small>{p ? resumoDias(l.dias) : 'Desligado'}</small></span></button><button role="switch" aria-checked={l.ativo} aria-label={`${l.titulo}, ${l.hora}`} className="so-chave" onClick={() => void tentar(() => salvarLembrete({ ...l, ativo: !l.ativo }))}><span className="chave" /></button></li>; })}</ul>
        : <div className="nada"><p>Nenhum lembrete.</p></div>}
      {ordem.length > 0 && <Permissao />}
      <button className="botao texto" onClick={() => ir('/ajustes/avisos')}>Outras notificações</button>
      <header className="titulo-linha"><h2>Plano de leitura</h2><button className="redondo cheio" aria-label="Novo plano" onClick={() => ir('/plano/novo')}><Icone n="mais" /></button></header>
      {planos.length ? <ul className="cartao planos">{planos.map((d) => { const a = andamento(d, livros, sessoes, hoje()); return <li key={d.id}><button className="linha" onClick={() => ir(`/plano/${d.id}`)}><span className="linha-texto"><b>{d.itens.length === 1 ? d.itens[0].titulo : `${d.itens.length} livros`}</b><small>{d.ganhoEm ? 'Cumprido' : a.situacao === 'encerrado' ? 'Prazo encerrado' : `Até ${diaBonito(d.fim).toLowerCase()}`}</small></span><b>{Math.floor(a.parte * 100)}%</b><Icone n="seta" t={18} /></button></li>; })}</ul> : <p className="folha-texto">Quer terminar certos livros até uma data? Monte um plano e veja quanto ler por dia.</p>}
      <Folha nome="lembrete" titulo={ed && lembretes.some((l) => l.id === ed.id) ? 'Editar lembrete' : 'Novo lembrete'}>{ed ? <Editar key={ed.id} l={ed} existe={lembretes.some((l) => l.id === ed.id)} /> : <p className="folha-texto">Escolha um lembrete na lista.</p>}</Folha>
    </main>);
}
function Editar({ l, existe }: { l: Lembrete; existe: boolean }) {
  const [x, setX] = useState(l), certo = x.dias.length > 0 && !!x.hora && !!x.titulo.trim(), pronto = (): Lembrete => { const agora = new Date(), [h, m] = x.hora.split(':').map(Number); return { ...x, titulo: x.titulo.trim(), ativo: existe ? x.ativo : true, avisadoEm: agora.getHours() * 60 + agora.getMinutes() >= h * 60 + m ? hoje() : null }; };
  return <div className="pilha"><label className="campo"><span>Mensagem</span><input value={x.titulo} maxLength={80} onChange={(e) => setX({ ...x, titulo: e.currentTarget.value })} /></label><label className="campo"><span>Horário</span><input type="time" className="hora" value={x.hora} onChange={(e) => setX({ ...x, hora: e.currentTarget.value })} /></label>
    <div className="campo"><span>Dias</span><div className="dias" role="group" aria-label="Dias da semana">{DIAS.map((d, i) => <button key={d} aria-pressed={x.dias.includes(i)} onClick={() => setX({ ...x, dias: x.dias.includes(i) ? x.dias.filter((k) => k !== i) : [...x.dias, i].sort() })}>{d}</button>)}</div></div>
    <button className="botao cor" disabled={!certo} onClick={() => void tentar(async () => { await salvarLembrete(pronto()); fecharFolha(); avisar('Lembrete salvo'); })}>Salvar</button>
    {certo && <div className="lado-a-lado"><a className="botao vidro" href={linkAgenda(x)} target="_blank" rel="noopener noreferrer"><Icone n="agenda" t={18} />Google Agenda</a><button className="botao vidro" onClick={() => void tentar(() => salvarArquivo('lembrete-de-leitura.ics', arquivoAgenda(x)))}><Icone n="baixar" t={18} />Outra agenda</button></div>}
    {existe && <button className="botao texto perigosa" onClick={() => void tentar(async () => { await excluirLembrete(l.id); fecharFolha(); avisar('Lembrete excluído', 'ok', { nome: 'Desfazer', fazer: () => void tentar(() => salvarLembrete(l)) }); })}>Excluir lembrete</button>}</div>;
}

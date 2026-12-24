import { useState, useSyncExternalStore } from 'react';
import { avisar, excluirLembrete, novoId, salvarLembrete, tentar, useEstado } from '../estado/loja';
import { abrirFolha, fecharFolha } from '../nav/rota';
import type { Lembrete } from '../tipos/modelos';
import { arquivoAgenda, DIAS, linkAgenda, pedirPermissao, permissao, proxima, quando, resumoDias, testar } from '../servicos/lembretes';
import { paginasNaSemana, paginasPorDia } from '../servicos/calculos';
import { hoje, num } from '../servicos/datas';
import { salvarArquivo } from '../servicos/aparelho';
import { Folha } from '../componentes/Pecas';
import { Tinteiro } from '../componentes/Tinteiro';
import { Corvo } from '../componentes/Corvo';
import { Icone } from '../componentes/Icone';
const ouvintes = new Set<() => void>();
const usePermissao = () => useSyncExternalStore((f) => { ouvintes.add(f); return () => ouvintes.delete(f); }, permissao);

export function Metas() {
  const { lembretes, sessoes, ajustes } = useEstado(), [ed, setEd] = useState<Lembrete | null>(null), perm = usePermissao(), dias = paginasPorDia(sessoes), dia = dias.get(hoje()) ?? 0, semana = paginasNaSemana(dias);
  const abrir = (l?: Lembrete) => { setEd(l ?? { id: novoId(), titulo: 'Hora de ler', hora: '21:00', dias: [0, 1, 2, 3, 4, 5, 6], ativo: true, avisadoEm: null, criadoEm: Date.now() }); abrirFolha('lembrete'); };
  const ordem = [...lembretes].sort((a, b) => a.hora.localeCompare(b.hora));
  return (
    <main className="pagina metas"><h1 className="titulo-pagina">Metas e lembretes</h1>
      <button className="cartao metas-topo" onClick={() => abrirFolha('meta')}><Tinteiro nivel={dia / ajustes.metaDiaria} tam={104} /><span className="metas-num"><small>Hoje</small><strong>{num(dia)}<i> de {num(ajustes.metaDiaria)} páginas</i></strong><small>Esta semana</small>{ajustes.metaSemanal ? <><strong>{num(semana)}<i> de {num(ajustes.metaSemanal)} páginas</i></strong><span className="barra" role="progressbar" aria-label="Meta da semana" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, Math.floor((semana / ajustes.metaSemanal) * 100))}><span style={{ transform: `scaleX(${Math.min(1, semana / ajustes.metaSemanal)})` }} /></span></> : <strong>{num(semana)}<i> páginas, sem meta</i></strong>}<span className="falso-link">Mudar metas</span></span></button>
      <header className="titulo-linha"><h2>Lembretes</h2><button className="botao cor" onClick={() => abrir()}><Icone n="mais" t={20} />Novo</button></header>
      {ordem.length ? <ul className="cartao lista-lembretes">{ordem.map((l) => { const p = proxima(l); return <li key={l.id} className={l.ativo ? '' : 'parado'}><button className="lembrete" onClick={() => abrir(l)}><strong>{l.hora}</strong><span><b>{l.titulo}</b><small>{resumoDias(l.dias)}{p && `. ${quando(p)}`}</small></span></button><button role="switch" aria-checked={l.ativo} aria-label={`${l.titulo}, ${l.hora}`} className="so-chave" onClick={() => void tentar(() => salvarLembrete({ ...l, ativo: !l.ativo }))}><span className="chave" /></button></li>; })}</ul>
        : <div className="nada">{ajustes.mascote && <Corvo pose="busto" tam={150} />}<p>Escolha um horário e eu chamo você para ler.</p></div>}
      {ordem.length > 0 && <section className="cartao pilha aviso-perm"><h2>Como os avisos chegam</h2>
        {perm === 'granted' ? <><p className="folha-texto">Notificações liberadas. Elas chegam na hora enquanto o aplicativo estiver aberto ou em segundo plano.</p><button className="botao vidro" onClick={() => void testar().then((ok) => { if (!ok) avisar('O celular não mostrou o aviso. Confira as notificações nas configurações do Android.', 'erro'); })}>Testar notificação</button></>
          : perm === 'denied' ? <p className="folha-texto">As notificações estão bloqueadas para este site. Para liberar, abra as permissões do site no navegador. Enquanto isso, o lembrete aparece dentro do aplicativo.</p>
          : perm === 'sem' ? <p className="folha-texto">Este navegador não tem notificações. O lembrete aparece dentro do aplicativo.</p>
          : <><p className="folha-texto">Para avisar fora do aplicativo, o celular precisa da sua permissão.</p><button className="botao cor" onClick={() => void pedirPermissao().then((r) => { ouvintes.forEach((f) => f()); if (r !== 'granted') avisar('Sem a permissão, o lembrete aparece só dentro do aplicativo'); })}>Permitir notificações</button></>}
        <p className="folha-texto">Com o aplicativo fechado, o Android pode atrasar ou não entregar. Para não falhar, abra um lembrete e coloque na agenda do celular.</p></section>}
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

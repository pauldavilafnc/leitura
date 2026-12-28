import { ajustar, useEstado } from '../estado/loja';
import { ir } from '../nav/rota';
import { horaDeLer, horaEscrita } from '../servicos/avisos';
import { android } from '../servicos/nativo';
import { TIPOS_AVISO, type Avisos } from '../tipos/modelos';
import { Chave, Linha } from './Pecas';
import { Permissao } from './Permissao';
/** Ajustes > Notificações. */
export function Notificacoes() {
  const { ajustes: { avisos: a }, sessoes, lembretes } = useEstado(), h = horaDeLer(sessoes), mudar = (p: Partial<Avisos>) => void ajustar({ avisos: { ...a, ...p } }), ativos = lembretes.filter((l) => l.ativo).length;
  return <><Permissao />
    <section className="grupo"><div className="cartao"><Linha icone="sino" nome="Lembretes com hora marcada" ajuda={ativos ? `${ativos} ${ativos === 1 ? 'ligado' : 'ligados'}` : 'Nenhum'} fazer={() => ir('/lembretes')} /><Chave nome="Avisos automáticos" ajuda="No máximo um por dia, além do trecho e do desafio" valor={a.ativos} mudar={(ativos) => mudar({ ativos })} /></div></section>
    {a.ativos && <section className="grupo"><h2>Quais receber</h2><div className="cartao">{TIPOS_AVISO.map((t) => <div key={t.id} className="aviso-tipo"><Chave nome={t.nome} ajuda={t.id === 'hora' ? (h.conhecida ? `Perto das ${horaEscrita(h.min)}, quando você costuma ler, se faltar cumprir a meta` : `Às ${horaEscrita(h.min)}, até eu aprender seu horário, se faltar cumprir a meta`) : t.ajuda} valor={a.tipos[t.id] !== false} mudar={(v) => mudar({ tipos: { ...a.tipos, [t.id]: v } })} />
      {t.id === 'volta' && a.tipos.volta !== false && <div className="linha-bloco"><div className="opcoes" role="group" aria-label="Dias sem ler até o primeiro recado">{[2, 3, 5, 7].map((n) => <button key={n} aria-pressed={a.voltaDias === n} onClick={() => mudar({ voltaDias: n })}>{n} dias</button>)}</div></div>}</div>)}</div></section>}
    {!android && <p className="nota-conta">No site, os avisos só chegam enquanto ele estiver aberto em segundo plano. No aplicativo, chegam mesmo com ele fechado.</p>}</>;
}

import type { Narrador } from '../servicos/voz';
import type { PrefsLeitor } from '../leitor/tipos';
import { num } from '../servicos/datas';
import { Icone } from './Icone';
const RITMOS = [.8, 1, 1.2, 1.5, 1.8, 2.2];
/** Barra que acompanha a leitura em voz alta. */
export function BarraVoz({ n, tocar, fechar, ajustes }: { n: Narrador; tocar: () => void; fechar: () => void; ajustes: () => void }) {
  return <div className="leitor-voz" role="group" aria-label="Leitura em voz alta"><button onClick={ajustes} aria-label={`Ajustar a voz, velocidade ${num(n.ritmo, 1)}`}>{num(n.ritmo, 1)}×</button><button onClick={() => n.pular(-1)} aria-label="Frase anterior"><Icone n="anterior" /></button><button className="voz-tocar" onClick={tocar} aria-label={n.tocando ? 'Pausar' : 'Continuar ouvindo'}><Icone n={n.tocando ? 'pausa' : 'play'} t={26} cheio /></button><button onClick={() => n.pular(1)} aria-label="Próxima frase"><Icone n="proxima" /></button><button onClick={fechar} aria-label="Parar de ouvir"><Icone n="fechar" /></button></div>;
}
/** Velocidade, voz e quando parar. */
export function PainelVoz({ n, prefs, mudar, capitulos }: { n: Narrador; prefs: PrefsLeitor; mudar: (p: Partial<PrefsLeitor>) => void; capitulos: boolean }) {
  const paradas: [string, string][] = [['nada', 'Não parar'], ['15', '15 min'], ['30', '30 min'], ['60', '1 hora'], ...(capitulos ? [['capitulo', 'Fim do capítulo'] as [string, string]] : [])];
  const atual = typeof n.ate === 'number' ? String(n.ate) : n.ate;
  return <div className="pilha"><div className="campo"><span>Velocidade</span><div className="opcoes" role="group" aria-label="Velocidade">{RITMOS.map((r) => <button key={r} aria-pressed={prefs.vozRitmo === r} onClick={() => mudar({ vozRitmo: r })}>{num(r, 1)}×</button>)}</div></div>
    {n.vozes.length > 1 && <div className="campo"><span>Voz</span><div className="opcoes" role="group" aria-label="Voz">{n.vozes.slice(0, 8).map((v, i) => <button key={v.id} aria-pressed={n.vozAtual === v.id} onClick={() => mudar({ voz: v.id })}>Voz {i + 1}{v.rede && <small> internet</small>}</button>)}</div></div>}
    <div className="campo"><span>Parar sozinho</span><div className="opcoes" role="group" aria-label="Parar sozinho">{paradas.map(([k, t]) => <button key={k} aria-pressed={atual === k} onClick={() => n.dormir(k === 'nada' || k === 'capitulo' ? k : Number(k))}>{t}</button>)}</div>{n.restam > 0 && <small>{n.restam === 1 ? 'Falta 1 minuto' : `Faltam ${n.restam} minutos`}</small>}</div></div>;
}

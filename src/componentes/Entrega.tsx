import { useEffect, useRef, useState } from 'react';
import { avisar, comemorar, tentar, useEstado } from '../estado/loja';
import { ir } from '../nav/rota';
import { salvarArquivo, vibrar } from '../servicos/aparelho';
import { desenharTrofeu } from '../servicos/cartao';
import { enviarImagem, podeEnviarImagem } from '../servicos/enviar';
import { novosTrofeus, trofeuDe, type Trofeu as Dados } from '../servicos/jornada';
import { movimentoLigado } from '../temas/aplicar';
import type { TipoTrofeu } from '../temas/trofeus';
import { Trofeu } from './Trofeu';

const resumo = (t: Dados) => (t.semanas === 1 ? '1 semana de leitura' : `${t.semanas} semanas de leitura`);
export async function mandarTrofeu(tipo: TipoTrofeu, nome: string, dias = 0) { const t = tipo === 'dia' ? { id: tipo, trofeu: 'Vitral de Bronze', artigo: 'o' as const, frase: 'Um dia de leitura' } : trofeuDe(tipo), b = await desenharTrofeu(t, nome, 'semanas' in t ? resumo(t) : dias === 1 ? '1 dia registrado' : `${dias} dias registrados`), arq = `trofeu-${tipo}.jpg`; if (podeEnviarImagem()) await enviarImagem(arq, b); else if (await salvarArquivo(arq, b)) avisar('Imagem salva'); }
/** A hora do troféu: a pedra racha em luz e vira metal. Aparece uma vez por troféu, fora do leitor; se vierem vários juntos, mostra o maior. */
export function Entrega() {
  const { jornada, perfil } = useEstado(), novos = novosTrofeus(jornada.visto, jornada.semanas.length), t = novos[novos.length - 1];
  return t ? <Cerimonia key={jornada.semanas.length} t={t} junto={novos.length - 1} nome={perfil?.nome ?? ''} /> : null;
}
function Cerimonia({ t, junto, nome }: { t: Dados; junto: number; nome: string }) {
  const ref = useRef<HTMLDialogElement>(null), [aceso, setAceso] = useState(!movimentoLigado());
  useEffect(() => { const x = ref.current!; if (!x.open) x.showModal(); x.querySelector<HTMLElement>('.entrega-corpo')?.focus(); document.documentElement.style.overflow = 'hidden'; const a = setTimeout(() => { setAceso(true); vibrar(40); }, aceso ? 0 : 1300); return () => { clearTimeout(a); x.close(); document.documentElement.style.overflow = ''; }; }, []);
  const guardar = (abrir: boolean) => void tentar(async () => { await comemorar(); if (abrir) ir('/desafios'); });
  return <dialog ref={ref} className={`entrega${aceso ? ' acesa' : ''}`} aria-label="Troféu conquistado" onCancel={(e) => { e.preventDefault(); guardar(false); }}>
    <span className="entrega-ceu" aria-hidden="true"><span className="entrega-raios" /></span><div className="entrega-corpo" tabIndex={-1}><p>{t.frase}</p>
      <span className="entrega-palco"><span className="entrega-pedra"><Trofeu tipo={t.id} parte={0} tam={250} /></span><span className="entrega-metal"><Trofeu tipo={t.id} parte={1} tam={250} brilho /></span><span className="entrega-clarao" aria-hidden="true" />{Array.from({ length: 14 }, (_, i) => <i key={i} className="confete" style={{ '--a': `${i * 25.7 + (i % 3) * 9}deg`, '--d': `${130 + (i * 37) % 80}px`, '--c': ['#ffd66b', '#fff', '#c58bff', '#ff9d6b'][i % 4], animationDelay: `${(i % 4) * .05}s` } as never} />)}</span>
      <h2>{t.trofeu}</h2><p className="entrega-resumo">{resumo(t)}{junto > 0 && `, e mais ${junto} ${junto === 1 ? 'troféu' : 'troféus'} na estante`}</p>
      <button className="botao dourado" onClick={() => guardar(true)}>Guardar na estante</button><button className="botao texto" onClick={() => void tentar(() => mandarTrofeu(t.id, nome))}>Compartilhar</button></div></dialog>;
}

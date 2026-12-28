import { useEffect, useRef, useState } from 'react';
import { avisar, salvarDesafio, tentar, useEstado } from '../estado/loja';
import { ir } from '../nav/rota';
import { salvarArquivo, vibrar } from '../servicos/aparelho';
import { desenharTrofeu } from '../servicos/cartao';
import { diasEntre, nPaginas } from '../servicos/datas';
import { tipoDe } from '../servicos/desafios';
import { enviarImagem, podeEnviarImagem } from '../servicos/enviar';
import { movimentoLigado } from '../temas/aplicar';
import type { Desafio } from '../tipos/modelos';
import { Trofeu } from './Trofeu';

export const resumoDoTrofeu = (d: Desafio) => { const p = d.itens.reduce((t, i) => t + i.ate - i.de, 0), n = d.itens.length, dias = diasEntre(d.inicio, d.ganhoEm ?? d.fim) + 1; return `${n} ${n === 1 ? 'leitura' : 'leituras'}, ${nPaginas(p)}, ${dias} ${dias === 1 ? 'dia' : 'dias'}`; };
export async function mandarTrofeu(d: Desafio, nome: string) { const b = await desenharTrofeu(d, nome, resumoDoTrofeu(d)), arq = `trofeu-${d.tipo}.jpg`; if (podeEnviarImagem()) await enviarImagem(arq, b); else if (await salvarArquivo(arq, b)) avisar('Imagem salva'); }
/** A hora do troféu: a pedra racha em luz e vira metal. Aparece uma vez por desafio vencido, fora do leitor. */
export function Entrega() {
  const { desafios, perfil } = useEstado(), d = desafios.find((x) => x.ganhoEm && !x.visto);
  return d ? <Cerimonia key={d.id} d={d} nome={perfil?.nome ?? ''} /> : null;
}
function Cerimonia({ d, nome }: { d: Desafio; nome: string }) {
  const ref = useRef<HTMLDialogElement>(null), [aceso, setAceso] = useState(!movimentoLigado()), t = tipoDe(d.tipo);
  useEffect(() => { const x = ref.current!; if (!x.open) x.showModal(); x.querySelector<HTMLElement>('.entrega-corpo')?.focus(); document.documentElement.style.overflow = 'hidden'; const a = setTimeout(() => { setAceso(true); vibrar(40); }, aceso ? 0 : 1300); return () => { clearTimeout(a); x.close(); document.documentElement.style.overflow = ''; }; }, []);
  const guardar = (abrir: boolean) => void tentar(async () => { await salvarDesafio({ ...d, visto: true }); if (abrir) ir('/desafios'); });
  return <dialog ref={ref} className={`entrega${aceso ? ' acesa' : ''}`} aria-label="Troféu conquistado" onCancel={(e) => { e.preventDefault(); guardar(false); }}>
    <span className="entrega-ceu" aria-hidden="true"><span className="entrega-raios" /></span><div className="entrega-corpo" tabIndex={-1}><p>Desafio {t.nome.toLowerCase()} vencido</p>
      <span className="entrega-palco"><span className="entrega-pedra"><Trofeu tipo={d.tipo} parte={0} tam={250} /></span><span className="entrega-metal"><Trofeu tipo={d.tipo} parte={1} tam={250} brilho /></span><span className="entrega-clarao" aria-hidden="true" />{Array.from({ length: 14 }, (_, i) => <i key={i} className="confete" style={{ '--a': `${i * 25.7 + (i % 3) * 9}deg`, '--d': `${130 + (i * 37) % 80}px`, '--c': ['#ffd66b', '#fff', '#c58bff', '#ff9d6b'][i % 4], animationDelay: `${(i % 4) * .05}s` } as never} />)}</span>
      <h2>{t.trofeu}</h2><p className="entrega-resumo">{resumoDoTrofeu(d)}</p><ul>{d.itens.slice(0, 4).map((i) => <li key={i.livroId}>{i.titulo}</li>)}{d.itens.length > 4 && <li>e mais {d.itens.length - 4}</li>}</ul>
      <button className="botao dourado" onClick={() => guardar(true)}>Guardar na estante</button><button className="botao texto" onClick={() => void tentar(() => mandarTrofeu(d, nome))}>Compartilhar</button></div></dialog>;
}

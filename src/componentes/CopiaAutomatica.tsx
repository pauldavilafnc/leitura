import { useState } from 'react';
import { ajustar, avisar, tentar, useEstado } from '../estado/loja';
import { copiar, escolherPasta, pastaDaCopia } from '../servicos/copias';
import { diaBonito, diaDe } from '../servicos/datas';
import { android } from '../servicos/nativo';
import { Chave, Linha } from './Pecas';
const VEZES = [[0, 'Desligado'], [1, 'Todo dia'], [7, 'Toda semana'], [30, 'Todo mês']] as const;
/** Ajustes do backup automático. */
export function CopiaAutomatica() {
  const { ajustes: a, livros, notas } = useEstado(), [pasta, setPasta] = useState(pastaDaCopia), [indo, setIndo] = useState(false), tem = livros.length + notas.length > 0;
  const agora = () => tentar(async () => { if (indo) return; setIndo(true); try { await copiar(); avisar('Cópia salva'); } finally { setIndo(false); setPasta(pastaDaCopia()); } });
  const outra = async () => { if (!(await escolherPasta())) return false; setPasta(pastaDaCopia()); return true; };
  const mudar = (copiaCada: Ajustes) => void tentar(async () => {
    if (copiaCada && android && !pastaDaCopia() && !(await outra())) return;
    const ligou = !a.copiaCada && copiaCada; if (ligou) android?.esquecerCopias?.(); await ajustar({ copiaCada }); if (ligou && android && tem) await agora();
  });
  return <section className="grupo"><h2>Backup automático</h2><div className="cartao"><div className="linha-bloco"><div className="opcoes" role="group" aria-label="Backup automático">{VEZES.map(([n, t]) => <button key={n} aria-pressed={a.copiaCada === n} onClick={() => mudar(n)}>{t}</button>)}</div></div>
    {a.copiaCada > 0 && <>{android && <Linha icone="dados" nome="Pasta" ajuda={pasta || 'Escolha uma pasta para continuar'} fazer={() => void tentar(async () => { if (await outra() && tem) await agora(); })} />}
      {livros.some((l) => l.arquivo) && <Chave nome="Com os arquivos dos livros" ajuda="Ocupa mais espaço" valor={a.copiaLivros} mudar={(copiaLivros) => void ajustar({ copiaLivros })} />}
      {tem && (!android || pasta) && <Linha icone="baixar" nome={indo ? 'Copiando…' : 'Copiar agora'} ajuda={a.ultimaCopia ? `Última: ${diaBonito(diaDe(new Date(a.ultimaCopia))).toLowerCase()}` : undefined} fazer={() => void agora()} />}</>}</div>
    {a.copiaCada > 0 && <p className="nota-conta">{android ? 'Acontece quando você abre o Ravenhall e guarda as três últimas cópias, sem senha. Para se proteger de perda do celular, exporte também para o Google Drive.' : 'O navegador não salva sozinho: na data, aparece um aviso para salvar com um toque.'}</p>}</section>;
}
type Ajustes = 0 | 1 | 7 | 30;

import type { PrefsLeitor } from '../leitor/tipos';
import { MUSICAS, somDePagina } from '../servicos/som';
import { Deslizante } from './PainelLeitor';
import { Icone, type NomeIcone } from './Icone';
import { Chave } from './Pecas';
const FIGURAS: Record<string, NomeIcone> = { nenhuma: 'mudo', medieval: 'coroa', classica: 'musica', piano: 'piano', relaxante: 'lua', chuva: 'gota', lareira: 'chama' };
/** Música de fundo e som da página. Fica no leitor e nos padrões de leitura dos Ajustes. */
export function PainelSom({ prefs: p, mudar }: { prefs: PrefsLeitor; mudar: (m: Partial<PrefsLeitor>) => void }) {
  return <div className="pilha painel-som"><div className="campo"><span>Música de fundo</span><div className="musicas" role="group" aria-label="Música de fundo">{MUSICAS.map((m) => <button key={m.id} aria-pressed={p.musica === m.id} onClick={() => mudar({ musica: m.id })}><Icone n={FIGURAS[m.id]} t={21} />{m.nome}</button>)}</div></div>
    {p.musica !== 'nenhuma' && <Deslizante nome="Volume" valor={p.volume} min={5} max={100} passo={5} mostrar={`${p.volume}%`} mudar={(volume) => mudar({ volume })} />}
    <Chave nome="Som ao virar a página" ajuda={p.virada === 'rolagem' ? 'Não toca na leitura por rolagem' : undefined} valor={p.somPagina} mudar={(somPagina) => { if (somPagina) void somDePagina(); mudar({ somPagina }); }} /></div>;
}

import { useEffect, useState } from 'react';
import { avisar, tentar } from '../estado/loja';
import { abrirFolha, fecharFolha } from '../nav/rota';
import { chaveDe, escolherPastaDeLivros, livrosNovos, marcarVistos, pastaDeLivros, podeVigiar, trazer, type Achado } from '../servicos/estante';
import { android } from '../servicos/nativo';
import { Icone } from './Icone';
import { Folha, Linha } from './Pecas';

const tamanho = (n: number) => (n < 1048576 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1048576).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} MB`);
const jaAvisou = new Set<string>();
/** Olha a pasta pouco depois de abrir e a cada volta; avisa uma vez por arquivo. */
export function vigiarPasta() {
  let t = 0, ultima = 0; const ver = async () => { if (document.hidden || Date.now() - ultima < 60_000) return; ultima = Date.now(); const l = (await livrosNovos().catch(() => [])).filter((a) => !jaAvisou.has(chaveDe(a))); if (!l.length || document.hidden) return; l.forEach((a) => jaAvisou.add(chaveDe(a))); avisar(l.length === 1 ? 'Livro novo na pasta' : `${l.length} livros novos na pasta`, 'ok', { nome: 'Ver', fazer: () => abrirFolha('novos') }, 12_000); }, armar = () => { clearTimeout(t); t = window.setTimeout(() => void ver(), 3000); };
  armar(); document.addEventListener('visibilitychange', armar); return () => { clearTimeout(t); document.removeEventListener('visibilitychange', armar); };
}
export const FolhaNovos = () => (podeVigiar() ? <Folha nome="novos" titulo="Livros novos"><Novos /></Folha> : null);
function Novos() {
  const [l, setL] = useState<Achado[] | null>(null), [fora, setFora] = useState(new Set<string>()), [anda, setAnda] = useState('');
  useEffect(() => { let vivo = true; void livrosNovos().then((x) => { if (vivo) setL(x); }, () => { if (vivo) setL([]); }); return () => { vivo = false; }; }, []);
  if (!l) return <p className="folha-texto" role="status">Olhando a pasta…</p>;
  if (!l.length) return <p className="folha-texto">Nenhum livro novo na pasta.</p>;
  const quer = l.filter((a) => !fora.has(chaveDe(a)));
  const guardar = async () => {
    let n = 0; const { importar } = await import('../leitor/importar');
    for (const [i, a] of quer.entries()) { setAnda(quer.length > 1 ? `${i + 1} de ${quer.length}…` : 'Guardando…'); if (await tentar(async () => { const r = await importar(await trazer(a)); if (!r.repetido) n++; })) await marcarVistos([a]); }
    setAnda(''); if (n) avisar(n === 1 ? 'Livro guardado na estante' : `${n} livros guardados na estante`); fecharFolha();
  };
  return <div className="pilha"><ul className="novos">{l.map((a) => { const k = chaveDe(a), sim = !fora.has(k); return <li key={k}><button className="linha" role="checkbox" aria-checked={sim} disabled={!!anda} onClick={() => { const f = new Set(fora); if (sim) f.add(k); else f.delete(k); setFora(f); }}><span className="linha-texto"><b>{a.nome.replace(/\.[^.]+$/, '').replace(/_/g, ' ')}</b><small>{/\.([^.]+)$/.exec(a.nome)?.[1].toUpperCase()}, {tamanho(a.tamanho)}</small></span><span className={`caixinha${sim ? ' sim' : ''}`} aria-hidden="true">{sim && <Icone n="ok" t={16} />}</span></button></li>; })}</ul>
    <button className="botao cor" disabled={!quer.length || !!anda} onClick={() => void guardar()}>{anda || (quer.length === 1 ? 'Adicionar 1 livro' : `Adicionar ${quer.length} livros`)}</button><button className="botao texto" disabled={!!anda} onClick={() => void tentar(async () => { await marcarVistos(l); fecharFolha(); })}>Não mostrar estes de novo</button></div>;
}
/** Escolha da pasta, em Ajustes > Leitura. */
export function PastaDeLivros() {
  const [pasta, setPasta] = useState(pastaDeLivros); if (!podeVigiar()) return null;
  return <section className="grupo"><h2>Livros novos</h2><div className="cartao"><Linha icone="livros" nome="Pasta de livros" ajuda={pasta || 'Escolha onde você guarda seus livros'} fazer={() => void tentar(async () => { if (!(await escolherPastaDeLivros())) return; setPasta(pastaDeLivros()); abrirFolha('novos'); })} />{pasta && <><Linha icone="busca" nome="Procurar agora" fazer={() => abrirFolha('novos')} /><Linha icone="fechar" nome="Parar de olhar a pasta" perigo fazer={() => { android!.largarPastaLivros!(); setPasta(''); }} /></>}</div>
    <p className="nota-conta">{pasta ? 'Ao abrir o Ravenhall, ele avisa se chegou EPUB, PDF, MOBI ou AZW3 nessa pasta.' : 'O Android não libera a pasta Download inteira. Crie uma pasta dentro dela, como “Livros”, e escolha essa.'}</p></section>;
}

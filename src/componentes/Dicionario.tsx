import { useEffect, useState } from 'react';
import { avisar } from '../estado/loja';
import { fecharFolha, ir } from '../nav/rota';
import { procurar, type Classe, type Verbete } from '../servicos/dicionario';
import { ErroIA, traduzir } from '../servicos/ia';
import { idiomaDe } from '../leitor/frases';
import { android } from '../servicos/nativo';
import { Icone } from './Icone';

const abrirFora = (u: string) => { window.open(u, '_blank', 'noopener,noreferrer'); };
const Classes = ({ l }: { l: Classe[] }) => <>{l.map((c, i) => <section key={i} className="verbete-classe"><h3>{c.nome}{c.forma && <small>{c.forma}</small>}</h3><ol>{c.sentidos.map((s, k) => <li key={k}>{s}</li>)}</ol></section>)}</>;
/** Significado de uma palavra, do Wikcionário. */
export function Dicionario({ palavra, perguntar }: { palavra: string; perguntar?: () => void }) {
  const [v, setV] = useState<Verbete | null | 'indo' | 'erro'>('indo'), [vez, setVez] = useState(0);
  useEffect(() => { const c = new AbortController(), t = setTimeout(() => c.abort(), 15000); setV('indo'); void procurar(palavra, c.signal).then((x) => setV(x)).catch(() => { if (!c.signal.reason || c.signal.reason !== 'saiu') setV('erro'); }).finally(() => clearTimeout(t)); return () => { clearTimeout(t); c.abort('saiu'); }; }, [palavra, vez]);
  if (v === 'indo') return <div className="verbete"><h2>{palavra}</h2><p className="ia-pensa" role="status" aria-label="Procurando"><i /><i /><i /></p></div>;
  const outros = <div className="lado-a-lado">{perguntar && <button className="botao vidro" onClick={perguntar}><Icone n="faisca" t={18} />Perguntar à IA</button>}<button className="botao vidro" onClick={() => abrirFora(`https://www.google.com/search?q=${encodeURIComponent(`significado de ${palavra}`)}`)}>Buscar na web</button></div>;
  if (v === 'erro') return <div className="pilha verbete"><h2>{palavra}</h2><p className="folha-texto">O dicionário precisa de internet e não respondeu.</p><button className="botao cor" onClick={() => setVez(vez + 1)}>Tentar de novo</button></div>;
  if (!v) return <div className="pilha verbete"><h2>{palavra}</h2><p className="folha-texto">Essa palavra não está no dicionário.</p>{outros}</div>;
  return <div className="pilha verbete"><h2>{v.palavra}</h2><Classes l={v.classes} />{v.raiz && <><h2 className="verbete-raiz">{v.raiz.palavra}</h2><Classes l={v.raiz.classes} /></>}
    <button className="botao texto fonte" onClick={() => abrirFora(`https://pt.wiktionary.org/wiki/${encodeURIComponent(v.palavra)}`)}>Wikcionário, CC BY-SA</button></div>;
}
/** Google Tradutor: por cima do livro se estiver instalado, senão no navegador. */
export const abrirTradutor = (t: string) => { if (android?.traduzir?.(t)) return; abrirFora(`https://translate.google.com/?sl=auto&tl=${idiomaDe(t) === 'pt' ? 'en' : 'pt'}&op=translate&text=${encodeURIComponent(t.slice(0, 1800))}`); };
const LINGUAS = [['pt', 'Português'], ['en', 'Inglês'], ['es', 'Espanhol']] as const;
/** Tradução pela IA da pessoa, sem sair do livro. */
export function Traducao({ texto }: { texto: string }) {
  const [para, setPara] = useState<'pt' | 'en' | 'es'>(() => (idiomaDe(texto) === 'pt' ? 'en' : 'pt')), [r, setR] = useState(''), [indo, setIndo] = useState(true), [erro, setErro] = useState<ErroIA | null>(null), [vez, setVez] = useState(0);
  useEffect(() => { const c = new AbortController(); setR(''); setErro(null); setIndo(true); void traduzir(texto, LINGUAS.find((x) => x[0] === para)![1], (t) => { if (!c.signal.aborted) setR(t); }, c.signal).then((t) => { if (!c.signal.aborted) { setR(t); setIndo(false); } }).catch((e) => { if (c.signal.aborted) return; setErro(e instanceof ErroIA ? e : new ErroIA('A tradução parou no meio. Tente de novo.')); setIndo(false); }); return () => c.abort(); }, [texto, para, vez]);
  return <div className="pilha ia"><blockquote className="trecho tinta-nada ia-trecho">{texto}</blockquote><div className="opcoes" role="group" aria-label="Traduzir para">{LINGUAS.map(([k, n]) => <button key={k} aria-pressed={para === k} onClick={() => setPara(k)}>{n}</button>)}</div>
    {erro ? <div className="ia-resposta ia-erro" role="alert"><p>{erro.message}</p><div className="ia-acoes">{erro.chave ? <button className="botao texto" onClick={() => { fecharFolha(); setTimeout(() => ir('/ajustes/ia'), 200); }}>Abrir ajustes</button> : <button className="botao texto" onClick={() => setVez(vez + 1)}>Tentar de novo</button>}</div></div> : r ? <p className="traduzido" aria-live="polite">{r}</p> : <p className="ia-pensa" role="status" aria-label="Traduzindo"><i /><i /><i /></p>}
    <div className="lado-a-lado"><button className="botao vidro" onClick={() => abrirTradutor(texto)}>Google Tradutor</button><button className="botao cor" disabled={!r || indo} onClick={() => void navigator.clipboard.writeText(r).then(() => avisar('Tradução copiada'), () => avisar('Não deu para copiar', 'erro'))}>Copiar</button></div></div>;
}

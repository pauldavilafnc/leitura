import { useEffect, useRef, useState, type ReactNode } from 'react';
import { avisar } from '../estado/loja';
import { fecharFolha, ir } from '../nav/rota';
import { conversas, ErroIA, limparResposta, type Fala } from '../servicos/ia';
import { Icone } from './Icone';
import { TextoNota } from './TextoNota';

export interface Sugestao { nome: string; texto: string }
interface Pedido { (falas: Fala[], aoVivo: (t: string) => void, sinal: AbortSignal, trocou: () => void): Promise<string> }
/** Conversa com a IA. Nada é enviado antes de a pessoa perguntar. Com `id`, continua de onde parou enquanto o aplicativo estiver aberto. */
export function Conversa({ id, topo, sugestoes, emLista, pedir: enviar, guardar, aviso }: { id?: string; topo?: ReactNode; sugestoes: Sugestao[]; emLista?: boolean; pedir: Pedido; guardar: (resposta: string, pergunta: string) => void; aviso: string }) {
  const [falas, setFalas] = useState<Fala[]>(() => (id && conversas.get(id)) || []), [saindo, setSaindo] = useState(''), [indo, setIndo] = useState(false), [demora, setDemora] = useState(false), [erro, setErro] = useState<ErroIA | null>(null), [q, setQ] = useState(''), corte = useRef<AbortController | null>(null), fim = useRef<HTMLDivElement>(null);
  useEffect(() => () => corte.current?.abort(), []);
  useEffect(() => { if (falas.length) fim.current?.scrollIntoView({ block: 'nearest' }); }, [falas, saindo, erro]);
  const por = (l: Fala[]) => { setFalas(l); if (id && (!l.length || l[l.length - 1].de === 'ia')) conversas.set(id, l); };
  const pedir = async (novas: Fala[]) => {
    const c = corte.current = new AbortController(); setFalas(novas); setErro(null); setSaindo(''); setDemora(false); setIndo(true);
    try { const r = limparResposta(await enviar(novas, (t) => { if (!c.signal.aborted) setSaindo(t); }, c.signal, () => { if (!c.signal.aborted) setDemora(true); })); if (!c.signal.aborted) por([...novas, { de: 'ia', texto: r }]); }
    catch (e) { if (!c.signal.aborted) setErro(e instanceof ErroIA ? e : new ErroIA('A resposta parou no meio. Tente de novo.')); } finally { if (corte.current === c) { setIndo(false); setSaindo(''); } }
  };
  // depois de um erro a pergunta sem resposta sai, para não ir duas vezes seguidas
  const dizer = (texto: string) => { if (texto.trim() && !indo) { setQ(''); void pedir([...(falas[falas.length - 1]?.de === 'pessoa' ? falas.slice(0, -1) : falas), { de: 'pessoa', texto: texto.trim() }]); } };
  const parar = () => { corte.current?.abort(); setIndo(false); const t = limparResposta(saindo); setSaindo(''); por(t ? [...falas, { de: 'ia', texto: t }] : falas.slice(0, -1)); };
  const nome = (t: string) => sugestoes.find((s) => s.texto === t)?.nome ?? t;
  return <div className="pilha ia">{topo}
    {!falas.length && sugestoes.length > 0 && (emLista ? <div className="ia-ideias">{sugestoes.map((s) => <button key={s.nome} onClick={() => dizer(s.texto)}>{s.nome}</button>)}</div> : <div className="lado-a-lado">{sugestoes.map((s, i) => <button key={s.nome} className={`botao ${i ? 'vidro' : 'cor'}`} onClick={() => dizer(s.texto)}>{s.nome}</button>)}</div>)}
    <div className="ia-conversa" aria-live="polite">{falas.map((f, i) => (f.de === 'pessoa' ? <p key={i} className="ia-pessoa">{nome(f.texto)}</p> : <div key={i} className="ia-resposta"><TextoNota texto={f.texto} semElos /><div className="ia-acoes"><button className="botao texto" onClick={() => void navigator.clipboard.writeText(f.texto.replace(/\*\*/g, '')).then(() => avisar('Resposta copiada'), () => avisar('Não deu para copiar', 'erro'))}>Copiar</button><button className="botao texto" onClick={() => guardar(f.texto, nome(falas[i - 1]?.texto ?? ''))}>Guardar em Notas</button></div></div>))}
      {indo && <div className="ia-resposta">{saindo ? <TextoNota texto={limparResposta(saindo)} semElos /> : <span className="ia-pensa" role="status" aria-label="Pensando"><i /><i /><i /></span>}{demora && !saindo && <small>O Google demorou. Tentando outro caminho…</small>}<div className="ia-acoes"><button className="botao texto" onClick={parar}>Parar</button></div></div>}
      {erro && <div className="ia-resposta ia-erro" role="alert"><p>{erro.message}</p><div className="ia-acoes">{erro.chave ? <button className="botao texto" onClick={() => { fecharFolha(); setTimeout(() => ir('/ajustes/ia'), 200); }}>Abrir ajustes</button> : <button className="botao texto" onClick={() => void pedir(falas)}>Tentar de novo</button>}</div></div>}<div ref={fim} /></div>
    {id && falas.length > 0 && !indo && <button className="botao texto ia-nova" onClick={() => { setErro(null); por([]); }}>Nova conversa</button>}
    <form className="ia-campo" onSubmit={(e) => { e.preventDefault(); dizer(q); }}><input value={q} maxLength={600} aria-label="Sua pergunta" placeholder={falas.length ? 'Pergunte mais' : 'Ou pergunte algo'} enterKeyHint="send" autoComplete="off" onChange={(e) => setQ(e.currentTarget.value)} /><button className="redondo aceso" aria-label="Enviar pergunta" disabled={!q.trim() || indo}><Icone n="paraCima" t={20} /></button></form>
    <p className="nota-conta">{aviso}</p></div>;
}

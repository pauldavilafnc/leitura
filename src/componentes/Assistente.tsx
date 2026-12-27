import { useEffect, useRef, useState } from 'react';
import { avisar, novoId, salvarNota, tentar } from '../estado/loja';
import { fecharFolha, ir } from '../nav/rota';
import { hoje } from '../servicos/datas';
import { ErroIA, limparResposta, PEDIDOS, perguntar, type Contexto, type Fala } from '../servicos/ia';
import { Icone } from './Icone';
import { TextoNota } from './TextoNota';

/** Conversa sobre um trecho do livro. Nada é enviado antes de a pessoa escolher o que quer. */
export function Assistente({ contexto, livroId, pagina }: { contexto: Contexto; livroId: string; pagina: number }) {
  const [falas, setFalas] = useState<Fala[]>([]), [saindo, setSaindo] = useState(''), [indo, setIndo] = useState(false), [demora, setDemora] = useState(false), [erro, setErro] = useState<ErroIA | null>(null), [q, setQ] = useState(''), corte = useRef<AbortController | null>(null), fim = useRef<HTMLDivElement>(null);
  useEffect(() => () => corte.current?.abort(), []);
  useEffect(() => { if (falas.length) fim.current?.scrollIntoView({ block: 'nearest' }); }, [falas, saindo, erro]);
  const pedir = async (novas: Fala[]) => {
    const c = corte.current = new AbortController(); setFalas(novas); setErro(null); setSaindo(''); setDemora(false); setIndo(true);
    try { const r = limparResposta(await perguntar(contexto, novas, (t) => { if (!c.signal.aborted) setSaindo(t); }, c.signal, () => { if (!c.signal.aborted) setDemora(true); })); if (!c.signal.aborted) setFalas([...novas, { de: 'ia', texto: r }]); }
    catch (e) { if (!c.signal.aborted) setErro(e instanceof ErroIA ? e : new ErroIA('A resposta parou no meio. Tente de novo.')); } finally { if (corte.current === c) { setIndo(false); setSaindo(''); } }
  };
  const dizer = (texto: string) => { if (texto.trim() && !indo) { setQ(''); void pedir([...falas, { de: 'pessoa', texto: texto.trim() }]); } };
  const parar = () => { corte.current?.abort(); setIndo(false); const t = limparResposta(saindo); setSaindo(''); setFalas(t ? [...falas, { de: 'ia', texto: t }] : falas.slice(0, -1)); };
  const nome = (t: string) => (t === PEDIDOS.explicar ? 'Explicar' : t === PEDIDOS.resumir ? 'Resumir' : t);
  const guardar = (r: string) => void tentar(async () => { await salvarNota({ id: novoId(), tipo: 'nota', titulo: `IA: ${contexto.trecho.replace(/\s+/g, ' ').slice(0, 48)}${contexto.trecho.length > 48 ? '…' : ''}`, texto: `“${contexto.trecho}”\n\n${r}`, livroId, pagina, tags: [], favorito: false, dia: hoje(), criadoEm: Date.now(), atualizadoEm: Date.now() }); avisar('Guardada em Notas'); });
  return <div className="pilha ia"><blockquote className="trecho tinta-nada ia-trecho">{contexto.trecho}</blockquote>
    {!falas.length && <div className="lado-a-lado"><button className="botao cor" onClick={() => dizer(PEDIDOS.explicar)}>Explicar</button><button className="botao vidro" onClick={() => dizer(PEDIDOS.resumir)}>Resumir</button></div>}
    <div className="ia-conversa" aria-live="polite">{falas.map((f, i) => (f.de === 'pessoa' ? <p key={i} className="ia-pessoa">{nome(f.texto)}</p> : <div key={i} className="ia-resposta"><TextoNota texto={f.texto} semElos /><div className="ia-acoes"><button className="botao texto" onClick={() => void navigator.clipboard.writeText(f.texto.replace(/\*\*/g, '')).then(() => avisar('Resposta copiada'), () => avisar('Não deu para copiar', 'erro'))}>Copiar</button><button className="botao texto" onClick={() => guardar(f.texto)}>Guardar em Notas</button></div></div>))}
      {indo && <div className="ia-resposta">{saindo ? <TextoNota texto={limparResposta(saindo)} semElos /> : <span className="ia-pensa" role="status" aria-label="Pensando"><i /><i /><i /></span>}{demora && !saindo && <small>O Google demorou. Tentando outro caminho…</small>}<div className="ia-acoes"><button className="botao texto" onClick={parar}>Parar</button></div></div>}
      {erro && <div className="ia-resposta ia-erro" role="alert"><p>{erro.message}</p><div className="ia-acoes">{erro.chave ? <button className="botao texto" onClick={() => { fecharFolha(); setTimeout(() => ir('/ajustes/ia'), 200); }}>Abrir ajustes</button> : <button className="botao texto" onClick={() => void pedir(falas)}>Tentar de novo</button>}</div></div>}<div ref={fim} /></div>
    <form className="ia-campo" onSubmit={(e) => { e.preventDefault(); dizer(q); }}><input value={q} maxLength={600} aria-label="Sua pergunta" placeholder={falas.length ? 'Pergunte mais' : 'Ou pergunte algo'} enterKeyHint="send" autoComplete="off" onChange={(e) => setQ(e.currentTarget.value)} /><button className="redondo aceso" aria-label="Enviar pergunta" disabled={!q.trim() || indo}><Icone n="paraCima" t={20} /></button></form>
    <p className="nota-conta">O trecho vai para o Google Gemini. A IA pode errar.</p></div>;
}

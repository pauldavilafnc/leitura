import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { descartarNota, guardarPendente, novoId, pegar, salvarNota, tentar, useEstado } from '../estado/loja';
import { abrirFolha, fecharFolha, rotaAtual, sairPara, trocar, useRota } from '../nav/rota';
import { useIA } from '../servicos/ia';
import { vibrar } from '../servicos/aparelho';
import { ultimoLido } from '../servicos/calculos';
import { hoje } from '../servicos/datas';
import { android } from '../servicos/nativo';
import { marcarLinhas, textoLimpo } from '../servicos/textoNota';
import { movimentoLigado } from '../temas/aplicar';
import type { Nota } from '../tipos/modelos';
import { EditorNota, type Editor } from './EditorNota';
import { Icone, type NomeIcone } from './Icone';
import { Folha } from './Pecas';

/** `y` vai de 0 (embaixo) a 1 (em cima). O nome guardado é o do antigo botão da IA: quem já tinha escolhido um lugar não perde. */
interface Lugar { lado: 'e' | 'd'; y: number }
const GUARDADO = 'botao-ia', lerLugar = (): Lugar => { try { const l = JSON.parse(localStorage.getItem(GUARDADO) ?? '') as Lugar; if ((l.lado === 'e' || l.lado === 'd') && l.y >= 0 && l.y <= 1) return l; } catch { /* lugar padrão */ } return { lado: 'd', y: .3 }; };
export const useBotaoLateral = () => useEstado().ajustes.botaoIA !== false;
const mola = { duration: 260, easing: 'cubic-bezier(.2, .9, .3, 1.1)' };

/** O símbolo da aba: um livro aberto cujas páginas são as asas do corvo, e a ideia que nasce delas. Cada metade se mexe sozinha. */
const ASA = 'M23 42.500C19.500 37 12.500 34.600 3.800 35.600 6 33.400 6.700 31.700 6.800 29.700 4.400 29.500 2.400 28.300 1 26.300c2.800.1 4.500-.8 5.400-2.300C3.800 22.600 2 20 1.500 16.500 11.500 17 20.500 22.300 23 31z';
const LivroAsas = () => <svg className="livro-asas" width="43" height="43" viewBox="0 0 48 48" fill="currentColor"><g className="asa-e"><path d={ASA} /></g><g transform="matrix(-1 0 0 1 48 0)"><g className="asa-d"><path d={ASA} /></g></g><path className="asa-estrela" d="M24 1.500c1.200 7 3 8.900 10 10.300-7 1.400-8.800 3.300-10 10.300-1.200-7-3-8.900-10-10.300 7-1.400 8.800-3.300 10-10.300z" /></svg>;
/**
 * Aba grudada na beirada da tela. Um toque abre os atalhos. Arrastando, ela se solta e segue o dedo por qualquer canto;
 * ao soltar, volta para a beirada mais próxima, na altura em que foi deixada.
 * No leitor (`livro`), só aparece com o menu aberto e a nota rápida já nasce ligada ao livro e à página.
 */
export function BotaoLateral({ livro }: { livro?: string }) {
  const { livros, sessoes } = useEstado(), rota = useRota(), ia = useIA(), [lugar, setLugar] = useState(lerLugar), [solto, setSolto] = useState(false), ref = useRef<HTMLButtonElement>(null), painel = useRef<HTMLDivElement>(null);
  const mao = useRef<{ x: number; y: number; r: DOMRect; anda: boolean } | null>(null), arrastou = useRef(false), aberto = rota.folha === 'atalhos', l = livro ? undefined : ultimoLido(livros, sessoes);
  // no Android, o gesto de voltar também nasce na beirada: aqui ele dá lugar ao arrasto
  useEffect(() => { const f = () => { const r = ref.current?.getBoundingClientRect(); if (r) android?.semGesto?.(r.left, r.top, r.right, r.bottom); }; const t = setTimeout(f, 350); addEventListener('resize', f); return () => { clearTimeout(t); removeEventListener('resize', f); android?.semGesto?.(0, 0, 0, 0); }; }, [lugar]);
  useEffect(() => { if (!aberto) return; const antes = document.activeElement; painel.current?.querySelector<HTMLElement>('button')?.focus({ preventScroll: true }); const f = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); fecharFolha(); } }; addEventListener('keydown', f); return () => { removeEventListener('keydown', f); if (antes === ref.current) ref.current?.focus({ preventScroll: true }); }; }, [aberto]);
  const mover = (e: PointerEvent<HTMLButtonElement>) => {
    const m = mao.current; if (!m) return; const dx = e.clientX - m.x, dy = e.clientY - m.y; if (!m.anda && Math.hypot(dx, dy) < 9) return;
    if (!m.anda) { m.anda = arrastou.current = true; setSolto(true); vibrar(10); }
    const x = Math.max(-m.r.left, Math.min(innerWidth - m.r.right, dx)), y = Math.max(50 - m.r.top, Math.min(innerHeight - 20 - m.r.bottom, dy)); e.currentTarget.style.transform = `translate(${x}px, ${y}px)`;
  };
  const soltar = (e: PointerEvent<HTMLButtonElement>) => {
    const m = mao.current, el = e.currentTarget; mao.current = null; if (!m?.anda) return; const de = el.getBoundingClientRect(); el.style.transform = '';
    // onde a aba ficaria embaixo e em cima, medido no próprio estilo; a altura é a parte do caminho entre os dois
    const em = (y: number) => { el.style.setProperty('--y', String(y)); return el.getBoundingClientRect().top; }, baixo = em(0), cima = em(1); em(lugar.y);
    const novo: Lugar = { lado: de.left + de.width / 2 < innerWidth / 2 ? 'e' : 'd', y: Math.max(0, Math.min(1, (baixo - de.top) / Math.max(1, baixo - cima))) };
    setSolto(false); setLugar(novo); vibrar(8); try { localStorage.setItem(GUARDADO, JSON.stringify(novo)); } catch { /* volta ao lugar padrão na próxima vez */ }
    requestAnimationFrame(() => { const p = el.getBoundingClientRect(); if (movimentoLigado()) el.animate([{ transform: `translate(${de.left - p.left}px, ${de.top - p.top}px)` }, { transform: 'none' }], mola); });
  };
  const folha = (f: string, mais: Record<string, string> = {}) => { const q = new URLSearchParams(rotaAtual().consulta); for (const [k, v] of Object.entries({ f, ...mais })) q.set(k, v); trocar(`${rotaAtual().caminho}?${q}`); };
  const itens: [NomeIcone, string, () => void][] = [
    ['faisca', ia ? 'Conversar com a IA' : 'Ligar a IA', () => (ia ? folha('conversa') : sairPara('/ajustes/ia'))], ['lapis', 'Nota rápida', () => folha('rapida')], ...(livro ? [] : [['vitral', 'Momento de foco', () => sairPara('/foco')]] as [NomeIcone, string, () => void][]),
    ...(livro ? [] : l ? [['livro', l.arquivo ? 'Continuar lendo' : 'Ver o livro', () => sairPara(l.arquivo ? `/ler/${l.id}` : `/livro/${l.id}`)], ['marcador', 'Anotar leitura', () => folha('progresso', { livro: l.id })]] as [NomeIcone, string, () => void][] : [['mais', 'Adicionar livro', () => sairPara('/adicionar')]] as [NomeIcone, string, () => void][]),
  ];
  const lado = lugar.lado === 'e' ? ' esquerda' : '';
  return <>{aberto && <div className="lateral-fora" aria-hidden="true" onClick={fecharFolha} />}
    <button ref={ref} className={`lateral${lado}${solto ? ' solta' : ''}${aberto ? ' aberta' : ''}${livro ? ' no-leitor' : ''}`} style={{ '--y': lugar.y } as never} aria-label="Atalhos" aria-expanded={aberto} aria-haspopup="menu" hidden={!!rota.folha && !aberto}
      onPointerDown={(e) => { arrastou.current = false; if (aberto || e.button) return; mao.current = { x: e.clientX, y: e.clientY, r: e.currentTarget.getBoundingClientRect(), anda: false }; e.currentTarget.setPointerCapture(e.pointerId); }} onPointerMove={mover} onPointerUp={(e) => { mover(e); soltar(e); }} onPointerCancel={soltar}
      onClick={() => { if (arrastou.current) { arrastou.current = false; return; } if (aberto) fecharFolha(); else abrirFolha('atalhos'); }}><span className="lateral-aba" aria-hidden="true"><LivroAsas /></span></button>
    {aberto && <div ref={painel} className={`lateral-painel${lado}${livro ? ' no-leitor' : ''}`} style={{ '--y': lugar.y } as never} role="menu" aria-label="Atalhos">{itens.map(([i, nome, fazer]) => <button key={nome} role="menuitem" onClick={fazer}><span className="menu-icone"><Icone n={i} t={20} /></span><b>{nome}</b></button>)}</div>}</>;
}
/** Anotação sem cerimônia: abre escrevendo e guarda sozinha nas Notas. */
export function FolhaRapida({ livroId, pagina }: { livroId?: string; pagina?: number }) { return <Folha nome="rapida" titulo="Nota rápida"><Rapida livroId={livroId} pagina={pagina} /></Folha>; }
const nova = (livroId?: string, pagina?: number): Nota => ({ id: novoId(), tipo: 'nota', titulo: '', texto: '', livroId: livroId ?? null, pagina: (livroId && pagina) || null, tags: [], favorito: false, dia: hoje(), criadoEm: Date.now(), atualizadoEm: 0 });
function Rapida({ livroId, pagina }: { livroId?: string; pagina?: number }) {
  const { notas, livros } = useEstado(), [n, setN] = useState(() => nova(livroId, pagina)), ref = useRef(n), suja = useRef(false), t = useRef(0), area = useRef<Editor>(null), [estado, setEstado] = useState<'' | 'salvando' | 'salva' | 'erro'>('');
  const gravar = async () => {
    clearTimeout(t.current); if (!suja.current) return; suja.current = false; const x = ref.current, cheia = !!textoLimpo(x.texto).trim(), existe = pegar().notas.some((y) => y.id === x.id);
    if (!cheia) { if (existe) await tentar(() => descartarNota(x.id)); guardarPendente(null); setEstado(''); return; }
    const ok = await tentar(() => salvarNota({ ...x, atualizadoEm: Date.now() })); if (!ok) suja.current = true; else if (!suja.current) guardarPendente(null); setEstado(ok ? 'salva' : 'erro');
  };
  const por = (texto: string) => { if (texto === ref.current.texto) return; const x = { ...ref.current, texto }; ref.current = x; setN(x); suja.current = true; guardarPendente(x); setEstado('salvando'); clearTimeout(t.current); t.current = window.setTimeout(() => void gravar(), 450); };
  useEffect(() => { const a = setTimeout(() => area.current?.focar(0), 60), s = () => { if (document.hidden) void gravar(); }, p = () => void gravar(); document.addEventListener('visibilitychange', s); addEventListener('pagehide', p); return () => { clearTimeout(a); document.removeEventListener('visibilitychange', s); removeEventListener('pagehide', p); void gravar(); }; }, []);
  const lista = (m: '- [ ] ' | '- ') => { const [a, b] = area.current!.onde(), [s, x, y] = marcarLinhas(ref.current.texto, a, b, m); area.current!.aplicar(s, a === b ? y : x, y); };
  const abrir = async () => { await gravar(); if (!suja.current) sairPara(`/nota/${ref.current.id}`); }, outra = async () => { await gravar(); if (suja.current) return; const x = nova(livroId, pagina); ref.current = x; setN(x); setEstado(''); setTimeout(() => area.current?.focar(0), 30); };
  const segurar = { onPointerDown: (e: { preventDefault(): void }) => e.preventDefault(), onMouseDown: (e: { preventDefault(): void }) => e.preventDefault() }, tem = !!textoLimpo(n.texto).trim(), livro = livros.find((x) => x.id === n.livroId);
  const recentes = [...notas].filter((x) => x.id !== n.id && !x.arquivada).sort((a, b) => b.atualizadoEm - a.atualizadoEm).slice(0, 3);
  return <div className="pilha rapida">{livro && <p className="ia-livro">{livro.titulo}{n.pagina ? `, página ${n.pagina}` : ''}</p>}
    <section className="rapida-papel"><EditorNota key={n.id} controle={area} texto={n.texto} dica="Escreva aqui…" mudar={por} naLinha={nada} comando={nada} onFocus={nada} onBlur={nada} />
      <div className="nota-barra" role="toolbar" aria-label="Formatar">{([['tarefa', 'Lista de tarefas', () => lista('- [ ] ')], ['lista', 'Lista', () => lista('- ')]] as [NomeIcone, string, () => void][]).map(([i, nome, fazer]) => <button key={nome} type="button" aria-label={nome} {...segurar} onClick={fazer}><Icone n={i} t={21} /></button>)}<span className="nota-estado" role="status">{estado === 'salva' ? 'Salva nas Notas' : estado === 'salvando' ? 'Salvando…' : estado === 'erro' ? 'Não salvou' : ''}</span></div></section>
    <div className="lado-a-lado"><button className="botao vidro" disabled={!tem} onClick={() => void outra()}><Icone n="mais" t={18} />Outra</button><button className="botao vidro" disabled={!tem} onClick={() => void abrir()}>Abrir nota</button></div>
    {recentes.length > 0 && <section className="rapida-recentes"><h3>Recentes</h3>{recentes.map((x) => <Recente key={x.id} n={x} abrir={() => void gravar().then(() => { if (!suja.current) sairPara(`/nota/${x.id}`); })} />)}</section>}</div>;
}
const nada = () => undefined;
function Recente({ n, abrir }: { n: Nota; abrir: () => void }): ReactNode { const [a, ...r] = [n.titulo, ...textoLimpo(n.texto).split('\n')].map((x) => x.trim()).filter(Boolean); return <button className="linha" onClick={abrir}><span className="linha-texto"><b>{a ?? 'Nota com foto'}</b>{r[0] && <small>{r[0]}</small>}</span><Icone n="seta" t={17} /></button>; }

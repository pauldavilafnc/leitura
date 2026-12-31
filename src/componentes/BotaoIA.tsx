import { useRef, useState, type PointerEvent } from 'react';
import { useEstado } from '../estado/loja';
import { abrirFolha } from '../nav/rota';
import { conversar, PEDIR_INDICACAO, useIA, type Lendo } from '../servicos/ia';
import { guardarResposta } from './Assistente';
import { Conversa } from './Conversa';
import { movimentoLigado } from '../temas/aplicar';
import { Icone } from './Icone';
import { Folha } from './Pecas';

interface Lugar { lado: 'e' | 'd'; y: number }
const GUARDADO = 'botao-ia', lerLugar = (): Lugar => { try { const l = JSON.parse(localStorage.getItem(GUARDADO) ?? '') as Lugar; if ((l.lado === 'e' || l.lado === 'd') && l.y >= 0 && l.y <= 1) return l; } catch { /* canto padrão */ } return { lado: 'd', y: 0 }; };
export const useBotaoIA = () => { const ligada = useIA(), { ajustes } = useEstado(); return !!ligada && ajustes.botaoIA !== false; };
/** Botão redondo que abre a conversa. Dá para arrastar: ele encosta no lado mais próximo e lembra o lugar. */
export function BotaoIA({ fixo }: { fixo?: boolean }) {
  const [lugar, setLugar] = useState(lerLugar), mao = useRef<{ x: number; y: number; r: DOMRect; anda: boolean } | null>(null), arrastou = useRef(false);
  const mover = (e: PointerEvent<HTMLButtonElement>) => { const m = mao.current; if (!m) return; const dx = e.clientX - m.x, dy = e.clientY - m.y; if (!m.anda && Math.hypot(dx, dy) < 9) return; m.anda = arrastou.current = true; const x = Math.max(4 - m.r.left, Math.min(innerWidth - 4 - m.r.right, dx)), y = Math.max(60 - m.r.top, Math.min(innerHeight - 20 - m.r.bottom, dy)); e.currentTarget.style.transform = `translate(${x}px, ${y}px)`; };
  const soltar = (e: PointerEvent<HTMLButtonElement>) => {
    const m = mao.current, el = e.currentTarget; mao.current = null; if (!m?.anda) return; const de = el.getBoundingClientRect(); el.style.transform = '';
    const vao = innerHeight - 260, base = innerHeight - m.r.bottom - lugar.y * vao, novo: Lugar = { lado: de.left + de.width / 2 < innerWidth / 2 ? 'e' : 'd', y: Math.max(0, Math.min(1, (innerHeight - de.bottom - base) / vao)) };
    setLugar(novo); try { localStorage.setItem(GUARDADO, JSON.stringify(novo)); } catch { /* volta ao canto na próxima vez */ }
    requestAnimationFrame(() => { const p = el.getBoundingClientRect(); if (movimentoLigado()) el.animate([{ transform: `translate(${de.left - p.left}px, ${de.top - p.top}px)` }, { transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.2, .8, .3, 1)' }); });
  };
  const mexer = fixo ? {} : { onPointerDown: (e: PointerEvent<HTMLButtonElement>) => { arrastou.current = false; mao.current = { x: e.clientX, y: e.clientY, r: e.currentTarget.getBoundingClientRect(), anda: false }; e.currentTarget.setPointerCapture(e.pointerId); }, onPointerMove: mover, onPointerUp: (e: PointerEvent<HTMLButtonElement>) => { mover(e); soltar(e); }, onPointerCancel: soltar };
  return <button className={`ia-botao${fixo ? ' fixo' : lugar.lado === 'e' ? ' esquerda' : ''}`} style={fixo ? undefined : { ['--y' as string]: lugar.y }} aria-label="Conversar com a IA" {...mexer} onClick={() => { if (arrastou.current) { arrastou.current = false; return; } abrirFolha('conversa'); }}><Icone n="faisca" t={25} /></button>;
}
/** Conversa livre. Sabe qual livro está na tela; a estante só vai junto quando a pessoa pede uma indicação. */
export function FolhaConversa({ livroId, lendo }: { livroId?: string; lendo?: Partial<Lendo> }) {
  const { livros } = useEstado(), l = livros.find((x) => x.id === livroId), ctx: Lendo | null = l ? { titulo: l.titulo, autor: l.autor, pagina: l.paginaAtual, paginas: l.paginas, terminou: l.status === 'concluido', ...lendo } : null;
  const ideias = l ? [{ nome: 'Sobre o que é este livro?', texto: 'Sobre o que é este livro? Conte sem spoilers.' }, { nome: 'Quem escreveu?', texto: 'Quem escreveu este livro e em que época?' }, { nome: 'O que ler depois dele?', texto: 'Que livros parecidos com este eu posso ler depois?' }] : [...(livros.length ? [{ nome: 'Indique um livro pela minha estante', texto: PEDIR_INDICACAO }] : []), { nome: 'Como ler mais todos os dias?', texto: 'Como criar o hábito de ler mais todos os dias?' }, { nome: 'Por qual clássico começar?', texto: 'Quero começar a ler clássicos. Por qual começar e por quê?' }];
  return <Folha nome="conversa" titulo="Assistente"><Conversa key={l?.id ?? 'geral'} id={l?.id ?? 'geral'} emLista topo={l && <p className="ia-livro">{l.titulo}</p>} sugestoes={ideias} pedir={(f, vivo, sinal, trocou) => conversar(ctx, livros, f, vivo, sinal, trocou)} guardar={(r, p) => guardarResposta(p || l?.titulo || 'conversa', r, l?.id ?? null, lendo?.pagina || null)} aviso={l || !livros.length ? 'A conversa vai para o Google Gemini. A IA pode errar.' : 'Vai para o Google Gemini; a estante, só ao pedir indicação. A IA pode errar.'} /></Folha>;
}

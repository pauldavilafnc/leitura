import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { avisar, excluirNotas, pegar, salvarNotas, tentar, tirarDoLixo } from '../estado/loja';
import { abrirFolha, fecharFolha, ir, useRota } from '../nav/rota';
import { vibrar } from '../servicos/aparelho';
import { movimentoLigado } from '../temas/aplicar';
import { reordenar } from '../servicos/ordemNotas';
import type { Nota } from '../tipos/modelos';
import { Icone, type NomeIcone } from './Icone';
/**
 * As notas da tela Notas. Segurar o dedo em uma delas marca a nota e abre a barra de ações; com o dedo ainda na tela, arrastar muda de lugar.
 * A seleção entra no histórico, como os painéis: o Voltar do Android a desfaz em vez de sair da tela.
 */
interface Mao { id: string; x: number; y: number; gx: number; gy: number; anda: boolean; quadro: number }
export function ListaNotas({ notas, mover, children }: { notas: Nota[]; /** Com busca ou no arquivo, a ordem não muda. */ mover: boolean; children: (n: Nota) => ReactNode }) {
  const aberta = useRota().folha === 'selecao', [sel, setSel] = useState<string[]>([]), [ordem, setOrdem] = useState<string[] | null>(null), [naMao, setNaMao] = useState('');
  const lista = useRef<HTMLDivElement>(null), mao = useRef<Mao | null>(null), t = useRef(0), pulou = useRef(false), antes = useRef<Map<string, DOMRect> | null>(null), dados = useRef({ notas, ordem, sel, aberta, mover }); dados.current = { notas, ordem, sel, aberta, mover };
  const vistas = ordem ? ordem.flatMap((id) => notas.find((n) => n.id === id) ?? []) : notas, marcadas = notas.filter((n) => sel.includes(n.id));
  const el = (id: string) => lista.current?.querySelector<HTMLElement>(`[data-id="${CSS.escape(id)}"]`) ?? null;
  const marcar = (ids: string[]) => { setSel(ids); if (ids.length && !dados.current.aberta) abrirFolha('selecao'); if (!ids.length && dados.current.aberta) fecharFolha(); };
  const foi = useRef(aberta); useEffect(() => { if (foi.current && !aberta) setSel([]); if (aberta && !dados.current.sel.length) fecharFolha(); foi.current = aberta; }, [aberta]);
  useEffect(() => { const f = (e: globalThis.KeyboardEvent) => { if (e.key === 'Escape' && dados.current.aberta) fecharFolha(); }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, []);

  /** Guarda onde cada nota está, para as vizinhas deslizarem até o lugar novo. */
  const fotografar = () => { antes.current = new Map([...lista.current!.children].map((x) => [(x as HTMLElement).dataset.id!, x.getBoundingClientRect()])); };
  const colar = () => { const m = mao.current, e = m && el(m.id); if (!m || !e) return; e.style.transform = 'none'; const r = e.getBoundingClientRect(); e.style.transform = `translate(${m.x - m.gx - r.left}px, ${m.y - m.gy - r.top}px) scale(1.025)`; };
  useLayoutEffect(() => { const a = antes.current; antes.current = null; if (a && movimentoLigado()) for (const x of lista.current!.children as unknown as HTMLElement[]) { const r = a.get(x.dataset.id!); if (!r || x.dataset.id === mao.current?.id) continue; const n = x.getBoundingClientRect(), dx = r.left - n.left, dy = r.top - n.top; if (dx || dy) x.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: 190, easing: 'cubic-bezier(.2, .8, .3, 1)' }); } colar(); });

  useEffect(() => {
    const c = lista.current!, idDe = (e: Event) => (e.target as Element).closest?.<HTMLElement>('[data-id]')?.dataset.id;
    const atual = () => dados.current.ordem ?? dados.current.notas.map((n) => n.id), fixa = (id: string) => !!dados.current.notas.find((n) => n.id === id)?.fixada;
    /** Está sobre outra nota do mesmo grupo (fixadas de um lado, demais do outro)? Troca de lugar com ela. */
    const conferir = () => {
      const m = mao.current; if (!m?.anda) return; const eu = el(m.id)!, alt = eu.offsetHeight, l = atual(), i = l.indexOf(m.id);
      for (const x of c.children as unknown as HTMLElement[]) { const id = x.dataset.id!; if (id === m.id || fixa(id) !== fixa(m.id) || x.getAnimations().length) continue; const r = x.getBoundingClientRect(); if (m.x < r.left || m.x > r.right || m.y < r.top || m.y > r.bottom) continue;
        const j = l.indexOf(id); if (j > i ? m.y < r.bottom - alt : m.y > r.top + alt) return; fotografar(); const o = [...l]; o.splice(i, 1); o.splice(j, 0, m.id); dados.current.ordem = o; setOrdem(o); vibrar(6); return; }
    };
    const andar = () => { const m = mao.current; if (!m?.anda) return; const cima = 120 - m.y, baixo = m.y - (innerHeight - 130), v = cima > 0 ? -Math.min(14, cima / 7) : baixo > 0 ? Math.min(14, baixo / 7) : 0; if (v) scrollBy(0, v); colar(); conferir(); m.quadro = requestAnimationFrame(andar); };
    const segurou = (id: string, x: number, y: number) => {
      pulou.current = true; vibrar(22); const d = dados.current; if (!d.sel.includes(id)) marcar([...d.sel, id]); const e = el(id); if (!e || !d.mover) return;
      const r = e.getBoundingClientRect(); mao.current = { id, x, y, gx: x - r.left, gy: y - r.top, anda: false, quadro: 0 };
    };
    let ini = { x: 0, y: 0 }, dedo = -1;
    const descer = (e: PointerEvent) => { clearTimeout(t.current); pulou.current = false; const id = idDe(e); if (!id || e.button || !e.isPrimary) return; dedo = e.pointerId; ini = { x: e.clientX, y: e.clientY }; t.current = window.setTimeout(() => { t.current = 0; segurou(id, ini.x, ini.y); }, 380); };
    const mexer = (e: PointerEvent) => {
      if (e.pointerId !== dedo) return; const longe = Math.hypot(e.clientX - ini.x, e.clientY - ini.y); if (t.current && longe > 9) { clearTimeout(t.current); t.current = 0; }
      const m = mao.current; if (!m) return; m.x = e.clientX; m.y = e.clientY; if (!m.anda && longe > 10) { m.anda = true; dados.current.ordem = dados.current.notas.map((n) => n.id); setNaMao(m.id); setOrdem(dados.current.ordem); m.quadro = requestAnimationFrame(andar); }
    };
    const soltar = (e: PointerEvent) => {
      if (e.pointerId !== dedo) return; dedo = -1; clearTimeout(t.current); t.current = 0; const m = mao.current; mao.current = null; if (!m?.anda) return; cancelAnimationFrame(m.quadro);
      const x = el(m.id)!, de = x.getBoundingClientRect(); x.style.transform = ''; const p = x.getBoundingClientRect(); if (movimentoLigado()) x.animate([{ transform: `translate(${de.left - p.left}px, ${de.top - p.top}px) scale(1.025)` }, { transform: 'none' }], { duration: 200, easing: 'cubic-bezier(.2, .8, .3, 1)' });
      const o = dados.current.ordem ?? []; setNaMao(''); marcar([]); void guardar(o);
    };
    // com a nota na mão, a página não rola; o menu do Android não aparece no lugar da seleção
    const rolar = (e: TouchEvent) => { if (mao.current || (pulou.current && dedo >= 0)) e.preventDefault(); }, menu = (e: Event) => { const id = idDe(e); if (!id) return; e.preventDefault(); if (!pulou.current && !mao.current && !dados.current.sel.includes(id)) { clearTimeout(t.current); t.current = 0; if (dedo >= 0) segurou(id, ini.x, ini.y); else marcar([...dados.current.sel, id]); } };
    c.addEventListener('pointerdown', descer); addEventListener('pointermove', mexer); addEventListener('pointerup', soltar); addEventListener('pointercancel', soltar); c.addEventListener('touchmove', rolar, { passive: false }); c.addEventListener('contextmenu', menu);
    return () => { clearTimeout(t.current); if (mao.current) cancelAnimationFrame(mao.current.quadro); mao.current = null; c.removeEventListener('pointerdown', descer); removeEventListener('pointermove', mexer); removeEventListener('pointerup', soltar); removeEventListener('pointercancel', soltar); c.removeEventListener('touchmove', rolar); c.removeEventListener('contextmenu', menu); };
  }, []);
  /** A tela fica na ordem nova até o banco confirmar; se não gravar, volta sozinha. */
  const guardar = async (o: string[]) => { const mudam = reordenar(pegar().notas, o); if (mudam.length) await tentar(() => salvarNotas(mudam)); setOrdem(null); };
  const tocar = (id: string) => { if (pulou.current) { pulou.current = false; return; } if (aberta || sel.length) marcar(sel.includes(id) ? sel.filter((x) => x !== id) : [...sel, id]); else ir(`/nota/${id}`); };
  const tecla = (e: KeyboardEvent, n: Nota) => { const d = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0; if (!d || !mover || !sel.includes(n.id)) return; e.preventDefault(); const l = vistas.filter((x) => !!x.fixada === !!n.fixada).map((x) => x.id), i = l.indexOf(n.id); if (!l[i + d]) return; [l[i], l[i + d]] = [l[i + d], l[i]]; fotografar(); void guardar(l); };

  const plural = (um: string, varios: string) => (marcadas.length === 1 ? um : `${marcadas.length} ${varios}`);
  /** Muda todas de uma vez, com volta. */
  const mudar = (p: (n: Nota) => Nota, dito: string) => { const a = marcadas; marcar([]); void tentar(async () => { await salvarNotas(a.map(p)); avisar(dito, 'ok', { nome: 'Desfazer', fazer: () => void tentar(() => salvarNotas(a)) }); }); };
  const fixas = marcadas.every((n) => n.fixada), guardadas = marcadas.every((n) => n.arquivada);
  const ACOES: [NomeIcone, string, () => void][] = [
    ['fixar', fixas ? 'Desafixar' : 'Fixar', () => mudar((n) => ({ ...n, fixada: !fixas || undefined, arquivada: undefined }), fixas ? plural('Nota desafixada', 'notas desafixadas') : plural('Nota fixada no topo', 'notas fixadas no topo'))],
    ['caixa', guardadas ? 'Desarquivar' : 'Arquivar', () => mudar((n) => ({ ...n, arquivada: !guardadas || undefined, fixada: guardadas ? n.fixada : undefined }), guardadas ? plural('Nota de volta à lista', 'notas de volta à lista') : plural('Nota arquivada', 'notas arquivadas'))],
    ['lixo', 'Excluir', () => { const a = marcadas; marcar([]); void tentar(async () => { const x = await excluirNotas(a.map((n) => n.id)); avisar(plural('Nota na lixeira', 'notas na lixeira'), 'ok', { nome: 'Desfazer', fazer: () => void tentar(() => tirarDoLixo(x)) }); }); }],
  ];
  return <><div className="notas-lista" ref={lista} data-selecao={sel.length ? '' : undefined}>{vistas.map((n) => <button key={n.id} data-id={n.id} className={`cartao nota${sel.includes(n.id) ? ' marcada' : ''}${naMao === n.id ? ' na-mao' : ''}`} data-tipo={n.tipo} data-papel={n.fundo} aria-pressed={sel.length ? sel.includes(n.id) : undefined} onClick={() => tocar(n.id)} onKeyDown={(e) => tecla(e, n)}>{children(n)}{sel.includes(n.id) && <i className="nota-ok"><Icone n="ok" t={14} /></i>}</button>)}</div>
    {marcadas.length > 0 && <div className="barra-selecao" role="toolbar" aria-label="Notas selecionadas"><button aria-label="Cancelar seleção" onClick={() => marcar([])}><Icone n="fechar" t={21} /></button><span role="status"><b>{marcadas.length}</b>{mover && marcadas.length === 1 && notas.length > 1 && <small>Arraste para mover</small>}</span>{ACOES.map(([i, nome, f]) => <button key={i} aria-label={nome} onClick={f}><Icone n={i} t={21} cheio={i === 'fixar' && fixas} /></button>)}</div>}</>;
}

import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { aoMudarStatus, avisar, mudarLivro, pegar, tentar } from '../estado/loja';
import { abrirFolha, fecharFolha, trocar, useRota } from '../nav/rota';
import { vibrar } from '../servicos/aparelho';
import { desenharFolha, imprimir, limpar, rosto, viradaEm, type Medida } from '../servicos/folha3d';
import { paginaDoLivro, procurarSinopse, type Pagina } from '../servicos/sinopse';
import { somDePagina } from '../servicos/som';
import { movimentoLigado } from '../temas/aplicar';
import type { Livro } from '../tipos/modelos';
import { useCapa } from '../servicos/capas';
import { daqui } from '../servicos/capasWeb';
import { Capa, sementeCapa } from './Capa';
import { CapaWeb } from './CapaWeb';
import { Icone } from './Icone';
import { Livro3D } from './Livro3D';

const VISTO = 'viu-abrir', INICIAL = 33; // graus em que a capa já fica na tela
const jaViu = () => { try { return localStorage.getItem(VISTO) === '1'; } catch { return false; } };
type Dados = Pick<Livro, 'id' | 'capa' | 'titulo' | 'autor'>;
interface Aberto { livro: Dados; /** endereço da capa, quando o livro ainda está só no catálogo */ web?: string; /** null enquanto procura */ pagina: Pagina | null; /** o que aparece quando não há texto, ou depois do trecho */ ajuda?: ReactNode; /** botões do fim da última página */ fim?: ReactNode }

/** A capa da página do livro. Um toque faz o livro girar e abrir na sinopse. */
export function CapaViva(p: Aberto) {
  const { livro, web } = p, quer = useRota().folha === 'sinopse', [montado, setMontado] = useState(quer), [viu] = useState(jaViu), ref = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (quer) { setMontado(true); try { localStorage.setItem(VISTO, '1'); } catch { /* a dica aparece de novo */ } } }, [quer]);
  const abrir = () => { if (quer) return; vibrar(18); abrirFolha('sinopse'); };
  // segurar também abre: no Android o dedo parado vira "menu de contexto" e o clique não chega
  return <><button type="button" ref={ref} className={`capa-viva${montado ? ' fora' : ''}`} aria-label={`Abrir ${livro.titulo} na sinopse`} onClick={abrir} onContextMenu={(e) => { e.preventDefault(); if ((e.nativeEvent as globalThis.PointerEvent).pointerType === 'touch') abrir(); }}><Livro3D livro={livro} web={web} /></button>{!viu && <small className="capa-dica">Toque na capa para abrir o livro</small>}
    {montado && <Livrao {...p} fechando={!quer} origem={() => ref.current?.querySelector<HTMLElement>('.livro3d-corpo') ?? null} sumir={() => setMontado(false)} />}</>;
}
/** O livro que já está na biblioteca: sinopse da ficha ou o começo do arquivo, e no fim o convite para ler. */
export function CapaDaEstante({ livro: l }: { livro: Livro }) {
  const quer = useRota().folha === 'sinopse', [p, setP] = useState<Pagina | null>(null), [busca, setBusca] = useState<'' | 'indo' | 'nada' | 'erro'>(''), vivo = useRef(true);
  useEffect(() => { vivo.current = true; return () => { vivo.current = false; }; }, []);
  useEffect(() => { if (quer) { setBusca(''); void paginaDoLivro(l).then((x) => { if (vivo.current) setP(x); }); } }, [quer]);
  const procurar = async () => { setBusca('indo'); try { const s = await procurarSinopse(l); if (!vivo.current) return; if (s) { setP({ tipo: 'sinopse', texto: s }); setBusca(''); } else setBusca('nada'); } catch { if (vivo.current) setBusca('erro'); } };
  const ajuda = <>{busca === 'nada' ? <small>As bases de livros não têm a sinopse dele.</small> : busca === 'erro' ? <small>Sem resposta da base. Confira a internet.</small> : null}{busca !== 'nada' && <button className="lv-link" disabled={busca === 'indo'} onClick={() => void procurar()}>{busca === 'indo' ? 'Procurando…' : 'Procurar a sinopse na internet'}</button>}{p?.tipo === 'nada' && <button className="lv-link" onClick={() => trocar(`/editar/${l.id}`)}>Escrever a minha</button>}</>;
  return <CapaViva livro={l} pagina={p} ajuda={ajuda} fim={<Comecar livro={l} />} />;
}
/** Ebook abre no leitor; livro de papel passa a ser acompanhado. */
export function Comecar({ livro: l }: { livro: Livro }) {
  if (l.arquivo) return <button className="lv-comecar" data-pinta onClick={() => trocar(`/ler/${l.id}`)}>{l.status === 'concluido' ? 'Ler de novo' : l.paginaAtual ? 'Continuar lendo' : 'Começar a ler'}</button>;
  if (l.status === 'concluido') return null;
  if (l.status === 'lendo') return <button className="lv-comecar" data-pinta onClick={() => trocar(`/livro/${l.id}?f=progresso&livro=${l.id}`)}>Registrar leitura</button>;
  return <button className="lv-comecar" data-pinta onClick={() => void tentar(async () => { await mudarLivro(l.id, aoMudarStatus(l, 'lendo')); fecharFolha(); avisar('Boa leitura! Registre aqui as páginas que ler'); })}>{l.paginaAtual ? 'Voltar a acompanhar' : 'Começar a acompanhar'}</button>;
}

/* ---------- a animação ---------- */
/** Curva de Bézier, como a do editor de gráficos: devolve o quanto andou em cada instante. */
function curva(x1: number, y1: number, x2: number, y2: number) { const b = (t: number, a: number, c: number) => 3 * a * t * (1 - t) ** 2 + 3 * c * t * t * (1 - t) + t ** 3; return (x: number) => { let a = 0, z = 1; for (let i = 0; i < 24; i++) { const m = (a + z) / 2; if (b(m, x1, x2) < x) a = m; else z = m; } return b((a + z) / 2, y1, y2); }; }
const GIRO = curva(.72, 0, .14, 1), T_GIRO = 1500, ABRE = 1330, T_ABRE = 1050, SUAVE = 'cubic-bezier(.5,0,.14,1)', CAPA = curva(.5, 0, .14, 1), T_FOLHA = 1150, VIRAR = 880;
const passos = 48, amostras = (f: (k: number) => Keyframe) => Array.from({ length: passos + 1 }, (_, i) => f(i / passos));
/** Quanto a face escurece virada `g` graus. Até uns 40 fica clara: a capa sai da página sem mudar de cor. */
const sombra = (g: number) => ((.66 * Math.max(0, .78 - Math.max(0, Math.cos((g * Math.PI) / 180)))) / .78).toFixed(3);

/** Letra e margens menores quando a tela é baixa e o livro fica pequeno. */
const letra = (L: number) => 17.5 * Math.min(1.12, Math.max(.6, L / 340));

function Livrao({ livro: l, web, pagina: p, ajuda, fim, fechando, origem, sumir }: Aberto & { fechando: boolean; origem: () => HTMLElement | null; sumir: () => void }) {
  const ref = useRef<HTMLDialogElement>(null), tela = useRef<HTMLCanvasElement>(null), guardada = useCapa(l, 'mini'), foto = web ? daqui(web) : guardada, [pronto, setPronto] = useState(false), [n, setN] = useState(0), [total, setTotal] = useState(1), [justa, setJusta] = useState(false), vivo = useRef(true), indo = useRef<Animation[]>([]);
  const [m] = useState<Medida>(() => { const L = Math.round(Math.min(innerWidth - 20, (innerHeight - 132) / 1.5, 480)), H = Math.round(L * 1.5); return { L, H, P: Math.round((640 * L) / 172), esq: Math.round(Math.min(L * 1.35, (innerWidth - L) / 1.4 + 6)), dir: Math.round(L * .1), cima: Math.round(H * .2), /* celular modesto desenha a folha em movimento com menos pontos: metade do trabalho, e parada ela volta a ser texto nítido */ px: Math.min(((navigator as { deviceMemory?: number }).deviceMemory ?? 8) <= 4 ? 1.5 : 2, devicePixelRatio || 1) }; }), { L, H } = m, E = Math.round(L * .15);
  const v = useRef({ n: 0, total: 1, k: 0, quadro: 0, folhas: new Map<number, HTMLCanvasElement>(), deitada: null as HTMLCanvasElement | null, abertas: false, dedo: null as null | { id: number; x: number; y: number; t: number; lado: 0 | 1 | -1; k: number }, mao: null as null | { face: HTMLCanvasElement; lado: 1 | -1; vira: boolean } });
  const pe = (s: string) => ref.current!.querySelector<HTMLElement>(s)!, mexer = (s: string, k: Keyframe[], o: KeyframeAnimationOptions) => { const a = pe(s).animate(k, { fill: 'both', ...o }); indo.current.push(a); return a; }, pincel = () => tela.current?.getContext('2d') ?? null;
  /** De onde o livro sai e para onde volta: exatamente em cima da capa da página. */
  const partida = () => { const o = origem(), q = pe('.lv-voo').parentElement!.getBoundingClientRect(); if (!o) return 'translateY(40px) scale(.5)'; const pai = o.parentElement!.getBoundingClientRect(), x = pai.left + o.offsetLeft + o.offsetWidth / 2, y = pai.top + o.offsetTop + o.offsetHeight / 2; return `translate(${x - q.left - q.width / 2}px, ${y - q.top - q.height / 2}px) scale(${o.offsetWidth / L})`; };
  /** As folhas ficam entre a página e a capa. Depois que a capa passa do meio, vão para a frente dela sem mudar de tamanho na tela. */
  const camada = (frente: boolean) => { const t = tela.current; if (!t) return; const z = L * .3; t.style.transform = frente ? `translateZ(${z}px) scale(${(m.P - z) / m.P})` : 'translateZ(-1px)'; };
  const pintar = (soltas: [HTMLCanvasElement | null, number][]) => { const c = pincel(); if (!c) return; limpar(c); if (v.current.abertas && m.esq > 60) desenharFolha(c, v.current.deitada, .985, m); for (const [f, k] of soltas) desenharFolha(c, f, k, m); };
  const face = (i: number) => { const g = v.current.folhas; if (!g.has(i)) g.set(i, imprimir(pe('.lv-pagina'), v.current.n, i, v.current.total, m)); return g.get(i)!; };
  const mostrar = (i: number) => { v.current.n = i; pe('.lv-texto').style.transform = `translateX(${-i * L}px)`; setN(i); };

  /* ----- abrir e fechar ----- */
  useLayoutEffect(() => {
    const d = ref.current!, e = v.current; vivo.current = true; if (!d.open) d.showModal(); pe('.lv-pagina').focus({ preventScroll: true }); document.documentElement.style.overflow = 'hidden';
    if (!movimentoLigado()) { d.dataset.parado = ''; setPronto(true); } else {
      const ang = (k: number) => INICIAL - (360 + INICIAL) * GIRO(k), o = { duration: T_GIRO, easing: 'linear' }, de = partida(), capa = rosto(l.titulo, l.autor, m); camada(false);
      mexer('.lv-fundo', [{ opacity: 0 }, { opacity: 1 }], { duration: 700, easing: 'ease-out' });
      const relogio = mexer('.lv-voo', [{ transform: de, easing: 'cubic-bezier(.7,0,.2,1)' }, { transform: 'translate(0px, 0px) scale(.76)', offset: .62, easing: 'cubic-bezier(.45,0,.15,1)' }, { transform: 'translate(0px, 0px) scale(1)' }], { duration: ABRE + 320 + T_FOLHA });
      mexer('.lv-gira', amostras((k) => ({ transform: `rotateY(${ang(k).toFixed(2)}deg)` })), o);
      for (const [s, g] of [['.lv-capa .lv-luz', 0], ['.lv-lombada .lv-luz', -90], ['.lv-atras .lv-luz', 180], ['.lv-corte .lv-luz', 90]] as const) mexer(s, amostras((k) => ({ opacity: sombra(ang(k) + g) })), o);
      mexer('.lv-chao', [...amostras((k) => ({ opacity: 1, transform: `scaleX(${(.4 + .6 * Math.abs(Math.cos((ang(k) * Math.PI) / 180))).toFixed(3)})`, offset: k * .7 })), { opacity: 0, transform: 'scaleX(1.1)', offset: 1 }], { duration: T_GIRO / .7, easing: 'linear' });
      mexer('.lv-capa', [{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(-174deg)' }], { duration: T_ABRE, delay: ABRE, easing: SUAVE });
      // duas folhas seguem a capa: a guarda e a folha de rosto
      const quadro = () => { const t = Number(relogio.currentTime ?? 0), a = (t - ABRE - 90) / (T_FOLHA - 60), b = (t - ABRE - 320) / T_FOLHA; if (t >= ABRE - 40) { camada(CAPA(Math.min(1, Math.max(0, (t - ABRE) / T_ABRE))) * 174 > 90); const f: [HTMLCanvasElement | null, number][] = [[capa, Math.min(1, Math.max(0, b))], [null, Math.min(1, Math.max(0, a))]]; if (b >= .5) f.reverse(); pintar(f.filter(([, k]) => k < 1 || m.esq > 60)); }
        if (b >= 1) { e.deitada = capa; e.abertas = true; pintar([]); setPronto(true); } else e.quadro = requestAnimationFrame(quadro); }; e.quadro = requestAnimationFrame(quadro);
    }
    return () => { vivo.current = false; cancelAnimationFrame(e.quadro); indo.current.forEach((a) => a.cancel()); indo.current = []; document.documentElement.style.overflow = ''; d.close(); };
  }, []);
  // fechar: as folhas voltam, a capa bate e o livro pousa no lugar de onde saiu
  useEffect(() => {
    if (!fechando) return; const e = v.current; setPronto(false); cancelAnimationFrame(e.quadro); if (!movimentoLigado()) { sumir(); return; }
    const o = { duration: 460, easing: 'cubic-bezier(.5,0,.3,1)' }, volta = (s: string, para: Keyframe, op: KeyframeAnimationOptions) => { const x = pe(s), c = getComputedStyle(x); return mexer(s, [{ transform: c.transform === 'none' ? 'none' : c.transform, opacity: c.opacity }, para], op); };
    const x = new DOMMatrixReadOnly(getComputedStyle(pe('.lv-capa')).transform), g = (Math.atan2(-x.m13, x.m11) * 180) / Math.PI, capa = g > 0 ? g - 360 : g, solta = e.deitada, t0 = performance.now(), esteve = e.abertas; e.abertas = false;
    const quadro = (t: number) => { const k = 1 - Math.min(1, Math.max(0, (t - t0) / 430)); if (esteve) { camada(k > .42); pintar([[solta, k]]); } else pintar([]); if (k > 0) e.quadro = requestAnimationFrame(quadro); }; quadro(t0);
    mexer('.lv-capa', [{ transform: `rotateY(${capa}deg)` }, { transform: 'rotateY(0deg)' }], { ...o, delay: 100 });
    volta('.lv-fundo', { opacity: 0 }, { duration: 420, delay: 420, easing: 'ease-in' }); volta('.lv-gira', { transform: `rotateY(${INICIAL}deg)` }, { duration: 560, delay: 380, easing: SUAVE });
    volta('.lv-voo', { transform: partida() }, { duration: 620, delay: 340, easing: 'cubic-bezier(.6,0,.2,1)' }).onfinish = sumir;
    const t = setTimeout(sumir, 1500); return () => clearTimeout(t);
  }, [fechando]);

  /* ----- dividir em páginas: o texto corre em colunas do tamanho da folha ----- */
  const contar = () => { const e = v.current, f = ref.current?.querySelector<HTMLElement>('.lv-fim'), u = ref.current?.querySelector<HTMLElement>('.lv-marca'); if (!f) return; const na = (x: HTMLElement) => Math.floor(x.offsetLeft / L), q = na(f) + 1; e.folhas.clear();
    // o botão não fica sozinho numa folha: a letra diminui um pouco
    if (!justa && u && na(u) < na(f)) { setJusta(true); return; } e.total = q; setTotal(q); if (e.n >= q) mostrar(q - 1); };
  useLayoutEffect(() => { setJusta(false); }, [p]);
  useLayoutEffect(contar, [p, ajuda, fim, justa]); useEffect(() => { void document.fonts.load('17px Gelasio').then(() => vivo.current && contar()); }, []);
  // na primeira vez que a página aparece, a ponta levanta e mostra que tem mais
  useEffect(() => { if (!pronto || total < 2 || v.current.n || !movimentoLigado()) return; let q = 0; const espera = window.setTimeout(() => { const e = v.current; if (e.mao || e.n) return; const f = face(0), t0 = performance.now(); e.mao = { face: f, lado: 1, vira: false }; mostrar(1); const passo = (t: number) => { const x = Math.min(1, Math.max(0, (t - t0) / 1050)); pintar([[f, .17 * Math.sin(Math.PI * x) ** 1.4]]); if (x < 1) e.quadro = q = requestAnimationFrame(passo); else { e.mao = null; mostrar(0); pintar([]); } }; passo(t0); }, 420); return () => { clearTimeout(espera); if (q) { cancelAnimationFrame(q); if (vivo.current && v.current.mao && !v.current.dedo) { v.current.mao = null; } } }; }, [pronto, total > 1]);

  /* ----- virar ----- */
  /** Põe a folha na mão. Para a frente, a página seguinte já fica embaixo; para trás, a anterior vem por cima. */
  const pegarFolha = (lado: 1 | -1) => { const e = v.current; if (e.mao) { /* toque no meio de outra virada: a anterior termina na hora */ cancelAnimationFrame(e.quadro); const h = e.mao; e.mao = null; if ((h.lado > 0) !== h.vira) mostrar(e.n - 1); if (h.lado > 0 && h.vira) e.deitada = h.face; pintar([]); } const alvo = e.n + lado; if (alvo < 0 || alvo >= e.total) return false; const f = face(lado > 0 ? e.n : alvo); e.mao = { face: f, lado, vira: false }; e.k = lado > 0 ? 0 : 1; pintar([[f, e.k]]); if (lado > 0) mostrar(alvo); return true; };
  const soltarFolha = (vira: boolean, duracao = VIRAR) => { const e = v.current, h = e.mao; if (!h) return; h.vira = vira; const de = e.k, para = (h.lado > 0) === vira ? 1 : 0, dur = Math.max(240, duracao * Math.abs(para - de)), t0 = performance.now(); cancelAnimationFrame(e.quadro);
    if (vira && pegar().ajustes.leitor.somPagina) void somDePagina();
    const quadro = (t: number) => { const x = Math.min(1, Math.max(0, (t - t0) / dur)), s = de === 0 || de === 1 ? x * x * (3 - 2 * x) * .55 + x * .45 : 1 - (1 - x) ** 2; e.k = de + (para - de) * s; if (x < 1) { pintar([[h.face, e.k]]); e.quadro = requestAnimationFrame(quadro); return; }
      e.mao = null; if ((h.lado > 0) !== vira) mostrar(e.n - 1); if (h.lado > 0 && vira) e.deitada = h.face; pintar([]); }; e.quadro = requestAnimationFrame(quadro); };
  const virar = (lado: 1 | -1) => { const e = v.current; if (!pronto || e.dedo?.lado) return; if (!movimentoLigado()) { const i = e.n + lado; if (i >= 0 && i < e.total) mostrar(i); return; } if (pegarFolha(lado)) soltarFolha(true); };
  const baixou = (x: PointerEvent) => { if (!pronto || x.button || v.current.dedo) return; v.current.dedo = { id: x.pointerId, x: x.clientX, y: x.clientY, t: performance.now(), lado: 0, k: 0 }; };
  const moveu = (x: PointerEvent) => { const e = v.current, d = e.dedo; if (!d || d.id !== x.pointerId) return; const dx = x.clientX - d.x;
    if (!d.lado) { if (Math.abs(dx) < 9 || Math.abs(dx) < Math.abs(x.clientY - d.y)) return; const lado = dx < 0 ? 1 : -1; if (!movimentoLigado()) { e.dedo = null; virar(lado); return; } if (!pegarFolha(lado)) { e.dedo = null; return; } d.lado = lado; try { (x.currentTarget as Element).setPointerCapture(x.pointerId); } catch { /* o dedo já saiu */ } }
    e.k = viradaEm(d.lado > 0 ? L + Math.min(0, dx) * 1.5 : -L + Math.max(0, dx) * 1.9, m); cancelAnimationFrame(e.quadro); e.quadro = requestAnimationFrame(() => { if (e.mao) pintar([[e.mao.face, e.k]]); }); };
  const soltou = (x: PointerEvent, valeu: boolean) => { const e = v.current, d = e.dedo; if (!d || d.id !== x.pointerId) return; e.dedo = null; const dx = x.clientX - d.x;
    if (d.lado) { const rapido = Math.abs(dx) / Math.max(1, performance.now() - d.t) > .45 && Math.sign(-dx) === d.lado; soltarFolha(valeu && (rapido || Math.abs(dx) > L * .3), 620); return; }
    if (!valeu || (x.target as Element).closest('button') || Math.hypot(dx, x.clientY - d.y) > 9 || performance.now() - d.t > 500) return; const q = pe('.lv-pagina').getBoundingClientRect(), onde = (x.clientX - q.left) / q.width; if (onde > .62) virar(1); else if (onde < .3) virar(-1); };
  const tecla = (x: KeyboardEvent) => { if (x.key === 'ArrowRight' || x.key === 'PageDown') virar(1); else if (x.key === 'ArrowLeft' || x.key === 'PageUp') virar(-1); else return; x.preventDefault(); };
  const outra = p?.tipo === 'trecho' ? 'Como começa' : 'Sinopse', paragrafos = p && p.tipo !== 'nada' ? p.texto.split(/\n+/).filter((x) => x.trim()) : [];
  return <dialog ref={ref} className={`livrao${pronto ? ' pronto' : ''}${web || l.capa ? ' com-foto' : ''}`} aria-label={`Sinopse de ${l.titulo}`} style={{ '--L': `${L}px`, '--E': `${E}px`, '--P': `${m.P}px`, '--letra': `${(letra(L) * (justa ? .93 : 1)).toFixed(2)}px` } as never} onKeyDown={tecla} onCancel={(e) => { e.preventDefault(); fecharFolha(); }} onClick={(e) => { if (pronto && !(e.target as Element).closest('.lv-pagina, .lv-topo')) fecharFolha(); }}>
    <div className="lv-fundo" aria-hidden="true" /><div className="lv-topo"><button className="redondo" aria-label="Fechar o livro" onClick={fecharFolha}><Icone n="fechar" /></button></div>
    <div className="lv-cena"><div className="lv-voo"><span className="lv-chao" aria-hidden="true" /><div className="lv-gira">
      <span className="lv-atras" data-paleta={sementeCapa(l) % 6} aria-hidden="true">{foto && <img src={foto} alt="" referrerPolicy="no-referrer" />}<i className="lv-luz" /></span><span className="lv-corte" aria-hidden="true"><i className="lv-luz" /></span><span className="lv-lombada" data-paleta={sementeCapa(l) % 6} aria-hidden="true">{foto && <img src={foto} alt="" referrerPolicy="no-referrer" />}<b>{l.titulo}</b><i className="lv-luz" /></span>
      <article className="lv-pagina" tabIndex={-1} data-continua={n < total - 1 || undefined} onPointerDown={baixou} onPointerMove={moveu} onPointerUp={(e) => soltou(e, true)} onPointerCancel={(e) => soltou(e, false)}>
        <div className="lv-janela" onScroll={(e) => { e.currentTarget.scrollLeft = 0; }}><div className="lv-texto"><header><small>{outra}</small><h2>{l.titulo}</h2></header>
          {!p ? <p className="lv-vazio" role="status">Abrindo a página…</p> : p.tipo === 'nada' ? <div className="lv-vazio"><p>Este livro ainda não tem sinopse.</p>{ajuda}</div> : paragrafos.map((x, i) => <p key={i} className={i ? '' : 'lv-primeira'}>{x}{i === paragrafos.length - 1 && <i className="lv-marca" />}</p>)}
          <footer className="lv-fim" inert={n < total - 1}>{p?.tipo === 'trecho' && ajuda}{p && fim}</footer></div></div>
        {total > 1 && <nav className="lv-pe" aria-label="Páginas da sinopse"><button aria-label="Página anterior" disabled={!n} onClick={() => virar(-1)}><Icone n="voltar" t={18} /></button><span role="status">{n + 1} de {total}</span><button className="lv-mais" aria-label="Próxima página" disabled={n === total - 1} onClick={() => virar(1)}>Continua<Icone n="seta" t={16} /></button></nav>}</article>
      <canvas ref={tela} className="lv-tela" aria-hidden="true" width={Math.round((L + m.esq + m.dir) * m.px)} height={Math.round((H + m.cima * 2) * m.px)} style={{ left: -m.esq, top: -m.cima, width: L + m.esq + m.dir, height: H + m.cima * 2, transformOrigin: `${m.esq + L / 2}px ${m.cima + H / 2}px` }} />
      <span className="lv-capa" aria-hidden="true"><span className="lv-frente">{web !== undefined ? <CapaWeb tam="cheia" url={web} titulo={l.titulo} autor={l.autor} /> : <Capa livro={l} tam="cheia" />}<i className="lv-luz" /></span><span className="lv-guarda" data-paleta={sementeCapa(l) % 6} /></span>
    </div></div></div></dialog>;
}

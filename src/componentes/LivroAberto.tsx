import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useEstado } from '../estado/loja';
import { abrirFolha, fecharFolha, ir, useRota } from '../nav/rota';
import { vibrar } from '../servicos/aparelho';
import { paginaDoLivro, procurarSinopse, type Pagina } from '../servicos/sinopse';
import { movimentoLigado } from '../temas/aplicar';
import type { Livro } from '../tipos/modelos';
import { useCapa } from '../servicos/capas';
import { Capa, sementeCapa } from './Capa';
import { Icone } from './Icone';
import { Livro3D } from './Livro3D';

const VISTO = 'viu-abrir', SEGURAR = 420, INICIAL = 33; // graus em que a capa já fica na tela
const jaViu = () => { try { return localStorage.getItem(VISTO) === '1'; } catch { return false; } };
/** A capa da página do livro. Segurar faz o livro girar e abrir na sinopse. */
export function CapaViva({ livro }: { livro: Livro }) {
  const quer = useRota().folha === 'sinopse', [montado, setMontado] = useState(quer), [viu] = useState(jaViu), ref = useRef<HTMLButtonElement>(null), dedo = useRef({ t: 0, x: 0, y: 0 });
  useEffect(() => { if (quer) { setMontado(true); try { localStorage.setItem(VISTO, '1'); } catch { /* a dica aparece de novo */ } } }, [quer]);
  const solta = () => { clearTimeout(dedo.current.t); dedo.current.t = 0; ref.current?.classList.remove('segurando'); }, abrir = () => { solta(); vibrar(18); abrirFolha('sinopse'); }; useEffect(() => solta, []);
  return <><button type="button" ref={ref} className={`capa-viva${montado ? ' fora' : ''}`} aria-label={`Abrir ${livro.titulo} na sinopse`} aria-description="Segure a capa" onContextMenu={(e) => e.preventDefault()}
    onPointerDown={(e) => { if (e.button) return; solta(); dedo.current = { t: window.setTimeout(abrir, SEGURAR), x: e.clientX, y: e.clientY }; ref.current?.classList.add('segurando'); }} onPointerMove={(e) => { if (dedo.current.t && Math.hypot(e.clientX - dedo.current.x, e.clientY - dedo.current.y) > 12) solta(); }} onPointerUp={solta} onPointerCancel={solta} onPointerLeave={solta}
    onClick={(e) => { if (!(e.nativeEvent as MouseEvent).detail) abrir(); }}><Livro3D livro={livro} /></button>{!viu && <small className="capa-dica">Segure a capa para abrir o livro</small>}
    {montado && <Livrao livro={livro} fechando={!quer} origem={() => ref.current?.querySelector<HTMLElement>('.livro3d-corpo') ?? null} fim={() => setMontado(false)} />}</>;
}

/* ---------- a animação ---------- */
/** Curva de Bézier, como a do editor de gráficos: devolve o quanto andou em cada instante. */
function curva(x1: number, y1: number, x2: number, y2: number) { const b = (t: number, a: number, c: number) => 3 * a * t * (1 - t) ** 2 + 3 * c * t * t * (1 - t) + t ** 3; return (x: number) => { let a = 0, z = 1; for (let i = 0; i < 24; i++) { const m = (a + z) / 2; if (b(m, x1, x2) < x) a = m; else z = m; } return b((a + z) / 2, y1, y2); }; }
const GIRO = curva(.72, 0, .14, 1), T_GIRO = 1750, ABRE = 1560, T_ABRE = 1050, SUAVE = 'cubic-bezier(.5,0,.14,1)';
const passos = 48, amostras = (f: (k: number) => Keyframe) => Array.from({ length: passos + 1 }, (_, i) => f(i / passos));
/** Quanto a face escurece virada `g` graus. Até uns 40 fica clara: a capa sai da página sem mudar de cor. */
const sombra = (g: number) => ((.66 * Math.max(0, .78 - Math.max(0, Math.cos((g * Math.PI) / 180)))) / .78).toFixed(3);

function Livrao({ livro: l, fechando, origem, fim }: { livro: Livro; fechando: boolean; origem: () => HTMLElement | null; fim: () => void }) {
  const ref = useRef<HTMLDialogElement>(null), { livros } = useEstado(), foto = useCapa(l, 'mini'), atual = livros.find((x) => x.id === l.id) ?? l, [p, setP] = useState<Pagina | null>(null), [busca, setBusca] = useState<'' | 'indo' | 'nada' | 'erro'>(''), [pronto, setPronto] = useState(false), vivo = useRef(true), indo = useRef<Animation[]>([]);
  const [L] = useState(() => Math.round(Math.min(innerWidth - 20, (innerHeight - 132) / 1.5, 480))), E = Math.round(L * .15);
  useEffect(() => { vivo.current = true; void paginaDoLivro(l).then((x) => { if (vivo.current) setP(x); }); return () => { vivo.current = false; }; }, []);
  const pe = (s: string) => ref.current!.querySelector<HTMLElement>(s)!, mexer = (s: string, k: Keyframe[], o: KeyframeAnimationOptions) => { const a = pe(s).animate(k, { fill: 'both', ...o }); indo.current.push(a); return a; };
  /** De onde o livro sai e para onde volta: exatamente em cima da capa da página. */
  const partida = () => { const o = origem(), q = pe('.lv-voo').parentElement!.getBoundingClientRect(); if (!o) return 'translateY(40px) scale(.5)'; const pai = o.parentElement!.getBoundingClientRect(), x = pai.left + o.offsetLeft + o.offsetWidth / 2, y = pai.top + o.offsetTop + o.offsetHeight / 2; return `translate(${x - q.left - q.width / 2}px, ${y - q.top - q.height / 2}px) scale(${o.offsetWidth / L})`; };
  useLayoutEffect(() => {
    const d = ref.current!; if (!d.open) d.showModal(); pe('.lv-pagina').focus({ preventScroll: true }); document.documentElement.style.overflow = 'hidden';
    if (!movimentoLigado()) { d.dataset.parado = ''; setPronto(true); } else {
      const ang = (k: number) => INICIAL - (360 + INICIAL) * GIRO(k), o = { duration: T_GIRO, easing: 'linear' }, de = partida();
      mexer('.lv-fundo', [{ opacity: 0 }, { opacity: 1 }], { duration: 700, easing: 'ease-out' });
      mexer('.lv-voo', [{ transform: de, easing: 'cubic-bezier(.7,0,.2,1)' }, { transform: 'translate(0px, 0px) scale(.76)', offset: .62, easing: 'cubic-bezier(.45,0,.15,1)' }, { transform: 'translate(0px, 0px) scale(1)' }], { duration: ABRE + T_ABRE });
      mexer('.lv-gira', amostras((k) => ({ transform: `rotateY(${ang(k).toFixed(2)}deg)` })), o);
      for (const [s, g] of [['.lv-capa .lv-luz', 0], ['.lv-lombada .lv-luz', -90], ['.lv-atras .lv-luz', 180], ['.lv-corte .lv-luz', 90]] as const) mexer(s, amostras((k) => ({ opacity: sombra(ang(k) + g) })), o);
      mexer('.lv-chao', [...amostras((k) => ({ opacity: 1, transform: `scaleX(${(.4 + .6 * Math.abs(Math.cos((ang(k) * Math.PI) / 180))).toFixed(3)})`, offset: k * .7 })), { opacity: 0, transform: 'scaleX(1.1)', offset: 1 }], { duration: T_GIRO / .7, easing: 'linear' });
      mexer('.lv-capa', [{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(-174deg)' }], { duration: T_ABRE, delay: ABRE, easing: SUAVE });
      mexer('.lv-f1', [{ transform: 'translateZ(-.6px) rotateY(0deg)' }, { transform: 'translateZ(-.6px) rotateY(-172deg)' }], { duration: T_ABRE - 60, delay: ABRE + 150, easing: SUAVE });
      const u = mexer('.lv-f2', [{ transform: 'translateZ(-1.2px) rotateY(0deg)' }, { transform: 'translateZ(-1.2px) rotateY(-170deg)' }], { duration: T_ABRE - 80, delay: ABRE + 290, easing: SUAVE }); u.onfinish = () => { if (vivo.current) setPronto(true); };
      mexer('.lv-pagina .lv-luz', [{ opacity: .55 }, { opacity: 0 }], { duration: T_ABRE, delay: ABRE + 200, easing: 'ease-out' });
    }
    return () => { indo.current.forEach((a) => a.cancel()); indo.current = []; document.documentElement.style.overflow = ''; d.close(); };
  }, []);
  // fechar: as folhas voltam, a capa bate e o livro pousa no lugar de onde saiu
  useEffect(() => {
    if (!fechando) return; setPronto(false); if (!movimentoLigado()) { fim(); return; } const o = { duration: 460, easing: 'cubic-bezier(.5,0,.3,1)' }, volta = (s: string, para: Keyframe, op: KeyframeAnimationOptions) => { const e = pe(s), c = getComputedStyle(e); return mexer(s, [{ transform: c.transform === 'none' ? 'none' : c.transform, opacity: c.opacity }, para], op); };
    for (const [s, n] of [['.lv-f2', 0], ['.lv-f1', 50], ['.lv-capa', 100]] as const) { const e = pe(s), t = getComputedStyle(e).transform, m = new DOMMatrixReadOnly(t), g = (Math.atan2(-m.m13, m.m11) * 180) / Math.PI; mexer(s, [{ transform: `rotateY(${g > 0 ? g - 360 : g}deg)` }, { transform: 'rotateY(0deg)' }], { ...o, delay: n }); }
    volta('.lv-fundo', { opacity: 0 }, { duration: 420, delay: 420, easing: 'ease-in' }); volta('.lv-gira', { transform: `rotateY(${INICIAL}deg)` }, { duration: 560, delay: 380, easing: SUAVE });
    volta('.lv-voo', { transform: partida() }, { duration: 620, delay: 340, easing: 'cubic-bezier(.6,0,.2,1)' }).onfinish = fim;
    const t = setTimeout(fim, 1500); return () => clearTimeout(t);
  }, [fechando]);
  const procurar = async () => { setBusca('indo'); try { const s = await procurarSinopse(atual); if (!vivo.current) return; if (s) { setP({ tipo: 'sinopse', texto: s }); setBusca(''); pe('.lv-pagina').scrollTop = 0; } else setBusca('nada'); } catch { if (vivo.current) setBusca('erro'); } };
  const botao = <>{busca === 'nada' ? <small>As bases de livros não têm a sinopse dele.</small> : busca === 'erro' ? <small>Sem resposta da base. Confira a internet.</small> : null}{busca !== 'nada' && <button className="lv-link" disabled={busca === 'indo'} onClick={() => void procurar()}>{busca === 'indo' ? 'Procurando…' : 'Procurar a sinopse na internet'}</button>}</>;
  return <dialog ref={ref} className={`livrao${pronto ? ' pronto' : ''}${l.capa ? ' com-foto' : ''}`} aria-label={`Sinopse de ${l.titulo}`} style={{ '--L': `${L}px`, '--E': `${E}px`, '--P': `${Math.round((640 * L) / 172)}px` } as never} onCancel={(e) => { e.preventDefault(); fecharFolha(); }} onClick={(e) => { /* soltar o dedo da capa também gera um toque aqui */ if (pronto && !(e.target as Element).closest('.lv-pagina, .lv-topo')) fecharFolha(); }}>
    <div className="lv-fundo" aria-hidden="true" /><div className="lv-topo"><button className="redondo" aria-label="Fechar o livro" onClick={fecharFolha}><Icone n="fechar" /></button></div>
    <div className="lv-cena"><div className="lv-voo"><span className="lv-chao" aria-hidden="true" /><div className="lv-gira">
      <span className="lv-atras" data-paleta={sementeCapa(l) % 6} aria-hidden="true">{foto && <img src={foto} alt="" />}<i className="lv-luz" /></span><span className="lv-corte" aria-hidden="true"><i className="lv-luz" /></span><span className="lv-lombada" data-paleta={sementeCapa(l) % 6} aria-hidden="true">{foto && <img src={foto} alt="" />}<b>{l.titulo}</b><i className="lv-luz" /></span>
      <article className="lv-pagina" tabIndex={-1}><div className="lv-texto"><header><small>{p?.tipo === 'trecho' ? 'Como começa' : 'Sinopse'}</small><h2>{l.titulo}</h2></header>
        {!p ? <p className="lv-vazio" role="status">Abrindo a página…</p> : p.tipo === 'nada' ? <div className="lv-vazio"><p>Este livro ainda não tem sinopse.</p>{botao}<button className="lv-link" onClick={() => ir(`/editar/${l.id}`)}>Escrever a minha</button></div> : <>{p.texto.split(/\n+/).filter((x) => x.trim()).map((x, i) => <p key={i} className={i ? '' : 'lv-primeira'}>{x}</p>)}{p.tipo === 'trecho' && <footer>{botao}</footer>}</>}</div><i className="lv-luz" aria-hidden="true" /></article>
      <span className="lv-folha lv-f2" aria-hidden="true" /><span className="lv-folha lv-f1" aria-hidden="true" />
      <span className="lv-capa" aria-hidden="true"><span className="lv-frente"><Capa livro={l} tam="cheia" /><i className="lv-luz" /></span><span className="lv-guarda" data-paleta={sementeCapa(l) % 6} /></span>
    </div></div></div></dialog>;
}

import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { ajustar, useEstado } from '../estado/loja';
import { abrirFolha, fecharFolha, useRota } from '../nav/rota';
import { vibrar } from '../servicos/aparelho';
import { num } from '../servicos/datas';
import { guiar, novoJogo, passo, type Jogo } from '../jogo/labirinto';
import { ALT, desenhar, Efeitos, LARG, pintarFundo, type Pincel } from '../jogo/desenho';
import { acordar, calar, dormir, mudo, tocar } from '../jogo/sons';
import { movimentoLigado } from '../temas/aplicar';
import { Corvo, Olhos } from './Corvo';
import { Icone } from './Icone';

/** Uma janelinha escura no fim dos Ajustes. Três batidas e um silêncio abrem a sala; quem bate demais é ignorado. */
export function JanelaDoCorvo() {
  const { ajustes } = useEstado(), aberta = useRota().folha === 'corvo', [olho, setOlho] = useState(false), [fala, setFala] = useState(''), n = useRef(0), t = useRef(0), t2 = useRef(0), vindo = useRef(false), vidro = useRef<HTMLButtonElement>(null);
  useEffect(() => () => { clearTimeout(t.current); clearTimeout(t2.current); }, []);
  if (!ajustes.mascote) return null;
  const bater = () => {
    if (vindo.current) return; // os olhos já abriram: um toque a mais não o manda embora
    n.current++; vibrar(18); setOlho(false); setFala(''); clearTimeout(t.current); clearTimeout(t2.current); if (movimentoLigado()) vidro.current?.animate([{ transform: 'none' }, { transform: 'scale(.94)' }, { transform: 'none' }], 150);
    t.current = window.setTimeout(() => { const b = n.current; n.current = 0; if (b === 3) { vindo.current = true; setOlho(true); vibrar(40); t.current = window.setTimeout(() => { vindo.current = false; setOlho(false); abrirFolha('corvo'); }, 750); return; } setOlho(b < 3); setFala(b < 3 ? 'Três batidas. Depois, silêncio.' : 'Só três. Depois, silêncio.'); t2.current = window.setTimeout(() => { setOlho(false); setFala(''); }, 3600); }, n.current < 3 ? 1700 : 800); // sem pressa entre as batidas
  };
  return <div className="janela-corvo"><button ref={vidro} aria-label="Janela escura" onClick={bater}><Olhos tam={44} aberto={olho} /></button><p role="status">{fala}</p>{aberta && <Sala />}</div>;
}
const TECLAS: Record<string, number> = { ArrowUp: 0, w: 0, ArrowLeft: 1, a: 1, ArrowDown: 2, s: 2, ArrowRight: 3, d: 3 };
/** A sala acende, o corvo aparece e o labirinto começa. Deslizar o dedo em qualquer lugar da tela guia o corvo. */
function Sala() {
  const { ajustes } = useEstado(), recorde = ajustes.corvoRecorde ?? 0, [aceso, setAceso] = useState(false), [olho, setOlho] = useState(false), [tela, setTela] = useState<'capa' | 'jogo' | 'pausa' | 'fim'>('capa'), [placar, setPlacar] = useState({ pontos: 0, penas: 3, noite: 1 }), [novo, setNovo] = useState(false), [quieto, setQuieto] = useState(mudo());
  const dlg = useRef<HTMLDialogElement>(null), cv = useRef<HTMLCanvasElement>(null), jogo = useRef<Jogo | null>(null), pin = useRef<Pincel | null>(null), fx = useRef(new Efeitos()), dedo = useRef<{ x: number; y: number } | null>(null), melhor = useRef(recorde), telaRef = useRef(tela); telaRef.current = tela;
  const guardar = () => { const p = jogo.current?.pontos ?? 0; if (p > melhor.current) { melhor.current = p; void ajustar({ corvoRecorde: p }); return true; } return false; };
  useEffect(() => {
    const d = dlg.current!, t = [window.setTimeout(() => setOlho(true), 350), window.setTimeout(() => setAceso(true), 1250)]; if (!d.open) d.showModal();
    const some = () => { if (document.hidden && telaRef.current === 'jogo') setTela('pausa'); }; document.addEventListener('visibilitychange', some);
    return () => { t.forEach(clearTimeout); document.removeEventListener('visibilitychange', some); guardar(); dormir(); d.close(); };
  }, []);
  useEffect(() => {
    if (tela !== 'jogo') return; const g = cv.current!.getContext('2d')!; let q = 0, antes = performance.now();
    const quadro = (agora: number) => {
      const j = jogo.current!, dt = Math.min(.05, (agora - antes) / 1000); antes = agora; if (pin.current?.noite !== j.noite) pin.current = pintarFundo(j);
      for (const e of passo(j, dt)) { fx.current.de(e); tocar(e.q); if (e.q === 'pega') vibrar(90); else if (e.q === 'traca' || e.q === 'lua') vibrar(18); if (e.q === 'fim') { setNovo(guardar()); setTela('fim'); } }
      fx.current.andar(dt); desenhar(g, j, pin.current!, fx.current, agora / 1000); setPlacar((a) => (a.pontos === j.pontos && a.penas === j.penas && a.noite === j.noite ? a : { pontos: j.pontos, penas: j.penas, noite: j.noite })); q = requestAnimationFrame(quadro);
    };
    q = requestAnimationFrame(quadro); const f = (e: KeyboardEvent) => { const d = TECLAS[e.key]; if (d !== undefined) { e.preventDefault(); guiar(jogo.current!, d); } }; addEventListener('keydown', f); return () => { cancelAnimationFrame(q); removeEventListener('keydown', f); };
  }, [tela]);
  const comecar = () => { acordar(); tocar('inicio'); jogo.current = novoJogo(); pin.current = null; fx.current = new Efeitos(); setNovo(false); setTela('jogo'); };
  const descer = (e: PointerEvent) => { dedo.current = { x: e.clientX, y: e.clientY }; };
  const mexer = (e: PointerEvent) => { const o = dedo.current; if (!o || tela !== 'jogo') return; const x = e.clientX - o.x, y = e.clientY - o.y; if (Math.max(Math.abs(x), Math.abs(y)) < 14) return; guiar(jogo.current!, Math.abs(x) > Math.abs(y) ? (x > 0 ? 3 : 1) : y > 0 ? 2 : 0); dedo.current = { x: e.clientX, y: e.clientY }; };
  const capa = tela === 'capa';
  return <dialog ref={dlg} className="sala" data-aceso={aceso} data-tela={tela} aria-label="Sala do corvo" onCancel={(e) => { e.preventDefault(); fecharFolha(); }} onPointerDown={descer} onPointerMove={mexer} onPointerUp={() => { dedo.current = null; }} onPointerCancel={() => { dedo.current = null; }}>
    {capa ? <><svg className="sala-parede" viewBox="0 0 360 780" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><radialGradient id="sala-luz"><stop stopColor="#e2a868" stopOpacity=".55" /><stop offset=".55" stopColor="#8a4f9a" stopOpacity=".28" /><stop offset="1" stopColor="#2a1b4a" stopOpacity="0" /></radialGradient></defs><rect width="360" height="780" fill="#2a1b4a" /><ellipse cx="180" cy="420" rx="230" ry="300" fill="url(#sala-luz)" /><g fill="none" stroke="#6b50a8" strokeWidth="2"><path d="M50 780V300C50 190 110 110 180 60c70 50 130 130 130 240v480" /><path d="M66 780V304C66 200 120 128 180 82c60 46 114 118 114 222v476" opacity=".6" /></g><g stroke="#4a3580" strokeWidth="1.500">{[90, 150, 210, 270, 330, 390, 450, 510, 570].map((y, k) => <path key={y} d={`M0 ${y}h${k % 2 ? 40 : 28}M360 ${y}h-${k % 2 ? 28 : 40}`} />)}</g></svg>
      <div className="sala-corvo"><Corvo tam={100} parado={!aceso} /></div><span className="breu" aria-hidden="true" /><div className="sala-corvo so-olhos" aria-hidden="true"><Olhos tam={0} aberto={olho} /></div>
      {aceso && <div className="sala-capa"><h2>A Noite das Traças</h2><p>Junte a tinta derramada e fuja das traças. Com uma lua, é o corvo quem caça.</p><button className="botao cor" onClick={comecar}>Jogar</button><small>{recorde ? `Recorde: ${num(recorde)}` : 'Deslize o dedo para guiar o corvo'}</small></div>}</>
      : <><header className="jogo-topo"><span><small>Pontos</small><b role="status">{num(placar.pontos)}</b></span><span><small>Noite</small><b>{placar.noite}</b></span><span className="jogo-penas" role="img" aria-label={`${placar.penas} ${placar.penas === 1 ? 'pena' : 'penas'}`}>{Array.from({ length: placar.penas }, (_, i) => <svg key={i} viewBox="0 0 12 30" width="10" height="25"><path d="M6 1c4 5 5 13 1.500 21L6.500 29h-1L5 22C.8 14 2 6 6 1z" fill="#b89bff" /><path d="M6 4v23" stroke="#3a1a78" /></svg>)}</span>
        <button aria-label={quieto ? 'Ligar o som' : 'Desligar o som'} onClick={() => { calar(!quieto); setQuieto(!quieto); }}><Icone n={quieto ? 'mudo' : 'som'} t={21} /></button><button aria-label="Pausar" disabled={tela !== 'jogo'} onClick={() => setTela('pausa')}><Icone n="pausa" t={20} /></button></header>
        <div className="jogo-area"><canvas ref={cv} width={LARG} height={ALT} role="img" aria-label="Labirinto da biblioteca" />{tela !== 'jogo' && <div className="jogo-quadro"><h2>{tela === 'pausa' ? 'Pausa' : novo ? 'Novo recorde!' : 'As traças venceram'}</h2>{tela === 'fim' && <p><b>{num(placar.pontos)}</b> {placar.pontos === 1 ? 'ponto' : 'pontos'}, noite {placar.noite}{!novo && melhor.current > 0 && <small>Recorde: {num(melhor.current)}</small>}</p>}{tela === 'pausa' ? <button className="botao cor" onClick={() => { acordar(); setTela('jogo'); }}>Continuar</button> : <button className="botao cor" onClick={comecar}>Jogar de novo</button>}</div>}</div></>}
    <button className="sala-sair" aria-label="Sair" onClick={fecharFolha}><Icone n="fechar" t={22} /></button></dialog>;
}

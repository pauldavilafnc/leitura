import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { ajustar, useEstado } from '../estado/loja';
import { abrirFolha, fecharFolha, ir, rotaAtual, useRota } from '../nav/rota';
import { vibrar } from '../servicos/aparelho';
import { num } from '../servicos/datas';
import { guiar, novoJogo, passo, type Jogo } from '../jogo/labirinto';
import { ALT, CAPA_A, CAPA_L, desenhar, desenharCapa, desenharItem, Efeitos, LARG, pintarFundo, type Pincel } from '../jogo/desenho';
import { descansando } from '../servicos/descanso';
import { acordar, calar, dormir, mudo, tocar } from '../jogo/sons';
import { movimentoLigado } from '../temas/aplicar';
import { Olhos } from './Corvo';
import { Icone } from './Icone';

/** Uma janelinha escura no fim dos Ajustes. Três batidas e um silêncio abrem a sala; quem bate demais é ignorado. */
export function JanelaDoCorvo() {
  const { ajustes } = useEstado(), aberta = /^corvo(-jogo)?$/.test(useRota().folha), [olho, setOlho] = useState(false), [fala, setFala] = useState(''), n = useRef(0), t = useRef(0), t2 = useRef(0), vindo = useRef(false), vidro = useRef<HTMLButtonElement>(null);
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
/** A capa e o labirinto. Deslizar o dedo em qualquer lugar da tela guia o corvo. */
function Sala() {
  const { ajustes } = useEstado(), recorde = ajustes.corvoRecorde ?? 0, [tela, setTela] = useState<'capa' | 'jogo' | 'pausa' | 'fim'>('capa'), [placar, setPlacar] = useState({ pontos: 0, penas: 3, noite: 1 }), [novo, setNovo] = useState(false), [quieto, setQuieto] = useState(mudo());
  const dlg = useRef<HTMLDialogElement>(null), cv = useRef<HTMLCanvasElement>(null), jogo = useRef<Jogo | null>(null), pin = useRef<Pincel | null>(null), fx = useRef(new Efeitos()), dedo = useRef<{ x: number; y: number } | null>(null), melhor = useRef(recorde), telaRef = useRef(tela); telaRef.current = tela;
  const guardar = () => { const p = jogo.current?.pontos ?? 0; if (p > melhor.current) { melhor.current = p; void ajustar({ corvoRecorde: p }); return true; } return false; };
  useEffect(() => {
    const d = dlg.current!; if (!d.open) d.showModal();
    const some = () => { if (document.hidden && telaRef.current === 'jogo') setTela('pausa'); }; document.addEventListener('visibilitychange', some);
    return () => { document.removeEventListener('visibilitychange', some); guardar(); dormir(); d.close(); };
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
  // com a partida andando, o X e o Voltar do Android perguntam antes. O jogo é uma entrada a mais no histórico, para o Voltar cair aqui e não fora da sala
  const [saindo, setSaindo] = useState(false), folha = useRota().folha, antes = useRef(folha), jogando = tela === 'jogo' || tela === 'pausa';
  useEffect(() => { if (antes.current === 'corvo-jogo' && folha === 'corvo') { if (telaRef.current === 'jogo' || telaRef.current === 'pausa') { setTela('pausa'); setSaindo(true); ir(`${rotaAtual().caminho}?f=corvo-jogo`); } else setTela('capa'); } antes.current = folha; }, [folha]);
  const embora = () => { if (rotaAtual().folha === 'corvo-jogo') history.go(-2); else fecharFolha(); }, sair = () => { if (jogando) { setTela('pausa'); setSaindo(true); } else embora(); };
  const quadro = saindo ? <><h2>Sair do jogo?</h2><p>Esta partida acaba aqui. {placar.pontos > recorde ? 'O recorde fica guardado.' : ''}</p><button className="botao cor" onClick={() => { setSaindo(false); acordar(); setTela('jogo'); }}>Continuar jogando</button><button className="botao texto" onClick={embora}>Sair</button></>
    : tela === 'pausa' ? <><h2>Pausa</h2><button className="botao cor" onClick={() => { acordar(); setTela('jogo'); }}>Continuar</button></>
    : <><h2>{novo ? 'Novo recorde!' : 'As traças venceram'}</h2><p><b>{num(placar.pontos)}</b> {placar.pontos === 1 ? 'ponto' : 'pontos'}, noite {placar.noite}{!novo && melhor.current > 0 && <small>Recorde: {num(melhor.current)}</small>}</p><button className="botao cor" onClick={comecar}>Jogar de novo</button></>;
  return <dialog ref={dlg} className="sala" data-tela={tela} aria-label="Sala do corvo" onCancel={(e) => { e.preventDefault(); sair(); }} onPointerDown={descer} onPointerMove={mexer} onPointerUp={() => { dedo.current = null; }} onPointerCancel={() => { dedo.current = null; }}>
    {tela === 'capa' ? <CapaDoJogo recorde={recorde} comecar={() => { abrirJogo(); comecar(); }} />
      : <><header className="jogo-topo"><span><small>Pontos</small><b role="status">{num(placar.pontos)}</b></span><span><small>Noite</small><b>{placar.noite}</b></span><span className="jogo-penas" role="img" aria-label={`${placar.penas} ${placar.penas === 1 ? 'pena' : 'penas'}`}>{Array.from({ length: placar.penas }, (_, i) => <svg key={i} viewBox="0 0 12 30" width="10" height="25"><path d="M6 1c4 5 5 13 1.500 21L6.500 29h-1L5 22C.8 14 2 6 6 1z" fill="#b89bff" /><path d="M6 4v23" stroke="#3a1a78" /></svg>)}</span>
        <button aria-label={quieto ? 'Ligar o som' : 'Desligar o som'} onClick={() => { calar(!quieto); setQuieto(!quieto); }}><Icone n={quieto ? 'mudo' : 'som'} t={21} /></button><button aria-label="Pausar" disabled={tela !== 'jogo'} onClick={() => setTela('pausa')}><Icone n="pausa" t={20} /></button></header>
        <div className="jogo-area"><canvas ref={cv} width={LARG} height={ALT} role="img" aria-label="Labirinto da biblioteca" />{tela !== 'jogo' && <div className="jogo-quadro">{quadro}</div>}</div></>}
    <button className="sala-sair" aria-label="Sair" onClick={sair}><Icone n="fechar" t={22} /></button></dialog>;
}
const abrirJogo = () => ir(`${rotaAtual().caminho}?f=corvo-jogo`);
const VALE: ['gota' | 'lua' | 'traca' | 'livro', string, string][] = [['gota', 'Tinta', '10'], ['lua', 'Lua: o corvo caça', '50'], ['traca', 'Traça assustada', '200 ou mais'], ['livro', 'Livro raro', '300 ou mais']];
const Item = ({ q }: { q: 'gota' | 'lua' | 'traca' | 'livro' }) => { const r = useRef<HTMLCanvasElement>(null); useEffect(() => { desenharItem(r.current!.getContext('2d')!, q); }, []); return <canvas ref={r} width={18} height={18} aria-hidden="true" />; };
function CapaDoJogo({ recorde, comecar }: { recorde: number; comecar: () => void }) {
  const cv = useRef<HTMLCanvasElement>(null);
  useEffect(() => { const g = cv.current!.getContext('2d')!; let q = 0; if (!movimentoLigado()) { desenharCapa(g, 2.6); return; } let u = 0; const f = (t: number) => { if (t - u > 40 && !descansando()) { u = t; desenharCapa(g, t / 1000); } q = requestAnimationFrame(f); }; q = requestAnimationFrame(f); return () => cancelAnimationFrame(q); }, []);
  return <div className="jogo-capa"><h2 className="so-leitor">A Noite das Traças</h2><canvas ref={cv} width={CAPA_L} height={CAPA_A} aria-hidden="true" />
    <ul>{VALE.map(([q, nome, v]) => <li key={q}><Item q={q} /><span>{nome}</span><b>{v}</b></li>)}</ul><p>Deslize o dedo para guiar o corvo.</p><button className="jogo-comecar" onClick={comecar}>Começar</button><small>{recorde ? `Recorde: ${num(recorde)}` : 'Três penas, três vidas'}</small></div>;
}

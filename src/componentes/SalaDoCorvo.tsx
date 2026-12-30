import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { ajustar, useEstado } from '../estado/loja';
import { abrirFolha, fecharFolha, useRota } from '../nav/rota';
import { vibrar } from '../servicos/aparelho';
import { hoje } from '../servicos/datas';
import { ENIGMAS, segredos, SINAIS, sinaisDe } from '../servicos/enigmas';
import { pena } from '../servicos/corvoVivo';
import { movimentoLigado } from '../temas/aplicar';
import { Corvo, Olhos } from './Corvo';
import { Icone, type NomeIcone } from './Icone';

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
const LUGARES = [[17, 21], [83, 27], [12, 47], [88, 52], [50, 13]];
function Sala() {
  const { ajustes, livros, sessoes } = useEstado(), feitos = ajustes.enigmas ?? [], [vez] = useState(feitos.length), jaHoje = feitos.includes(hoje()), [veio] = useState(jaHoje), i = (veio ? Math.max(0, vez - 1) : vez) % ENIGMAS.length;
  const [aceso, setAceso] = useState(veio), [olho, setOlho] = useState(false), [fala, setFala] = useState(''), dlg = useRef<HTMLDialogElement>(null), breu = useRef<HTMLSpanElement>(null), palco = useRef<HTMLDivElement>(null), olhos = useRef<HTMLDivElement>(null), ts = useRef<number[]>([]), calado = useRef(false);
  const depois = (ms: number, f: () => void) => { ts.current.push(window.setTimeout(f, ms)); };
  const [segredo] = useState(() => { const l = segredos(livros, sessoes); return l[(veio ? Math.max(0, vez - 1) : vez) % l.length]; });
  const luz = (x: number, y: number) => { breu.current!.style.transform = `translate(${x}px, ${y}px)`; const r = palco.current!.getBoundingClientRect(), v = Math.max(-1, Math.min(1, (x - r.left - r.width * .62) / (r.width * .5))); dlg.current!.style.setProperty('--olhar', v.toFixed(2)); };
  useEffect(() => {
    const d = dlg.current!; if (!d.open) d.showModal(); luz(innerWidth / 2, innerHeight * 1.15); depois(veio ? 100 : 700, () => setOlho(true)); depois(veio ? 500 : 1700, () => setFala(veio ? segredo : ENIGMAS[i].frase));
    if (!veio) depois(1900, () => { const b = breu.current; if (b && !calado.current) { b.classList.add('chega'); luz(innerWidth / 2, innerHeight * .78); depois(1000, () => b.classList.remove('chega')); } });
    let p = 0; const piscar = () => { p = window.setTimeout(() => { setOlho(false); p = window.setTimeout(() => { setOlho(true); piscar(); }, 150); }, 2600 + Math.random() * 3000); }; if (movimentoLigado()) depois(2600, piscar);
    return () => { ts.current.forEach(clearTimeout); clearTimeout(p); d.close(); };
  }, []);
  const mexer = (e: PointerEvent) => { if (aceso) return; calado.current = true; breu.current!.classList.remove('chega'); luz(e.clientX, e.clientY - 20); };
  const gesto = (q: Keyframe[], ms: number) => { if (movimentoLigado()) for (const e of [palco.current!, olhos.current!]) e.animate(q, { duration: ms, easing: 'ease-in-out' }); };
  const responder = (s: NomeIcone) => {
    if (aceso) return; if (s !== ENIGMAS[i].certo) { vibrar(60); gesto([0, -3, 3, -2.5, 2, 0].map((x) => ({ translate: `${x}% 0` })), 520); breu.current!.animate([{ opacity: 1 }, { opacity: .9 }, { opacity: 1 }], 300); setFala('Não.'); depois(1300, () => setFala(ENIGMAS[i].frase)); return; }
    vibrar(35); setAceso(true); setFala(''); void ajustar({ enigmas: [...feitos, hoje()] }); gesto([{ translate: '0 0', scale: '1 1' }, { translate: '0 2%', scale: '1.03 .95', offset: .35 }, { translate: '0 2%', scale: '1.03 .95', offset: .6 }, { translate: '0 0', scale: '1 1' }], 1300); if (movimentoLigado()) [0, 350, 800, 1300].forEach((ms, k) => depois(ms, () => palco.current && pena(palco.current, 12 + k * 22, 6 + (k % 2) * 22)));
    depois(1500, () => setFala(segredo));
  };
  return <dialog ref={dlg} className="sala" data-aceso={aceso} aria-label="Sala do corvo" onCancel={(e) => { e.preventDefault(); fecharFolha(); }} onPointerDown={mexer} onPointerMove={mexer}>
    <svg className="sala-parede" viewBox="0 0 360 780" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><radialGradient id="sala-luz"><stop stopColor="#e2a868" stopOpacity=".55" /><stop offset=".55" stopColor="#8a4f9a" stopOpacity=".28" /><stop offset="1" stopColor="#2a1b4a" stopOpacity="0" /></radialGradient></defs><rect width="360" height="780" fill="#2a1b4a" /><ellipse cx="180" cy="420" rx="230" ry="300" fill="url(#sala-luz)" /><g fill="none" stroke="#6b50a8" strokeWidth="2"><path d="M50 640V300C50 190 110 110 180 60c70 50 130 130 130 240v340" /><path d="M66 640V304C66 200 120 128 180 82c60 46 114 118 114 222v336" opacity=".6" /><path d="M0 640h360" /></g><g stroke="#4a3580" strokeWidth="1.500">{[90, 150, 210, 270, 330, 390, 450, 510, 570].map((y, k) => <path key={y} d={`M0 ${y}h${k % 2 ? 40 : 28}M360 ${y}h-${k % 2 ? 28 : 40}`} />)}</g><path d="M0 640h360v140H0z" fill="#1a1032" /><ellipse cx="180" cy="655" rx="120" ry="14" fill="#0b0518" opacity=".6" /></svg>
    {sinaisDe(i).map((s, k) => <button key={s} className="sinal" style={{ left: `${LUGARES[k][0]}%`, top: `${LUGARES[k][1]}%` }} data-certo={aceso && s === ENIGMAS[i].certo} disabled={aceso} aria-label={SINAIS[s]} onClick={() => responder(s)}><Icone n={s} t={34} /></button>)}
    <div ref={palco} className="sala-corvo"><Corvo tam={100} parado={!aceso} /></div>
    <span ref={breu} className="breu" aria-hidden="true" /><div ref={olhos} className="sala-corvo so-olhos" aria-hidden="true"><Olhos tam={0} aberto={olho} /></div>
    <p className="sala-fala" role="status" key={fala}>{fala}</p>{aceso && fala && <small className="sala-volta">{!veio && vez + 1 === ENIGMAS.length ? 'Você respondeu a todos. Agora ele sabe quem você é.' : 'Amanhã ele pergunta outra coisa.'}</small>}
    <button className="sala-sair" aria-label="Sair" onClick={fecharFolha}><Icone n="fechar" t={22} /></button></dialog>;
}

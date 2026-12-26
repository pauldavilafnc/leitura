import { useEffect, useRef, useState, type ReactNode } from 'react';
import { CONFIG } from '../config';
import { Corvo } from '../componentes/Corvo';
import { Icone } from '../componentes/Icone';
import { EscolherTema } from '../componentes/Aparencia';
import { ConfigurarPin } from '../componentes/Pin';
import { Restaurar } from '../componentes/Restaurar';
import { Filete, Letreiro } from '../componentes/Ornamentos';
import { CASTELO, JANELAS, ogiva, VOO } from '../temas/castelo';
import { LETREIRO } from '../temas/letreiro';
import { ajustar, pegar, salvarPerfil, tentar } from '../estado/loja';
import { protegerDados } from '../servicos/aparelho';
import { movimentoLigado } from '../temas/aplicar';
import { trocar } from '../nav/rota';
type Passo = 'abertura' | 'slides' | 'nome' | 'aparencia' | 'senha' | 'restaurar';
const PASSOS: Passo[] = ['nome', 'aparencia', 'senha'];

export function BoasVindas() {
  const [passo, setPasso] = useState<Passo>('abertura'), [nome, setNome] = useState(''), [oculta, setOculta] = useState(false);
  useEffect(() => { document.querySelector('.bv')?.scrollTo(0, 0); }, [passo]);
  const terminar = async () => { await tentar(async () => { await ajustar({ novato: !pegar().livros.length }); await salvarPerfil({ nome: nome.trim() || 'Leitor' }); }); void protegerDados(); trocar('/'); }, i = PASSOS.indexOf(passo);
  if (passo === 'abertura') return <main className="bv abertura"><header><Letreiro /><p>{CONFIG.slogan}</p></header><Corvo tam={250} reage /><div className="abertura-acoes"><button className="botao cor" onClick={() => setPasso('slides')}>Começar</button><button className="botao texto" onClick={() => setPasso('restaurar')}>Já tenho um backup</button></div></main>;
  if (passo === 'slides') return <Slides fim={() => setPasso('nome')} voltar={() => setPasso('abertura')} />;
  if (passo === 'restaurar') return <main className="bv passo"><Cabeca voltar={() => setPasso('abertura')} /><section className="passo-corpo"><h1>Restaurar backup</h1><Restaurar pronto={() => { if (pegar().perfil) { void protegerDados(); trocar('/'); } else setPasso('nome'); }} /></section></main>;
  return (
    <main className="bv passo"><Cabeca voltar={() => setPasso(i ? PASSOS[i - 1] : 'slides')} etapa={i} />
      {passo === 'nome' && <form className="passo-corpo" onSubmit={(e) => { e.preventDefault(); if (nome.trim()) setPasso('aparencia'); }}><h1>Como devo chamar você?</h1><Filete /><label className="campo"><span>Seu nome</span><input value={nome} maxLength={30} autoComplete="given-name" enterKeyHint="next" onChange={(e) => setNome(e.currentTarget.value)} /></label><button className="botao cor" disabled={!nome.trim()}>Continuar</button></form>}
      {passo === 'aparencia' && <section className="passo-corpo"><h1>Noite ou manhã?</h1><Filete /><EscolherTema /><button className="botao cor" onClick={() => setPasso('senha')}>Continuar</button></section>}
      {passo === 'senha' && <section className="passo-corpo"><Corvo busto tam={150} olhosFechados={oculta} className="passo-corvo" /><h1>Trancar a porta?</h1><ConfigurarPin pronto={terminar} espiar={setOculta} /><button className="botao texto" onClick={terminar}>Entrar sem PIN</button></section>}
    </main>);
}
const Cabeca = ({ voltar, etapa }: { voltar: () => void; etapa?: number }) => <header className="passo-topo"><button className="redondo" onClick={voltar} aria-label="Voltar"><Icone n="voltar" /></button>{etapa !== undefined && <span className="losangos" role="img" aria-label={`Etapa ${etapa + 1} de 3`}>{PASSOS.map((p, k) => <i key={p} className={k === etapa ? 'atual' : k < etapa ? 'feito' : ''} />)}</span>}</header>;

/* ---------- ilustrações: cada camada anda em uma velocidade ---------- */
const Livros = ({ y, s }: { y: number; s: number }) => { let x = 34, v = s; const r = () => (v = (v * 16807) % 2147483647) / 2147483647, o: ReactNode[] = []; while (x < 222) { const l = 9 + r() * 12, h = 34 + r() * 20, k = Math.floor(r() * 5); if (r() > .88) { x += 14; continue; } o.push(<g key={x}><rect x={x} y={y - h} width={l} height={h} className={`lv${k}`} /><path d={`M${x} ${y - h + 7}h${l}M${x} ${y - 8}h${l}`} className="ouro" /></g>); x += l + 1.200; } return <>{o}<path className="madeira" d={`M26 ${y}h204v6H26z`} /></>; };
const Vela = ({ x, y, h = 30 }: { x: number; y: number; h?: number }) => <g><circle className="halo" cx={x} cy={y - h - 10} r="34" /><path className="cera" d={`M${x - 5} ${y}v${-h}q5-4 10 0v${h}z`} /><path className="chama" style={{ transformOrigin: `${x}px ${y - h}px` }} d={`M${x} ${y - h - 19}c5 7 6 11 0 17-6-6-5-10 0-17z`} /></g>;
const CENAS: ReactNode[] = [
  <><g className="fundo-1"><path className="luar" d={ogiva(94, 26, 68, 120)} /><path className="linha" d="M128 26v120M94 92h68M94 118h68" /></g><g className="fundo-2"><Livros y={190} s={5} /><Livros y={252} s={12} /><Livros y={314} s={31} /></g><g className="fundo-3"><path className="linha grossa" d="M170 336 206 128M192 336 226 132M177 296l21 3M184 258l21 3M190 220l21 3M196 184l21 3" /><Vela x={62} y={334} h={26} /></g></>,
  <><g className="fundo-1"><circle className="halo" cx="176" cy="84" r="62" /><circle className="lua" cx="176" cy="84" r="23" /><path className="vulto" transform="translate(66 74) scale(.9)" d={VOO} /><path className="vulto" transform="translate(110 52) scale(.55)" d={VOO} /></g><g className="fundo-2" transform="translate(22 84) scale(.53)"><path className="pedra" d={CASTELO} /><path className="acesa" d={JANELAS} /></g><g className="fundo-3"><path className="chao" d="M0 264c60-16 190-18 256 2v90H0z" /><path className="fita" d="M124 252c34 8 40 18 8 28-40 12-36 26 14 34 30 5 26 16 4 30h-26c22-14 20-20-10-25-54-9-60-30-10-45 26-8 22-12 6-22z" /></g></>,
  <><g className="fundo-1"><path className="linha" d={ogiva(70, 20, 116, 150)} /><circle className="halo" cx="128" cy="150" r="96" /></g><g className="fundo-2"><path className="folha-velha" d="M44 106c26-10 142-10 168 0-6 60-4 128 2 204-40-8-130-8-172 0 6-76 8-144 2-204z" /><g transform="translate(60 128) scale(.30)" className="capitular"><path d={LETREIRO.letras[0]} fillRule="evenodd" /></g><path className="escrita" d="M118 140h74M118 156h66M118 172h72M118 188h58M64 212h124M64 228h116M64 244h122M64 260h84" /><path className="linha" d="M56 122q-6 90 0 172M200 122q6 90 0 172" /></g><g className="fundo-3"><path className="madeira" d="M0 322h256v40H0z" /><path className="tinteiro-cena" d="M34 324l6-30h36l6 30zM45 294v-9h26v9zM42 285v-6h32v6z" /><g transform="translate(118 152) rotate(18) scale(5.200)"><path className="pena" fillRule="evenodd" d="M21.500 2.300C13.400 2.700 7.700 6.900 6.200 13.200L4.300 19.700l1.500.8 2-3.700c5.600.2 9.200-2.200 10.700-6l-3.300.1 4.700-2.700c1.100-2 1.600-4 1.600-5.900zM17.600 6.300 8.300 15.200l-.7-.8z" /></g></g></>,
];
const SLIDES = [
  { titulo: 'Sua biblioteca particular', texto: 'Organize seus livros em um só lugar.' },
  { titulo: 'Sua jornada literária', texto: 'Acompanhe seu progresso e suas leituras.' },
  { titulo: 'Suas histórias, suas anotações', texto: 'Registre ideias, resumos e momentos importantes.' },
];
function Slides({ fim, voltar }: { fim: () => void; voltar: () => void }) {
  const [i, setI] = useState(0), trilho = useRef<HTMLDivElement>(null), quadro = useRef(0);
  // o arco fica parado e a cena corre por dentro dele, em três profundidades
  const mover = () => { cancelAnimationFrame(quadro.current); quadro.current = requestAnimationFrame(() => { const t = trilho.current; if (!t) return; const p = t.scrollLeft / t.clientWidth; document.querySelectorAll<HTMLElement>('.cena').forEach((c, k) => { const d = k - p; c.style.setProperty('--d', d.toFixed(3)); c.style.visibility = Math.abs(d) < 1 ? '' : 'hidden'; }); document.querySelector<HTMLElement>('.losangos')?.style.setProperty('--p', p.toFixed(3)); const n = Math.round(p); setI(n); }); };
  useEffect(() => { mover(); return () => cancelAnimationFrame(quadro.current); }, []);
  const ir = (n: number) => { const t = trilho.current!; t.scrollTo({ left: n * t.clientWidth, behavior: movimentoLigado() ? 'smooth' : 'auto' }); };
  // passa sozinho e para no último; qualquer toque recomeça a contagem
  const [toque, setToque] = useState(0);
  useEffect(() => { if (i >= SLIDES.length - 1) return; const t = setTimeout(() => ir(i + 1), 4500); return () => clearTimeout(t); }, [i, toque]);
  return (
    <main className="bv slides" onPointerDown={() => setToque((n) => n + 1)} onPointerUp={() => setToque((n) => n + 1)}><header className="passo-topo"><button className="redondo" onClick={() => (i ? ir(i - 1) : voltar())} aria-label="Voltar"><Icone n="voltar" /></button><button className="botao texto" onClick={fim}>Pular</button></header>
      <div className="palco-arco" aria-hidden="true"><svg viewBox="0 0 256 356"><defs><clipPath id="arco"><path d={ogiva(14, 8, 228, 340)} /></clipPath></defs><g clipPath="url(#arco)"><rect className="ceu" width="256" height="356" />{CENAS.map((c, k) => <g key={k} className="cena">{c}</g>)}<path className="feixe" d="M60-20h46l90 400H70z" /></g><path className="arco-pedra" d={ogiva(8, 4, 240, 348)} /><path className="arco-fio" d={ogiva(16, 13, 224, 335)} /></svg></div>
      <div className="slides-trilho" ref={trilho} onScroll={mover}>{SLIDES.map((s, k) => <section key={s.titulo} className={`slide${k === i ? ' ativo' : ''}`} aria-hidden={k !== i}><div><h1>{s.titulo}</h1><p>{s.texto}</p></div></section>)}</div>
      <footer><span className="losangos corre" role="img" aria-label={`Tela ${i + 1} de ${SLIDES.length}`}>{SLIDES.map((s, k) => <i key={s.titulo} className={k === i ? 'atual' : ''} />)}</span><button className="botao cor" onClick={() => (i < SLIDES.length - 1 ? ir(i + 1) : fim())}>{i < SLIDES.length - 1 ? 'Avançar' : 'Entrar'}</button></footer></main>);
}

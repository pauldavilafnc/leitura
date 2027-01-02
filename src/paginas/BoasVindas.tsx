import { useEffect, useRef, useState, type ReactNode } from 'react';
import { CONFIG } from '../config';
import { Corvo } from '../componentes/Corvo';
import { Icone, type NomeIcone } from '../componentes/Icone';
import { Capa } from '../componentes/Capa';
import { EscolherAvatar } from '../componentes/EscolherAvatar';
import { AVATARES, fotoDoAvatar } from '../dados/avatares';
import { EscolherTema } from '../componentes/Aparencia';
import { ConfigurarPin } from '../componentes/Pin';
import { FormConta } from '../componentes/Conta';
import { Rosacea } from '../componentes/Respiro';
import { Restaurar } from '../componentes/Restaurar';
import { Filete, Letreiro } from '../componentes/Ornamentos';
import dia from '../../public/trofeus/dia.webp';
import mes from '../../public/trofeus/mes.webp';
import semana from '../../public/trofeus/semana.webp';
import { ogiva } from '../temas/castelo';
import { ajustar, avisar, pegar, salvarPerfil, tentar } from '../estado/loja';
import { protegerDados } from '../servicos/aparelho';
import { movimentoLigado } from '../temas/aplicar';
import { trocar } from '../nav/rota';
type Passo = 'abertura' | 'slides' | 'nome' | 'aparencia' | 'senha' | 'restaurar' | 'conta';
const PASSOS: Passo[] = ['nome', 'aparencia', 'senha'];

export function BoasVindas() {
  const [passo, setPasso] = useState<Passo>('abertura'), [nome, setNome] = useState(''), [oculta, setOculta] = useState(false), [figura, setFigura] = useState('');
  useEffect(() => { document.querySelector('.bv')?.scrollTo(0, 0); }, [passo]);
  const terminar = async () => { await tentar(async () => { await ajustar({ novato: !pegar().livros.length }); const pronto = AVATARES.find((x) => x.id === figura); await salvarPerfil({ nome: nome.trim() || 'Leitor', ...(pronto ? { foto: await fotoDoAvatar(pronto) } : {}) }); }); void protegerDados(); trocar('/'); }, i = PASSOS.indexOf(passo);
  if (passo === 'abertura') return <main className="bv abertura"><header><Letreiro /><p>{CONFIG.slogan}</p></header><div className="abertura-cena"><Arco /><Corvo tam={250} reage /></div><div className="abertura-acoes"><button className="botao cor" onClick={() => setPasso('slides')}>Começar</button><div className="abertura-volta"><button className="botao texto" onClick={() => setPasso('conta')}>Já tenho conta</button><button className="botao texto" onClick={() => setPasso('restaurar')}>Já tenho um backup</button></div></div></main>;
  if (passo === 'slides') return <Slides fim={() => setPasso('nome')} voltar={() => setPasso('abertura')} />;
  if (passo === 'restaurar') return <main className="bv passo"><Cabeca voltar={() => setPasso('abertura')} /><section className="passo-corpo"><h1>Restaurar backup</h1><Restaurar pronto={() => { if (pegar().perfil) { void protegerDados(); trocar('/'); } else setPasso('nome'); }} /></section></main>;
  if (passo === 'conta') return <main className="bv passo"><Cabeca voltar={() => setPasso('abertura')} /><section className="passo-corpo"><h1>Entrar na conta</h1><p>Seus livros, notas e progresso aparecem aqui em seguida.</p><FormConta pronto={() => { void protegerDados(); if (pegar().perfil) trocar('/'); else { avisar('Conta ligada. Ela ainda está vazia.'); setPasso('nome'); } }} /></section></main>;
  return (
    <main className="bv passo"><Cabeca voltar={() => setPasso(i ? PASSOS[i - 1] : 'slides')} etapa={i} />
      {passo === 'nome' && <form className="passo-corpo" onSubmit={(e) => { e.preventDefault(); if (nome.trim()) setPasso('aparencia'); }}><h1>Como devo chamar você?</h1><label className="campo"><span>Seu nome</span><input value={nome} maxLength={30} autoComplete="given-name" enterKeyHint="next" onChange={(e) => setNome(e.currentTarget.value)} /></label><div className="campo"><span>Uma imagem para o perfil, se quiser</span><EscolherAvatar atual={figura} usar={(a) => setFigura(figura === a.id ? '' : a.id)} /></div><button className="botao cor" disabled={!nome.trim()}>Continuar</button></form>}
      {passo === 'aparencia' && <section className="passo-corpo"><h1>Noite ou manhã?</h1><Filete /><EscolherTema /><button className="botao cor" onClick={() => setPasso('senha')}>Continuar</button></section>}
      {passo === 'senha' && <section className="passo-corpo"><Corvo busto tam={150} olhosFechados={oculta} className="passo-corvo" /><h1>Trancar a porta?</h1><ConfigurarPin pronto={terminar} espiar={setOculta} /><button className="botao texto" onClick={terminar}>Entrar sem PIN</button></section>}
    </main>);
}
const Cabeca = ({ voltar, etapa }: { voltar: () => void; etapa?: number }) => <header className="passo-topo"><button className="redondo" onClick={voltar} aria-label="Voltar"><Icone n="voltar" /></button>{etapa !== undefined && <span className="losangos" role="img" aria-label={`Etapa ${etapa + 1} de 3`}>{PASSOS.map((p, k) => <i key={p} className={k === etapa ? 'atual' : k < etapa ? 'feito' : ''} />)}</span>}</header>;

/* ---------- apresentação: o próprio aplicativo, em três profundidades ---------- */
const L = (titulo: string, autor: string) => ({ id: '', capa: 0, titulo, autor });
const camada = (n: 1 | 2 | 3, x: ReactNode, c = '') => <div className={`ap-${n} ${c}`}>{x}</div>;
const Etiqueta = ({ n, children }: { n: NomeIcone; children: ReactNode }) => <span className="ap-etiqueta"><Icone n={n} t={17} />{children}</span>;
const SLIDES: { titulo: string; texto: string; cena: ReactNode }[] = [
  { titulo: 'Toda a sua estante aqui', texto: 'Junte e-books e livros de papel no mesmo lugar.', cena: <>{camada(1, <span className="ap-tabua" />)}{camada(2, <><Capa livro={L('Frankenstein', 'Mary Shelley')} tam="cheia" className="ap-livro a" /><Capa livro={L('Dom Casmurro', 'Machado de Assis')} tam="cheia" className="ap-livro c" /></>)}{camada(3, <Capa livro={L('Drácula', 'Bram Stoker')} tam="cheia" className="ap-livro b" />)}</> },
  { titulo: 'Leia do seu jeito', texto: 'Letra, papel, música de fundo e marcações.', cena: <>{camada(1, <span className="ap-folha atras" />)}{camada(2, <div className="ap-folha"><b>Capítulo primeiro</b><p>Uma noite destas, vindo da cidade para o Engenho Novo, <mark>encontrei no trem da Central um rapaz aqui do bairro</mark>, que eu conheço de vista e de chapéu.</p><small>Dom Casmurro</small></div>)}{camada(3, <><Etiqueta n="musica">Piano</Etiqueta><Etiqueta n="lapis">Marcado</Etiqueta><Etiqueta n="lua">Papel noturno</Etiqueta></>, 'ap-soltas')}</> },
  { titulo: 'Respire antes de ler', texto: 'Um minuto de respiração guiada para deixar o dia do lado de fora.', cena: <>{camada(2, <Rosacea className="viva" />, 'ap-foco')}{camada(3, <><Etiqueta n="vitral">Oito ritmos</Etiqueta><Etiqueta n="mar">Voz, sons e música</Etiqueta><Etiqueta n="livro">E direto ao livro</Etiqueta></>, 'ap-soltas')}</> },
  { titulo: 'Cada dia lido conta', texto: 'Registre a leitura, junte troféus e siga no seu ritmo.', cena: <>{camada(1, <><img src={semana} alt="" className="ap-trofeu e" /><img src={mes} alt="" className="ap-trofeu d" /></>)}{camada(2, <img src={dia} alt="" className="ap-trofeu m" />)}{camada(3, <div className="ap-semana">{['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map((d, i) => <span key={i}><small>{d}</small><i style={{ animationDelay: `${.35 + i * .12}s` }}>{i < 5 && <Icone n="ok" t={15} />}</i></span>)}</div>)}</> },
  { titulo: 'Só seu', texto: 'Sem anúncios e sem cadastro obrigatório. Seus livros e notas ficam no aparelho.', cena: <>{camada(2, <Corvo tam={190} reage />, 'ap-guarda')}{camada(3, <><Etiqueta n="cadeado">PIN ou digital</Etiqueta><Etiqueta n="cofre">Backup quando quiser</Etiqueta><Etiqueta n="ok">Funciona sem internet</Etiqueta></>, 'ap-lista')}</> },
];
function Slides({ fim, voltar }: { fim: () => void; voltar: () => void }) {
  const [i, setI] = useState(0), trilho = useRef<HTMLDivElement>(null), quadro = useRef(0);
  // o arco fica parado e as cenas correm por dentro dele
  const mover = () => { cancelAnimationFrame(quadro.current); quadro.current = requestAnimationFrame(() => { const t = trilho.current; if (!t) return; const p = t.scrollLeft / t.clientWidth; document.querySelectorAll<HTMLElement>('.ap-cena').forEach((c, k) => { const d = k - p; c.style.setProperty('--d', d.toFixed(3)); c.style.opacity = String(Math.max(0, 1 - Math.abs(d) * 1.7)); c.style.visibility = Math.abs(d) < .6 ? '' : 'hidden'; }); document.querySelector<HTMLElement>('.ap-passos')?.style.setProperty('--p', p.toFixed(3)); setI(Math.round(p)); }); };
  useEffect(() => { mover(); return () => cancelAnimationFrame(quadro.current); }, []);
  const ir = (n: number) => { const t = trilho.current!; t.scrollTo({ left: n * t.clientWidth, behavior: movimentoLigado() ? 'smooth' : 'auto' }); };
  // passa sozinho e para no último; qualquer toque recomeça a contagem
  const [toque, setToque] = useState(0);
  useEffect(() => { if (i >= SLIDES.length - 1) return; const t = setTimeout(() => ir(i + 1), 5200); return () => clearTimeout(t); }, [i, toque]);
  return (
    <main className="bv slides" onPointerDown={() => setToque((n) => n + 1)} onPointerUp={() => setToque((n) => n + 1)}><header className="passo-topo"><button className="redondo" onClick={() => (i ? ir(i - 1) : voltar())} aria-label="Voltar"><Icone n="voltar" /></button><button className="botao texto" onClick={fim}>Pular</button></header>
      <div className="ap-palco" aria-hidden="true"><Arco />{SLIDES.map((s, k) => <div key={s.titulo} className={`ap-cena${k === i ? ' ativa' : ''}`}>{s.cena}</div>)}</div>
      <div className="slides-trilho" ref={trilho} onScroll={mover}>{SLIDES.map((s, k) => <section key={s.titulo} className={`slide${k === i ? ' ativo' : ''}`} aria-hidden={k !== i}><div><h1>{s.titulo}</h1><p>{s.texto}</p></div></section>)}</div>
      <footer><span className="ap-passos" role="img" aria-label={`Tela ${i + 1} de ${SLIDES.length}`}>{SLIDES.map((s) => <i key={s.titulo} />)}</span><button className="botao cor" onClick={() => (i < SLIDES.length - 1 ? ir(i + 1) : fim())}>{i < SLIDES.length - 1 ? 'Avançar' : 'Entrar'}</button></footer></main>);
}
/** A janela gótica: a mesma da abertura e da apresentação. */
const Arco = () => <svg className="ap-arco" viewBox="0 0 256 340" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><defs><linearGradient id="ap-ceu" x2="0" y2="1"><stop stopColor="var(--cor2)" /><stop offset="1" stopColor="var(--cor)" stopOpacity=".35" /></linearGradient><radialGradient id="ap-lua"><stop stopColor="#fff3d6" stopOpacity=".85" /><stop offset=".28" stopColor="#ffd9a0" stopOpacity=".32" /><stop offset="1" stopColor="#ffd9a0" stopOpacity="0" /></radialGradient></defs>
  <path d={ogiva(10, 6, 236, 328)} fill="#160a2b" /><path d={ogiva(10, 6, 236, 328)} fill="url(#ap-ceu)" opacity=".85" /><circle cx="128" cy="150" r="104" fill="url(#ap-lua)" opacity=".5" /><g fill="#fff3d6">{[[70, 120, 1.6], [186, 104, 1.3], [98, 78, 1.1], [160, 66, 1.5], [206, 160, 1.2], [48, 176, 1.2]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} opacity=".8" />)}</g>
  <path d={ogiva(6, 2, 244, 336)} fill="none" stroke="#d9c9ee" strokeWidth="3.500" /><path d={ogiva(14, 11, 228, 323)} fill="none" stroke="#d9c9ee" strokeOpacity=".35" strokeWidth="1.200" /></svg>;

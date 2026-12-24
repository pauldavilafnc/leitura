import { useEffect, useRef, useState, type ReactNode } from 'react';
import { CONFIG, RECURSOS } from '../config';
import { Corvo, type Pose } from '../componentes/Corvo';
import { Icone } from '../componentes/Icone';
import { EscolherCor, EscolherTema } from '../componentes/Aparencia';
import { CriarSenha } from '../componentes/Senha';
import { Restaurar } from '../componentes/Restaurar';
import { Tinteiro, Mostrador } from '../componentes/Tinteiro';
import { Barra } from '../componentes/Pecas';
import { pegar, salvarPerfil, tentar, useEstado } from '../estado/loja';
import { protegerDados } from '../servicos/aparelho';
import { trocar } from '../nav/rota';

type Passo = 'abertura' | 'slides' | 'nome' | 'aparencia' | 'senha' | 'restaurar';
const PASSOS: Passo[] = ['nome', 'aparencia', 'senha'];

const Lombadas = () => <div className="ilu-livros" aria-hidden="true">{[0, 1, 2, 3, 4].map((i) => <span key={i} className="capa" data-paleta={i}><span className="capa-gerada" /></span>)}</div>;
const SLIDES: { pose: Pose; titulo: string; texto: string; ilu: ReactNode; falta?: boolean }[] = [
  { pose: 'ola', titulo: 'Todos os seus livros em um só lugar', texto: 'Físicos ou digitais, com capa, gênero, nota e o que você quiser anotar sobre eles.', ilu: <Lombadas /> },
  { pose: 'feliz', titulo: 'Acompanhe cada página', texto: 'Diga em que página parou. A porcentagem, o ritmo e a previsão de término saem sozinhos.', ilu: <><Mostrador valor={35.7} texto="35,7%" sub="125 de 350" /></> },
  { pose: 'curioso', titulo: 'Guarde o que você pensou', texto: 'Notas, frases favoritas e resumos de capítulos, ligados à página do livro.', ilu: <div className="ilu-nota"><i /><i /><i /></div>, falta: !RECURSOS.notas },
  { pose: 'lendo', titulo: 'Leia dentro do aplicativo', texto: 'Abra seus arquivos com fonte, cores e margens do seu jeito, e volte sempre de onde parou.', ilu: null, falta: !RECURSOS.leitor },
  { pose: 'busto', titulo: 'Deixe com a sua cara', texto: 'Tema claro ou escuro, nove cores e a intensidade do vidro. Dá para mudar quando quiser.', ilu: <div className="ilu-gotas"><i /><i /><i /></div> },
];

export function BoasVindas() {
  const [passo, setPasso] = useState<Passo>('abertura'), [nome, setNome] = useState(''), [oculta, setOculta] = useState(false);
  const { perfil } = useEstado();
  useEffect(() => { document.querySelector('.bv')?.scrollTo(0, 0); }, [passo]);
  const terminar = async () => { await tentar(async () => { await salvarPerfil({ nome: nome.trim() || 'Leitor' }); }); void protegerDados(); trocar('/'); };
  const i = PASSOS.indexOf(passo);

  if (passo === 'abertura') return (
    <main className="bv abertura"><div className="abertura-corvo"><Corvo pose="ola" tam={270} /></div>
      <div className="abertura-vidro"><h1>{CONFIG.nome}</h1><p>{CONFIG.slogan}</p><button className="botao cor" onClick={() => setPasso('slides')}>Conhecer</button><button className="botao texto" onClick={() => setPasso('restaurar')}>Já tenho um backup</button></div></main>);
  if (passo === 'slides') return <Slides fim={() => setPasso('nome')} voltar={() => setPasso('abertura')} />;
  if (passo === 'restaurar') return (
    <main className="bv passo"><Cabeca voltar={() => setPasso('abertura')} /><section className="passo-corpo"><h1>Restaurar backup</h1><p>Traga de volta livros, capas, histórico e configurações de um arquivo JSON.</p>
      <Restaurar pronto={() => { if (pegar().perfil) { void protegerDados(); trocar('/'); } else setPasso('nome'); }} /></section></main>);
  return (
    <main className="bv passo"><Cabeca voltar={() => setPasso(i ? PASSOS[i - 1] : 'slides')} etapa={i} />
      {passo === 'nome' && <form className="passo-corpo" onSubmit={(e) => { e.preventDefault(); if (nome.trim()) setPasso('aparencia'); }}><Corvo pose="curioso" tam={150} className="passo-corvo" /><h1>Como posso te chamar?</h1><p>Eu sou {CONFIG.mascote}. Vou cuidar da sua estante.</p>
        <label className="campo"><span>Seu nome</span><input value={nome} maxLength={30} autoComplete="given-name" enterKeyHint="next" onChange={(e) => setNome(e.currentTarget.value)} /></label><button className="botao cor" disabled={!nome.trim()}>Continuar</button></form>}
      {passo === 'aparencia' && <section className="passo-corpo"><h1>Escolha o clima</h1><Previa nome={nome} /><EscolherTema /><EscolherCor /><button className="botao cor" onClick={() => setPasso('senha')}>Continuar</button></section>}
      {passo === 'senha' && <section className="passo-corpo"><Corvo pose="busto" tam={150} olhosFechados={oculta} className="passo-corvo" /><h1>Quer uma senha?</h1><p>É opcional. Ela pede a senha ao abrir o aplicativo neste aparelho.</p>
        <CriarSenha pronto={terminar} espiar={setOculta} /><button className="botao texto" onClick={terminar}>{perfil ? 'Entrar' : 'Entrar sem senha'}</button></section>}
    </main>);
}
const Cabeca = ({ voltar, etapa }: { voltar: () => void; etapa?: number }) => <header className="passo-topo"><button className="redondo" onClick={voltar} aria-label="Voltar"><Icone n="voltar" /></button>{etapa !== undefined && <span className="passo-pontos" role="img" aria-label={`Etapa ${etapa + 1} de 3`}>{PASSOS.map((p, k) => <i key={p} className={k <= etapa ? 'ok' : ''} />)}</span>}</header>;

/** Miniatura fiel da tela inicial, com os mesmos componentes e cores. */
const Previa = ({ nome }: { nome: string }) => (
  <div className="previa" aria-label="Prévia da aparência" role="img"><div className="previa-topo"><span className="avatar">{(nome.trim()[0] ?? 'L').toUpperCase()}</span><b>Olá, {nome.trim() || 'leitor'}</b><Corvo pose="curioso" tam={62} /></div>
    <div className="previa-destaque"><span className="capa" data-paleta="1"><span className="capa-gerada" /></span><span><b>Seu livro</b><small>125 de 350 páginas</small><Barra livro={{ titulo: 'prévia', paginas: 350, paginaAtual: 125 }} /></span></div>
    <div className="previa-fim"><span className="cartao"><Tinteiro nivel={.6} tam={44} /><small>Meta do dia</small></span><span className="cartao"><span className="botao cor">Botão</span></span></div></div>);

function Slides({ fim, voltar }: { fim: () => void; voltar: () => void }) {
  const [i, setI] = useState(0), trilho = useRef<HTMLDivElement>(null);
  const irPara = (n: number) => { const t = trilho.current!; t.scrollTo({ left: n * t.clientWidth, behavior: document.documentElement.dataset.movimento === 'nao' ? 'auto' : 'smooth' }); setI(n); };
  return (
    <main className="bv slides"><header className="passo-topo"><button className="redondo" onClick={() => (i ? irPara(i - 1) : voltar())} aria-label="Voltar"><Icone n="voltar" /></button><button className="botao texto" onClick={fim}>Pular</button></header>
      <div className="slides-trilho" ref={trilho} onScroll={(e) => { const t = e.currentTarget, n = Math.round(t.scrollLeft / t.clientWidth); if (Math.abs(t.scrollLeft - n * t.clientWidth) < 4 && n !== i) setI(n); }}>
        {SLIDES.map((s, k) => <section key={s.titulo} className={`slide slide-${k}${k === i ? ' ativo' : ''}`} aria-hidden={k !== i}><div className="slide-arte">{s.ilu}{Math.abs(k - i) < 2 && <Corvo pose={s.pose} tam={k === 3 ? 280 : 220} />}</div><h1>{s.titulo}</h1><p>{s.texto}</p>{s.falta && <span className="etiqueta">Chega em uma próxima etapa</span>}</section>)}
      </div>
      <footer><span className="pontos" role="img" aria-label={`Tela ${i + 1} de ${SLIDES.length}`}>{SLIDES.map((s, k) => <i key={s.titulo} className={k === i ? 'ok' : ''} />)}</span><button className="botao cor" onClick={() => (i < SLIDES.length - 1 ? irPara(i + 1) : fim())}>{i < SLIDES.length - 1 ? 'Avançar' : 'Começar'}</button></footer></main>);
}

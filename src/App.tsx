import { useEffect, useLayoutEffect, useState, type ReactNode } from 'react';
import { ajustar, avisar, useEstado } from './estado/loja';
import { fecharFolha, ir, trocar, useRota } from './nav/rota';
import { SECOES } from './nav/secoes';
import { registrarSW } from './servicos/aparelho';
import { CONFIG } from './config';
import { Icone } from './componentes/Icone';
import { Avisos, Contador, Folha } from './componentes/Pecas';
import { Corvo } from './componentes/Corvo';
import { FolhasProgresso } from './componentes/Progresso';
import { Tinteiro } from './componentes/Tinteiro';
import { BoasVindas } from './paginas/BoasVindas';
import { Trava } from './paginas/Trava';
import { Inicio } from './paginas/Inicio';
import { Biblioteca } from './paginas/Biblioteca';
import { FormLivro } from './paginas/FormLivro';
import { DetalheLivro } from './paginas/DetalheLivro';
import { Ajustes } from './paginas/Ajustes';

const rolagens = new Map<string, number>();
export function App() {
  const e = useEstado(), rota = useRota(), [a = '', b] = rota.partes;
  useEffect(() => registrarSW((aplicar) => avisar('Versão nova pronta', 'ok', { nome: 'Atualizar', fazer: aplicar })), []);
  // cada tela lembra a posição de rolagem; a troca de folha não mexe nela
  useLayoutEffect(() => { const c = rota.caminho; scrollTo(0, rolagens.get(c) ?? 0); const f = () => rolagens.set(c, scrollY); addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f); }, [rota.caminho, e.fase]);

  if (e.fase === 'carregando') return <Fundo><div className="carregando" role="status" aria-label="Carregando"><Tinteiro nivel={.5} tam={96} /></div></Fundo>;
  if (e.fase === 'erro') return <Fundo><main className="pagina"><div className="nada"><Corvo pose="curioso" tam={190} /><h2>Não consegui abrir seus dados</h2><p>{e.erro}</p><button className="botao cor" onClick={() => location.reload()}>Tentar de novo</button></div></main></Fundo>;
  if (e.bloqueado) return <Fundo><Trava /><Avisos /></Fundo>;
  if (!e.perfil) return <Fundo><BoasVindas /><Avisos /></Fundo>;
  const tela = a === '' ? <Inicio /> : a === 'biblioteca' ? <Biblioteca /> : a === 'adicionar' ? <FormLivro key="novo" /> : a === 'editar' && b ? <FormLivro key={b} id={b} /> : a === 'livro' && b ? <DetalheLivro id={b} /> : a === 'ajustes' ? <Ajustes /> : <Perdida />;
  if (a === 'ler' && b) return <Fundo><LeitorTardio id={b} /><FolhasProgresso /><Avisos /></Fundo>;
  const atual = a === '' ? 'inicio' : a === 'livro' || a === 'editar' ? 'biblioteca' : a;
  return (
    <Fundo><div className="casca"><nav className="nav" aria-label="Principal"><div className="nav-marca"><Corvo pose="busto" tam={44} /><b>{CONFIG.nome}</b></div>
      {SECOES.filter((s) => s.pronta).map((s) => <button key={s.id} className={s.id === 'adicionar' ? 'nav-mais' : ''} aria-current={atual === s.id ? 'page' : undefined} aria-label={s.nome} onClick={() => (s.caminho === rota.caminho ? scrollTo({ top: 0, behavior: 'smooth' }) : s.id === atual && b ? trocar(s.caminho) : ir(s.caminho))}><span className="nav-icone"><Icone n={s.icone} t={23} /></span><span className="nav-nome">{s.nome}</span></button>)}</nav>
      <div className="tela" key={rota.caminho}>{tela}</div></div>
      <FolhasProgresso /><FolhaMeta /><Avisos /></Fundo>);
}
const Fundo = ({ children }: { children: ReactNode }) => <><div className="fundo" aria-hidden="true" />{children}</>;
/** O leitor é a parte mais pesada do aplicativo; só é carregado quando um livro é aberto. */
let modulo: typeof import('./paginas/Leitor') | null = null;
function LeitorTardio({ id }: { id: string }) {
  const [m, setM] = useState(() => modulo), [erro, setErro] = useState(false);
  useEffect(() => { if (!m) import('./paginas/Leitor').then((x) => { modulo = x; setM(() => x); }, () => setErro(true)); }, []);
  if (erro) return <main className="leitor-aviso"><div className="nada"><h2>O leitor não carregou</h2><p>Confira a conexão e recarregue.</p><button className="botao cor" onClick={() => location.reload()}>Recarregar</button></div></main>;
  return m ? <m.Leitor key={id} id={id} /> : <main className="leitor-aviso"><Tinteiro nivel={.5} tam={96} /></main>;
}
const Perdida = () => { useEffect(() => trocar('/'), []); return null; };
function FolhaMeta() { return <Folha nome="meta" titulo="Meta diária"><Meta /></Folha>; }
function Meta() {
  const { ajustes } = useEstado(), [n, setN] = useState(ajustes.metaDiaria);
  return <div className="pilha festa"><Tinteiro nivel={Math.min(1, .15 + n / 80)} tam={130} /><p className="folha-texto centro">Quantas páginas por dia enchem o seu tinteiro?</p><Contador rotulo="Páginas por dia" valor={n} mudar={setN} max={1000} passos={[1, 5]} /><button className="botao cor" disabled={n < 1} onClick={() => { void ajustar({ metaDiaria: n }); fecharFolha(); }}>Salvar meta</button></div>;
}

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { avisar, mudarMetas, novoId, pegar, useEstado } from './estado/loja';
import { fecharFolha, ir, trocar, useRota } from './nav/rota';
import { SECOES } from './nav/secoes';
import { encher } from './servicos/carga';
import { registrarSW } from './servicos/aparelho';
import { IconeSolido } from './componentes/IconeSolido';
import { Letreiro, Selo } from './componentes/Ornamentos';
import { Avisos, Chave, Contador, Folha } from './componentes/Pecas';
import { FolhasProgresso } from './componentes/Progresso';
import { Tinteiro } from './componentes/Tinteiro';
import { BoasVindas } from './paginas/BoasVindas';
import { Trava } from './paginas/Trava';
import { Inicio } from './paginas/Inicio';
import { Biblioteca } from './paginas/Biblioteca';
import { Explorar } from './paginas/Explorar';
import { Catalogado } from './paginas/Catalogado';
import { Escanear } from './paginas/Escanear';
import { FormLivro } from './paginas/FormLivro';
import { DetalheLivro } from './paginas/DetalheLivro';
import { Ajustes } from './paginas/Ajustes';
import { Notas } from './paginas/Notas';
import { EditarNota } from './paginas/EditarNota';
import { Metas } from './paginas/Metas';
import { Estatisticas } from './paginas/Estatisticas';
import { FaixaCronometro } from './componentes/Cronometro';
import { android, apkPublicado, sincronizarLembretes, temNova } from './servicos/nativo';
import { ultimoLido } from './servicos/calculos';
import { sincronizarWidgets } from './servicos/widgets';
import { vigiarLembretes } from './servicos/lembretes';

const rolagens = new Map<string, number>();
export function App() {
  const e = useEstado(), rota = useRota(), [a = '', b] = rota.partes;
  useEffect(() => registrarSW((aplicar) => avisar('Versão nova pronta', 'ok', { nome: 'Atualizar', fazer: aplicar })), []);
  useEffect(vigiarLembretes, []);
  useEffect(() => { if (e.fase !== 'carregando') encher(1); }, [e.fase]);
  useEffect(() => { if (e.fase === 'pronto') sincronizarLembretes(e.lembretes, e.sessoes, e.ajustes); }, [e.fase, e.lembretes, e.sessoes, e.ajustes]);
  useEffect(() => { if (e.fase === 'pronto') sincronizarWidgets(e); }, [e.fase, e.livros, e.sessoes, e.marcas, e.notas, e.ajustes]);
  useEffect(() => { const f = (x: Event) => { if ((x as CustomEvent<{ estado: string }>).detail.estado === 'erro') avisar('A atualização não baixou. Confira a internet e tente de novo.', 'erro'); }; addEventListener('android-atualizacao', f); return () => removeEventListener('android-atualizacao', f); }, []);
  const dentro = e.fase === 'pronto' && !!e.perfil && !e.bloqueado, avisou = useRef(false);
  useEffect(() => { if (android && dentro && !avisou.current && (avisou.current = true)) void apkPublicado().then((a) => { if (temNova(a)) avisar('Versão nova pronta', 'ok', { nome: 'Atualizar', fazer: () => { if (android!.atualizar(a.versao)) avisar('Baixando a versão nova'); } }, 12_000); }); }, [dentro]);
  // cada tela lembra a posição de rolagem; a troca de folha não mexe nela
  useLayoutEffect(() => { const c = rota.caminho; scrollTo(0, rolagens.get(c) ?? 0); const f = () => { rolagens.set(c, scrollY); document.documentElement.toggleAttribute('data-rolou', scrollY > 6); }; f(); addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f); }, [rota.caminho, e.fase]);

  if (e.fase === 'carregando') return <Fundo><div className="carregando" role="status" aria-label="Carregando" /></Fundo>;
  if (e.fase === 'erro') return <Fundo><main className="pagina"><div className="nada"><Selo /><h2>Não consegui abrir seus dados</h2><p>{e.erro}</p><button className="botao cor" onClick={() => location.reload()}>Tentar de novo</button></div></main></Fundo>;
  if (e.bloqueado) return <Fundo><Trava /><Avisos /></Fundo>;
  if (!e.perfil) return <Fundo><BoasVindas /><Avisos /></Fundo>;
  const tela = a === '' ? <Inicio /> : a === 'biblioteca' ? <Biblioteca /> : a === 'explorar' ? (b === 'escanear' ? <Escanear /> : b ? <Catalogado key={b} id={b} /> : <Explorar />) : a === 'adicionar' ? <FormLivro key="novo" /> : a === 'editar' && b ? <FormLivro key={b} id={b} /> : a === 'livro' && b ? <DetalheLivro id={b} /> : a === 'ajustes' ? <Ajustes area={b} /> : a === 'notas' ? <Notas /> : a === 'nota' && b ? <EditarNota key={b} id={b} /> : a === 'lembretes' ? <Metas /> : a === 'estatisticas' ? <Estatisticas /> : a === 'continuar' ? <ContinuarLendo /> : a === 'nova-nota' ? <NovaNota /> : <Perdida />;
  if (a === 'ler' && b) return <Fundo><LeitorTardio id={b} /><FolhasProgresso /><Avisos /></Fundo>;
  const atual = a === '' ? 'inicio' : a === 'livro' || a === 'editar' ? 'biblioteca' : a === 'nota' ? 'notas' : a;
  return (
    <Fundo><div className={`casca${rota.caminho.startsWith('/ajustes') ? ' sem-barra' : ''}`}><nav className="nav" aria-label="Principal"><div className="nav-marca"><img src="./icone-192.png" alt="" width={46} height={46} /><Letreiro /></div>
      {SECOES.filter((s) => s.pronta).map((s) => <button key={s.id} className={s.id === 'explorar' ? 'nav-mais' : s.barra ? '' : 'so-larga'} aria-current={atual === s.id ? 'page' : undefined} aria-label={s.nome} onClick={() => (s.caminho === rota.caminho ? scrollTo({ top: 0, behavior: 'smooth' }) : s.id === atual && b ? trocar(s.caminho) : ir(s.caminho))}><span className="nav-icone"><IconeSolido n={s.icone} /></span><span className="nav-nome">{s.nome}</span></button>)}</nav>
      <div className="tela" key={rota.caminho}>{tela}</div></div>
      <FaixaCronometro /><FolhasProgresso /><FolhaMeta /><Avisos /></Fundo>);
}
const Fundo = ({ children }: { children: ReactNode }) => <><div className="fundo" aria-hidden="true" />{children}</>;
/** O leitor é a parte mais pesada do aplicativo; só é carregado quando um livro é aberto. */
let modulo: typeof import('./paginas/Leitor') | null = null;
function LeitorTardio({ id }: { id: string }) {
  const [m, setM] = useState(() => modulo), [erro, setErro] = useState(false);
  useEffect(() => { if (!m) import('./paginas/Leitor').then((x) => { modulo = x; setM(() => x); }, () => setErro(true)); }, []);
  if (erro) return <main className="leitor-aviso"><div className="nada"><h2>O leitor não carregou</h2><p>Confira a conexão e recarregue.</p><button className="botao cor" onClick={() => location.reload()}>Recarregar</button></div></main>;
  return m ? <m.Leitor key={id} id={id} /> : <main className="leitor-aviso"><Tinteiro nivel={.3} tam={96} /></main>;
}
/** Endereços dos atalhos do ícone e dos widgets. */
function ContinuarLendo() { useEffect(() => { const e = pegar(), l = ultimoLido(e.livros, e.sessoes); trocar(!l ? '/biblioteca' : l.arquivo ? `/ler/${l.id}` : `/livro/${l.id}`); }, []); return null; }
const NovaNota = () => { useEffect(() => trocar(`/nota/${novoId()}`), []); return null; };
const Perdida = () => { useEffect(() => trocar('/'), []); return null; };
function FolhaMeta() { return <Folha nome="meta" titulo="Suas metas"><Meta /></Folha>; }
function Meta() {
  const { ajustes } = useEstado(), [n, setN] = useState(ajustes.metaDiaria), [s, setS] = useState(ajustes.metaSemanal);
  return <div className="pilha festa"><Tinteiro nivel={Math.min(1, .15 + n / 80)} tam={130} /><p className="folha-texto centro">Páginas por dia</p><Contador rotulo="Páginas por dia" valor={n} mudar={setN} max={1000} /><Chave nome="Meta da semana" valor={s > 0} mudar={(v) => setS(v ? n * 5 : 0)} />{s > 0 && <Contador rotulo="Páginas por semana" valor={s} mudar={(v) => setS(Math.max(1, v))} min={1} max={9999} />}<button className="botao cor" disabled={n < 1} onClick={() => { void mudarMetas(n, s); fecharFolha(); }}>Salvar metas</button></div>;
}

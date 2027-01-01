import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { avisar, conferirConquistas, mudarMetas, novoId, pegar, useEstado, tentar, virarDia, limparNotasDaIA } from './estado/loja';
import { fecharFolha, ir, trocar, useRota, rotaAtual } from './nav/rota';
import { SECOES } from './nav/secoes';
import { encher } from './servicos/carga';
import { registrarSW } from './servicos/aparelho';
import { IconeSolido } from './componentes/IconeSolido';
import { Letreiro, Selo } from './componentes/Ornamentos';
import { Avisos, Chave, Contador, Folha } from './componentes/Pecas';
import { FolhaConversa } from './componentes/Conversar';
import { BotaoLateral, FolhaRapida, useBotaoLateral } from './componentes/BotaoLateral';
import { FolhasProgresso, usePerguntaFim } from './componentes/Progresso';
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
import { AntesDoLivro, Foco, naoViuFoco } from './paginas/Foco';
import { Notas } from './paginas/Notas';
import { EditarNota } from './paginas/EditarNota';
import { Lembretes } from './paginas/Lembretes';
import { Estatisticas } from './paginas/Estatisticas';
import { Desafios } from './paginas/Desafios';
import { FaixaRegistro } from './componentes/Registro';
import { Entrega } from './componentes/Entrega';
import { FaixaCronometro } from './componentes/Cronometro';
import { android, apkPublicado, sincronizarLembretes, temNova } from './servicos/nativo';
import { pegarRecebido, recebido } from './servicos/recebido';
import { ultimoLido } from './servicos/calculos';
import { hoje } from './servicos/datas';
import { sincronizarWidgets } from './servicos/widgets';
import { FolhaNovos, vigiarPasta } from './componentes/LivrosNovos';
import { podeVigiar } from './servicos/estante';
import { vigiarCopias } from './servicos/copias';
import { vigiarDescanso } from './servicos/descanso';
import { vigiarLembretes } from './servicos/lembretes';

/** Livro aberto no gerenciador de arquivos: entra na estante, se ainda não está, e já abre na página certa. */
function useRecebido(dentro: boolean): string {
  const [anda, setAnda] = useState(''), ocupado = useRef(0);
  useEffect(() => {
    if (!dentro || !android?.recebido) return;
    const ver = () => {
      const r = recebido(), solto = () => { if (rotaAtual().partes[0] === 'abrindo') trocar('/'); }; if (!r) { solto(); return; } setAnda((x) => x || 'Abrindo o livro…'); if (r.estado === 'copiando' || ocupado.current === r.n) return; ocupado.current = r.n;
      void (async () => {
        let id = ''; const ok = await tentar(async () => {
          if (r.estado === 'erro') throw new Error('Não consegui ler esse arquivo. Tente abrir por outro gerenciador ou importe pelo +.');
          const { importar } = await import('./leitor/importar'), x = await importar(await pegarRecebido(r), (a, b) => { if (b > 1) setAnda(`Preparando o livro, ${Math.round((a / b) * 100)}%`); }); id = x.id; if (!x.repetido) avisar('Livro guardado na estante');
        });
        android!.recebidoFeito!(r.n); if (ocupado.current !== r.n) return; ocupado.current = 0; if (recebido()) { ver(); return; }
        if (ok && id) { const de = rotaAtual().partes[0]; if (de === 'abrindo') trocar('/'); if (de === 'ler') trocar(`/livro/${id}`); else ir(`/livro/${id}`); ir(`/ler/${id}`); } else solto(); setAnda('');
      })();
    };
    ver(); addEventListener('android-recebido', ver); return () => removeEventListener('android-recebido', ver);
  }, [dentro]);
  return anda;
}
const Recebendo = ({ texto }: { texto: string }) => (texto ? <div className="leitor-aviso recebendo"><div className="nada" role="status"><Tinteiro nivel={.45} tam={96} /><p>{texto}</p></div></div> : null);
const rolagens = new Map<string, number>();
export function App() {
  const e = useEstado(), rota = useRota(), [a = '', b] = rota.partes;
  useEffect(() => registrarSW((aplicar) => avisar('Versão nova pronta', 'ok', { nome: 'Atualizar', fazer: aplicar })), []);
  useEffect(vigiarLembretes, []); useEffect(vigiarDescanso, []);
  useEffect(() => { let dia = hoje(); const ver = () => { if (!document.hidden && dia !== hoje()) { dia = hoje(); virarDia(); } }, t = setInterval(ver, 30_000); document.addEventListener('visibilitychange', ver); return () => { clearInterval(t); document.removeEventListener('visibilitychange', ver); }; }, []);
  useEffect(() => { if (e.fase !== 'carregando') encher(1); }, [e.fase]);
  useEffect(() => { if (e.fase !== 'pronto' || !android) return; const t = setTimeout(() => sincronizarLembretes(pegar()), 300); return () => clearTimeout(t); }, [e.fase, e.lembretes, e.sessoes, e.ajustes, e.livros, e.marcas, e.notas, e.perfil, e.jornada]);
  useEffect(() => { if (e.fase === 'pronto') sincronizarWidgets(e); }, [e.fase, e.livros, e.sessoes, e.marcas, e.notas, e.ajustes]);
  useEffect(() => { const f = (x: Event) => { if ((x as CustomEvent<{ estado: string }>).detail.estado === 'erro') avisar('A atualização não baixou. Confira a internet e tente de novo.', 'erro'); }; addEventListener('android-atualizacao', f); return () => removeEventListener('android-atualizacao', f); }, []);
  const dentro = e.fase === 'pronto' && !!e.perfil && !e.bloqueado, avisou = useRef(false);
  useEffect(() => { if (android && dentro && !avisou.current && (avisou.current = true)) void apkPublicado().then((a) => { if (temNova(a)) avisar('Versão nova pronta', 'ok', { nome: 'Atualizar', fazer: () => { if (android!.atualizar(a.versao)) avisar('Baixando a versão nova'); } }, 12_000); }); }, [dentro]);
  // desafios e conquistas: confere a cada leitura e conta a novidade só fora do leitor
  const novidades = useRef<string[]>([]), lendo = a === 'ler', contar = useRef(() => undefined as void); contar.current = () => { if (lendo || !novidades.current.length) return; for (const x of novidades.current.splice(0).slice(-2)) avisar(x, 'ok', { nome: 'Ver', fazer: () => ir('/desafios?aba=conquistas') }); };
  useEffect(() => { if (!dentro) return; const t = setTimeout(() => void conferirConquistas().then((n) => { novidades.current.push(...n); contar.current(); }, (x) => console.error(x)), 250); return () => clearTimeout(t); }, [dentro, e.livros, e.sessoes, e.marcas, e.notas, e.jornada.registro, e.ajustes.corvoRecorde]);
  useEffect(() => contar.current(), [lendo]);
  useEffect(() => { if (dentro) void limparNotasDaIA().catch((x) => console.error(x)); }, [dentro]);
  const recebendo = useRecebido(dentro), lateral = useBotaoLateral(), livre = dentro && a !== 'ler' && e.ajustes.copiaCada > 0;
  useEffect(() => (livre ? vigiarCopias() : undefined), [livre]);
  const olha = dentro && a !== 'ler' && podeVigiar(); useEffect(() => (olha ? vigiarPasta() : undefined), [olha]);
  usePerguntaFim(dentro);
  // cada tela lembra a posição de rolagem; a troca de folha não mexe nela
  useLayoutEffect(() => { const c = rota.caminho; scrollTo(0, rolagens.get(c) ?? 0); const f = () => { rolagens.set(c, scrollY); document.documentElement.toggleAttribute('data-rolou', scrollY > 6); }; f(); addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f); }, [rota.caminho, e.fase]);

  if (e.fase === 'carregando') return <Fundo><div className="carregando" role="status" aria-label="Carregando" /></Fundo>;
  if (e.fase === 'erro') return <Fundo><main className="pagina"><div className="nada"><Selo /><h2>Não consegui abrir seus dados</h2><p>{e.erro}</p><button className="botao cor" onClick={() => location.reload()}>Tentar de novo</button></div></main></Fundo>;
  if (e.bloqueado) return <Fundo><Trava /><Avisos /></Fundo>;
  if (!e.perfil) return <Fundo><BoasVindas /><Avisos /></Fundo>;
  const tela = a === '' ? <Inicio /> : a === 'biblioteca' ? <Biblioteca /> : a === 'explorar' ? (b === 'escanear' ? <Escanear /> : b ? <Catalogado key={b} id={b} /> : <Explorar />) : a === 'adicionar' ? <FormLivro key="novo" /> : a === 'editar' && b ? <FormLivro key={b} id={b} /> : a === 'livro' && b ? <DetalheLivro id={b} /> : a === 'ajustes' ? <Ajustes area={b} /> : a === 'notas' ? <Notas /> : a === 'nota' && b ? <EditarNota key={b} id={b} /> : a === 'lembretes' ? <Lembretes /> : a === 'estatisticas' ? <Estatisticas /> : a === 'desafios' ? <Desafios /> : a === 'continuar' ? <ContinuarLendo /> : a === 'nova-nota' ? <NovaNota /> : a === 'abrindo' && android ? <main /> : <Perdida />;
  if (a === 'ler' && b && naoViuFoco(e.ajustes)) return <Fundo><AntesDoLivro id={b} /><Avisos /></Fundo>;
  if (a === 'ler' && b) return <Fundo><LeitorTardio id={b} /><FolhasProgresso /><Recebendo texto={recebendo} /><Avisos /></Fundo>;
  if (a === 'foco') return <Fundo><Foco /><Avisos /></Fundo>;
  const atual = a === '' ? 'inicio' : a === 'livro' || a === 'editar' ? 'biblioteca' : a === 'nota' ? 'notas' : a;
  return (
    <Fundo><div className={`casca${['ajustes', 'desafios', 'lembretes', 'nota', 'editar', 'adicionar'].includes(a) ? ' sem-barra' : ''}`}><nav className="nav" aria-label="Principal"><div className="nav-marca"><img src="./icone-192.png" alt="" width={46} height={46} /><Letreiro /></div>
      {SECOES.filter((s) => s.pronta).map((s) => <button key={s.id} className={s.id === 'explorar' ? 'nav-mais' : s.barra ? '' : 'so-larga'} aria-current={atual === s.id ? 'page' : undefined} aria-label={s.nome} onClick={() => (s.caminho === rota.caminho ? scrollTo({ top: 0, behavior: 'smooth' }) : s.id === atual && b ? trocar(s.caminho) : ir(s.caminho))}><span className="nav-icone"><IconeSolido n={s.icone} /></span><span className="nav-nome">{s.nome}</span></button>)}</nav>
      <div className="tela" key={rota.caminho}>{tela}</div></div>
      <FaixaCronometro />{lateral && !e.ajustes.novato && ((a === 'explorar' && b !== 'escanear') || ['', 'biblioteca', 'livro', 'notas', 'estatisticas', 'desafios'].includes(a)) && <BotaoLateral />}<FolhaRapida livroId={a === 'livro' ? b : undefined} /><FolhaConversa livroId={a === 'livro' ? b : undefined} /><FolhasProgresso /><FolhaNovos /><FolhaMeta />{!rota.folha && !e.ajustes.novato && <Entrega />}{!e.ajustes.novato && <FaixaRegistro />}<Recebendo texto={recebendo} /><Avisos /></Fundo>);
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

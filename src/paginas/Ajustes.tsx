import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { CONFIG } from '../config';
import { ajustar, apagarTudo, avisar, bloquear, limparBiblioteca, pegar, salvarPerfil, salvarSeguranca, tentar, useEstado } from '../estado/loja';
import { abrirFolha, fecharFolha, ir, trocar } from '../nav/rota';
import { ordemInicio, SECOES_INICIO } from '../tipos/modelos';
import { Avatar, Chave, Confirmar, Folha, Linha, Segmentos, Topo } from '../componentes/Pecas';
import { EscolherCor, EscolherTema } from '../componentes/Aparencia';
import { CampoSenha, CriarSenha } from '../componentes/Senha';
import { Restaurar } from '../componentes/Restaurar';
import { Recorte } from '../componentes/Recorte';
import { Letreiro } from '../componentes/Ornamentos';
import { Icone, type NomeIcone } from '../componentes/Icone';
import { PainelLeitor } from '../componentes/PainelLeitor';
import { cortar, prepararImagem, TIPOS_IMAGEM } from '../servicos/imagem';
import { conferirSenha } from '../servicos/senha';
import { gerarBackup, gerarPacote } from '../servicos/backup';
import { ler } from '../db/banco';
import { FONTES, PAPEIS, type ArquivoLivro } from '../leitor/tipos';
import { diaDe, hoje, diaBonito } from '../servicos/datas';
import { android, apkPublicado, instalada, temNova, type Apk } from '../servicos/nativo';
import { assinarInstalacao, espacoUsado, instalado, instalar, podeInstalar, PREVIA, salvarArquivo } from '../servicos/aparelho';

const AREAS: { id: string; nome: string; icone: NomeIcone }[] = [
  { id: 'aparencia', nome: 'Aparência', icone: 'paleta' }, { id: 'leitura', nome: 'Leitura', icone: 'livro' }, { id: 'inicio', nome: 'Tela inicial', icone: 'inicio' },
  { id: 'seguranca', nome: 'Segurança', icone: 'cadeado' }, { id: 'dados', nome: 'Backup', icone: 'dados' }, { id: 'aplicativo', nome: 'Aplicativo', icone: 'celular' },
];
export function Ajustes({ area }: { area?: string }) {
  const a = AREAS.find((x) => x.id === area);
  if (!a) return <Indice />;
  const Tela = { aparencia: Aparencia, leitura: Leitura, inicio: TelaInicial, seguranca: Seguranca, dados: Dados, aplicativo: Aplicativo }[a.id]!;
  return <main className="pagina ajustes-area"><Topo titulo={a.nome} reserva="/ajustes" /><Tela /></main>;
}
function Indice() {
  const { perfil } = useEstado(), [foto, setFoto] = useState<Blob | null>(null), [nome, setNome] = useState(perfil?.nome ?? ''), arq = useRef<HTMLInputElement>(null);
  return (
    <main className="pagina ajustes"><h1 className="titulo-pagina">Ajustes</h1>
      <button className="cartao perfil" aria-label="Editar perfil" onClick={() => abrirFolha('perfil')}><Avatar tam={60} /><b>{perfil?.nome}</b><Icone n="lapis" t={20} /></button>
      <nav className="areas" aria-label="Categorias">{AREAS.map((x) => <button key={x.id} className="cartao" aria-label={x.nome} onClick={() => ir(`/ajustes/${x.id}`)}><Icone n={x.icone} t={26} /><b>{x.nome}</b></button>)}</nav>
      <Folha nome="perfil" titulo="Seu perfil"><form className="pilha" onSubmit={(e) => { e.preventDefault(); if (nome.trim()) void tentar(async () => { await salvarPerfil({ nome: nome.trim() }); fecharFolha(); }); }}><div className="perfil-foto"><button type="button" className="trocar-foto" aria-label={perfil?.foto ? 'Trocar foto' : 'Escolher foto'} onClick={() => arq.current?.click()}><Avatar tam={112} /><i><Icone n="foto" t={18} /></i></button>{perfil?.foto && <button type="button" className="botao texto perigosa" onClick={() => void tentar(() => salvarPerfil({ foto: null }))}>Remover foto</button>}</div>
        <input ref={arq} type="file" hidden accept={TIPOS_IMAGEM} aria-label="Arquivo da foto" onChange={(e) => { const f = e.currentTarget.files?.[0]; e.currentTarget.value = ''; if (f) void tentar(async () => { setFoto(await prepararImagem(f, 1000)); abrirFolha('foto'); }); }} />
        <label className="campo"><span>Nome</span><input value={nome} maxLength={30} onChange={(e) => setNome(e.currentTarget.value)} /></label><button className="botao cor" disabled={!nome.trim()}>Salvar</button></form></Folha>
      <Folha nome="foto" titulo="Ajustar foto">{foto ? <Recorte imagem={foto} proporcao={1} redondo usar={async (c) => { await tentar(async () => { await salvarPerfil({ foto: await cortar(foto, c, 320, 320) }); fecharFolha(); }); }} /> : <p className="folha-texto">Escolha uma foto primeiro.</p>}</Folha>
    </main>);
}
const Quadro = ({ titulo, children }: { titulo?: string; children: ReactNode }) => <section className="grupo">{titulo && <h2>{titulo}</h2>}<div className="cartao">{children}</div></section>;

function Aparencia() {
  const { ajustes } = useEstado(), [seguro, setSeguro] = useState(() => !!android?.desenhoSeguro());
  return <><EscolherTema /><EscolherCor />
    <Quadro><div className="linha-bloco"><b>Vidro</b><Segmentos rotulo="Efeito de vidro" valor={ajustes.vidro} mudar={(vidro) => ajustar({ vidro })} opcoes={[{ id: 'leve', nome: 'Leve' }, { id: 'equilibrado', nome: 'Médio' }, { id: 'intenso', nome: 'Intenso' }]} /></div>
      <Chave nome="Animações" valor={ajustes.movimento} mudar={(movimento) => ajustar({ movimento })} /><Chave nome="Corvo" valor={ajustes.mascote} mudar={(mascote) => ajustar({ mascote })} />{android && <Chave nome="Desenho seguro" ajuda="Ligue se aparecerem pontos coloridos. Fica um pouco mais lento." valor={seguro} mudar={(v) => { android!.mudarDesenho(v); setSeguro(v); }} />}</Quadro></>;
}
function Leitura() {
  const { ajustes } = useEstado(), l = ajustes.leitor, papel = l.papel === 'proprio' ? l : PAPEIS[l.papel];
  return <><Quadro><Linha icone="gota" nome="Metas" ajuda={`${ajustes.metaDiaria} por dia`} fazer={() => abrirFolha('meta')} /><Linha icone="sino" nome="Lembretes" fazer={() => ir('/lembretes')} /></Quadro>
    <Quadro><div className="linha-bloco"><div className="amostra" style={{ '--l-fundo': papel.fundo } as never}><p className="conteudo" style={{ '--l-tinta': papel.tinta, '--l-tam': `${l.tamanho}px`, '--l-linhas': l.linhas, '--l-fonte': FONTES.find((f) => f.id === l.fonte)!.css, '--l-alinhar': l.alinhar === 'justificado' ? 'justify' : 'left' } as never}>O corvo pousou na estante e escolheu, com calma, a próxima página.</p></div><PainelLeitor prefs={l} mudar={(p) => ajustar({ leitor: { ...l, ...p } })} /></div></Quadro></>;
}
function TelaInicial() {
  const { ajustes } = useEstado(), ordem = ordemInicio(ajustes);
  return <Quadro><ul className="ordenar">{ordem.map((s, i) => { const nome = SECOES_INICIO.find((x) => x.id === s)!.nome, oculta = ajustes.secoesOcultas.includes(s), mover = (d: number) => { const o = [...ordem]; [o[i], o[i + d]] = [o[i + d], o[i]]; void ajustar({ secoesInicio: o }); }; return <li key={s}><button className="solto" disabled={!i} aria-label={`Subir ${nome}`} onClick={() => mover(-1)}><Icone n="cima" /></button><button className="solto" disabled={i === ordem.length - 1} aria-label={`Descer ${nome}`} onClick={() => mover(1)}><Icone n="abaixo" /></button><Chave nome={nome} valor={!oculta} mudar={(v) => ajustar({ secoesOcultas: v ? ajustes.secoesOcultas.filter((x) => x !== s) : [...ajustes.secoesOcultas, s] })} /></li>; })}</ul></Quadro>;
}
function Seguranca() {
  const { ajustes, seguranca } = useEstado();
  return <><Quadro>{seguranca ? <><Linha icone="cadeado" nome="Alterar senha" fazer={() => abrirFolha('senha')} /><Linha icone="fechar" nome="Remover senha" fazer={() => abrirFolha('sem-senha')} /><Linha icone="olhoFechado" nome="Bloquear agora" fazer={bloquear} /></> : <Linha icone="cadeado" nome="Criar senha" fazer={() => abrirFolha('senha')} />}</Quadro>
    {seguranca && <Quadro titulo="Pedir a senha de novo"><div className="linha-bloco"><div className="opcoes">{([[0, 'Ao sair'], [5, 'Após 5 min'], [30, 'Após 30 min'], [-1, 'Só ao abrir']] as const).map(([v, n]) => <button key={v} aria-pressed={ajustes.bloquearApos === v} onClick={() => ajustar({ bloquearApos: v })}>{n}</button>)}</div></div></Quadro>}
    <Folha nome="senha" titulo={seguranca ? 'Alterar senha' : 'Criar senha'}><TrocarSenha exige={!!seguranca} modo="trocar" /></Folha><Folha nome="sem-senha" titulo="Remover senha"><TrocarSenha exige modo="remover" /></Folha></>;
}
function Dados() {
  const { ajustes, livros } = useEstado(), [indo, setIndo] = useState(false), [frase, setFrase] = useState(''), comArquivo = livros.filter((l) => l.arquivo).length;
  const exportar = async (completo = false) => {
    if (indo) return; setIndo(true);
    await tentar(async () => {
      const e = pegar(), agora = Date.now(), b = await gerarBackup(e.perfil, { ...e.ajustes, ultimoBackup: agora }, e.livros, e.sessoes, e.marcas), nome = `${CONFIG.nome.toLowerCase()}-${completo ? 'completo' : 'backup'}-${hoje()}`;
      const foi = await salvarArquivo(completo ? `${nome}.zip` : `${nome}.json`, completo ? await gerarPacote(b, e.livros, (id) => ler<ArquivoLivro>('arquivos', id)) : b); if (!foi) return;
      await ajustar({ ultimoBackup: agora }); avisar('Backup exportado');
    });
    setIndo(false);
  };
  return <><Quadro>{comArquivo > 0 && <Linha icone="dados" nome={indo ? 'Preparando…' : 'Exportar tudo'} ajuda={'Com os arquivos dos livros'} fazer={() => void exportar(true)} />}<Linha icone="baixar" nome={indo ? 'Preparando…' : comArquivo ? 'Exportar sem os arquivos' : 'Exportar backup'} ajuda={ajustes.ultimoBackup ? `Último: ${diaBonito(diaDe(new Date(ajustes.ultimoBackup))).toLowerCase()}` : undefined} fazer={() => void exportar()} /><Linha icone="subir" nome="Restaurar backup" fazer={() => abrirFolha('restaurar')} /></Quadro>
    <Quadro><Linha icone="livros" nome="Limpar biblioteca" perigo fazer={() => abrirFolha('limpar')} /><Linha icone="lixo" nome="Excluir todos os dados" perigo fazer={() => { setFrase(''); abrirFolha('apagar'); }} /></Quadro>
    <Folha nome="restaurar" titulo="Restaurar backup"><Restaurar pronto={fecharFolha} /></Folha>
    <Confirmar nome="limpar" titulo="Limpar a biblioteca?" texto={`${livros.length} livro(s), arquivos, marcas e histórico serão apagados. Perfil, notas e ajustes ficam. Não dá para desfazer.`} botao="Limpar biblioteca" fazer={() => void tentar(async () => { await limparBiblioteca(); fecharFolha(); avisar('Biblioteca limpa'); })} />
    <Folha nome="apagar" titulo="Excluir todos os dados?"><div className="pilha"><p className="folha-texto">Livros, notas, lembretes, histórico, perfil, senha e ajustes serão apagados deste aparelho, sem volta.</p><label className="campo"><span>Digite APAGAR para confirmar</span><input value={frase} autoCapitalize="characters" autoComplete="off" onChange={(e) => setFrase(e.currentTarget.value)} /></label><div className="lado-a-lado"><button className="botao vidro" onClick={fecharFolha}>Cancelar</button><button className="botao perigo" disabled={frase.trim().toUpperCase() !== 'APAGAR'} onClick={() => void tentar(async () => { await apagarTudo(); trocar('/'); })}>Excluir tudo</button></div></div></Folha></>;
}
function Aplicativo() {
  const { livros } = useEstado(), pode = useSyncExternalStore(assinarInstalacao, podeInstalar), [espaco, setEspaco] = useState<number | null>(null), [apk, setApk] = useState<Apk | null>(null), [baixando, setBaixando] = useState(false), mb = apk ? `${Math.max(1, Math.round(apk.bytes / 1e6))} MB` : '';
  useEffect(() => { void espacoUsado().then(setEspaco); }, [livros]);
  useEffect(() => { void apkPublicado().then(setApk); const f = () => setBaixando(false); addEventListener('android-atualizacao', f); return () => removeEventListener('android-atualizacao', f); }, []);
  return <><section className="cartao sobre"><img src="./icone-192.png" alt="" width={92} height={92} /><Letreiro /><p>{CONFIG.slogan}</p></section>
    <Quadro>{android ? temNova(apk) && <Linha icone="baixar" nome={baixando ? 'Baixando…' : 'Atualizar'} ajuda={`Versão ${apk.versao}, ${mb}`} fazer={() => { if (!baixando) setBaixando(android!.atualizar(apk.versao)); }} />
      : apk ? <Linha icone="baixar" nome="Baixar para Android" ajuda={`APK ${apk.versao}, ${mb}`} fazer={() => abrirFolha('apk')} />
      : !instalado() && !PREVIA && <Linha icone="celular" nome="Instalar no celular" fazer={() => { if (pode) void instalar(); else abrirFolha('instalar'); }} />}
      <dl className="linha-bloco"><div><dt>Versão</dt><dd>{instalada?.nome ?? CONFIG.versao}</dd></div>{espaco !== null && <div><dt>Espaço usado</dt><dd>{espaco < 1e6 ? 'menos de 1' : Math.round(espaco / 1e6)} MB</dd></div>}</dl></Quadro>
    <Folha nome="apk" titulo="Ravenhall para Android"><div className="pilha"><ol className="passos"><li>Baixe e abra o arquivo.</li><li>Se o Android pedir, permita instalar deste navegador.</li>{livros.length > 0 && <li>O aplicativo começa vazio. Leve seus livros com um backup.</li>}</ol><a className="botao cor" href={`./ravenhall.apk?v=${apk?.codigo ?? 0}`} download={`ravenhall-${apk?.versao ?? ''}.apk`}><Icone n="baixar" t={20} />Baixar APK</a>{livros.length > 0 && <button className="botao vidro" onClick={() => trocar('/ajustes/dados')}>Fazer backup</button>}</div></Folha>
    <Folha nome="instalar" titulo="Instalar no celular"><ol className="passos"><li>Toque nos três pontos do navegador.</li><li>Escolha “Adicionar à tela inicial” ou “Instalar aplicativo”.</li></ol></Folha></>;
}
function TrocarSenha({ exige, modo }: { exige: boolean; modo: 'trocar' | 'remover' }) {
  const { seguranca } = useEstado(), [ok, setOk] = useState(!exige), [s, setS] = useState(''), [ver, setVer] = useState(false), [erro, setErro] = useState(''), [indo, setIndo] = useState(false);
  if (ok) return <CriarSenha pronto={() => { fecharFolha(); avisar('Senha ativada'); }} />;
  return <form className="pilha" onSubmit={(e) => { e.preventDefault(); setIndo(true); void tentar(async () => { if (!seguranca || !(await conferirSenha(seguranca, s))) { setErro('Senha incorreta.'); return; } if (modo === 'remover') { await salvarSeguranca(null); fecharFolha(); avisar('Senha removida'); } else setOk(true); }).finally(() => setIndo(false)); }}><CampoSenha rotulo="Senha atual" valor={s} mudar={(v) => { setS(v); setErro(''); }} ver={ver} setVer={setVer} auto="current-password" /><p className="erro-campo" role="alert">{erro}</p><button className={`botao ${modo === 'remover' ? 'perigo' : 'cor'}`} disabled={!s || indo}>{indo ? 'Conferindo…' : modo === 'remover' ? 'Remover senha' : 'Continuar'}</button></form>;
}

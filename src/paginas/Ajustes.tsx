import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { CONFIG } from '../config';
import { ajustar, apagarTudo, avisar, bloquear, limparBiblioteca, pegar, salvarPerfil, salvarSeguranca, tentar, useEstado } from '../estado/loja';
import { abrirFolha, fecharFolha, ir, trocar } from '../nav/rota';
import { Avatar, Chave, Confirmar, Folha, Linha, Segmentos } from '../componentes/Pecas';
import { EscolherCor, EscolherTema } from '../componentes/Aparencia';
import { CampoSenha, CriarSenha } from '../componentes/Senha';
import { Restaurar } from '../componentes/Restaurar';
import { Recorte } from '../componentes/Recorte';
import { Icone } from '../componentes/Icone';
import { ordemInicio, SECOES_INICIO } from '../tipos/modelos';
import { Corvo } from '../componentes/Corvo';
import { CORES } from '../temas/cores';
import { cortar, prepararImagem, TIPOS_IMAGEM } from '../servicos/imagem';
import { conferirSenha } from '../servicos/senha';
import { gerarBackup, gerarPacote } from '../servicos/backup';
import { ler } from '../db/banco';
import { FONTES, PAPEIS, type ArquivoLivro } from '../leitor/tipos';
import { PainelLeitor } from '../componentes/PainelLeitor';
import { diaDe, hoje, diaBonito } from '../servicos/datas';
import { assinarInstalacao, espacoUsado, instalado, instalar, podeInstalar, PREVIA, salvarArquivo } from '../servicos/aparelho';

const Grupo = ({ titulo, children }: { titulo: string; children: ReactNode }) => <section className="grupo"><h2>{titulo}</h2><div className="cartao">{children}</div></section>;

export function Ajustes() {
  const { perfil, ajustes, seguranca, livros } = useEstado();
  const [foto, setFoto] = useState<Blob | null>(null), [nome, setNome] = useState(perfil?.nome ?? ''), [indo, setIndo] = useState(false), [espaco, setEspaco] = useState<number | null>(null), [frase, setFrase] = useState('');
  const ordem = ordemInicio(ajustes);
  const arq = useRef<HTMLInputElement>(null), pode = useSyncExternalStore(assinarInstalacao, podeInstalar);
  useEffect(() => { void espacoUsado().then(setEspaco); }, [livros]);
  const comArquivo = livros.filter((l) => l.arquivo).length;
  const exportar = async (completo = false) => {
    setIndo(true);
    await tentar(async () => {
      const e = pegar(), agora = Date.now(), b = await gerarBackup(e.perfil, { ...e.ajustes, ultimoBackup: agora }, e.livros, e.sessoes, e.marcas);
      const nome = `${CONFIG.nome.toLowerCase()}-${completo ? 'completo' : 'backup'}-${hoje()}`;
      await salvarArquivo(completo ? `${nome}.zip` : `${nome}.json`, completo ? await gerarPacote(b, e.livros, (id) => ler<ArquivoLivro>('arquivos', id)) : b);
      await ajustar({ ultimoBackup: agora }); avisar('Backup exportado');
    });
    setIndo(false);
  };
  return (
    <main className="pagina ajustes"><h1 className="titulo-pagina">Ajustes</h1>
      <button className="cartao perfil" onClick={() => abrirFolha('perfil')}><Avatar tam={60} /><span><b>{perfil?.nome}</b><small>Nome e foto</small></span></button>
      <Grupo titulo="Aparência"><Linha icone="paleta" nome="Tema e cor" ajuda={`${{ claro: 'Claro', escuro: 'Escuro', sistema: 'Igual ao celular' }[ajustes.tema]}, ${CORES.find((c) => c.id === ajustes.cor)!.nome.toLowerCase()}`} fazer={() => abrirFolha('aparencia')} />
        <Linha icone="inicio" nome="Organizar a tela inicial" ajuda="Ordem e seções visíveis" fazer={() => abrirFolha('inicio')} />
        <div className="linha-bloco"><b>Efeito de vidro</b><Segmentos rotulo="Efeito de vidro" valor={ajustes.vidro} mudar={(vidro) => ajustar({ vidro })} opcoes={[{ id: 'leve', nome: 'Leve' }, { id: 'equilibrado', nome: 'Médio' }, { id: 'intenso', nome: 'Intenso' }]} /><small>{{ leve: 'Sem desfoque. O mais rápido em celulares simples.', equilibrado: 'Desfoque só na barra e nos painéis.', intenso: 'Desfoque também nos cartões. Pode pesar em celulares simples.' }[ajustes.vidro]}</small></div>
        <Chave nome="Animações" ajuda="Desligue para reduzir os movimentos" valor={ajustes.movimento} mudar={(movimento) => ajustar({ movimento })} /><Chave nome={`Mostrar ${CONFIG.mascote}, o corvo`} valor={ajustes.mascote} mudar={(mascote) => ajustar({ mascote })} /></Grupo>
      <Grupo titulo="Leitura"><Linha icone="gota" nome="Metas" ajuda={`${ajustes.metaDiaria} páginas por dia${ajustes.metaSemanal ? ` e ${ajustes.metaSemanal} por semana` : ''}`} fazer={() => abrirFolha('meta')} /><Linha icone="sino" nome="Lembretes" ajuda="Horários e notificações" fazer={() => ir('/lembretes')} /><Linha icone="livro" nome="Leitor" ajuda="Letra, cores, margens e virada de página" fazer={() => abrirFolha('leitor')} /></Grupo>
      <Grupo titulo="Segurança">{seguranca ? <>
        <Linha icone="cadeado" nome="Alterar senha" fazer={() => abrirFolha('senha')} /><Linha icone="fechar" nome="Remover senha" ajuda="O aplicativo passa a abrir direto" fazer={() => abrirFolha('sem-senha')} />
        <div className="linha-bloco"><b>Pedir a senha de novo</b><div className="opcoes">{([[0, 'Ao sair'], [5, 'Após 5 min'], [30, 'Após 30 min'], [-1, 'Só ao abrir']] as const).map(([v, n]) => <button key={v} aria-pressed={ajustes.bloquearApos === v} onClick={() => ajustar({ bloquearApos: v })}>{n}</button>)}</div></div>
        <Linha icone="olhoFechado" nome="Bloquear agora" fazer={bloquear} /></> : <Linha icone="cadeado" nome="Criar senha" ajuda="Pede uma senha para abrir o aplicativo" fazer={() => abrirFolha('senha')} />}</Grupo>
      <Grupo titulo="Dados"><Linha icone="baixar" nome={indo ? 'Preparando backup…' : 'Exportar backup JSON'} ajuda={ajustes.ultimoBackup ? `Último: ${diaBonito(diaDe(new Date(ajustes.ultimoBackup))).toLowerCase()}` : 'Você ainda não fez nenhum'} fazer={() => { if (!indo) void exportar(); }} />{comArquivo > 0 && <Linha icone="dados" nome={indo ? 'Preparando pacote…' : 'Exportar pacote completo'} ajuda={`ZIP com o backup e ${comArquivo === 1 ? '1 arquivo' : `${comArquivo} arquivos`} de livro`} fazer={() => { if (!indo) void exportar(true); }} />}<Linha icone="subir" nome="Restaurar backup" ajuda="JSON ou pacote ZIP" fazer={() => abrirFolha('restaurar')} /><Linha icone="livros" nome="Limpar biblioteca" ajuda="Apaga livros, arquivos, marcas e histórico. As notas ficam" perigo fazer={() => abrirFolha('limpar')} /><Linha icone="lixo" nome="Excluir todos os dados" ajuda="Volta ao primeiro acesso" perigo fazer={() => { setFrase(''); abrirFolha('apagar'); }} /></Grupo>
      <Grupo titulo="Aplicativo">{!instalado() && !PREVIA && <Linha icone="celular" nome="Instalar no celular" ajuda="Abre em tela cheia e funciona sem internet" fazer={() => { if (pode) void instalar(); else abrirFolha('instalar'); }} />}<Linha icone="marcador" nome={`Sobre o ${CONFIG.nome}`} ajuda={`Versão ${CONFIG.versao}${espaco ? `, ${espaco < 1e6 ? 'menos de 1' : Math.round(espaco / 1e6)} MB usados` : ''}`} fazer={() => abrirFolha('sobre')} /></Grupo>

      <Folha nome="perfil" titulo="Seu perfil"><form className="pilha" onSubmit={(e) => { e.preventDefault(); if (nome.trim()) void tentar(async () => { await salvarPerfil({ nome: nome.trim() }); fecharFolha(); }); }}><div className="perfil-foto"><Avatar tam={104} /><div className="lado-a-lado"><button type="button" className="botao vidro" onClick={() => arq.current?.click()}>{perfil?.foto ? 'Trocar foto' : 'Escolher foto'}</button>{perfil?.foto && <button type="button" className="botao vidro perigosa" onClick={() => void tentar(() => salvarPerfil({ foto: null }))}>Remover</button>}</div></div>
        <input ref={arq} type="file" hidden accept={TIPOS_IMAGEM} aria-label="Arquivo da foto" onChange={(e) => { const f = e.currentTarget.files?.[0]; e.currentTarget.value = ''; if (f) void tentar(async () => { setFoto(await prepararImagem(f, 1000)); abrirFolha('foto'); }); }} />
        <label className="campo"><span>Nome</span><input value={nome} maxLength={30} onChange={(e) => setNome(e.currentTarget.value)} /></label><button className="botao cor" disabled={!nome.trim()}>Salvar</button></form></Folha>
      <Folha nome="foto" titulo="Ajustar foto">{foto ? <Recorte imagem={foto} proporcao={1} redondo usar={async (c) => { await tentar(async () => { await salvarPerfil({ foto: await cortar(foto, c, 320, 320) }); fecharFolha(); }); }} /> : <p className="folha-texto">Escolha uma foto primeiro.</p>}</Folha>
      <Folha nome="aparencia" titulo="Tema e cor"><div className="pilha"><EscolherTema /><EscolherCor /></div></Folha>
      <Folha nome="senha" titulo={seguranca ? 'Alterar senha' : 'Criar senha'}><TrocarSenha exige={!!seguranca} modo="trocar" /></Folha>
      <Folha nome="sem-senha" titulo="Remover senha"><TrocarSenha exige modo="remover" /></Folha>
      <Folha nome="restaurar" titulo="Restaurar backup"><Restaurar pronto={fecharFolha} /></Folha>
      <Confirmar nome="limpar" titulo="Limpar a biblioteca?" texto={`${livros.length} livro(s), os arquivos, as capas, as marcas e todo o histórico serão apagados. Seu perfil, suas notas e os ajustes ficam. Isso não pode ser desfeito.`} botao="Limpar biblioteca" fazer={() => void tentar(async () => { await limparBiblioteca(); fecharFolha(); avisar('Biblioteca limpa'); })} />
      <Folha nome="apagar" titulo="Excluir todos os dados?"><div className="pilha"><p className="folha-texto">Livros, capas, notas, lembretes, histórico, perfil, senha e ajustes serão apagados deste aparelho, sem volta. Se quiser guardar algo, exporte um backup antes.</p><label className="campo"><span>Digite APAGAR para confirmar</span><input value={frase} autoCapitalize="characters" autoComplete="off" onChange={(e) => setFrase(e.currentTarget.value)} /></label><div className="lado-a-lado"><button className="botao vidro" onClick={fecharFolha}>Cancelar</button><button className="botao perigo" disabled={frase.trim().toUpperCase() !== 'APAGAR'} onClick={() => void tentar(async () => { await apagarTudo(); trocar('/'); })}>Excluir tudo</button></div></div></Folha>
      <Folha nome="instalar" titulo="Instalar no celular"><div className="pilha"><p className="folha-texto">O navegador ainda não ofereceu a instalação automática. Você pode instalar pelo menu:</p><ol className="passos"><li>Toque nos três pontos do navegador.</li><li>Escolha “Adicionar à tela inicial” ou “Instalar aplicativo”.</li><li>Confirme. O ícone do corvo aparece junto dos outros aplicativos.</li></ol></div></Folha>
      <Folha nome="inicio" titulo="Tela inicial"><ul className="ordenar">{ordem.map((s, i) => { const nome = SECOES_INICIO.find((x) => x.id === s)!.nome, oculta = ajustes.secoesOcultas.includes(s), mover = (d: number) => { const o = [...ordem]; [o[i], o[i + d]] = [o[i + d], o[i]]; void ajustar({ secoesInicio: o }); }; return <li key={s}><button className="redondo" disabled={!i} aria-label={`Subir ${nome}`} onClick={() => mover(-1)}><Icone n="cima" /></button><button className="redondo" disabled={i === ordem.length - 1} aria-label={`Descer ${nome}`} onClick={() => mover(1)}><Icone n="abaixo" /></button><Chave nome={nome} valor={!oculta} mudar={(v) => ajustar({ secoesOcultas: v ? ajustes.secoesOcultas.filter((x) => x !== s) : [...ajustes.secoesOcultas, s] })} /></li>; })}</ul></Folha>
      <Folha nome="leitor" titulo="Leitor"><div className="amostra" style={{ '--l-fundo': (ajustes.leitor.papel === 'proprio' ? ajustes.leitor : PAPEIS[ajustes.leitor.papel]).fundo } as never}><p className="conteudo" style={{ '--l-tinta': (ajustes.leitor.papel === 'proprio' ? ajustes.leitor : PAPEIS[ajustes.leitor.papel]).tinta, '--l-tam': `${ajustes.leitor.tamanho}px`, '--l-linhas': ajustes.leitor.linhas, '--l-fonte': FONTES.find((f) => f.id === ajustes.leitor.fonte)!.css, '--l-alinhar': ajustes.leitor.alinhar === 'justificado' ? 'justify' : 'left' } as never}>O corvo pousou na estante e escolheu, com calma, a próxima página.</p></div><PainelLeitor prefs={ajustes.leitor} mudar={(p) => ajustar({ leitor: { ...ajustes.leitor, ...p } })} /></Folha>
      <Folha nome="sobre" titulo={CONFIG.nome}><div className="pilha sobre">{ajustes.mascote && <Corvo pose="lendo" tam={200} />}<p className="folha-texto">{CONFIG.descricao} Nada é enviado para a internet.</p><dl><div><dt>Versão</dt><dd>{CONFIG.versao}</dd></div><div><dt>Lê</dt><dd>EPUB, PDF, MOBI, AZW3 e TXT</dd></div></dl></div></Folha>
    </main>);
}
function TrocarSenha({ exige, modo }: { exige: boolean; modo: 'trocar' | 'remover' }) {
  const { seguranca } = useEstado(), [ok, setOk] = useState(!exige), [s, setS] = useState(''), [ver, setVer] = useState(false), [erro, setErro] = useState(''), [indo, setIndo] = useState(false);
  if (ok) return <CriarSenha pronto={() => { fecharFolha(); avisar('Senha ativada'); }} />;
  return <form className="pilha" onSubmit={(e) => { e.preventDefault(); setIndo(true); void tentar(async () => { if (!seguranca || !(await conferirSenha(seguranca, s))) { setErro('Senha incorreta.'); return; } if (modo === 'remover') { await salvarSeguranca(null); fecharFolha(); avisar('Senha removida'); } else setOk(true); }).finally(() => setIndo(false)); }}><CampoSenha rotulo="Senha atual" valor={s} mudar={(v) => { setS(v); setErro(''); }} ver={ver} setVer={setVer} auto="current-password" /><p className="erro-campo" role="alert">{erro}</p><button className={`botao ${modo === 'remover' ? 'perigo' : 'cor'}`} disabled={!s || indo}>{indo ? 'Conferindo…' : modo === 'remover' ? 'Remover senha' : 'Continuar'}</button></form>;
}

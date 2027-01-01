import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { CONFIG } from '../config';
import { ajustar, apagarTudo, avisar, bloquear, limparBiblioteca, pegar, salvarPerfil, salvarSeguranca, tentar, tirarDoLixo, useEstado } from '../estado/loja';
import { abrirFolha, fecharFolha, ir, trocar } from '../nav/rota';
import { ordemInicio, SECOES_INICIO } from '../tipos/modelos';
import { Avatar, Chave, Confirmar, Folha, Linha, Mais, Segmentos, Topo } from '../componentes/Pecas';
import { BotaoTema, EscolherCor } from '../componentes/Aparencia';
import { CampoSenha, CriarSenha } from '../componentes/Senha';
import { ConfigurarPin, TecladoPin } from '../componentes/Pin';
import { JanelaDoCorvo } from '../componentes/SalaDoCorvo';
import { ligarDigital, temDigital } from '../servicos/digital';
import { Restaurar } from '../componentes/Restaurar';
import { Ordenar } from '../componentes/Ordenar';
import { Recorte } from '../componentes/Recorte';
import { Letreiro } from '../componentes/Ornamentos';
import { Icone, type NomeIcone } from '../componentes/Icone';
import { PainelLeitor } from '../componentes/PainelLeitor';
import { EscolherAvatar } from '../componentes/EscolherAvatar';
import { fotoDoAvatar } from '../dados/avatares';
import { PainelSom } from '../componentes/PainelSom';
import { cortar, prepararImagem, TIPOS_IMAGEM } from '../servicos/imagem';
import { cifrar, conferirPin, conferirSenha } from '../servicos/senha';
import { gerarBackup, gerarPacote } from '../servicos/backup';
import { ler } from '../db/banco';
import { FONTES, PAPEIS, type ArquivoLivro } from '../leitor/tipos';
import { desligarIA, ErroIA, ligarIA, useIA } from '../servicos/ia';
import { Lixeira } from '../componentes/Lixeira';
import { PastaDeLivros } from '../componentes/LivrosNovos';
import { CopiaAutomatica } from '../componentes/CopiaAutomatica';
import { Conta, resumoConta } from '../componentes/Conta';
import { temConta, useNuvem } from '../servicos/nuvem';
import { TutorialBackup } from '../componentes/Tutorial';
import { diaDe, diasEntre, hoje, diaBonito, num } from '../servicos/datas';
import { padraoDeLivros, type Padrao } from '../servicos/recebido';
import { WIDGETS } from '../servicos/widgets';
import { android, apkPublicado, siteVelho, temNova, versaoAtual, versaoCurta, type Apk } from '../servicos/nativo';
import { assinarInstalacao, atualizarSite, espacoUsado, instalado, instalar, podeInstalar, PREVIA, salvarArquivo } from '../servicos/aparelho';

type Area = { id: string; nome: string; icone: NomeIcone };
const GRUPOS: { titulo: string; areas: Area[] }[] = [
  { titulo: 'Do seu jeito', areas: [{ id: 'aparencia', nome: 'Aparência', icone: 'pincel' }, { id: 'leitura', nome: 'Leitura', icone: 'livro' }, { id: 'avisos', nome: 'Notificações', icone: 'sino' }, { id: 'inicio', nome: 'Tela inicial', icone: 'painel' }, { id: 'ia', nome: 'Assistente de IA', icone: 'faisca' }] },
  { titulo: 'Seus dados', areas: [{ id: 'conta', nome: 'Conta', icone: 'nuvem' }, { id: 'dados', nome: 'Backup', icone: 'cofre' }, { id: 'lixeira', nome: 'Lixeira', icone: 'lixo' }, { id: 'seguranca', nome: 'Segurança', icone: 'escudo' }] },
  { titulo: 'Ravenhall', areas: [{ id: 'aplicativo', nome: 'Aplicativo', icone: 'celular' }, { id: 'apps', nome: 'Nossos outros apps', icone: 'apps' }, { id: 'sobre', nome: 'Sobre', icone: 'info' }] },
];
const TELAS: Record<string, () => ReactNode> = { aparencia: Aparencia, leitura: Leitura, inicio: TelaInicial, ia: AjustesIA, seguranca: Seguranca, conta: Conta, dados: Dados, lixeira: Lixeira, aplicativo: Aplicativo, apps: OutrosApps, sobre: Sobre };
export function Ajustes({ area }: { area?: string }) {
  useEffect(() => { if (area === 'avisos') trocar('/lembretes'); }, [area]); if (area === 'avisos') return null; // os avisos moram na tela do sino
  const a = GRUPOS.flatMap((g) => g.areas).find((x) => x.id === area); if (!a) return <Indice />;
  const Tela = TELAS[a.id];
  return <main className="pagina ajustes-area"><Topo titulo={a.nome} reserva="/ajustes" /><Tela /></main>;
}
function Indice() {
  const { perfil, ajustes, livros, seguranca, lixeira } = useEstado(), lidas = livros.reduce((n, l) => n + l.paginaAtual, 0), ultimo = Math.max(ajustes.ultimoBackup, ajustes.ultimaCopia ?? 0), dias = ultimo ? diasEntre(diaDe(new Date(ultimo)), hoje()) : -1, [foto, setFoto] = useState<Blob | null>(null), [nome, setNome] = useState(perfil?.nome ?? ''), arq = useRef<HTMLInputElement>(null);
  const atrasado = livros.length > 0 && !temConta() && (dias < 0 || dias > 14), ia = useIA(), nuvem = useNuvem(), valores: Record<string, string> = { conta: resumoConta(nuvem), ia: ia === undefined ? '' : ia ? 'Ligado' : 'Desligado',
    aparencia: { sistema: 'Automática', claro: 'Clara', escuro: 'Escura' }[ajustes.tema], leitura: `${ajustes.metaDiaria} páginas por dia`, dados: dias < 0 ? 'Nunca feito' : dias === 0 ? 'Feito hoje' : dias === 1 ? 'Feito ontem' : `Há ${dias} dias`,
    lixeira: !lixeira.length ? 'Vazia' : lixeira.length === 1 ? '1 item' : `${lixeira.length} itens`, seguranca: seguranca?.pin ? 'PIN ligado' : seguranca ? 'Senha ligada' : 'Sem PIN', aplicativo: `Versão ${versaoAtual}`,
  };
  return (
    <main className="pagina ajustes"><Topo titulo="Ajustes"><BotaoTema /></Topo>
      {!ajustes.viuBackup && !temConta() && <TutorialBackup />}
      <button className="cartao perfil" aria-label="Editar perfil" onClick={() => abrirFolha('perfil')}><Avatar tam={60} /><span><b>{perfil?.nome}</b><small>{livros.length ? `${num(livros.length)} ${livros.length === 1 ? 'livro' : 'livros'}, ${num(lidas)} páginas lidas` : 'Estante vazia por enquanto'}</small></span><Icone n="lapis" t={20} /></button>
      {GRUPOS.map((g) => <section key={g.titulo} className="menu-grupo" aria-label={g.titulo}><h2>{g.titulo}</h2><div className="cartao">{g.areas.map((x) => { const v = valores[x.id]; return <button key={x.id} className="menu-item" data-area={x.id} aria-label={x.nome} onClick={() => ir(x.id === 'avisos' ? '/lembretes' : `/ajustes/${x.id}`)}><span className="menu-icone"><Icone n={x.icone} t={21} /></span><b>{x.nome}</b>{v && <small className={x.id === 'dados' && atrasado ? 'alerta' : ''}>{v}</small>}<Icone n="seta" t={17} /></button>; })}</div></section>)}
      <JanelaDoCorvo />
      <Folha nome="perfil" titulo="Seu perfil"><form className="pilha" onSubmit={(e) => { e.preventDefault(); if (nome.trim()) void tentar(async () => { await salvarPerfil({ nome: nome.trim() }); fecharFolha(); }); }}><div className="perfil-foto"><button type="button" className="trocar-foto" aria-label={perfil?.foto ? 'Trocar foto' : 'Escolher foto'} onClick={() => arq.current?.click()}><Avatar tam={112} /><i><Icone n="foto" t={18} /></i></button>{perfil?.foto && <button type="button" className="botao texto perigosa" onClick={() => void tentar(() => salvarPerfil({ foto: null }))}>Remover foto</button>}</div><div className="campo"><span>Ou escolha uma imagem</span><EscolherAvatar usar={(a) => void tentar(async () => { await salvarPerfil({ foto: await fotoDoAvatar(a) }); })} /></div>
        <input ref={arq} type="file" hidden accept={TIPOS_IMAGEM} aria-label="Arquivo da foto" onChange={(e) => { const f = e.currentTarget.files?.[0]; e.currentTarget.value = ''; if (f) void tentar(async () => { setFoto(await prepararImagem(f, 1000)); abrirFolha('foto'); }); }} />
        <label className="campo"><span>Nome</span><input value={nome} maxLength={30} onChange={(e) => setNome(e.currentTarget.value)} /></label><button className="botao cor" disabled={!nome.trim()}>Salvar</button></form></Folha>
      <Folha nome="foto" titulo="Ajustar foto">{foto ? <Recorte imagem={foto} proporcao={1} redondo usar={async (c) => { await tentar(async () => { await salvarPerfil({ foto: await cortar(foto, c, 320, 320) }); fecharFolha(); }); }} /> : <p className="folha-texto">Escolha uma foto primeiro.</p>}</Folha>
    </main>);
}
const Quadro = ({ titulo, children }: { titulo?: string; children: ReactNode }) => <section className="grupo">{titulo && <h2>{titulo}</h2>}<div className="cartao">{children}</div></section>;

function Aparencia() {
  const { ajustes } = useEstado();
  return <><EscolherCor />
    <Quadro><div className="linha-bloco"><b>Tema</b><Segmentos rotulo="Tema" valor={ajustes.tema} mudar={(tema) => ajustar({ tema })} opcoes={[{ id: 'claro', nome: 'Claro' }, { id: 'escuro', nome: 'Escuro' }, { id: 'sistema', nome: 'Celular' }]} />{ajustes.tema === 'sistema' && <small>Acompanha o tema do seu celular.</small>}</div><div className="linha-bloco"><b>Fundo</b><Segmentos rotulo="Fundo" valor={ajustes.fundo} mudar={(fundo) => ajustar({ fundo })} opcoes={[{ id: 'cenario', nome: 'Ilustrado' }, { id: 'simples', nome: 'Simples' }]} />{ajustes.fundo === 'cenario' && <small>O simples é mais leve para o celular.</small>}</div>
      <div className="linha-bloco"><b>Vidro</b><Segmentos rotulo="Efeito de vidro" valor={ajustes.vidro} mudar={(vidro) => ajustar({ vidro })} opcoes={[{ id: 'leve', nome: 'Leve' }, { id: 'equilibrado', nome: 'Médio' }, { id: 'intenso', nome: 'Intenso' }]} /></div>
      <Chave nome="Animações" valor={ajustes.movimento} mudar={(movimento) => ajustar({ movimento })} /><Chave nome="Introdução ao abrir" valor={ajustes.intro !== false} mudar={(intro) => ajustar({ intro })} /><Chave nome="Corvo" valor={ajustes.mascote} mudar={(mascote) => ajustar({ mascote })} /><Chave nome="Botão flutuante" ajuda="Fica na beirada da tela, com IA, nota rápida e atalhos. Segure e arraste para mudar de lugar." valor={ajustes.botaoIA !== false} mudar={(botaoIA) => ajustar({ botaoIA })} /></Quadro></>;
}
function Leitura() {
  const { ajustes } = useEstado(), l = ajustes.leitor, papel = l.papel === 'proprio' ? l : PAPEIS[l.papel];
  return <><Quadro><Linha icone="gota" nome="Metas" ajuda={`${ajustes.metaDiaria} por dia`} fazer={() => abrirFolha('meta')} /></Quadro><PastaDeLivros />
    <Quadro><div className="linha-bloco"><div className="amostra" style={{ '--l-fundo': papel.fundo } as never}><p className="conteudo" style={{ '--l-tinta': papel.tinta, '--l-tam': `${l.tamanho}px`, '--l-linhas': l.linhas, '--l-fonte': FONTES.find((f) => f.id === l.fonte)!.css, '--l-alinhar': l.alinhar === 'justificado' ? 'justify' : 'left' } as never}>O corvo pousou na estante e escolheu, com calma, a próxima página.</p></div><PainelLeitor prefs={l} mudar={(p) => ajustar({ leitor: { ...l, ...p } })} /></div></Quadro><Quadro titulo="Música e sons"><div className="linha-bloco"><PainelSom prefs={l} mudar={(p) => ajustar({ leitor: { ...l, ...p } })} /></div></Quadro></>;
}
function AjustesIA() {
  const { ajustes } = useEstado(), ligada = useIA(), [k, setK] = useState(''), [ok, setOk] = useState(false), [erro, setErro] = useState(''), [indo, setIndo] = useState(false);
  if (ligada === undefined) return null;
  const ligar = async () => { setErro(''); setIndo(true); try { await ligarIA(k); setK(''); avisar('Assistente ligado'); } catch (e) { setErro(e instanceof ErroIA ? e.message : 'Não consegui guardar a chave. Tente de novo.'); } finally { setIndo(false); } };
  if (ligada) return <><Quadro><div className="linha-bloco"><b>Pronto para usar</b><p className="corrido">Abra os atalhos na beirada da tela e toque em <strong>Conversar com a IA</strong> para conversar sobre livros. Dentro de um livro, segure o dedo no texto para selecionar um trecho e toque em <strong>IA</strong>. Dá para explicar, resumir ou perguntar.</p></div></Quadro>
    <Quadro><Chave nome="Botão flutuante" ajuda="Fica na beirada da tela, com IA, nota rápida e atalhos. Segure e arraste para mudar de lugar." valor={ajustes.botaoIA !== false} mudar={(botaoIA) => ajustar({ botaoIA })} /></Quadro>
    <Quadro><Linha icone="lixo" nome="Desligar e apagar a chave" perigo fazer={() => void tentar(async () => { await desligarIA(); avisar('Assistente desligado'); })} /></Quadro><p className="nota-conta">Sua chave fica só neste aparelho e não entra no backup.</p></>;
  return <><Quadro><div className="linha-bloco"><b>Tire dúvidas sobre o que está lendo</b><p className="corrido">Selecione um trecho do livro e peça para explicar, resumir ou pergunte algo. Usa o Google Gemini no plano grátis, com uma chave que é só sua.</p></div></Quadro>
    <Quadro titulo="Como ligar"><div className="linha-bloco"><ol className="passos"><li>Abra o Google AI Studio e entre com sua conta Google.</li><li>Crie uma chave de API e copie. Não precisa de cartão: se pedirem pagamento, não ative.</li><li>Cole a chave aqui embaixo.</li></ol><a className="botao vidro" href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer">Abrir o Google AI Studio</a></div></Quadro>
    <form className="pilha" onSubmit={(e) => { e.preventDefault(); void ligar(); }}><label className="campo"><span>Chave do Gemini</span><input type="password" value={k} autoComplete="off" autoCapitalize="none" spellCheck={false} onChange={(e) => { setK(e.currentTarget.value); setErro(''); }} /></label>
      <Quadro><Chave nome="Tenho 18 anos ou mais e aceito" ajuda="O trecho e as perguntas vão para o Google, que pode usar para melhorar os produtos dele e mostrar a revisores. Não envie nada pessoal." valor={ok} mudar={setOk} /></Quadro>
      {erro && <p className="erro-campo" role="alert">{erro}</p>}<button className="botao cor" disabled={!k.trim() || !ok || indo}>{indo ? 'Testando a chave…' : 'Ligar assistente'}</button></form></>;
}
function TelaInicial() {
  const { ajustes } = useEstado(), ordem = ordemInicio(ajustes);
  return <><p className="folha-texto">Segure as barrinhas e arraste.</p><Quadro><Ordenar itens={ordem} nome={(s) => SECOES_INICIO.find((x) => x.id === s)!.nome} mudar={(secoesInicio) => void ajustar({ secoesInicio })}>{(s) => <Chave nome={SECOES_INICIO.find((x) => x.id === s)!.nome} valor={!ajustes.secoesOcultas.includes(s)} mudar={(v) => ajustar({ secoesOcultas: v ? ajustes.secoesOcultas.filter((x) => x !== s) : [...ajustes.secoesOcultas, s] })} />}</Ordenar></Quadro></>;
}
function Seguranca() {
  const { ajustes, seguranca, perfil } = useEstado(), pin = seguranca?.pin, [digital, setDigital] = useState(false);
  useEffect(() => { void temDigital().then(setDigital); }, []);
  const trocarDigital = (v: boolean) => tentar(async () => { const s = pegar().seguranca!; if (!v) { const { digital: _, ...resto } = s; await salvarSeguranca(resto); return; } const d = await ligarDigital(perfil?.nome ?? 'Leitor'); if (d) { await salvarSeguranca({ ...s, digital: d }); avisar('Impressão digital ligada'); } else avisar('A impressão digital não foi confirmada', 'erro'); });
  return <><Quadro><Linha icone="cadeado" nome={pin ? 'Alterar PIN' : 'Criar PIN'} ajuda={pin ? undefined : '4 ou 6 dígitos para entrar'} fazer={() => abrirFolha('pin')} />{pin && digital && <Chave nome="Impressão digital" valor={!!seguranca.digital} mudar={(v) => void trocarDigital(v)} />}{seguranca && <><Linha icone="lapis" nome="Alterar senha" ajuda={pin ? 'Recupera o PIN e protege o backup' : undefined} fazer={() => abrirFolha('senha')} /><Linha icone="fechar" nome={pin ? 'Remover PIN' : 'Remover senha'} fazer={() => abrirFolha(pin ? 'sem-pin' : 'sem-senha')} /><Linha icone="olhoFechado" nome="Bloquear agora" fazer={bloquear} /></>}</Quadro>
    {seguranca && <Quadro titulo={pin ? 'Pedir o PIN de novo' : 'Pedir a senha de novo'}><div className="linha-bloco"><div className="opcoes">{([[0, 'Ao sair'], [5, 'Após 5 min'], [30, 'Após 30 min'], [-1, 'Só ao abrir']] as const).map(([v, n]) => <button key={v} aria-pressed={ajustes.bloquearApos === v} onClick={() => ajustar({ bloquearApos: v })}>{n}</button>)}</div></div></Quadro>}
    <Folha nome="pin" titulo={pin ? 'Alterar PIN' : 'Criar PIN'}><ComPin exige={!!pin}><ConfigurarPin pronto={() => { fecharFolha(); avisar('PIN ativado'); }} /></ComPin></Folha>
    <Folha nome="sem-pin" titulo="Remover PIN"><ComPin exige><div className="pilha"><p className="folha-texto">O aplicativo passa a abrir direto. A senha de recuperação também sai.</p><button className="botao perigo" onClick={() => void tentar(async () => { await salvarSeguranca(null); fecharFolha(); avisar('PIN removido'); })}>Remover PIN</button></div></ComPin></Folha>
    <Folha nome="senha" titulo="Alterar senha"><TrocarSenha exige modo="trocar" /></Folha><Folha nome="sem-senha" titulo="Remover senha"><TrocarSenha exige modo="remover" /></Folha></>;
}
/** Mostra o conteúdo só depois do PIN atual. */
function ComPin({ exige, children }: { exige: boolean; children: ReactNode }) {
  const { seguranca } = useEstado(), [ok, setOk] = useState(!exige), [erro, setErro] = useState('');
  if (ok || !seguranca?.pin) return <>{children}</>;
  return <div className="pilha"><p className="folha-texto centro">Digite o PIN atual</p><TecladoPin rotulo="PIN atual" digitos={seguranca.pin.digitos} erro={erro} pronto={(p) => { setErro(''); void conferirPin(seguranca, p).then((v) => (v ? setOk(true) : setErro('PIN incorreto.'))); }} /></div>;
}
function Dados() {
  const { ajustes, livros } = useEstado(), [indo, setIndo] = useState(false), [frase, setFrase] = useState(''), comArquivo = livros.filter((l) => l.arquivo).length, [comSenha, setComSenha] = useState(false), [completo_, setCompleto] = useState(false);
  const exportar = async (completo = false, senha = '') => {
    if (indo) return; if (comSenha && !senha) { setCompleto(completo); abrirFolha('senha-backup'); return; } setIndo(true);
    await tentar(async () => {
      const e = pegar(), agora = Date.now(), cru = await gerarBackup(e.perfil, { ...e.ajustes, ultimoBackup: agora }, e.livros, e.sessoes, e.marcas), b = senha ? await cifrar(cru, senha) : cru, nome = `${CONFIG.nome.toLowerCase()}-${completo ? 'completo' : 'backup'}-${hoje()}`;
      const foi = await salvarArquivo(completo ? `${nome}.zip` : `${nome}.json`, completo ? await gerarPacote(b, e.livros, (id) => ler<ArquivoLivro>('arquivos', id)) : b); if (!foi) return;
      await ajustar({ ultimoBackup: agora }); avisar('Backup exportado'); if (senha) fecharFolha();
    });
    setIndo(false);
  };
  return <><Quadro>{comArquivo > 0 && <Linha icone="dados" nome={indo ? 'Preparando…' : 'Exportar tudo'} ajuda={'Com os arquivos dos livros'} fazer={() => void exportar(true)} />}<Linha icone="baixar" nome={indo ? 'Preparando…' : comArquivo ? 'Exportar sem os arquivos' : 'Exportar backup'} ajuda={ajustes.ultimoBackup ? `Último: ${diaBonito(diaDe(new Date(ajustes.ultimoBackup))).toLowerCase()}` : undefined} fazer={() => void exportar()} /><Chave nome="Proteger com senha" ajuda="Só abre com a senha" valor={comSenha} mudar={setComSenha} /><Linha icone="subir" nome="Restaurar backup" fazer={() => abrirFolha('restaurar')} /></Quadro><CopiaAutomatica />
    <Quadro><Linha icone="livros" nome="Limpar biblioteca" perigo fazer={() => abrirFolha('limpar')} /><Linha icone="lixo" nome="Excluir todos os dados" perigo fazer={() => { setFrase(''); abrirFolha('apagar'); }} /></Quadro>
    <Folha nome="senha-backup" titulo="Senha do backup"><SenhaBackup indo={indo} pronto={(x) => void exportar(completo_, x)} /></Folha>
    <Folha nome="restaurar" titulo="Restaurar backup"><Restaurar pronto={fecharFolha} /></Folha>
    <Confirmar nome="limpar" titulo="Limpar a biblioteca?" texto={`${livros.length === 1 ? "O livro vai" : `Os ${livros.length} livros vão`} para a lixeira, com arquivos, marcas e histórico. Depois de 30 dias, some tudo de vez. Perfil, notas e ajustes ficam.${temConta() ? ' Vale para todos os aparelhos da sua conta.' : ''}`} botao="Limpar biblioteca" fazer={() => void tentar(async () => { const x = await limparBiblioteca(); fecharFolha(); avisar('Livros na lixeira', 'ok', { nome: 'Desfazer', fazer: () => void tentar(() => tirarDoLixo(x)) }); })} />
    <Folha nome="apagar" titulo="Excluir todos os dados?"><div className="pilha"><p className="folha-texto">Livros, notas, lembretes, histórico, perfil, senha e ajustes serão apagados deste aparelho, sem volta.{temConta() && ' Você também sai da conta; o que está guardado nela continua lá.'}</p><label className="campo"><span>Digite APAGAR para confirmar</span><input value={frase} autoCapitalize="characters" autoComplete="off" onChange={(e) => setFrase(e.currentTarget.value)} /></label><div className="lado-a-lado"><button className="botao vidro" onClick={fecharFolha}>Cancelar</button><button className="botao perigo" disabled={frase.trim().toUpperCase() !== 'APAGAR'} onClick={() => void tentar(async () => { await apagarTudo(); trocar('/'); })}>Excluir tudo</button></div></div></Folha></>;
}
/** Quem já tem senha usa a mesma; quem não tem cria uma só para o arquivo. */
function SenhaBackup({ indo, pronto }: { indo: boolean; pronto: (s: string) => void }) {
  const { seguranca } = useEstado(), [a, setA] = useState(''), [b, setB] = useState(''), [ver, setVer] = useState(false), [erro, setErro] = useState('');
  return <form className="pilha" onSubmit={(e) => { e.preventDefault(); void (async () => { if (seguranca ? !(await conferirSenha(seguranca, a)) : a !== b) { setErro(seguranca ? 'Senha incorreta.' : 'As senhas não são iguais.'); return; } pronto(a); })(); }}>
    <p className="folha-texto">{seguranca ? 'Use a sua senha do Ravenhall.' : 'Sem ela, ninguém abre o arquivo. Nem você, então anote.'}</p>
    <CampoSenha rotulo="Senha" valor={a} mudar={(v) => { setA(v); setErro(''); }} ver={ver} setVer={setVer} auto={seguranca ? 'current-password' : 'new-password'} />{!seguranca && <CampoSenha rotulo="Repita a senha" valor={b} mudar={(v) => { setB(v); setErro(''); }} ver={ver} />}
    <p className="erro-campo" role="alert">{erro}</p><button className="botao cor" disabled={indo || a.length < 4 || (!seguranca && !b)}>{indo ? 'Protegendo…' : 'Exportar'}</button></form>;
}
/** Como fazer os livros do celular abrirem aqui. O Android só deixa a própria pessoa escolher. */
function AbrirAqui({ p }: { p: Padrao }) {
  if (p.nosso) return <div className="pilha"><p className="folha-texto">Tudo certo: ao tocar em um livro nos arquivos do celular, ele abre no Ravenhall.</p><button className="botao cor" onClick={fecharFolha}>Pronto</button></div>;
  return <div className="pilha"><ol className="passos">{p.nome && <li>Hoje quem abre é o <strong>{p.nome}</strong>. Toque no botão abaixo, entre em “Abrir por padrão” e limpe as preferências dele.</li>}<li>Volte aos seus arquivos e toque em um livro. O Android vai perguntar com qual aplicativo abrir.</li><li>Escolha <strong>Ravenhall</strong> e depois <strong>Sempre</strong>.</li></ol>{p.nome && <button className="botao cor" onClick={() => android!.ajustesDe!(p.pacote)}>Abrir ajustes do {p.nome}</button>}</div>;
}
function Aplicativo() {
  const [padrao, setPadrao] = useState(padraoDeLivros); useEffect(() => { const f = () => setPadrao(padraoDeLivros()); addEventListener('android-volta', f); return () => removeEventListener('android-volta', f); }, []);
  const { livros } = useEstado(), pode = useSyncExternalStore(assinarInstalacao, podeInstalar), [espaco, setEspaco] = useState<number | null>(null), [apk, setApk] = useState<Apk | null>(null), [baixando, setBaixando] = useState(false), mb = apk ? `${Math.max(1, Math.round(apk.bytes / 1e6))} MB` : '';
  useEffect(() => { void espacoUsado().then(setEspaco); }, [livros]);
  useEffect(() => { void apkPublicado().then(setApk); const f = () => setBaixando(false); addEventListener('android-atualizacao', f); return () => removeEventListener('android-atualizacao', f); }, []);
  return <><Quadro>{siteVelho(apk) && <Linha icone="desfazer" nome={baixando ? 'Atualizando…' : 'Atualizar'} ajuda={`Versão ${versaoCurta(apk.versao)}`} fazer={() => { if (!baixando) { setBaixando(true); void atualizarSite(); } }} />}
      {android ? temNova(apk) && <Linha icone="baixar" nome={baixando ? 'Baixando…' : 'Atualizar'} ajuda={`Versão ${versaoCurta(apk.versao)}, ${mb}`} fazer={() => { if (!baixando) setBaixando(android!.atualizar(apk.versao)); }} />
      : apk ? <Linha icone="baixar" nome="Baixar para Android" ajuda={`Versão ${versaoCurta(apk.versao)}, ${mb}`} fazer={() => abrirFolha('apk')} />
      : !instalado() && !PREVIA && <Linha icone="celular" nome="Instalar no celular" fazer={() => { if (pode) void instalar(); else abrirFolha('instalar'); }} />}
      {android?.porWidget && <Linha icone="grade" nome="Widgets" ajuda="Para a tela inicial do celular" fazer={() => abrirFolha('widgets')} />}
      {padrao && <Linha icone="livro" nome="Abrir livros do celular" ajuda={padrao.nosso ? 'Abrem no Ravenhall' : padrao.nome ? `Hoje abrem no ${padrao.nome}` : 'O Android pergunta toda vez'} fazer={() => abrirFolha('padrao')} />}
      <Linha icone="play" nome="Ver o tutorial de novo" fazer={() => void tentar(async () => { await ajustar({ novato: true, viuBackup: false }); trocar('/'); })} />
      <dl className="linha-bloco"><div><dt>Versão</dt><dd>{versaoAtual}{apk && !temNova(apk) && !siteVelho(apk) && <> <small className="em-dia">é a mais nova</small></>}</dd></div>{espaco !== null && <div><dt>Espaço usado</dt><dd>{espaco < 1e6 ? 'menos de 1' : Math.round(espaco / 1e6)} MB</dd></div>}</dl></Quadro>
    {padrao && <Folha nome="padrao" titulo="Abrir livros aqui"><AbrirAqui p={padrao} /></Folha>}
    <Folha nome="widgets" titulo="Widgets"><div className="pilha escolha">{WIDGETS.map((w) => <button key={w.id} className="linha" onClick={() => { if (!android!.porWidget(w.id)) avisar('Segure um espaço vazio da tela inicial e escolha Widgets', 'erro'); }}><span className="linha-texto"><b>{w.nome}</b></span><Icone n="mais" t={20} /></button>)}</div></Folha>
    <Folha nome="apk" titulo="Ravenhall para Android"><div className="pilha"><ol className="passos"><li>Baixe e abra o arquivo.</li><li>Se o Android pedir, permita instalar deste navegador.</li>{livros.length > 0 && <li>O aplicativo começa vazio. Leve seus livros com um backup.</li>}</ol><a className="botao cor" href={`./ravenhall.apk?v=${apk?.codigo ?? 0}`} download={`ravenhall-${apk?.versao ?? ''}.apk`}><Icone n="baixar" t={20} />Baixar APK</a>{livros.length > 0 && <button className="botao vidro" onClick={() => trocar('/ajustes/dados')}>Fazer backup</button>}</div></Folha>
    <Folha nome="instalar" titulo="Instalar no celular"><ol className="passos"><li>Toque nos três pontos do navegador.</li><li>Escolha “Adicionar à tela inicial” ou “Instalar aplicativo”.</li></ol></Folha></>;
}
const SITE = 'https://pauldavilafnc.github.io/';
function OutrosApps() {
  return <section className="cartao outro-app"><div className="outro-topo"><img src="./apps/joannes.webp" alt="" width={64} height={64} /><div><h2>Joannes</h2><p>Seu dinheiro, suas regras.</p></div></div>
    <img className="outro-lobo" src="./apps/joannes-lobo.webp" alt="" loading="lazy" />
    <p className="corrido">Controle financeiro pessoal. Você anota o que entra e o que sai, e ele acompanha saldo, contas, cartões, metas e vencimentos. Os dados ficam no seu aparelho.</p>
    <div className="lado-a-lado"><a className="botao vidro" href={`${SITE}wolfin/apresentacao.html`} target="_blank" rel="noopener">Conhecer</a><a className="botao cor" href={`${SITE}wolfin/`} target="_blank" rel="noopener">Abrir</a></div></section>;
}
function Sobre() {
  return <><section className="cartao sobre"><img src="./icone-192.png" alt="" width={104} height={104} /><Letreiro /><p>{CONFIG.slogan}</p><small>Versão {versaoAtual}</small></section>
    <Quadro><dl className="linha-bloco"><div><dt>Criado por</dt><dd>{CONFIG.autor}</dd></div><div><dt>Desenvolvimento</dt><dd>Com auxílio de inteligência artificial</dd></div></dl></Quadro>
    <Quadro titulo="Avisos importantes"><div className="avisos-sobre">
      <Mais titulo="Seus dados"><p className="corrido">Sem conta, livros, notas, fotos e progresso ficam só neste aparelho, e só um backup traz tudo de volta se ele for perdido. Com a conta ligada, uma cópia fica no servidor do Ravenhall (Supabase), protegida pela sua senha, para aparecer nos seus outros aparelhos. O PIN e a chave da IA nunca saem daqui.</p></Mais>
      <Mais titulo="Livros e direitos autorais"><p className="corrido">O Ravenhall não vende nem fornece livros. Importe apenas arquivos que você tem o direito de usar. Capas, títulos e marcas pertencem aos seus autores e editoras.</p></Mais>
      <Mais titulo="Internet"><p className="corrido">Só o Explorar, os links das notas, o assistente de IA, o dicionário, a tradução, a busca por atualização e o download das músicas no site usam a internet. Para mostrar o nome e a logo de um link, o aplicativo consulta aquele site. O dicionário envia ao Wikcionário só a palavra que você consultou. O Explorar envia o que você pesquisou à Open Library e à BrasilAPI. As informações dos livros vêm dessas bases e podem ter erros.</p></Mais>
      <Mais titulo="Segurança"><p className="corrido">O PIN tranca a tela, mas não criptografa os dados do aparelho. O backup só fica protegido se você ligar “Proteger com senha”; as cópias automáticas ficam sem senha. Uma senha esquecida não pode ser recuperada por ninguém.</p></Mais>
      <Mais titulo="Uso"><p className="corrido">O aplicativo é gratuito e oferecido como está. Ele é testado a cada versão, mas falhas podem acontecer: mantenha um backup em dia.</p></Mais>
      <Mais titulo="Créditos e licenças"><p className="corrido">Leitura de PDF com PDF.js, da Mozilla (Apache 2.0). Fontes Manrope, Gelasio, DM Sans, Lora, Crimson Text, Bitter e Source Sans 3 (SIL Open Font License). Músicas em domínio público (CC0): RandomMind, Rafael Krux e Kevin MacLeod. Som de página: Kenney (CC0).</p></Mais></div></Quadro>
    <p className="direitos">© {CONFIG.ano} {CONFIG.autor}. Todos os direitos reservados.</p></>;
}
function TrocarSenha({ exige, modo }: { exige: boolean; modo: 'trocar' | 'remover' }) {
  const { seguranca } = useEstado(), [ok, setOk] = useState(!exige), [s, setS] = useState(''), [ver, setVer] = useState(false), [erro, setErro] = useState(''), [indo, setIndo] = useState(false);
  if (ok) return <CriarSenha pronto={() => { fecharFolha(); avisar('Senha ativada'); }} />;
  return <form className="pilha" onSubmit={(e) => { e.preventDefault(); setIndo(true); void tentar(async () => { if (!seguranca || !(await conferirSenha(seguranca, s))) { setErro('Senha incorreta.'); return; } if (modo === 'remover') { await salvarSeguranca(null); fecharFolha(); avisar('Senha removida'); } else setOk(true); }).finally(() => setIndo(false)); }}><CampoSenha rotulo="Senha atual" valor={s} mudar={(v) => { setS(v); setErro(''); }} ver={ver} setVer={setVer} auto="current-password" /><p className="erro-campo" role="alert">{erro}</p><button className={`botao ${modo === 'remover' ? 'perigo' : 'cor'}`} disabled={!s || indo}>{indo ? 'Conferindo…' : modo === 'remover' ? 'Remover senha' : 'Continuar'}</button></form>;
}

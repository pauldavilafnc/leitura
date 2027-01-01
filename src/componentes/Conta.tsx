import { useState } from 'react';
import { avisar, tentar } from '../estado/loja';
import { entrar, ErroNuvem, ESPACO, sairDaConta, sincronizar, trazerTodos, useNuvem, type EstadoNuvem } from '../servicos/nuvem';
import { diaBonito, diaDe, hoje, num } from '../servicos/datas';
import { abrirFolha, fecharFolha } from '../nav/rota';
import { CampoSenha } from './Senha';
import { Icone } from './Icone';
import { Confirmar, Linha } from './Pecas';

const hora = (t: number) => { const d = new Date(t), h = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); return diaDe(d) === hoje() ? `às ${h}` : `${diaBonito(diaDe(d)).toLowerCase()}, ${h}`; };
const tamanho = (b: number) => (b < 1024 * 1024 ? `${num(Math.max(b ? 1 : 0, Math.round(b / 1024)))} KB` : `${num(b / 1024 / 1024, b < 10 * 1024 * 1024 ? 1 : 0)} MB`);
/** Uma palavra para a lista dos Ajustes. */
export const resumoConta = (n: EstadoNuvem | undefined) => (!n ? '' : !n.email ? 'Desligada' : n.caiu ? 'Entre de novo' : n.fase === 'andando' ? 'Atualizando' : n.fase === 'semrede' ? 'Sem internet' : n.fase === 'erro' ? 'Com problema' : 'Em dia');

export function FormConta({ email: inicial = '', pronto }: { email?: string; pronto: () => void }) {
  const [email, setEmail] = useState(inicial), [senha, setSenha] = useState(''), [ver, setVer] = useState(false), [erro, setErro] = useState(''), [indo, setIndo] = useState(false);
  const ir = async () => { setErro(''); setIndo(true); try { await entrar(email, senha); pronto(); } catch (e) { setErro(e instanceof ErroNuvem ? e.message : 'Não consegui entrar. Tente de novo.'); if (!(e instanceof ErroNuvem)) console.error(e); } finally { setIndo(false); } };
  return <form className="pilha" onSubmit={(e) => { e.preventDefault(); if (email.trim() && senha && !indo) void ir(); }}>
    <label className="campo"><span>E-mail</span><input type="email" value={email} autoComplete="username" autoCapitalize="none" spellCheck={false} enterKeyHint="next" onChange={(e) => { setEmail(e.currentTarget.value); setErro(''); }} /></label>
    <CampoSenha rotulo="Senha da conta" valor={senha} mudar={(v) => { setSenha(v); setErro(''); }} ver={ver} setVer={setVer} auto="current-password" />
    {erro && <p className="erro" role="alert">{erro}</p>}<button className="botao cor" disabled={!email.trim() || !senha || indo}>{indo ? 'Entrando…' : 'Entrar'}</button></form>;
}
export function Conta() {
  const n = useNuvem(), [traz, setTraz] = useState(''); if (!n) return null;
  if (!n.email || n.caiu) return <>
    <section className="grupo"><div className="cartao"><div className="linha-bloco"><b>{n.caiu ? 'Entre de novo' : 'Seus livros em qualquer aparelho'}</b><p className="corrido">{n.caiu ? 'O servidor pediu sua senha outra vez. Nada se perdeu: o que mudou aqui sobe assim que você entrar.' : 'Entre com a mesma conta no celular e no computador. Livros, progresso, notas, destaques e ajustes aparecem nos dois.'}</p></div></div></section>
    <FormConta key={n.email ?? ''} email={n.email ?? ''} pronto={() => avisar('Conta ligada')} />
    {n.caiu ? <button className="botao texto" onClick={() => void tentar(sairDaConta)}>Sair da conta neste aparelho</button> : <p className="nota-conta">A conta é só para convidados por enquanto. Sem ela, tudo continua funcionando neste aparelho.</p>}</>;
  const andando = n.fase === 'andando', parte = Math.min(1, n.uso / ESPACO), estado = andando ? n.texto || 'Atualizando…' : n.fase === 'semrede' ? 'Sem internet' : n.fase === 'erro' ? 'Não deu para atualizar' : 'Tudo em dia';
  const baixar = async () => { setTraz('Preparando…'); const ok = await tentar(async () => { const q = await trazerTodos((a, b) => setTraz(`Baixando ${a + 1} de ${b}`)); avisar(q === 1 ? '1 livro baixado' : `${q} livros baixados`); }); setTraz(''); return ok; };
  return <>
    <section className="grupo"><div className="cartao conta"><div className="conta-topo"><span className={`conta-selo ${n.fase}`}><Icone n="nuvem" t={26} /></span><span><b>{n.email}</b><small role="status">{estado}{!andando && n.quando > 0 && (n.fase === 'ok' ? `, ${hora(n.quando)}` : `. Última vez ${hora(n.quando)}`)}</small></span></div>
      {n.fase === 'semrede' && <p className="corrido">Pode continuar usando. O que mudar aqui sobe quando a internet voltar.</p>}{n.fase === 'erro' && <p className="corrido">{n.erro}</p>}
      <div className="conta-uso"><i role="img" aria-label={`${Math.round(parte * 100)}% do espaço usado`}><u style={{ width: `${Math.max(n.uso ? 1.5 : 0, parte * 100)}%` }} /></i><small>{tamanho(n.uso)} de 1 GB com capas, fotos e livros</small></div>
      <button className="botao vidro" disabled={andando} onClick={() => void sincronizar()}>Atualizar agora</button></div></section>
    {(n.grandes > 0 || n.cheios > 0) && <section className="grupo"><div className="cartao"><div className="linha-bloco"><b>{n.cheios ? 'O espaço da conta acabou' : 'Livro grande demais'}</b><p className="corrido">{n.cheios > 0 && `${n.cheios === 1 ? '1 arquivo ficou' : `${n.cheios} arquivos ficaram`} só neste aparelho. Apague livros que não usa mais para abrir espaço. `}{n.grandes > 0 && `${n.grandes === 1 ? '1 arquivo passa' : `${n.grandes} arquivos passam`} de 50 MB e fica só aqui. O progresso e as notas vão normalmente.`}</p></div></div></section>}
    <section className="grupo"><div className="cartao">{(n.faltam > 0 || traz) && <Linha icone="baixar" nome={traz || 'Baixar todos os livros'} ajuda={`${n.faltam === 1 ? '1 livro está' : `${n.faltam} livros estão`} só na conta. Cada um baixa sozinho quando você abre.`} fazer={() => { if (!traz) void baixar(); }} />}<Linha icone="fechar" nome="Sair da conta" perigo fazer={() => abrirFolha('sair-conta')} /></div></section>
    <p className="nota-conta">O PIN e a chave da IA ficam só neste aparelho e não vão para a conta.</p>
    <Confirmar nome="sair-conta" titulo="Sair da conta?" texto="Seus livros e notas continuam neste aparelho e na conta. Eles só param de se atualizar por aqui." botao="Sair" fazer={() => void tentar(async () => { await sairDaConta(); fecharFolha(); avisar('Você saiu da conta'); })} /></>;
}

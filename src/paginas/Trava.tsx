import { useState } from 'react';
import { Corvo } from '../componentes/Corvo';
import { Letreiro } from '../componentes/Ornamentos';
import { CampoSenha, CriarSenha } from '../componentes/Senha';
import { conferirCodigo, conferirSenha } from '../servicos/senha';
import { avisar, liberar, tentar, useEstado } from '../estado/loja';
export function Trava() {
  const { seguranca, perfil, ajustes } = useEstado();
  const [s, setS] = useState(''), [ver, setVer] = useState(false), [erro, setErro] = useState(''), [indo, setIndo] = useState(false), [modo, setModo] = useState<'senha' | 'codigo' | 'nova'>('senha'), [falhas, setFalhas] = useState(0);
  const entrar = async () => {
    setIndo(true); setErro('');
    await tentar(async () => {
      if (falhas > 2) await new Promise((r) => setTimeout(r, Math.min(15, 2 ** (falhas - 2)) * 1000)); // atrasa tentativas em série
      const ok = await (modo === 'senha' ? conferirSenha : conferirCodigo)(seguranca!, s);
      if (!ok) { setFalhas(falhas + 1); setErro(modo === 'senha' ? 'Senha incorreta.' : 'Código incorreto.'); setS(''); } else if (modo === 'senha') liberar(); else { setS(''); setModo('nova'); }
    });
    setIndo(false);
  };
  return (
    <main className="bv passo trava"><section className="passo-corpo">
      {ajustes.mascote && <Corvo busto tam={230} olhosFechados={modo === 'senha' && !!s && !ver} className="passo-corvo" />}
      {!ajustes.mascote && <Letreiro className="trava-letreiro" />}<h1>{modo === 'nova' ? 'Crie uma senha nova' : perfil?.nome ?? 'Bem-vindo'}</h1>
      {modo === 'nova' ? <CriarSenha pronto={() => { liberar(); avisar('Senha trocada'); }} /> :
        <form className="pilha" onSubmit={(e) => { e.preventDefault(); if (s && !indo) void entrar(); }}>
          {modo === 'senha' ? <CampoSenha rotulo="Senha" valor={s} mudar={setS} ver={ver} setVer={setVer} auto="current-password" /> : <label className="campo"><span>Código de recuperação</span><input value={s} autoCapitalize="characters" autoComplete="off" onChange={(e) => setS(e.currentTarget.value)} /></label>}
          <p className="erro-campo" role="alert">{erro}</p>
          <button className="botao cor" disabled={!s || indo}>{indo ? 'Conferindo…' : 'Entrar'}</button>
          <button type="button" className="botao texto" onClick={() => { setErro(''); setS(''); setModo(modo === 'senha' ? 'codigo' : 'senha'); }}>{modo === 'senha' ? 'Esqueci a senha' : 'Voltar para a senha'}</button>
        </form>}
    </section></main>);
}

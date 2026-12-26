import { useEffect, useRef, useState } from 'react';
import { Corvo } from '../componentes/Corvo';
import { Letreiro } from '../componentes/Ornamentos';
import { CampoSenha, CriarSenha } from '../componentes/Senha';
import { EscolherPin, TecladoPin } from '../componentes/Pin';
import { conferirCodigo, conferirPin, conferirSenha, criarPin } from '../servicos/senha';
import { pedirDigital } from '../servicos/digital';
import { avisar, liberar, pegar, salvarSeguranca, tentar, useEstado } from '../estado/loja';

/** Erros seguidos ficam guardados: fechar e abrir não zera a espera. */
const CHAVE = 'tentativas';
const lerErros = (): { n: number; ate: number } => { try { return { n: 0, ate: 0, ...JSON.parse(localStorage.getItem(CHAVE) ?? '{}') }; } catch { return { n: 0, ate: 0 }; } };
const gravarErros = (n: number) => { const ate = n < 5 ? 0 : Date.now() + Math.min(900, 30 * 2 ** (n - 5)) * 1000; try { localStorage.setItem(CHAVE, JSON.stringify({ n, ate })); } catch { /* sem armazenamento */ } return ate; };
type Modo = 'pin' | 'senha' | 'codigo' | 'nova' | 'novo-pin';
export function Trava() {
  const { seguranca, perfil, ajustes } = useEstado(), temPin = !!seguranca?.pin;
  const [s, setS] = useState(''), [ver, setVer] = useState(false), [erro, setErro] = useState(''), [indo, setIndo] = useState(false), [modo, setModo] = useState<Modo>(temPin ? 'pin' : 'senha'), [resta, setResta] = useState(() => Math.ceil((lerErros().ate - Date.now()) / 1000)), pedindo = useRef(false);
  useEffect(() => { if (resta <= 0) return; const t = setInterval(() => setResta(Math.ceil((lerErros().ate - Date.now()) / 1000)), 500); return () => clearInterval(t); }, [resta > 0]);
  const conferir = async (o: 'pin' | 'senha' | 'codigo', texto: string) => {
    if (indo || resta > 0) return; setIndo(true); setErro('');
    await tentar(async () => {
      if (await { pin: conferirPin, senha: conferirSenha, codigo: conferirCodigo }[o](seguranca!, texto)) {
        gravarErros(0); setS(''); if (o === 'pin') liberar(); else if (o === 'codigo') setModo('nova'); else if (temPin) setModo('novo-pin'); else liberar();
      } else { const ate = gravarErros(lerErros().n + 1); setS(''); setErro(o === 'pin' ? 'PIN incorreto.' : o === 'senha' ? 'Senha incorreta.' : 'Código incorreto.'); setResta(Math.ceil((ate - Date.now()) / 1000)); }
    });
    setIndo(false);
  };
  const digital = async () => { if (pedindo.current || !seguranca?.digital) return; pedindo.current = true; const ok = await pedirDigital(seguranca.digital); pedindo.current = false; if (ok) { gravarErros(0); liberar(); } };
  useEffect(() => { if (modo === 'pin' && seguranca?.digital && !document.hidden) void digital(); }, []);
  const ir = (m: Modo) => { setErro(''); setS(''); setModo(m); };
  const espera = resta > 0 ? `Muitas tentativas. Espere ${resta > 90 ? `${Math.ceil(resta / 60)} min` : `${resta} s`}.` : '';
  return (
    <main className="bv passo trava"><section className="passo-corpo">
      {ajustes.mascote && <Corvo busto tam={modo === 'pin' ? 168 : 220} olhosFechados={modo === 'senha' && !!s && !ver} className="passo-corvo" />}
      {!ajustes.mascote && <Letreiro className="trava-letreiro" />}<h1>{modo === 'nova' ? 'Crie uma senha nova' : modo === 'novo-pin' ? 'Crie um PIN novo' : perfil?.nome ?? 'Bem-vindo'}</h1>
      {modo === 'pin' ? <><TecladoPin rotulo="PIN" digitos={seguranca!.pin!.digitos} erro={espera || erro} parado={indo || resta > 0} pronto={(p) => void conferir('pin', p)} digital={seguranca!.digital ? () => void digital() : undefined} /><button type="button" className="botao texto" onClick={() => ir('senha')}>Esqueci o PIN</button></>
        : modo === 'novo-pin' ? <EscolherPin pronto={(p) => void tentar(async () => { await salvarSeguranca({ ...pegar().seguranca!, pin: await criarPin(p) }); liberar(); avisar('PIN trocado'); })} />
        : modo === 'nova' ? <CriarSenha pronto={() => { if (temPin) ir('novo-pin'); else { liberar(); avisar('Senha trocada'); } }} />
        : <form className="pilha" onSubmit={(e) => { e.preventDefault(); if (s) void conferir(modo, s); }}>
          {modo === 'senha' ? <CampoSenha rotulo="Senha" valor={s} mudar={setS} ver={ver} setVer={setVer} auto="current-password" /> : <label className="campo"><span>Código de recuperação</span><input value={s} autoCapitalize="characters" autoComplete="off" onChange={(e) => setS(e.currentTarget.value)} /></label>}
          <p className="erro-campo" role="alert">{espera || erro}</p>
          <button className="botao cor" disabled={!s || indo || resta > 0}>{indo ? 'Conferindo…' : 'Entrar'}</button>
          {modo === 'senha' && <button type="button" className="botao texto" onClick={() => ir('codigo')}>Esqueci a senha</button>}
          {(temPin || modo === 'codigo') && <button type="button" className="botao texto" onClick={() => ir(modo === 'codigo' ? 'senha' : 'pin')}>{modo === 'codigo' ? 'Voltar para a senha' : 'Voltar para o PIN'}</button>}
        </form>}
    </section></main>);
}

import { useId, useState } from 'react';
import { criarPin, criarSenha, senhaDisponivel } from '../servicos/senha';
import { avisar, pegar, salvarSeguranca, tentar } from '../estado/loja';

/** Olho do campo de senha: fechado quando a senha está oculta; aberto, olha de um lado para o outro. */
function OlhoVivo({ aberto }: { aberto: boolean }) {
  const id = useId(), forma = 'M2 14C6.500 7.500 11 5 16 5s9.500 2.500 14 9c-4.500 6.500-9 9-14 9S6.500 20.500 2 14z';
  return <svg className="olho-vivo" data-aberto={aberto} viewBox="0 0 32 28" width="32" height="28" aria-hidden="true"><defs><clipPath id={id}><path d={forma} /></clipPath></defs>
    <g className="olho-globo"><path className="olho-branco" d={forma} /><g clipPath={`url(#${id})`}><g className="olho-iris"><circle cx="16" cy="13.500" r="7" /><path className="olho-pupila" d="M16 7.500c2.600 3.600 2.600 8.400 0 12-2.600-3.600-2.600-8.400 0-12z" /><circle className="olho-brilho" cx="18.600" cy="10.700" r="1.500" /></g></g><path className="olho-contorno" d={forma} /></g>
    <g className="olho-cilios"><path d="M2.500 13.500c4.500 4.300 9 6 13.500 6s9-1.700 13.500-6M7.200 17.300 5 20.800M12.800 19.300l-1 3.900M19.200 19.300l1 3.900M24.800 17.300l2.200 3.500" /></g></svg>;
}
export function CampoSenha({ rotulo, valor, mudar, ver, setVer, auto = 'new-password' }: { rotulo: string; valor: string; mudar: (s: string) => void; ver: boolean; setVer?: (v: boolean) => void; auto?: string }) {
  const id = useId();
  return <div className="campo"><span><label htmlFor={id}>{rotulo}</label></span><span className="campo-senha"><input id={id} type={ver ? 'text' : 'password'} value={valor} autoComplete={auto} onChange={(e) => mudar(e.currentTarget.value)} />{setVer && <button type="button" onClick={() => setVer(!ver)} aria-label={ver ? 'Ocultar senha' : 'Mostrar senha'}><OlhoVivo aberto={ver} /></button>}</span></div>;
}
/** Cria a senha e mostra o código de recuperação uma única vez. */
export function CriarSenha({ pronto, espiar, pin }: { pronto: () => void; pin?: string; espiar?: (oculta: boolean) => void }) {
  const [a, setA] = useState(''), [b, setB] = useState(''), [ver, setVer] = useState(false), [indo, setIndo] = useState(false), [codigo, setCodigo] = useState('');
  if (!senhaDisponivel()) return <p className="folha-texto">Este navegador só permite criar senha em páginas seguras (https).</p>;
  if (codigo) return (
    <div className="pilha"><p className="folha-texto">Guarde este código. Ele abre o aplicativo se você esquecer a senha e não aparece de novo.</p>
      <output className="codigo">{codigo}</output>
      <div className="lado-a-lado"><button className="botao vidro" onClick={async () => { try { await navigator.clipboard.writeText(codigo); avisar('Código copiado'); } catch { avisar('Não deu para copiar. Anote o código.', 'erro'); } }}>Copiar</button><button className="botao cor" onClick={pronto}>Já guardei</button></div></div>);
  const erro = a && a.length < 4 ? 'Use pelo menos 4 caracteres.' : b && a !== b ? 'As senhas não são iguais.' : '';
  return (
    <form className="pilha" onSubmit={async (e) => { e.preventDefault(); if (a.length < 4 || a !== b) return; setIndo(true); await tentar(async () => { const r = await criarSenha(a); const { pin: p, digital } = pegar().seguranca ?? {}; await salvarSeguranca({ ...r.seguranca, ...(pin ? { pin: await criarPin(pin) } : p && { pin: p }), ...(digital && { digital }) }); setCodigo(r.codigo); }); setIndo(false); }}>
      <CampoSenha rotulo="Senha" valor={a} mudar={(s) => { setA(s); espiar?.(!ver); }} ver={ver} setVer={(v) => { setVer(v); espiar?.(!v && !!a); }} />
      <CampoSenha rotulo="Repita a senha" valor={b} mudar={setB} ver={ver} />
      <p className="erro-campo" role="alert">{erro}</p>
      <button className="botao cor" disabled={indo || a.length < 4 || a !== b}>{indo ? 'Protegendo…' : 'Criar senha'}</button>
    </form>);
}

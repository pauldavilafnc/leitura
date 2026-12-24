import { useId, useState } from 'react';
import { criarSenha, senhaDisponivel } from '../servicos/senha';
import { avisar, salvarSeguranca, tentar } from '../estado/loja';
import { Icone } from './Icone';

export function CampoSenha({ rotulo, valor, mudar, ver, setVer, auto = 'new-password' }: { rotulo: string; valor: string; mudar: (s: string) => void; ver: boolean; setVer?: (v: boolean) => void; auto?: string }) {
  const id = useId();
  return <div className="campo"><span><label htmlFor={id}>{rotulo}</label></span><span className="campo-senha"><input id={id} type={ver ? 'text' : 'password'} value={valor} autoComplete={auto} onChange={(e) => mudar(e.currentTarget.value)} />{setVer && <button type="button" onClick={() => setVer(!ver)} aria-label={ver ? 'Ocultar senha' : 'Mostrar senha'}><Icone n={ver ? 'olho' : 'olhoFechado'} t={20} /></button>}</span></div>;
}
/** Cria a senha e mostra o código de recuperação uma única vez. */
export function CriarSenha({ pronto, espiar }: { pronto: () => void; espiar?: (oculta: boolean) => void }) {
  const [a, setA] = useState(''), [b, setB] = useState(''), [ver, setVer] = useState(false), [indo, setIndo] = useState(false), [codigo, setCodigo] = useState('');
  if (!senhaDisponivel()) return <p className="folha-texto">Este navegador só permite criar senha em páginas seguras (https).</p>;
  if (codigo) return (
    <div className="pilha"><p className="folha-texto">Senha criada. Guarde este código: é a única forma de entrar se você esquecer a senha. Ele não aparece de novo.</p>
      <output className="codigo">{codigo}</output>
      <div className="lado-a-lado"><button className="botao vidro" onClick={async () => { try { await navigator.clipboard.writeText(codigo); avisar('Código copiado'); } catch { avisar('Não deu para copiar. Anote o código.', 'erro'); } }}>Copiar</button><button className="botao cor" onClick={pronto}>Já guardei</button></div></div>);
  const erro = a && a.length < 4 ? 'Use pelo menos 4 caracteres.' : b && a !== b ? 'As senhas não são iguais.' : '';
  return (
    <form className="pilha" onSubmit={async (e) => { e.preventDefault(); if (a.length < 4 || a !== b) return; setIndo(true); await tentar(async () => { const r = await criarSenha(a); await salvarSeguranca(r.seguranca); setCodigo(r.codigo); }); setIndo(false); }}>
      <CampoSenha rotulo="Senha" valor={a} mudar={(s) => { setA(s); espiar?.(!ver); }} ver={ver} setVer={(v) => { setVer(v); espiar?.(!v && !!a); }} />
      <CampoSenha rotulo="Repita a senha" valor={b} mudar={setB} ver={ver} />
      <p className="erro-campo" role="alert">{erro}</p>
      <button className="botao cor" disabled={indo || a.length < 4 || a !== b}>{indo ? 'Protegendo…' : 'Criar senha'}</button>
    </form>);
}

import { useEffect, useRef, useState } from 'react';
import { Segmentos } from './Pecas';
import { Icone } from './Icone';
import { CriarSenha } from './Senha';
import { criarPin } from '../servicos/senha';
import { pegar, salvarSeguranca, tentar } from '../estado/loja';

/** Bolinhas e teclado numérico. Entrega o PIN assim que o último número é tocado. */
export function TecladoPin({ rotulo, digitos, erro, pronto, parado, digital }: { rotulo: string; digitos: number; erro?: string; pronto: (pin: string) => void; parado?: boolean; digital?: () => void }) {
  const [v, setV] = useState(''), ref = useRef(v); ref.current = v;
  const por = (n: string) => { if (parado || ref.current.length >= digitos) return; const x = ref.current + n; ref.current = x; setV(x); if (x.length === digitos) setTimeout(() => { setV(''); pronto(x); }, 130); };
  const apagar = () => setV(ref.current.slice(0, -1));
  useEffect(() => { const f = (e: KeyboardEvent) => { if (/^\d$/.test(e.key)) por(e.key); else if (e.key === 'Backspace') apagar(); }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); });
  return (
    <div className="pin" role="group" aria-label={rotulo}>
      <div className={`pin-bolas${erro ? ' errou' : ''}`} role="img" aria-label={`${v.length} de ${digitos} números`} key={erro}>{Array.from({ length: digitos }, (_, i) => <i key={i} className={i < v.length ? 'cheia' : ''} />)}</div>
      <p className="erro-campo" role="alert">{erro}</p>
      <div className="pin-teclas">{[...'123456789'].map((n) => <button key={n} type="button" disabled={parado} onClick={() => por(n)}>{n}</button>)}
        {digital ? <button type="button" aria-label="Usar impressão digital" onClick={digital}><Icone n="digital" t={30} /></button> : <span />}<button type="button" disabled={parado} onClick={() => por('0')}>0</button><button type="button" aria-label="Apagar" onClick={apagar}><Icone n="apagar" t={26} /></button></div>
    </div>);
}
/** Escolhe 4 ou 6 números e pede duas vezes. */
export function EscolherPin({ pronto }: { pronto: (pin: string) => void }) {
  const [n, setN] = useState<'4' | '6'>('4'), [a, setA] = useState(''), [erro, setErro] = useState('');
  return <div className="pilha">
    {!a && <Segmentos rotulo="Tamanho do PIN" valor={n} mudar={(x) => { setN(x); setErro(''); }} opcoes={[{ id: '4', nome: '4 dígitos' }, { id: '6', nome: '6 dígitos' }]} />}
    <p className="folha-texto centro">{a ? 'Repita o PIN' : 'Digite um PIN'}</p>
    <TecladoPin key={`${n}${!!a}`} rotulo={a ? 'Repita o PIN' : 'Digite um PIN'} digitos={Number(n)} erro={erro} pronto={(p) => {
      if (!a) { if (/^(\d)\1+$/.test(p) || '01234567890'.includes(p) || '09876543210'.includes(p)) { setErro('Esse PIN é muito fácil. Escolha outro.'); return; } setErro(''); setA(p); }
      else if (p === a) pronto(p); else { setA(''); setErro('Os PINs não são iguais. Comece de novo.'); } }} /></div>;
}
/** PIN e, na primeira vez, a senha que recupera o acesso. */
export function ConfigurarPin({ pronto, espiar }: { pronto: () => void; espiar?: (o: boolean) => void }) {
  const [pin, setPin] = useState('');
  if (pin) return <div className="pilha"><p className="folha-texto">Agora uma senha. Ela recupera o acesso se você esquecer o PIN e protege seus backups.</p><CriarSenha pin={pin} pronto={pronto} espiar={espiar} /></div>;
  return <EscolherPin pronto={(p) => { const s = pegar().seguranca; if (!s) { setPin(p); return; } void tentar(async () => { await salvarSeguranca({ ...s, pin: await criarPin(p) }); pronto(); }); }} />;
}

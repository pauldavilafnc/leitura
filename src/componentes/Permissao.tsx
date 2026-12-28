import { useEffect, useSyncExternalStore } from 'react';
import { avisar } from '../estado/loja';
import { pedirPermissao, permissao, testar } from '../servicos/lembretes';
import { android } from '../servicos/nativo';
const ouvintes = new Set<() => void>();
/** Pede, libera ou testa as notificações do celular. */
export function Permissao() {
  const perm = useSyncExternalStore((f) => { ouvintes.add(f); return () => ouvintes.delete(f); }, permissao);
  useEffect(() => { const f = () => ouvintes.forEach((g) => g()); addEventListener('android-volta', f); return () => removeEventListener('android-volta', f); }, []);
  return <section className="aviso-perm">
    {perm === 'granted' ? <button className="botao texto" onClick={() => void testar().then((ok) => { if (!ok) avisar('O celular não mostrou o aviso. Confira as notificações nas configurações do Android.', 'erro'); })}>Testar notificação</button>
      : perm === 'denied' && android ? <button className="botao vidro" onClick={() => void pedirPermissao()}>Liberar notificações</button>
      : perm === 'denied' ? <p className="folha-texto centro">Notificações bloqueadas. Libere nas permissões do site.</p>
      : perm === 'sem' ? <p className="folha-texto centro">Este navegador não tem notificações. O lembrete aparece só aqui dentro.</p>
      : <button className="botao vidro" onClick={() => void pedirPermissao().then((r) => { ouvintes.forEach((f) => f()); if (r !== 'granted') avisar('Sem a permissão, o lembrete aparece só dentro do aplicativo'); })}>Permitir notificações</button>}</section>;
}

import { useState } from 'react';
import { lerBackup, type BackupLido } from '../servicos/backup';
import { avisar, pegar, restaurar, tentar, useEstado } from '../estado/loja';
import { Icone } from './Icone';
/** Lê e valida o arquivo primeiro; só grava depois que a pessoa escolhe como restaurar. */
export function Restaurar({ pronto }: { pronto: () => void }) {
  const [b, setB] = useState<BackupLido | null>(null), [erro, setErro] = useState(''), [indo, setIndo] = useState(false);
  const temDados = useEstado().livros.length > 0;
  const fazer = async (modo: 'juntar' | 'substituir') => {
    setIndo(true);
    const ok = await tentar(async () => {
      const r = await restaurar(b!, modo);
      avisar(modo === 'juntar' && temDados ? `${r.novos} livro(s) novo(s) e ${r.atualizados} atualizado(s)` : `Backup restaurado: ${pegar().livros.length} livro(s)`);
    });
    setIndo(false); if (ok) pronto();
  };
  return (
    <div className="pilha">
      <label className="soltar"><Icone n="subir" t={26} /><b>{b ? 'Trocar arquivo' : 'Escolher backup'}</b><small>O arquivo é conferido antes de mudar qualquer coisa.</small>
        <input type="file" accept=".json,.zip,application/json,application/zip" onChange={async (e) => { const f = e.currentTarget.files?.[0]; e.currentTarget.value = ''; if (!f) return; setErro(''); setB(null); try { setB(await lerBackup(f)); } catch (x) { setErro(x instanceof Error ? x.message : 'Não foi possível ler o arquivo.'); } }} /></label>
      <p className="erro-campo" role="alert">{erro}</p>
      {b && <>
        <p className="folha-texto">Backup{b.criadoEm && ` de ${b.criadoEm.toLocaleDateString('pt-BR')}`}{b.perfil && `, de ${b.perfil.nome}`}: {b.livros.length} livro(s), {b.capas.length} capa(s), {b.sessoes.length} registro(s) de leitura{b.arquivos.length > 0 && ` e ${b.arquivos.length} arquivo(s) para ler`}.{b.notas.length > 0 && ` ${b.notas.length} nota(s).`}</p>
        <button className="botao cor" disabled={indo} onClick={() => fazer('juntar')}>{indo ? 'Restaurando…' : temDados ? 'Juntar com o que já tenho' : 'Restaurar'}</button>
        {temDados && <button className="botao vidro perigosa" disabled={indo} onClick={() => fazer('substituir')}>Apagar o atual e usar o backup</button>}
      </>}
    </div>);
}

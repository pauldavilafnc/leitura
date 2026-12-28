import { useState } from 'react';
import { PedeSenha } from '../servicos/senha';
import { CampoSenha } from './Senha';
import { lerBackup, type BackupLido } from '../servicos/backup';
import { avisar, pegar, restaurar, tentar, useEstado } from '../estado/loja';
import { Icone } from './Icone';
/** Lê e valida o arquivo primeiro; só grava depois que a pessoa escolhe como restaurar. */
export function Restaurar({ pronto }: { pronto: () => void }) {
  const [b, setB] = useState<BackupLido | null>(null), [erro, setErro] = useState(''), [indo, setIndo] = useState(false), [fechado, setFechado] = useState<File | null>(null), [senha, setSenha] = useState(''), [ver, setVer] = useState(false);
  const abrir = async (f: File, s?: string) => { setErro(''); setB(null); setIndo(true); try { setB(await lerBackup(f, s)); setFechado(null); setSenha(''); } catch (x) { if (x instanceof PedeSenha) { setFechado(f); if (s) setErro(x.message); } else setErro(x instanceof Error ? x.message : 'Não foi possível ler o arquivo.'); } setIndo(false); };
  const e = useEstado(), temDados = e.livros.length + e.notas.length + e.lembretes.length > 0;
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
      <label className="soltar"><Icone n="subir" t={26} /><b>{b ? 'Trocar arquivo' : 'Escolher backup'}</b><small>JSON ou pacote ZIP</small>
        <input type="file" accept=".json,.zip,application/json,application/zip" onChange={(e) => { const f = e.currentTarget.files?.[0]; e.currentTarget.value = ''; setFechado(null); if (f) void abrir(f); }} /></label>
      {fechado && <form className="pilha" onSubmit={(e) => { e.preventDefault(); if (senha) void abrir(fechado, senha); }}><CampoSenha rotulo="Senha do backup" valor={senha} mudar={setSenha} ver={ver} setVer={setVer} auto="off" /><button className="botao cor" disabled={!senha || indo}>{indo ? 'Abrindo…' : 'Abrir backup'}</button></form>}
      <p className="erro-campo" role="alert">{erro}</p>
      {b && <>
        <p className="folha-texto">Backup{b.criadoEm && ` de ${b.criadoEm.toLocaleDateString('pt-BR')}`}{b.perfil && `, de ${b.perfil.nome}`}: {b.livros.length} livro(s), {b.capas.length} capa(s), {b.sessoes.length} registro(s) de leitura{b.arquivos.length > 0 && ` e ${b.arquivos.length} arquivo(s) para ler`}.{b.notas.length > 0 && ` ${b.notas.length} nota(s).`}</p>
        <button className="botao cor" disabled={indo} onClick={() => fazer(temDados ? 'juntar' : 'substituir')}>{indo ? 'Restaurando…' : temDados ? 'Juntar com o que já tenho' : 'Restaurar'}</button>
        {temDados && <button className="botao vidro perigosa" disabled={indo} onClick={() => fazer('substituir')}>Apagar o atual e usar o backup</button>}
      </>}
    </div>);
}

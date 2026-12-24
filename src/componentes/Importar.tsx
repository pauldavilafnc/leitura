import { useRef, useState } from 'react';
import type { Livro } from '../tipos/modelos';
import { avisar, tentar } from '../estado/loja';
import { trocar } from '../nav/rota';
import { Icone } from './Icone';
import { ACEITA } from '../leitor/aceita';

/** Botão de importar com andamento. Com `para`, anexa o arquivo a um livro que já existe. */
export function Importar({ para, pronto, compacto }: { para?: Livro; pronto?: (id: string) => void; compacto?: boolean }) {
  const [anda, setAnda] = useState(''), arq = useRef<HTMLInputElement>(null);
  const receber = async (fs: File[]) => {
    if (!fs.length) return; let ultimo = '', certos = 0;
    try {
      const { importar } = await import('../leitor/importar');
      for (const [i, f] of fs.entries()) {
        const nome = fs.length > 1 ? `${i + 1} de ${fs.length}` : 'Preparando'; setAnda(nome);
        await tentar(async () => { const r = await importar(f, (a, b) => setAnda(b > 1 ? `${nome}, ${Math.round((a / b) * 100)}%` : nome), para); ultimo = r.id; if (r.repetido) avisar('Esse arquivo já está na sua estante'); else certos++; });
      }
    } catch (e) { console.error(e); avisar('O leitor não carregou. Feche e abra o aplicativo.', 'erro'); }
    setAnda(''); if (!ultimo) return;
    if (certos) avisar(para ? 'Arquivo anexado' : certos === 1 ? 'Livro importado' : `${certos} livros importados`);
    if (pronto) pronto(ultimo); else trocar(fs.length === 1 ? `/livro/${ultimo}` : '/biblioteca');
  };
  const campo = <input ref={arq} type="file" accept={ACEITA} multiple={!para} hidden={compacto} disabled={!!anda} aria-label="Arquivo do livro" onChange={(e) => { const fs = [...(e.currentTarget.files ?? [])]; e.currentTarget.value = ''; void receber(fs); }} />;
  if (compacto) return <><button className="botao vidro" disabled={!!anda} onClick={() => arq.current?.click()}><Icone n="subir" t={18} />{anda || (para?.arquivo ? 'Escolher o arquivo' : 'Anexar arquivo')}</button>{campo}</>;
  return <label className="soltar cartao"><Icone n="livro" t={30} /><b>{anda || 'Importar do celular'}</b><small>EPUB, PDF, MOBI, AZW3 ou TXT. Capa, título e autor entram sozinhos.</small>{campo}</label>;
}

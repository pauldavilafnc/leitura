import type { Andamento, Formato, Indice, LivroAberto, Metadados } from '../tipos';
import { abrirEpub, dadosEpub, indexarEpub } from './epub';
import { abrirPdf, indexarPdf } from './pdf';
import { abrirTxt, dadosTxt, indexarTxt } from './txt';

/** Decide pelo conteúdo, não só pelo nome, e diz com clareza o que não abre. */
export async function descobrirFormato(f: Blob, nome: string): Promise<Formato | 'mobi'> {
  const u = new Uint8Array(await f.slice(0, 1024).arrayBuffer()), t = String.fromCharCode(...u);
  if (t.includes('%PDF-')) return 'pdf';
  if (t.slice(60, 68) === 'BOOKMOBI') return 'mobi';
  if (/\.kfx$/i.test(nome) || t.startsWith('CONT') || t.slice(1).startsWith('DRMION')) throw new Error('Esse é o formato KFX, fechado pela Amazon. Use EPUB, PDF, MOBI, AZW3 ou TXT.');
  if (t.startsWith('PK')) { if (/\.(docx|xlsx|pptx|odt|cbz|zip|apk)$/i.test(nome)) throw new Error('Esse formato não abre aqui. Use EPUB, PDF, MOBI, AZW3 ou TXT.'); return 'epub'; }
  if (/\.txt$/i.test(nome) || f.type.startsWith('text/plain')) { if (u.length > 3 && u.filter((x) => x === 0).length > 4 && !(u[0] === 0xff || u[0] === 0xfe)) throw new Error('Esse arquivo não parece ser texto.'); return 'txt'; }
  throw new Error('Esse formato não abre aqui. Use EPUB, PDF, MOBI, AZW3 ou TXT.');
}
export async function preparar(f: Blob, nome: string, formato: Formato, andamento?: Andamento): Promise<{ indice: Indice; dados: Metadados }> {
  if (formato === 'pdf') return indexarPdf(f, andamento);
  if (formato === 'epub') return { indice: await indexarEpub(f, andamento), dados: await dadosEpub(f) };
  return { indice: await indexarTxt(f), dados: dadosTxt(nome) };
}
export const abrirLivro = (f: Blob, formato: Formato, indice: Indice): Promise<LivroAberto> => (formato === 'pdf' ? abrirPdf : formato === 'epub' ? abrirEpub : abrirTxt)(f, indice);

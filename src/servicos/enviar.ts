import { avisar } from '../estado/loja';
import { paraDataUrl } from './imagem';
import { android } from './nativo';
/** Abre o compartilhar do aparelho; sem ele, copia. */
export async function enviarTexto(titulo: string, texto: string) {
  if (android?.compartilhar) { android.compartilhar(titulo, texto); return; }
  if (navigator.share) { try { await navigator.share({ title: titulo, text: texto }); } catch { /* a pessoa desistiu */ } return; }
  try { await navigator.clipboard.writeText(texto); avisar('Copiado'); } catch { avisar('Não deu para copiar', 'erro'); }
}
const comoArquivo = (nome: string, b: Blob) => new File([b], nome, { type: 'image/jpeg' });
export const podeEnviarImagem = () => { if (android) return !!android.compartilharImagem; try { return !!navigator.canShare?.({ files: [comoArquivo('a.jpg', new Blob(['a']))] }); } catch { return false; } };
export async function enviarImagem(nome: string, b: Blob) {
  if (android) { if (!android.compartilharImagem?.(nome, (await paraDataUrl(b)).split(',')[1])) throw new Error('Não consegui compartilhar a imagem.'); return; }
  try { await navigator.share({ files: [comoArquivo(nome, b)] }); } catch (e) { if ((e as Error).name !== 'AbortError') throw new Error('Não consegui compartilhar a imagem.'); }
}

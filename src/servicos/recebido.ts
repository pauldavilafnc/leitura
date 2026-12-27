import { android } from './nativo';
/** Livro aberto por fora, no gerenciador de arquivos do Android: "abrir com o Ravenhall". */
export interface Recebido { estado: 'copiando' | 'pronto' | 'erro'; n: number; nome: string; tipo: string }
export function recebido(): Recebido | null { try { const t = android?.recebido?.(); return t ? (JSON.parse(t) as Recebido) : null; } catch { return null; } }
export async function pegarRecebido(r: Recebido): Promise<File> { const x = await fetch(`/recebido/${r.n}`); if (!x.ok) throw new Error('Não consegui ler esse arquivo. Abra de novo pelo gerenciador de arquivos.'); return new File([await x.blob()], r.nome, { type: r.tipo }); }
/** Qual aplicativo o Android usa hoje para abrir livros. */
export interface Padrao { nosso: boolean; nome: string; pacote: string }
export function padraoDeLivros(): Padrao | null { try { const t = android?.padraoDeLivros?.(); return t ? (JSON.parse(t) as Padrao) : null; } catch { return null; } }

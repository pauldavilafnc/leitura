import { ler } from '../db/banco';
import { mudarLivro } from '../estado/loja';
import type { ArquivoLivro } from '../leitor/tipos';
import type { Livro } from '../tipos/modelos';
import { plano } from '../dados/selecao';
import { recortar } from './recortar';
/** O que aparece na página quando a capa é aberta: a sinopse; sem ela, o começo do próprio livro. */
export interface Pagina { tipo: 'sinopse' | 'trecho' | 'nada'; texto: string }
async function comeco(l: Livro): Promise<string | null> {
  const a = await ler<ArquivoLivro>('arquivos', l.id); if (!a) return null; const { abrirLivro, preparar } = await import('../leitor/formatos'), indice = a.indice ?? (await preparar(a.blob, a.nome, a.formato)).indice, x = await abrirLivro(a.blob, a.formato, indice);
  try { const n = a.formato === 'pdf' ? indice.total : indice.secoes.length; for (let s = 0; s < Math.min(n, 24); s++) { if (a.formato !== 'pdf' && indice.secoes[s].n < 500) continue; const t = recortar(await x.corrido(s)); if (t) return t; } return null; } finally { x.fechar(); }
}
export async function paginaDoLivro(l: Livro): Promise<Pagina> {
  const d = l.descricao.trim(); if (d.length >= 40) return { tipo: 'sinopse', texto: d };
  if (l.arquivo) try { const t = await comeco(l); if (t) return { tipo: 'trecho', texto: t }; } catch (e) { console.warn('Trecho do livro', e); }
  return { tipo: 'nada', texto: '' };
}
/** Procura nas bases do Explorar, só quando a pessoa pede. O que for achado em português fica guardado na ficha do livro. */
export async function procurarSinopse(l: Livro): Promise<string | null> {
  const { buscar, detalhar, emPortugues } = await import('./catalogo'), nada = () => undefined; let s = l.isbn ? (await detalhar(`isbn-${l.isbn}`, nada))?.sinopse ?? '' : '';
  if (!s) {
    const t = plano(l.titulo), sobre = plano(l.autor).split(' ').filter((x) => x.length > 2), bate = (a: { titulo: string; autor: string }) => { const x = plano(a.titulo), au = plano(a.autor); return (x === t || x.startsWith(`${t} `) || t.startsWith(`${x} `)) && (!sobre.length || sobre.some((p) => au.includes(p))); };
    const a = (await buscar(`${l.titulo} ${l.autor.split(/[,;&]/)[0]}`)).find(bate); if (a) s = (await detalhar(a.id, nada))?.sinopse ?? '';
  }
  if (s.length < 40) return null; if (emPortugues(s)) await mudarLivro(l.id, { descricao: s.slice(0, 4000) }); return s;
}

import type { Livro } from '../tipos/modelos';
import { montarCapa, prepararImagem } from '../servicos/imagem';
import { protegerDados } from '../servicos/aparelho';
import { novoId, pegar, salvarArquivo } from '../estado/loja';
import { descobrirFormato, preparar } from './formatos';
import type { Andamento } from './tipos';

/** Importa um arquivo novo ou anexa a um livro que já está na estante. Devolve o id do livro. */
export async function importar(f: File, andamento?: Andamento, para?: Livro): Promise<{ id: string; repetido: boolean }> {
  const igual = !para && pegar().livros.find((l) => l.arquivo?.nome === f.name && l.arquivo.tamanho === f.size);
  if (igual) return { id: igual.id, repetido: true };
  const achado = await descobrirFormato(f, f.name);
  // MOBI e AZW3 viram EPUB aqui mesmo; o nome e o tamanho guardados continuam os do arquivo original
  const origem: Blob = achado === 'mobi' ? await (await import('./formatos/mobi')).converterMobi(f) : f, formato = achado === 'mobi' ? 'epub' : achado;
  const { indice, dados } = await preparar(origem, f.name, formato, andamento);
  // cópia própria: o original pode ser movido ou apagado da pasta de downloads
  const blob = new Blob([await origem.arrayBuffer()], { type: origem.type }), arquivo = { formato, nome: f.name, tamanho: f.size };
  const nome = f.name.replace(/\.[^.]+$/, '').replace(/_/g, ' ').trim();
  let livro: Livro;
  if (para) {
    // mesma proporção de leitura, agora na contagem de páginas do arquivo
    const p = para.paginas ? Math.round((para.paginaAtual / para.paginas) * indice.total) : Math.min(para.paginaAtual, indice.total);
    livro = { ...para, tipo: 'digital', arquivo, paginas: indice.total, paginaAtual: para.arquivo?.nome === f.name && para.arquivo.tamanho === f.size ? para.paginaAtual : p };
  } else livro = {
    id: novoId(), titulo: (dados.titulo || nome || 'Sem título').slice(0, 300), autor: dados.autor.slice(0, 300), descricao: dados.descricao, genero: dados.genero, editora: dados.editora, ano: dados.ano,
    paginas: indice.total, paginaAtual: 0, inicio: null, fim: null, status: 'quero', avaliacao: 0, favorito: false, observacoes: '', tipo: 'digital', capa: 0, arquivo, criadoEm: Date.now(), atualizadoEm: 0,
  };
  let capa = null;
  if (dados.capa && !livro.capa) try { capa = await montarCapa(await prepararImagem(dados.capa), { zoom: 1, x: .5, y: .5 }); } catch { capa = null; }
  await salvarArquivo(livro, { id: livro.id, blob, formato, nome: f.name, indice }, capa);
  void protegerDados();
  return { id: livro.id, repetido: false };
}

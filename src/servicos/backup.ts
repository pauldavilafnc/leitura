import type { Ajustes, Capa, Livro, Perfil, Sessao } from '../tipos/modelos';
import { AJUSTES_PADRAO, STATUS } from '../tipos/modelos';
import { CORES } from '../temas/cores';
import { CONFIG } from '../config';
import { lerTodos } from '../db/banco';
import { deDataUrl, paraDataUrl } from './imagem';

const FORMATO = `${CONFIG.idInterno}/backup`;
const VERSAO = 1;
type CapaTexto = Record<'cheia' | 'mini' | 'original', string>;

export interface Backup {
  formato: string; versao: number; criadoEm: string; app: string;
  perfil: { nome: string; foto: string | null; criadoEm: number } | null;
  ajustes: Ajustes; livros: Livro[]; sessoes: Sessao[]; capas: Record<string, CapaTexto>;
  /** Livros digitais irão em um ZIP à parte; aqui ficará só o índice. */
  arquivos: unknown[];
}
export interface BackupLido { perfil: Perfil | null; ajustes: Ajustes; livros: Livro[]; sessoes: Sessao[]; capas: Capa[]; criadoEm: Date | null }

export async function gerarBackup(perfil: Perfil | null, ajustes: Ajustes, livros: Livro[], sessoes: Sessao[]): Promise<Blob> {
  const capas: Backup['capas'] = {};
  for (const c of await lerTodos<Capa>('capas'))
    capas[c.id] = { cheia: await paraDataUrl(c.cheia), mini: await paraDataUrl(c.mini), original: await paraDataUrl(c.original) };
  const b: Backup = {
    formato: FORMATO, versao: VERSAO, criadoEm: new Date().toISOString(), app: `${CONFIG.nome} ${CONFIG.versao}`,
    perfil: perfil && { nome: perfil.nome, criadoEm: perfil.criadoEm, foto: perfil.foto ? await paraDataUrl(perfil.foto) : null },
    ajustes, livros, sessoes, capas, arquivos: [],
  };
  return new Blob([JSON.stringify(b)], { type: 'application/json' });
}

/* ---- validação: nada é gravado antes de o arquivo inteiro passar por aqui ---- */
const obj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const txt = (v: unknown, max = 20000) => (typeof v === 'string' ? v.slice(0, max) : '');
const int = (v: unknown, min: number, max: number, padrao: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : padrao);
const diaOk = (v: unknown) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) ? v : null);
const um = <T extends string>(v: unknown, lista: readonly T[], padrao: T): T => (lista.includes(v as T) ? (v as T) : padrao);
const idOk = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length < 80;
const status = STATUS.map((s) => s.id);

export async function lerBackup(arquivo: Blob): Promise<BackupLido> {
  let d: unknown;
  try { d = JSON.parse(await arquivo.text()); } catch { throw new Error('Esse arquivo não é um JSON válido.'); }
  if (!obj(d) || d.formato !== FORMATO) throw new Error(`Esse arquivo não é um backup do ${CONFIG.nome}.`);
  if (typeof d.versao !== 'number' || d.versao > VERSAO) throw new Error('Esse backup foi feito em uma versão mais nova. Atualize o aplicativo primeiro.');
  if (!Array.isArray(d.livros) || !Array.isArray(d.sessoes)) throw new Error('O backup está incompleto: faltam os livros ou o histórico.');

  const capasTexto = obj(d.capas) ? d.capas : {};
  const capas: Capa[] = [];
  const agora = Date.now();
  const livros = d.livros.map((l, i): Livro => {
    if (!obj(l) || !idOk(l.id) || !txt(l.titulo).trim()) throw new Error(`O livro número ${i + 1} do backup está corrompido.`);
    let capa = 0;
    const ct = capasTexto[l.id];
    if (obj(ct)) {
      try { capas.push({ id: l.id, cheia: deDataUrl(txt(ct.cheia, Infinity)), mini: deDataUrl(txt(ct.mini, Infinity)), original: deDataUrl(txt(ct.original, Infinity)) }); capa = int(l.capa, 1, 1e15, 1); }
      catch { throw new Error(`A capa de "${txt(l.titulo, 60)}" está corrompida no backup.`); }
    }
    const paginas = int(l.paginas, 0, 99999, 0) || null;
    return {
      id: l.id, titulo: txt(l.titulo, 300), autor: txt(l.autor, 300), descricao: txt(l.descricao), genero: txt(l.genero, 80), editora: txt(l.editora, 200),
      ano: int(l.ano, -3000, 3000, 0) || null, paginas, paginaAtual: int(l.paginaAtual, 0, paginas ?? 99999, 0),
      inicio: diaOk(l.inicio), fim: diaOk(l.fim), status: um(l.status, status, 'quero'), avaliacao: int(l.avaliacao, 0, 5, 0), favorito: l.favorito === true,
      observacoes: txt(l.observacoes), tipo: um(l.tipo, ['fisico', 'digital'] as const, 'fisico'), capa,
      criadoEm: int(l.criadoEm, 0, 9e15, agora), atualizadoEm: int(l.atualizadoEm, 0, 9e15, agora),
    };
  });
  const ids = new Set(livros.map((l) => l.id));
  if (ids.size !== livros.length) throw new Error('O backup tem livros repetidos com a mesma identificação.');
  const sessoes = d.sessoes.map((s, i): Sessao => {
    const dia = obj(s) ? diaOk(s.dia) : null;
    if (!obj(s) || !idOk(s.id) || !idOk(s.livroId) || !dia) throw new Error(`O registro de leitura número ${i + 1} está corrompido.`);
    return { id: s.id, livroId: s.livroId, dia, quando: int(s.quando, 0, 9e15, agora), de: int(s.de, 0, 99999, 0), ate: int(s.ate, 0, 99999, 0), minutos: int(s.minutos, 0, 1440, 0), statusAntes: um(s.statusAntes, status, 'lendo') };
  }).filter((s) => ids.has(s.livroId));

  const a = obj(d.ajustes) ? d.ajustes : {}, P = AJUSTES_PADRAO;
  const ajustes: Ajustes = {
    ...P,
    tema: um(a.tema, ['claro', 'escuro', 'sistema'] as const, P.tema), cor: um(a.cor, CORES.map((c) => c.id), P.cor),
    vidro: um(a.vidro, ['leve', 'equilibrado', 'intenso'] as const, P.vidro), movimento: a.movimento !== false, mascote: a.mascote !== false,
    metaDiaria: int(a.metaDiaria, 1, 1000, P.metaDiaria), visao: um(a.visao, ['grade', 'lista', 'prateleira'] as const, P.visao),
    ordem: um(a.ordem, ['adicao', 'titulo', 'autor', 'genero', 'progresso', 'status'] as const, P.ordem), agrupar: um(a.agrupar, ['status', 'genero', 'autor'] as const, P.agrupar),
    bloquearApos: int(a.bloquearApos, -1, 1440, P.bloquearApos), ultimoBackup: int(a.ultimoBackup, 0, 9e15, 0),
  };
  let perfil: Perfil | null = null;
  if (obj(d.perfil) && txt(d.perfil.nome).trim()) {
    let foto: Blob | null = null;
    if (typeof d.perfil.foto === 'string') try { foto = deDataUrl(d.perfil.foto); } catch { foto = null; }
    perfil = { nome: txt(d.perfil.nome, 40), foto, criadoEm: int(d.perfil.criadoEm, 0, 9e15, agora) };
  }
  return { perfil, ajustes, livros, sessoes, capas, criadoEm: typeof d.criadoEm === 'string' && !Number.isNaN(Date.parse(d.criadoEm)) ? new Date(d.criadoEm) : null };
}

/** Junta sem apagar: livro repetido fica com a versão alterada por último. */
export function juntar(atual: { livros: Livro[]; sessoes: Sessao[] }, novo: BackupLido) {
  const meus = new Map(atual.livros.map((l) => [l.id, l]));
  const livros = novo.livros.filter((l) => !meus.has(l.id) || l.atualizadoEm > meus.get(l.id)!.atualizadoEm);
  const aceitos = new Set(livros.map((l) => l.id));
  const tenho = new Set(atual.sessoes.map((s) => s.id));
  return {
    livros, capas: novo.capas.filter((c) => aceitos.has(c.id)), sessoes: novo.sessoes.filter((s) => !tenho.has(s.id)),
    novos: livros.filter((l) => !meus.has(l.id)).length, atualizados: livros.filter((l) => meus.has(l.id)).length,
  };
}

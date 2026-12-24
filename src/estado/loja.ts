import { useSyncExternalStore } from 'react';
import type { Ajustes, Capa, Livro, Perfil, Seguranca, Sessao, StatusLivro } from '../tipos/modelos';
import { AJUSTES_PADRAO } from '../tipos/modelos';
import { gravarChave, ler, lerTodos, LOJAS, transacao } from '../db/banco';
import { aplicarTema } from '../temas/aplicar';
import { hoje } from '../servicos/datas';
import { juntar, type BackupLido } from '../servicos/backup';
import { esquecerCapas } from '../servicos/capas';

export interface Estado {
  fase: 'carregando' | 'pronto' | 'erro'; erro: string;
  perfil: Perfil | null; ajustes: Ajustes; seguranca: Seguranca | null; bloqueado: boolean;
  livros: Livro[]; sessoes: Sessao[]; avisos: Aviso[];
}
export interface Aviso { id: number; texto: string; tipo: 'ok' | 'erro'; acao?: { nome: string; fazer: () => void } }

let estado: Estado = { fase: 'carregando', erro: '', perfil: null, ajustes: AJUSTES_PADRAO, seguranca: null, bloqueado: false, livros: [], sessoes: [], avisos: [] };
const ouvintes = new Set<() => void>();
const mudar = (p: Partial<Estado>) => { estado = { ...estado, ...p }; ouvintes.forEach((f) => f()); };
export const pegar = () => estado;
export const useEstado = () => useSyncExternalStore((f) => { ouvintes.add(f); return () => ouvintes.delete(f); }, pegar);
export const novoId = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));

/* ---------- avisos ---------- */
let nAviso = 0;
export function avisar(texto: string, tipo: Aviso['tipo'] = 'ok', acao?: Aviso['acao']) {
  const id = ++nAviso;
  mudar({ avisos: [...estado.avisos.slice(-1), { id, texto, tipo, acao }] });
  setTimeout(() => dispensar(id), acao ? 7000 : tipo === 'erro' ? 6000 : 3200);
}
export const dispensar = (id: number) => mudar({ avisos: estado.avisos.filter((a) => a.id !== id) });
/** Executa uma gravação e transforma falhas em mensagem clara. */
export async function tentar(fazer: () => Promise<unknown>): Promise<boolean> {
  try { await fazer(); return true; } catch (e) {
    console.error(e);
    const cheio = e instanceof DOMException && e.name === 'QuotaExceededError';
    avisar(cheio ? 'O armazenamento do aparelho está cheio. Libere espaço e tente de novo.' : e instanceof Error && e.message ? e.message : 'Não foi possível salvar.', 'erro');
    return false;
  }
}

/* ---------- início ---------- */
export async function iniciar() {
  try {
    const [perfil, ajustes, seguranca, livros, sessoes] = await Promise.all([
      ler<Perfil>('chaves', 'perfil'), ler<Ajustes>('chaves', 'ajustes'), ler<Seguranca>('chaves', 'seguranca'), lerTodos<Livro>('livros'), lerTodos<Sessao>('sessoes'),
    ]);
    const aj = { ...AJUSTES_PADRAO, ...ajustes };
    aplicarTema(aj);
    mudar({ fase: 'pronto', perfil: perfil ?? null, ajustes: aj, seguranca: seguranca ?? null, bloqueado: !!seguranca && !liberadoNestaAba(), livros, sessoes });
  } catch (e) {
    console.error(e); aplicarTema(AJUSTES_PADRAO);
    mudar({ fase: 'erro', erro: 'O navegador não liberou o armazenamento local. Isso acontece em abas anônimas ou com o armazenamento cheio.' });
  }
}
/* ---------- bloqueio ---------- */
const MARCA = 'liberado';
const liberadoNestaAba = () => { try { return sessionStorage.getItem(MARCA) === '1'; } catch { return false; } };
const marcar = (v: boolean) => { try { if (v) sessionStorage.setItem(MARCA, '1'); else sessionStorage.removeItem(MARCA); } catch { /* sem sessionStorage: pede a senha sempre */ } };
export const liberar = () => { marcar(true); mudar({ bloqueado: false }); };
export const bloquear = () => { if (estado.seguranca) { marcar(false); mudar({ bloqueado: true }); } };
let saiu = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { saiu = Date.now(); return; }
  const m = estado.ajustes.bloquearApos;
  if (saiu && estado.seguranca && m >= 0 && Date.now() - saiu >= m * 60_000) bloquear();
});
export async function salvarSeguranca(s: Seguranca | null) {
  await transacao(['chaves'], (l) => { if (s) l('chaves').put(s, 'seguranca'); else l('chaves').delete('seguranca'); });
  // se veio da tela de bloqueio, continua nela até a pessoa guardar o código novo
  if (!estado.bloqueado) marcar(true);
  mudar({ seguranca: s });
}
/* ---------- perfil e ajustes ---------- */
export async function salvarPerfil(p: Partial<Perfil>) {
  const novo: Perfil = { nome: '', foto: null, criadoEm: Date.now(), ...estado.perfil, ...p };
  await gravarChave('perfil', novo); mudar({ perfil: novo });
}
export async function ajustar(p: Partial<Ajustes>) {
  const novo = { ...estado.ajustes, ...p };
  aplicarTema(novo); mudar({ ajustes: novo });
  await tentar(() => gravarChave('ajustes', novo));
}
/* ---------- livros ---------- */
const porId = (id: string) => estado.livros.find((l) => l.id === id);
const trocarNaLista = (l: Livro) => (porId(l.id) ? estado.livros.map((x) => (x.id === l.id ? l : x)) : [...estado.livros, l]);

/** `capa`: undefined mantém, null remove, objeto substitui. */
export async function salvarLivro(livro: Livro, capa?: Omit<Capa, 'id'> | null) {
  const l: Livro = { ...livro, atualizadoEm: Date.now(), capa: capa === undefined ? livro.capa : capa ? Date.now() : 0 };
  await transacao(['livros', 'capas'], (loja) => {
    loja('livros').put(l);
    if (capa) loja('capas').put({ ...capa, id: l.id }); else if (capa === null) loja('capas').delete(l.id);
  });
  if (capa !== undefined) esquecerCapas(l.id);
  mudar({ livros: trocarNaLista(l) });
}
export async function mudarLivro(id: string, p: Partial<Livro>) { const l = porId(id); if (l) await salvarLivro({ ...l, ...p }); }

export async function excluirLivro(id: string) {
  const minhas = estado.sessoes.filter((s) => s.livroId === id);
  await transacao(['livros', 'capas', 'sessoes'], (loja) => {
    loja('livros').delete(id); loja('capas').delete(id); minhas.forEach((s) => loja('sessoes').delete(s.id));
  });
  esquecerCapas(id);
  mudar({ livros: estado.livros.filter((l) => l.id !== id), sessoes: estado.sessoes.filter((s) => s.livroId !== id) });
}
/** Datas e página coerentes quando só o status muda. */
export function aoMudarStatus(l: Livro, status: StatusLivro): Partial<Livro> {
  const p: Partial<Livro> = { status };
  if (status === 'lendo') { p.inicio = l.inicio ?? hoje(); p.fim = null; }
  if (status === 'concluido') p.fim = l.fim ?? hoje();
  if (status === 'quero') p.fim = null;
  return p;
}
export interface ResultadoProgresso { terminou: boolean; bateuMeta: boolean }
/** Registra a página nova: grava livro e histórico na mesma transação. */
export async function registrarProgresso(id: string, pagina: number, minutos: number, dia = hoje()): Promise<ResultadoProgresso> {
  const l = porId(id); if (!l) throw new Error('Esse livro não existe mais.');
  if (!Number.isInteger(pagina) || pagina < 0) throw new Error('Digite uma página válida.');
  if (l.paginas && pagina > l.paginas) throw new Error(`Esse livro tem ${l.paginas} páginas.`);
  const terminou = !!l.paginas && pagina === l.paginas && l.status !== 'concluido';
  const status: StatusLivro = l.paginas && pagina === l.paginas ? 'concluido' : 'lendo';
  const novo: Livro = { ...l, paginaAtual: pagina, status, inicio: l.inicio ?? dia, fim: status === 'concluido' ? l.fim ?? dia : null, atualizadoEm: Date.now() };
  const s: Sessao = { id: novoId(), livroId: id, dia, quando: Date.now(), de: l.paginaAtual, ate: pagina, minutos: Math.max(0, Math.min(1440, Math.round(minutos) || 0)), statusAntes: l.status };
  const soma = () => estado.sessoes.filter((x) => x.dia === hoje()).reduce((t, x) => t + x.ate - x.de, 0);
  const antes = soma();
  await transacao(['livros', 'sessoes'], (loja) => { loja('livros').put(novo); loja('sessoes').put(s); });
  mudar({ livros: trocarNaLista(novo), sessoes: [...estado.sessoes, s] });
  return { terminou, bateuMeta: antes < estado.ajustes.metaDiaria && soma() >= estado.ajustes.metaDiaria };
}
/** Desfaz a última atualização de um livro, devolvendo página e status anteriores. */
export async function desfazerUltima(id: string) {
  const l = porId(id), s = estado.sessoes.filter((x) => x.livroId === id).sort((a, b) => b.quando - a.quando)[0];
  if (!l || !s) return;
  const novo: Livro = { ...l, paginaAtual: s.de, status: s.statusAntes, fim: s.statusAntes === 'concluido' ? l.fim : null, atualizadoEm: Date.now() };
  await transacao(['livros', 'sessoes'], (loja) => { loja('livros').put(novo); loja('sessoes').delete(s.id); });
  mudar({ livros: trocarNaLista(novo), sessoes: estado.sessoes.filter((x) => x.id !== s.id) });
}
/* ---------- dados ---------- */
export async function restaurar(b: BackupLido, modo: 'juntar' | 'substituir') {
  const usar = modo === 'juntar' ? juntar(estado, b) : { livros: b.livros, capas: b.capas, sessoes: b.sessoes, novos: b.livros.length, atualizados: 0 };
  const comPerfil = modo === 'substituir' || !estado.perfil;
  const perfil = comPerfil ? b.perfil ?? estado.perfil : estado.perfil, ajustes = comPerfil ? b.ajustes : estado.ajustes;
  await transacao(['livros', 'capas', 'sessoes', 'chaves'], (loja) => {
    if (modo === 'substituir') { loja('livros').clear(); loja('capas').clear(); loja('sessoes').clear(); }
    usar.livros.forEach((l) => { loja('livros').put(l); if (!l.capa) loja('capas').delete(l.id); });
    usar.capas.forEach((c) => loja('capas').put(c)); usar.sessoes.forEach((s) => loja('sessoes').put(s));
    if (perfil) loja('chaves').put(perfil, 'perfil'); loja('chaves').put(ajustes, 'ajustes');
  });
  esquecerCapas();
  const [livros, sessoes] = await Promise.all([lerTodos<Livro>('livros'), lerTodos<Sessao>('sessoes')]);
  aplicarTema(ajustes); mudar({ livros, sessoes, perfil, ajustes });
  return { novos: usar.novos, atualizados: usar.atualizados };
}
export async function limparBiblioteca() {
  await transacao(['livros', 'capas', 'sessoes'], (loja) => { loja('livros').clear(); loja('capas').clear(); loja('sessoes').clear(); });
  esquecerCapas(); mudar({ livros: [], sessoes: [] });
}
export async function apagarTudo() {
  await transacao(LOJAS, (loja) => LOJAS.forEach((n) => loja(n).clear()));
  esquecerCapas(); marcar(false); try { sessionStorage.clear(); } catch { /* nada a limpar */ }
  aplicarTema(AJUSTES_PADRAO); mudar({ livros: [], sessoes: [], perfil: null, seguranca: null, bloqueado: false, ajustes: AJUSTES_PADRAO });
}

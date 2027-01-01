import { esquecerIA, semItalico } from '../servicos/ia';
import { useSyncExternalStore } from 'react';
import { contarSemanas, diasContados, novosTrofeus, proximo, type Jornada, semRegistro } from '../servicos/jornada';
import { chaveDe as chaveConquista, medidas, novasConquistas, type Guardadas } from '../servicos/desafios';
import { DIAS_LIXEIRA } from '../tipos/modelos';
import type { Lixo } from '../tipos/modelos';
import type { Ajustes, Capa, Desafio, Lembrete, Livro, Nota, Perfil, Seguranca, Sessao, StatusLivro } from '../tipos/modelos';
import { AJUSTES_PADRAO } from '../tipos/modelos';
import { gravarChave, ler, lerTodos, LOJAS, transacao, type Loja } from '../db/banco';
import { aplicarTema } from '../temas/aplicar';
import { CORES, COR_NOVA } from '../temas/cores';
import { encher } from '../servicos/carga';
import { hoje, nPaginas } from '../servicos/datas';
import { encerrar } from '../servicos/cronometro';
import { saidaRapida, voltouLogo } from '../servicos/saida';
import { android } from '../servicos/nativo';
import { juntar, type BackupLido } from '../servicos/backup';
import { esquecerCapas } from '../servicos/capas';
import { varrerFotos } from '../servicos/fotos';
import { arrumarPrefs, type ArquivoLivro, type Leitura, type Marca } from '../leitor/tipos';

export interface Estado {
  fase: 'carregando' | 'pronto' | 'erro'; erro: string;
  perfil: Perfil | null; ajustes: Ajustes; seguranca: Seguranca | null; bloqueado: boolean;
  livros: Livro[]; sessoes: Sessao[]; marcas: Marca[]; notas: Nota[]; lembretes: Lembrete[]; desafios: Desafio[]; jornada: Jornada; lixeira: Lixo[]; /** Nível alcançado e o dia. */ conquistas: Guardadas; avisos: Aviso[];
}
export interface Aviso { id: number; texto: string; tipo: 'ok' | 'erro'; acao?: { nome: string; fazer: () => void } }

let estado: Estado = { fase: 'carregando', erro: '', perfil: null, ajustes: AJUSTES_PADRAO, seguranca: null, bloqueado: false, livros: [], sessoes: [], marcas: [], notas: [], lembretes: [], desafios: [], jornada: { semanas: [], visto: 0 }, lixeira: [], conquistas: {}, avisos: [] };
const ouvintes = new Set<() => void>();
const mudar = (p: Partial<Estado>) => { estado = { ...estado, ...p }; ouvintes.forEach((f) => f()); };
export const pegar = () => estado;
export const useEstado = () => useSyncExternalStore((f) => { ouvintes.add(f); return () => ouvintes.delete(f); }, pegar);
export const novoId = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));

/* ---------- avisos ---------- */
let nAviso = 0;
export function avisar(texto: string, tipo: Aviso['tipo'] = 'ok', acao?: Aviso['acao'], ms = acao ? 7000 : tipo === 'erro' ? 6000 : 3200) {
  const id = ++nAviso;
  mudar({ avisos: [...estado.avisos.slice(-1), { id, texto, tipo, acao }] });
  setTimeout(() => dispensar(id), ms);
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
    let feitos = 0; const conta = <T,>(p: Promise<T>) => p.then((x) => { encher(.5 + .4 * (++feitos / 12)); return x; }); encher(.5);
    const [perfil, ajustes, seguranca, livros, sessoes, marcas, notas, lembretes, desafios, conquistas, jornada, lixeira] = await Promise.all([
      conta(ler<Perfil>('chaves', 'perfil')), conta(ler<Ajustes>('chaves', 'ajustes')), conta(ler<Seguranca>('chaves', 'seguranca')), conta(lerTodos<Livro>('livros')), conta(lerTodos<Sessao>('sessoes')), conta(lerTodos<Marca>('marcas')), conta(lerTodos<Nota>('notas')), conta(lerTodos<Lembrete>('lembretes')), conta(ler<Desafio[]>('chaves', 'desafios')), conta(ler<Guardadas>('chaves', 'conquistas')), conta(ler<Jornada>('chaves', 'jornada')), conta(ler<Lixo[]>('chaves', 'lixeira')),
    ]);
    const aj = { ...AJUSTES_PADRAO, ...ajustes, leitor: arrumarPrefs(ajustes?.leitor) };
    if (!CORES.some((c) => c.id === aj.cor)) aj.cor = COR_NOVA.get(aj.cor) ?? AJUSTES_PADRAO.cor; // cor que saiu do aplicativo
    aplicarTema(aj);
    mudar({ fase: 'pronto', perfil: perfil ?? null, ajustes: aj, seguranca: seguranca ?? null, bloqueado: !!seguranca && !liberadoNestaAba(), livros, sessoes, marcas, notas: await recuperarPendente(notas), lembretes, desafios: desafios ?? [], conquistas: conquistas ?? {}, jornada: jornada ?? { semanas: [], visto: 0 }, lixeira: lixeira ?? [] });
    void vencerLixeira(); setTimeout(() => void varrerFotos(comLixeira).catch(() => 0), 8000);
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
// sem isto, com o PIN em "Ao sair", o aplicativo trancava no meio da escolha de um arquivo e o arquivo se perdia
addEventListener('click', (e) => { if ((e.target as Element | null)?.closest?.('input[type=file]')) saidaRapida(); }, true);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { saiu = Date.now(); return; }
  if (voltouLogo()) return; const m = estado.ajustes.bloquearApos;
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

export const excluirLivro = (id: string) => jogarFora([id], []);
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
  if (l.paginas && pagina > l.paginas) throw new Error(`Esse livro tem ${nPaginas(l.paginas)}.`);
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
  const releitura = l.status === 'concluido' && s.statusAntes === 'concluido';
  const novo: Livro = { ...l, paginaAtual: releitura ? l.paginaAtual : s.de, status: s.statusAntes, fim: s.statusAntes === 'concluido' ? l.fim : null, atualizadoEm: Date.now() };
  await transacao(['livros', 'sessoes'], (loja) => { loja('livros').put(novo); loja('sessoes').delete(s.id); });
  mudar({ livros: trocarNaLista(novo), sessoes: estado.sessoes.filter((x) => x.id !== s.id) });
}
/* ---------- leitor ---------- */
export async function salvarArquivo(livro: Livro, arquivo: ArquivoLivro, capa?: Omit<Capa, 'id'> | null) {
  const l: Livro = { ...livro, atualizadoEm: Date.now(), capa: capa ? Date.now() : livro.capa };
  await transacao(['livros', 'capas', 'arquivos'], (loja) => { loja('livros').put(l); loja('arquivos').put(arquivo); if (capa) loja('capas').put({ ...capa, id: l.id }); });
  if (capa) esquecerCapas(l.id);
  mudar({ livros: trocarNaLista(l) });
}
/** Chamado durante a leitura: posição, página do livro e sessão do dia entram juntas ou não entram. */
export async function salvarLeitura(leitura: Leitura, pagina: number | null, sessao: Sessao | null) {
  const l = porId(leitura.id); if (!l) return;
  const muda = pagina !== null && l.status !== 'concluido' && (pagina !== l.paginaAtual || l.status !== 'lendo');
  const novo: Livro = muda ? { ...l, paginaAtual: pagina!, status: 'lendo', inicio: l.inicio ?? hoje(), fim: null, atualizadoEm: Date.now() } : l;
  await transacao(['livros', 'leituras', 'sessoes'], (loja) => { loja('leituras').put(leitura); if (muda) loja('livros').put(novo); if (sessao) loja('sessoes').put(sessao); });
  if (muda || sessao) mudar({ livros: muda ? trocarNaLista(novo) : estado.livros, sessoes: sessao ? [...estado.sessoes.filter((s) => s.id !== sessao.id), sessao] : estado.sessoes });
}
export async function salvarMarca(m: Marca) { await transacao(['marcas'], (l) => { l('marcas').put(m); }); mudar({ marcas: [...estado.marcas.filter((x) => x.id !== m.id), m] }); }
export async function excluirMarca(id: string) { await transacao(['marcas'], (l) => { l('marcas').delete(id); }); mudar({ marcas: estado.marcas.filter((x) => x.id !== id) }); }

/* ---------- notas, lembretes e metas ---------- */
const PENDENTE = 'nota-pendente';
/** Cópia imediata do que está sendo digitado. O banco grava logo depois; isto cobre fechar o app no mesmo instante. */
export const guardarPendente = (n: Nota | null) => { try { if (n) localStorage.setItem(PENDENTE, JSON.stringify(n)); else localStorage.removeItem(PENDENTE); } catch { /* sem espaço: resta a gravação normal */ } };
async function recuperarPendente(notas: Nota[]): Promise<Nota[]> {
  let n: Nota | null = null; try { n = JSON.parse(localStorage.getItem(PENDENTE) ?? 'null') as Nota | null; } catch { n = null; }
  if (!n || typeof n.id !== 'string' || typeof n.texto !== 'string' || (!(n.texto + n.titulo).trim() && !n.fotos?.length)) { guardarPendente(null); return notas; }
  const x: Nota = { ...n, atualizadoEm: Date.now() }; // se não der para gravar agora, a nota aparece mesmo assim e a cópia continua guardada para a próxima vez
  try { await transacao(['notas'], (l) => { l('notas').put(x); }); guardarPendente(null); } catch (e) { console.error(e); }
  return [...notas.filter((y) => y.id !== x.id), x];
}
export async function salvarNota(n: Nota) { await transacao(['notas'], (l) => { l('notas').put(n); }); mudar({ notas: [...estado.notas.filter((x) => x.id !== n.id), n] }); }
/** Várias notas de uma vez: tudo entra ou nada entra. */
export async function salvarNotas(ns: Nota[]) { const m = new Map(ns.map((n) => [n.id, n])); await transacao(['notas'], (l) => { ns.forEach((n) => l('notas').put(n)); }); mudar({ notas: [...estado.notas.filter((x) => !m.has(x.id)), ...ns] }); }
/** Até a 2.22 a resposta da IA era guardada com asteriscos de itálico. Tira só isso, sem mexer na data nem no lugar da nota. */
export async function limparNotasDaIA() { const l = estado.notas.flatMap((n) => { if (n.tipo !== 'nota' || !n.titulo.startsWith('IA: ') || !/[*`]/.test(n.texto + n.titulo)) return []; const texto = n.texto.split('\n').map(semItalico).join('\n'), titulo = n.titulo.replace(/\*/g, ''); return texto === n.texto && titulo === n.titulo ? [] : [{ ...n, texto, titulo }]; }); if (l.length) await salvarNotas(l); }
export const excluirNotas = (ids: string[]) => jogarFora([], ids);
/** Nota que ficou vazia sai sem passar pela lixeira. */
export async function descartarNota(id: string) { await transacao(['notas'], (l) => { l('notas').delete(id); }); mudar({ notas: estado.notas.filter((x) => x.id !== id) }); }
export async function salvarLembrete(x: Lembrete) { await transacao(['lembretes'], (l) => { l('lembretes').put(x); }); mudar({ lembretes: [...estado.lembretes.filter((y) => y.id !== x.id), x] }); }
export async function excluirLembrete(id: string) { await transacao(['lembretes'], (l) => { l('lembretes').delete(id); }); mudar({ lembretes: estado.lembretes.filter((x) => x.id !== id) }); }
export function mudarMetas(diaria: number, semanal: number) {
  const a = estado.ajustes, h = a.historicoMetas.length ? a.historicoMetas : [{ desde: '2000-01-01', diaria: a.metaDiaria, semanal: a.metaSemanal }];
  return ajustar({ metaDiaria: diaria, metaSemanal: semanal, historicoMetas: [...h.filter((x) => x.desde !== hoje()), { desde: hoje(), diaria, semanal }] });
}

/* ---------- desafios e conquistas ---------- */
/** O botão do dia. Registra hoje e, se ficou para trás, ontem. Devolve quantos dias entraram. */
export async function registrarDia(): Promise<number> {
  const j = estado.jornada, r = j.registro ?? { desde: hoje(), dias: [] }, novos = semRegistro(estado.sessoes, r, hoje()); if (!novos.length) return 0;
  const jornada = { ...j, registro: { ...r, dias: [...r.dias, ...novos].sort() } }; await gravarChave('jornada', jornada); mudar({ jornada }); return novos.length;
}
/** A entrega do troféu foi vista. */
export async function comemorar() { const jornada = { ...estado.jornada, visto: estado.jornada.semanas.length }; await gravarChave('jornada', jornada); mudar({ jornada }); }
let conferindo: Promise<void> | null = null, primeira = true;
/** Chamado quando livros ou leituras mudam: confere troféus e conquistas novas. Devolve o que é novidade para mostrar. */
export function conferirConquistas(): Promise<string[]> {
  const f = async (): Promise<string[]> => {
    const o: string[] = []; if (!estado.jornada.registro) { const jornada = { ...estado.jornada, registro: { desde: hoje(), dias: [] } }; await gravarChave('jornada', jornada); mudar({ jornada }); }
    const antes = estado.jornada, r = contarSemanas(diasContados(estado.sessoes, antes.registro), antes.semanas, hoje());
    if (JSON.stringify(r.semanas) !== JSON.stringify(antes.semanas)) {
      const jornada = { ...antes, semanas: r.semanas, visto: Math.min(antes.visto, r.semanas.length) }; await gravarChave('jornada', jornada); mudar({ jornada });
      // semana garantida sem troféu merece um aviso; com troféu, a entrega já é a festa
      if (r.semanas.length === antes.semanas.length + 1 && !novosTrofeus(antes.semanas.length, r.semanas.length).length) { const p = proximo(r.semanas, r.atual, hoje()); o.push(`Esta semana valeu! ${p.faltam === 1 ? 'Falta 1' : `Faltam ${p.faltam}`} para ${p.t.artigo} ${p.t.trofeu}`); }
    }
    const n = novasConquistas(medidas({ ...estado, semanas: estado.jornada.semanas, registro: estado.jornada.registro }), estado.conquistas); if (!n.length) { primeira = false; return o; }
    const inicio = primeira && !Object.keys(estado.conquistas).length && n.length > 1; primeira = false;
    const conquistas = { ...estado.conquistas }; for (const x of n) conquistas[chaveConquista(x.c.id, x.nivel)] = hoje(); await gravarChave('conquistas', conquistas); mudar({ conquistas });
    // quem já usava o aplicativo recebe tudo de uma vez, num aviso só
    if (inicio) return [...o, `Você já tem ${new Set(n.map((x) => x.c.id)).size} conquistas`];
    const l = [...new Map(n.map((x) => [x.c.id, `Conquista: ${x.c.nome}`])).values()]; return [...o, ...(l.length > 2 ? [`${l.length} conquistas novas`] : l)];
  };
  const r = (conferindo ?? Promise.resolve()).then(f); conferindo = r.then(() => undefined, () => undefined); return r;
}

/** Virou o dia com o aplicativo aberto: tudo que depende de "hoje" (tinteiro, semana, estatísticas, widgets) é refeito. */
export const virarDia = () => { mudar({ sessoes: [...estado.sessoes] }); void vencerLixeira(); };

/* ---------- dados ---------- */
const DE_LIVROS = ['livros', 'capas', 'sessoes', 'arquivos', 'leituras', 'marcas'] as const satisfies readonly Loja[];
export async function restaurar(b: BackupLido, modo: 'juntar' | 'substituir') {
  // livros que vieram de um backup sem os arquivos: a ficha diz que tem, mas o arquivo não está aqui
  const faltam = new Set<string>(); if (modo === 'juntar') for (const a of b.arquivos) if (!(await ler<ArquivoLivro>('arquivos', a.id))) faltam.add(a.id);
  const usar = modo === 'juntar' ? juntar(estado, b, faltam) : { livros: b.livros, capas: b.capas, sessoes: b.sessoes, marcas: b.marcas, leituras: b.leituras, arquivos: b.arquivos, notas: b.notas, lembretes: b.lembretes, desafios: b.desafios, conquistas: b.conquistas, jornada: b.jornada, novos: b.livros.length, atualizados: 0 };
  const comPerfil = modo === 'substituir' || !estado.perfil;
  const perfil = comPerfil ? b.perfil ?? estado.perfil : estado.perfil, ajustes = comPerfil ? { ...b.ajustes, copiaCada: estado.ajustes.copiaCada, copiaLivros: estado.ajustes.copiaLivros, ultimaCopia: estado.ajustes.ultimaCopia } : estado.ajustes;
  if (modo === 'substituir') android?.esquecerCopias?.(); // as cópias do que está saindo não podem ser trocadas pelas novas
  await transacao(LOJAS, (loja) => {
    // a lixeira não faz parte do backup: arquivos, capas e fotos do que está nela ficam
    if (modo === 'substituir') { const l = new Set(estado.lixeira.flatMap((x) => x.livro?.id ?? [])), f = new Set(estado.lixeira.flatMap((x) => x.nota?.fotos?.map((y) => y.id) ?? [])); for (const n of DE_LIVROS) if (n === 'capas' || n === 'arquivos') limparMenos(loja(n), l); else loja(n).clear(); loja('notas').clear(); limparMenos(loja('fotos'), f); loja('lembretes').clear(); loja('chaves').delete('arquivosVistos'); }
    { const levo = new Set(usar.notas.flatMap((n) => n.fotos?.map((f) => f.id) ?? [])); b.fotos.forEach((f) => { if (levo.has(f.id)) loja('fotos').put(f); }); }
    usar.notas.forEach((n) => loja('notas').put(n)); usar.lembretes.forEach((x) => loja('lembretes').put(x));
    usar.livros.forEach((l) => { loja('livros').put(l); if (!l.capa) loja('capas').delete(l.id); });
    usar.capas.forEach((c) => loja('capas').put(c)); usar.sessoes.forEach((s) => loja('sessoes').put(s));
    usar.marcas.forEach((m) => loja('marcas').put(m)); usar.leituras.forEach((x) => loja('leituras').put(x)); usar.arquivos.forEach((a) => loja('arquivos').put(a));
    if (perfil) loja('chaves').put(perfil, 'perfil'); loja('chaves').put(ajustes, 'ajustes'); loja('chaves').put(usar.desafios, 'desafios'); loja('chaves').put(usar.conquistas, 'conquistas'); loja('chaves').put(usar.jornada, 'jornada');
  });
  esquecerCapas();
  const [livros, sessoes, marcas, notas, lembretes] = await Promise.all([lerTodos<Livro>('livros'), lerTodos<Sessao>('sessoes'), lerTodos<Marca>('marcas'), lerTodos<Nota>('notas'), lerTodos<Lembrete>('lembretes')]);
  aplicarTema(ajustes); mudar({ livros, sessoes, marcas, notas, lembretes, perfil, ajustes, desafios: usar.desafios, conquistas: usar.conquistas, jornada: usar.jornada });
  return { novos: usar.novos, atualizados: usar.atualizados };
}
export async function limparBiblioteca() {
  android?.esquecerCopias?.(); const x = await jogarFora(estado.livros.map((l) => l.id), []);
  // troféus e conquistas ficam; os planos em andamento perderam os livros
  const desafios = estado.desafios.filter((d) => d.ganhoEm); await transacao(['chaves'], (loja) => { loja('chaves').delete('arquivosVistos'); loja('chaves').put(desafios, 'desafios'); }); mudar({ desafios }); return x;
}

/* ---------- lixeira ---------- */
/** O que sai junto com um livro. Fica fora da lista, em `chaves/lixo:…`, para ela abrir depressa. */
interface PesoLivro { leitura?: Leitura; sessoes: Sessao[]; marcas: Marca[]; notas: { id: string; pagina: number | null }[] }
const peso = (chave: string) => `lixo:${chave}`, comLixeira = () => [...estado.notas, ...estado.lixeira.flatMap((x) => x.nota ?? [])];
/** Uma operação de cada vez: duas ao mesmo tempo gravariam uma lista por cima da outra. */
let vezLixo: Promise<unknown> = Promise.resolve();
const naVez = <T,>(f: () => Promise<T>): Promise<T> => { const p = vezLixo.then(f, f); vezLixo = p.catch(() => 0); return p; };
function limparMenos(loja: IDBObjectStore, menos: Set<string>) { if (!menos.size) { loja.clear(); return; } const r = loja.getAllKeys(); r.onsuccess = () => { for (const k of r.result) if (!menos.has(String(k))) loja.delete(k); }; }
/** Tira livros e notas das listas e guarda por 30 dias. Devolve o que é preciso para desfazer. */
export const jogarFora = (livros: string[], notas: string[]) => naVez(async (): Promise<string[]> => {
  const quando = Date.now(), dl = new Set(livros), dn = new Set(notas), novos: Lixo[] = [], pesos: [string, PesoLivro][] = [];
  for (const l of estado.livros) if (dl.has(l.id)) {
    const chave = novoId(), marcas = estado.marcas.filter((m) => m.livroId === l.id);
    pesos.push([chave, { leitura: await ler<Leitura>('leituras', l.id), sessoes: estado.sessoes.filter((s) => s.livroId === l.id), marcas, notas: estado.notas.filter((n) => n.livroId === l.id).map((n) => ({ id: n.id, pagina: n.pagina })) }]);
    novos.push({ chave, quando, livro: l, marcas: marcas.length });
  }
  for (const n of estado.notas) if (dn.has(n.id)) novos.push({ chave: novoId(), quando, nota: n });
  if (!novos.length) return []; const lixeira = [...novos, ...estado.lixeira], soltas: Nota[] = [];
  // as anotações são da pessoa, não do livro: ficam, só perdem o vínculo
  const restam = estado.notas.filter((n) => !dn.has(n.id)).map((n) => { if (!n.livroId || !dl.has(n.livroId)) return n; const x = { ...n, livroId: null, pagina: null }; soltas.push(x); return x; });
  await transacao(['livros', 'sessoes', 'leituras', 'marcas', 'notas', 'chaves'], (loja) => {
    loja('chaves').put(lixeira, 'lixeira'); pesos.forEach(([k, p]) => { loja('chaves').put(p, peso(k)); p.sessoes.forEach((s) => loja('sessoes').delete(s.id)); p.marcas.forEach((m) => loja('marcas').delete(m.id)); });
    dl.forEach((id) => { loja('livros').delete(id); loja('leituras').delete(id); }); dn.forEach((id) => loja('notas').delete(id)); soltas.forEach((n) => loja('notas').put(n));
  });
  dl.forEach((id) => encerrar(id)); mudar({ lixeira, livros: estado.livros.filter((l) => !dl.has(l.id)), sessoes: estado.sessoes.filter((s) => !dl.has(s.livroId)), marcas: estado.marcas.filter((m) => !dl.has(m.livroId)), notas: restam });
  return novos.map((x) => x.chave);
});
/** Devolve tudo ao lugar. O que já voltou por outro caminho, como um backup, não é trocado pelo da lixeira. */
export const tirarDoLixo = (chaves: string[]) => naVez(async () => {
  const itens = estado.lixeira.filter((x) => chaves.includes(x.chave)); if (!itens.length) return; const lixeira = estado.lixeira.filter((x) => !chaves.includes(x.chave));
  let { livros, sessoes, marcas, notas } = estado; const de = { livros, sessoes, marcas, notas }, leituras: Leitura[] = [];
  const falta = <T extends { id: string }>(l: T[], x: T[]) => { const ja = new Set(l.map((y) => y.id)), n = x.filter((y) => !ja.has(y.id)); return n.length ? [...l, ...n] : l; };
  for (const x of itens) if (x.livro) {
    const p = await ler<PesoLivro>('chaves', peso(x.chave)), id = x.livro.id, pag = new Map(p?.notas.map((n) => [n.id, n.pagina])); livros = falta(livros, [x.livro]);
    if (p) { sessoes = falta(sessoes, p.sessoes); marcas = falta(marcas, p.marcas); if (p.leitura && !(await ler('leituras', id))) leituras.push(p.leitura); notas = notas.map((n) => (!n.livroId && pag.has(n.id) ? { ...n, livroId: id, pagina: pag.get(n.id)! } : n)); }
  }
  for (const { nota: n } of itens) if (n) { const existe = !n.livroId || livros.some((l) => l.id === n.livroId); notas = [...notas, { ...n, id: notas.some((y) => y.id === n.id) ? novoId() : n.id, ...(existe ? {} : { livroId: null, pagina: null }) }]; }
  const novos = <T,>(a: T[], b: T[]) => { const s = new Set(a); return b.filter((x) => !s.has(x)); };
  await transacao(['livros', 'sessoes', 'leituras', 'marcas', 'notas', 'chaves'], (loja) => {
    novos(de.livros, livros).forEach((x) => loja('livros').put(x)); novos(de.sessoes, sessoes).forEach((x) => loja('sessoes').put(x)); novos(de.marcas, marcas).forEach((x) => loja('marcas').put(x)); novos(de.notas, notas).forEach((x) => loja('notas').put(x)); leituras.forEach((x) => loja('leituras').put(x));
    loja('chaves').put(lixeira, 'lixeira'); itens.forEach((x) => loja('chaves').delete(peso(x.chave)));
  });
  mudar({ lixeira, livros, sessoes, marcas, notas });
});
/** Apaga de vez, com arquivo, capa e fotos. */
export const apagarDoLixo = (chaves: string[]) => naVez(async () => {
  const itens = estado.lixeira.filter((x) => chaves.includes(x.chave)); if (!itens.length) return; const lixeira = estado.lixeira.filter((x) => !chaves.includes(x.chave));
  // o mesmo livro pode ter voltado por um backup: aí o arquivo é dele
  const livres = itens.flatMap((x) => (x.livro && !porId(x.livro.id) && !lixeira.some((y) => y.livro?.id === x.livro!.id) ? [x.livro.id] : []));
  await transacao(['capas', 'arquivos', 'chaves'], (loja) => { loja('chaves').put(lixeira, 'lixeira'); itens.forEach((x) => loja('chaves').delete(peso(x.chave))); livres.forEach((id) => { loja('capas').delete(id); loja('arquivos').delete(id); }); });
  livres.forEach((id) => esquecerCapas(id)); mudar({ lixeira }); if (itens.some((x) => x.nota?.fotos?.length)) await varrerFotos(comLixeira).catch(() => 0);
});
const PRAZO = DIAS_LIXEIRA * 864e5;
export const diasNoLixo = (x: Lixo) => Math.max(1, Math.ceil((x.quando + PRAZO - Date.now()) / 864e5));
/** Celular que ligou com a data errada não pode esvaziar a lixeira: o vencimento só vale se continuar de pé uma hora depois. */
async function vencerLixeira() {
  try {
    const agora = Date.now(), fora = (x: Lixo) => agora - x.quando >= PRAZO; await apagarDoLixo(estado.lixeira.filter((x) => fora(x) && x.venceu && agora - x.venceu >= 3_600_000).map((x) => x.chave));
    if (estado.lixeira.some((x) => fora(x) !== !!x.venceu || (x.venceu ?? 0) > agora)) await naVez(async () => { const lixeira = estado.lixeira.map((x) => (fora(x) ? { ...x, venceu: x.venceu && x.venceu <= agora ? x.venceu : agora } : { ...x, venceu: undefined })); await gravarChave('lixeira', lixeira); mudar({ lixeira }); });
  } catch (e) { console.error(e); }
}

/* ---------- conta ---------- */
/** Uma coisa que veio da conta. `dados` nulo quer dizer que foi apagada em outro aparelho. */
export interface Vindo { tipo: string; id: string; dados: unknown }
const EM_LISTA = ['livros', 'sessoes', 'marcas', 'notas', 'lembretes'] as const;
/**
 * Põe no aparelho o que veio da conta. A tela muda no mesmo instante em que a gravação é pedida, para nada que a pessoa faça em seguida partir de dados velhos.
 * `sombra` é a anotação da conta: entra junto, ou nada entra. `antes` confere, na hora, se ainda vale gravar.
 */
export const receber = (itens: Vindo[], sombra: unknown, antes: () => Promise<boolean>) => naVez(async (): Promise<boolean> => {
  if (!(await antes())) return false;
  const p: Partial<Estado> = {}, de = (t: string) => itens.filter((x) => x.tipo === t), porIdDe = (t: string) => new Map(de(t).map((x) => [x.id, x.dados]));
  const lista = <T,>(l: T[], m: Map<string, unknown>, id: (x: T) => string): T[] => { const resto = new Map(m); return [...l.flatMap((x) => { const k = id(x); if (!resto.has(k)) return [x]; const d = resto.get(k) as T | null; resto.delete(k); return d ? [d] : []; }), ...([...resto.values()].filter(Boolean) as T[])]; };
  const lembra = porIdDe('lembretes'); for (const [id, d] of lembra) if (d) lembra.set(id, { ...(d as Lembrete), avisadoEm: estado.lembretes.find((x) => x.id === id)?.avisadoEm ?? null }); // cada aparelho sabe se já avisou
  for (const t of EM_LISTA) { const m = t === 'lembretes' ? lembra : porIdDe(t); if (m.size) (p as Record<string, unknown>)[t] = lista(estado[t] as { id: string }[], m, (x) => x.id); }
  const d = porIdDe('desafios'); if (d.size) p.desafios = lista(estado.desafios, d, (x) => x.id);
  const x = porIdDe('lixeira'); if (x.size) p.lixeira = lista(estado.lixeira, x, (y) => y.chave).sort((a, b) => b.quando - a.quando);
  const c = porIdDe('conquistas'); if (c.size) p.conquistas = { ...estado.conquistas, ...(Object.fromEntries([...c].filter(([, v]) => v)) as Guardadas) };
  const j = porIdDe('jornada').get('1'); if (j) p.jornada = j as Jornada;
  const pf = porIdDe('perfil').get('1'); if (pf) p.perfil = pf as Perfil;
  const a = porIdDe('ajustes'); if (a.size) { const novo = { ...estado.ajustes, ...Object.fromEntries([...a].filter(([, v]) => v !== null && v !== undefined)) } as Ajustes; novo.leitor = arrumarPrefs(novo.leitor); if (!CORES.some((y) => y.id === novo.cor)) novo.cor = estado.ajustes.cor; p.ajustes = novo; aplicarTema(novo); }
  const gravar = transacao(['livros', 'sessoes', 'marcas', 'notas', 'lembretes', 'leituras', 'chaves'], (loja) => {
    for (const t of [...EM_LISTA, 'leituras'] as const) for (const [id, v] of t === 'lembretes' ? lembra : porIdDe(t)) if (v) loja(t).put(v); else loja(t).delete(id);
    for (const [id, v] of porIdDe('pesos')) if (v) loja('chaves').put(v, peso(id)); else loja('chaves').delete(peso(id));
    for (const k of ['desafios', 'lixeira', 'conquistas', 'jornada', 'perfil', 'ajustes'] as const) if (p[k]) loja('chaves').put(p[k], k);
    loja('chaves').put(sombra, 'nuvem');
  }, false, true);
  if (Object.keys(p).length) mudar(p); await gravar; return true;
});
export const pesoDoLixo = peso;

export async function apagarTudo() {
  android?.esquecerCopias?.(); android?.largarPastaLivros?.();
  await transacao(LOJAS, (loja) => LOJAS.forEach((n) => loja(n).clear()));
  esquecerCapas(); esquecerIA(); guardarPendente(null); encerrar(); try { ['botao-ia', 'barra-trecho', 'tentativas', 'widget-capas', 'ainda-nao', 'convite-dia', 'foco-visto'].forEach((k) => localStorage.removeItem(k)); } catch { /* nada a limpar */ } marcar(false); try { sessionStorage.clear(); } catch { /* nada a limpar */ }
  aplicarTema(AJUSTES_PADRAO); mudar({ livros: [], sessoes: [], marcas: [], notas: [], lembretes: [], desafios: [], jornada: { semanas: [], visto: 0 }, lixeira: [], conquistas: {}, perfil: null, seguranca: null, bloqueado: false, ajustes: AJUSTES_PADRAO });
}

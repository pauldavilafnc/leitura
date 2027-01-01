/**
 * A conta: os mesmos dados em todo aparelho em que a pessoa entrar. O aplicativo continua funcionando sem internet; a conta só copia.
 *
 * Como funciona: `chaves/nuvem` (a sombra) guarda a impressão de cada coisa no último acerto com o servidor. O que está diferente da sombra
 * mudou aqui e sobe; o que o servidor tem de mais novo desce. Nenhuma tela precisa saber disso. Regras completas em docs/CONTEXTO.md.
 * Nunca sobem: PIN e senha do aplicativo (`seguranca`) e a chave da IA (`ia`).
 */
import { useSyncExternalStore } from 'react';
import { CONFIG } from '../config';
import { ler, ouvirGravacoes, retrato, transacao, type Loja } from '../db/banco';
import { pegar, pesoDoLixo, receber, type Vindo } from '../estado/loja';
import type { ArquivoLivro } from '../leitor/tipos';
import type { Ajustes, Capa, Foto, Livro, Lixo, Nota, Perfil } from '../tipos/modelos';
import { imagemChegou } from './capas';
import { deDataUrl, paraDataUrl } from './imagem';
import { juntarJornadas, type Jornada } from './jornada';

declare const __NUVEM__: { url: string; chave: string } | null;
const { url: URL_, chave: CHAVE } = __NUVEM__ ?? CONFIG.nuvem, BALDE = 'ravenhall';
const MAX_ARQUIVO = 50 * 1024 * 1024, MAX_TOTAL = 950 * 1024 * 1024;
export const ESPACO = 1024 * 1024 * 1024;

/* ---------- o que é guardado ---------- */
interface Conta { uid: string; email: string; acesso: string; renova: string; vence: number; /** O servidor não aceita mais esta entrada. */ caiu?: boolean }
/** `h` impressão do conteúdo ('' = apagado), `m` quando mudou, `p` falta subir (2 = já existia antes de entrar na conta). */
interface Item { h: string; m: number; p?: 1 | 2 }
type Parte = [campo: string, tamanho: number, tipo: string];
interface Pacote { fp: string; sha: string; partes: Parte[]; resto: Record<string, unknown> }
interface Sombra {
  uid: string; versao: number; itens: Record<string, Item>; pacotes: Record<string, Pacote>;
  /** Arquivo daqui que não é o da ficha: outro aparelho trocou, e o novo ainda não veio. Guarda para qual ficha isso vale. */ alheios: Record<string, string>;
  /** Pacote sem dono e desde quando. Só some da conta um dia depois. */ orfaos: Record<string, number>;
  /** O que não coube. */ fora: Record<string, { fp: string; motivo: 'grande' | 'cheio' }>;
  quando: number;
}
const novaSombra = (uid: string): Sombra => ({ uid, versao: 0, itens: {}, pacotes: {}, alheios: {}, orfaos: {}, fora: {}, quando: 0 });

export class ErroNuvem extends Error { constructor(public tipo: 'rede' | 'caiu' | 'servidor' | 'cheio' | 'recusado' | 'saiu', m: string) { super(m); } }
const SEM_REDE = 'Sem conexão com a sua conta agora. Confira a internet e tente de novo.';

/* ---------- estado para a tela ---------- */
export interface EstadoNuvem { email: string | null; caiu: boolean; fase: 'parada' | 'andando' | 'ok' | 'semrede' | 'erro'; texto: string; quando: number; uso: number; grandes: number; cheios: number; faltam: number; erro: string }
const VAZIO: EstadoNuvem = { email: null, caiu: false, fase: 'parada', texto: '', quando: 0, uso: 0, grandes: 0, cheios: 0, faltam: 0, erro: '' };
let tela: EstadoNuvem | undefined; const ouvintes = new Set<() => void>();
const mostrar = (p: Partial<EstadoNuvem> | null) => { tela = p ? { ...(tela ?? VAZIO), ...p } : VAZIO; ouvintes.forEach((f) => f()); };
/** `undefined` enquanto não se sabe se há conta. */
export const useNuvem = () => useSyncExternalStore((f) => { ouvintes.add(f); return () => { ouvintes.delete(f); }; }, () => tela);
export const temConta = () => !!tela?.email;

/* ---------- conversa com o servidor ---------- */
const trava = <T,>(nome: string, f: () => Promise<T>): Promise<T> => (navigator.locks ? navigator.locks.request(`ravenhall-${nome}`, f) as Promise<T> : f());
async function buscar(caminho: string, init: RequestInit & { ms?: number }, acesso?: string): Promise<Response> {
  const { ms = 30_000, ...r } = init;
  try { return await fetch(URL_ + caminho, { ...r, cache: 'no-store', signal: AbortSignal.timeout(ms), headers: { apikey: CHAVE, ...(acesso ? { Authorization: `Bearer ${acesso}` } : {}), ...(r.headers as Record<string, string>) } }); }
  catch { throw new ErroNuvem('rede', SEM_REDE); }
}
const guardarConta = (c: Conta) => transacao(['chaves'], (l) => { l('chaves').put(c, 'conta'); }, true, true);
const paraConta = (x: { access_token: string; refresh_token: string; expires_in: number; user: { id: string; email?: string } }): Conta => ({ uid: x.user.id, email: x.user.email ?? '', acesso: x.access_token, renova: x.refresh_token, vence: Date.now() + (x.expires_in - 90) * 1000 });
/** Entrega uma entrada válida. Duas abas não renovam ao mesmo tempo: a segunda usa o que a primeira trouxe. */
async function contaViva(velha = ''): Promise<Conta> {
  const serve = (c: Conta) => c.acesso !== velha && c.vence > Date.now(), a = await ler<Conta>('chaves', 'conta'); if (!a) throw new ErroNuvem('saiu', 'Você saiu da conta.'); if (a.caiu) throw new ErroNuvem('caiu', 'Entre de novo na sua conta.'); if (serve(a)) return a;
  return trava('entrada', async () => {
    const c = await ler<Conta>('chaves', 'conta'); if (!c) throw new ErroNuvem('saiu', 'Você saiu da conta.'); if (serve(c)) return c;
    const r = await buscar('/auth/v1/token?grant_type=refresh_token', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ refresh_token: c.renova }) });
    if (r.status === 429 || r.status >= 500) throw new ErroNuvem('servidor', 'O servidor da conta não respondeu direito. Tento de novo daqui a pouco.');
    if (!r.ok) { if (await ler('chaves', 'conta')) await guardarConta({ ...c, caiu: true }); throw new ErroNuvem('caiu', 'Entre de novo na sua conta.'); }
    const n = paraConta(await r.json()); if (!(await ler('chaves', 'conta'))) throw new ErroNuvem('saiu', 'Você saiu da conta.'); await guardarConta(n); return n;
  });
}
async function pedir(uid: string, caminho: string, init: RequestInit & { ms?: number } = {}): Promise<Response> {
  let c = await contaViva(); if (c.uid !== uid) throw new ErroNuvem('saiu', 'A conta mudou.'); let r = await buscar(caminho, init, c.acesso);
  if (r.status === 401 || (r.status === 400 && /jwt/i.test(await r.clone().text()))) { c = await contaViva(c.acesso); r = await buscar(caminho, init, c.acesso); if (r.status === 401) throw new ErroNuvem('caiu', 'Entre de novo na sua conta.'); }
  if (r.status === 429 || r.status >= 500) throw new ErroNuvem('servidor', 'O servidor da conta não respondeu direito. Tento de novo daqui a pouco.');
  return r;
}

/* ---------- impressão do conteúdo ---------- */
/** O banco do servidor não aceita letra nula nem metade de emoji, que aparecem em trechos cortados de livros. */
const limpo = (s: string) => s.replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]|[\uD800-\uDFFF]|\0/g, (x) => (x.length === 2 ? x : ''));
export const arrumado = (v: unknown): unknown => (typeof v === 'string' ? limpo(v) : Array.isArray(v) ? v.map((x) => arrumado(x === undefined ? null : x)) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, x]) => [k, arrumado(x)])) : typeof v === 'number' && !Number.isFinite(v) ? null : v);
export function impressao(v: unknown): string {
  const s = JSON.stringify(arrumado(v)); let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36) + s.length.toString(36);
}

/* ---------- o que existe no aparelho ---------- */
/** Valem só neste aparelho. */
const SO_AQUI: (keyof Ajustes)[] = ['copiaCada', 'copiaLivros', 'ultimaCopia', 'ultimoBackup', 'viuBackup', 'novato', 'bloquearApos'];
const LISTAS = ['livros', 'sessoes', 'marcas', 'notas', 'lembretes', 'leituras'] as const satisfies readonly Loja[];
/** Sumir daqui quer dizer que foi apagado. Dos outros tipos, nada é apagado pela conta. */
const APAGAVEIS = new Set<string>([...LISTAS, 'desafios', 'lixeira', 'pesos']);
const PACOTES = ['arquivos', 'capas', 'fotos'] as const; type TipoPacote = (typeof PACOTES)[number]; const ehPacote = (t: string): t is TipoPacote => (PACOTES as readonly string[]).includes(t);
const chave = (tipo: string, id: string) => `${tipo}/${id}`, abrir = (k: string): [string, string] => { const i = k.indexOf('/'); return [k.slice(0, i), k.slice(i + 1)]; };
type Local = Map<string, { h: string; dados: unknown }>;
/** `calmo` respira a cada punhado de itens, para virar página sem engasgar em celular simples. */
async function colher(calmo = false): Promise<Local> {
  const pesos = pegar().lixeira.filter((x) => x.livro).map((x) => pesoDoLixo(x.chave)), r = await retrato(LISTAS, ['perfil', 'ajustes', 'desafios', 'conquistas', 'jornada', 'lixeira', ...pesos], []), o: Local = new Map(); let vistos = 0;
  const por = (tipo: string, id: string, d: unknown) => { const dados = arrumado(d); o.set(chave(tipo, id), { h: impressao(dados), dados }); };
  for (const t of LISTAS) for (const x of r.listas[t]) { if (calmo && ++vistos % 400 === 0 && !document.hidden) await new Promise((ok) => setTimeout(ok)); if (t === 'lembretes') { const { avisadoEm: _, ...resto } = x as unknown as Record<string, unknown>; por(t, x.id, resto); } else por(t, x.id, x); }
  const pf = r.chaves.perfil as Perfil | undefined; if (pf) por('perfil', '1', { ...pf, foto: pf.foto ? await paraDataUrl(pf.foto) : null });
  for (const [k, v] of Object.entries((r.chaves.ajustes ?? {}) as Ajustes)) if (!SO_AQUI.includes(k as keyof Ajustes)) por('ajustes', k, { v });
  for (const d of (r.chaves.desafios ?? []) as { id: string }[]) por('desafios', d.id, d);
  for (const [k, v] of Object.entries((r.chaves.conquistas ?? {}) as Record<string, unknown>)) por('conquistas', k, { v });
  if (r.chaves.jornada) por('jornada', '1', r.chaves.jornada);
  for (const x of (r.chaves.lixeira ?? []) as Lixo[]) { por('lixeira', x.chave, x); const p = r.chaves[pesoDoLixo(x.chave)]; if (p) por('pesos', x.chave, p); }
  return o;
}
const idade = (d: unknown) => { const x = d as { atualizadoEm?: number; quando?: number; criadoEm?: number }; return x.atualizadoEm || x.quando || x.criadoEm || 1; };
/** Compara com a sombra e anota o que mudou, com a hora. Vale também sem internet: a ordem das mudanças não se perde. */
function marcar(s: Sombra, loc: Local, primeira: boolean) {
  const agora = Date.now();
  for (const [k, { h, dados }] of loc) {
    const it = s.itens[k], [tipo] = abrir(k); if (it?.h === h) continue;
    if (!it) s.itens[k] = { h, m: primeira ? (tipo === 'ajustes' || tipo === 'perfil' ? 0 : idade(dados)) : agora, p: primeira ? 2 : 1 };
    else s.itens[k] = { h, m: Math.max(it.m + 1, tipo === 'livros' || tipo === 'notas' || tipo === 'leituras' ? Math.min(agora, idade(dados)) : agora), p: it.p === 2 ? 2 : 1 };
  }
  for (const [k, it] of Object.entries(s.itens)) if (it.h && APAGAVEIS.has(abrir(k)[0]) && !loc.has(k)) { if (it.p === 2) delete s.itens[k]; else s.itens[k] = { h: '', m: Math.max(agora, it.m + 1), p: 1 }; }
}
/** Mexe na sombra com exclusividade entre abas. Se a pessoa saiu da conta no meio, não grava. */
const mexer = <T,>(uid: string, f: (s: Sombra) => Promise<T> | T): Promise<T> => trava('sombra', async () => {
  const s = (await ler<Sombra>('chaves', 'nuvem')) ?? novaSombra(uid); if (!(await ainda(uid)) || s.uid !== uid) throw new ErroNuvem('saiu', 'Você saiu da conta.');
  const r = await f(s); if (await ainda(uid)) await transacao(['chaves'], (l) => { l('chaves').put(s, 'nuvem'); }, false, true); return r;
});
const ainda = async (uid: string) => (await ler<Conta>('chaves', 'conta'))?.uid === uid;

/* ---------- descer ---------- */
interface Linha { tipo: string; id: string; dados: Record<string, unknown> | null; apagado: boolean; mudou: number; versao: number }
const PAGINA = 1000;
async function puxar(uid: string, folga: number): Promise<number> {
  const s0 = await ler<Sombra>('chaves', 'nuvem'); let desde = Math.max(0, (s0?.uid === uid ? s0.versao : 0) - folga); const linhas = new Map<string, Linha>();
  for (;;) {
    const r = await pedir(uid, `/rest/v1/registros?select=tipo,id,dados,apagado,mudou,versao&versao=gt.${desde}&order=versao.asc&limit=${PAGINA}`); if (!r.ok) throw new ErroNuvem('servidor', 'Não consegui ler os dados da conta.');
    const l = (await r.json()) as Linha[]; for (const x of l) linhas.set(chave(x.tipo, x.id), x); if (l.length) desde = l[l.length - 1].versao; if (l.length < PAGINA) break;
  }
  if (!linhas.size) return 0;
  // perfil traz a foto em texto; a conversão vem antes, para nada esperar no meio da gravação
  return trava('sombra', async () => {
    const s = (await ler<Sombra>('chaves', 'nuvem')) ?? novaSombra(uid); if (!(await ainda(uid)) || s.uid !== uid) throw new ErroNuvem('saiu', 'Você saiu da conta.');
    const loc = await colher(); marcar(s, loc, !s.versao && !Object.keys(s.itens).length); const vem: Vindo[] = [], donos = new Map(pegar().livros.map((l) => [l.id, l]));
    for (const [k, x] of linhas) {
      s.versao = Math.max(s.versao, x.versao); const it = s.itens[k];
      if (ehPacote(x.tipo)) { const a = s.pacotes[k]; if (it && it.m > x.mudou) continue; s.itens[k] = { h: '', m: x.mudou }; if (x.apagado || !x.dados) { if (a) delete s.pacotes[k]; } else s.pacotes[k] = x.dados as unknown as Pacote; continue; }
      if (x.apagado || !x.dados) {
        if (!it?.h) { if (!it?.p || it.m <= x.mudou) s.itens[k] = { h: '', m: Math.max(x.mudou, it?.m ?? 0) }; continue; }
        if (it.p === 2) { it.m = Math.max(it.m, x.mudou + 1); continue; } // entrar na conta nunca apaga o que já estava aqui
        if ((it.p && it.m > x.mudou) || !APAGAVEIS.has(x.tipo)) continue;
        vem.push({ tipo: x.tipo, id: x.id, dados: null }); s.itens[k] = { h: '', m: x.mudou }; continue;
      }
      const h = impressao(x.dados); if (it?.h === h) { s.itens[k] = { h, m: Math.max(it.m, x.mudou) }; continue; }
      if (x.tipo === 'jornada' && it?.p) { const j = juntarJornadas(x.dados as unknown as Jornada, loc.get(k)!.dados as Jornada), hj = impressao(j); vem.push({ tipo: 'jornada', id: x.id, dados: j }); s.itens[k] = hj === h ? { h, m: x.mudou } : { h: hj, m: Math.max(it.m, x.mudou + 1), p: 1 }; continue; }
      if (it?.p && it.m > x.mudou) continue;
      s.itens[k] = { h, m: x.mudou }; let d: unknown = x.dados;
      if (x.tipo === 'ajustes' || x.tipo === 'conquistas') { if (x.tipo === 'ajustes' && SO_AQUI.includes(x.id as keyof Ajustes)) continue; d = x.dados.v; }
      if (x.tipo === 'perfil') { let foto: Blob | null = null; try { foto = x.dados.foto ? deDataUrl(x.dados.foto as string) : null; } catch { foto = null; } d = { ...x.dados, foto }; }
      if (x.tipo === 'livros') { const a = donos.get(x.id), n = x.dados as unknown as Livro; if (a) for (const [t, f] of [['capas', fpCapa], ['arquivos', fpArquivo]] as const) if (f(a) && f(a) !== f(n)) s.alheios[chave(t, x.id)] = f(n); }
      vem.push({ tipo: x.tipo, id: x.id, dados: d });
    }
    if (!(await receber(vem, s, () => ainda(uid)))) throw new ErroNuvem('saiu', 'Você saiu da conta.');
    return linhas.size;
  });
}

/* ---------- subir ---------- */
const PRIMEIRO = new Set(['lixeira', 'pesos']), LOTE = 200, LOTE_BYTES = 900_000;
interface Envio { tipo: string; id: string; dados: unknown; apagado: boolean; mudou: number }
/** Devolve falso se o servidor recusou o conteúdo (não a conexão). */
async function gravar(uid: string, l: Envio[]): Promise<boolean> {
  const r = await pedir(uid, '/rest/v1/registros?on_conflict=dono,tipo,id', { method: 'POST', headers: { 'content-type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(l.map((x) => ({ dono: uid, ...x }))) });
  if (r.ok) return true; const t = await r.text(); console.error('conta', r.status, t.slice(0, 300)); if (/read-only|disk|quota/i.test(t)) throw new ErroNuvem('cheio', 'O espaço grátis da conta acabou.'); if (r.status === 403 || r.status === 404) throw new ErroNuvem('servidor', 'O servidor da conta recusou a gravação.'); return false;
}
async function enviar(uid: string): Promise<number> {
  const l = await mexer(uid, async (s) => {
    const loc = await colher(true); marcar(s, loc, !s.versao && !Object.keys(s.itens).length);
    return Object.entries(s.itens).flatMap(([k, it]): Envio[] => { if (!it.p) return []; const [tipo, id] = abrir(k); if (ehPacote(tipo)) return []; if (!it.h) return [{ tipo, id, dados: null, apagado: true, mudou: it.m }]; return [{ tipo, id, dados: loc.get(k)?.dados ?? null, apagado: false, mudou: it.m }].filter((x) => x.dados); });
  });
  // primeiro o que vai para a lixeira, por último o que sai: um corte no meio nunca deixa a conta sem as duas pontas
  const ordem = (x: Envio) => (x.apagado ? 2 : PRIMEIRO.has(x.tipo) ? 0 : 1); l.sort((a, b) => ordem(a) - ordem(b)); let recusados = 0;
  const feito = (x: Envio[]) => mexer(uid, (s) => { for (const y of x) { const it = s.itens[chave(y.tipo, y.id)]; if (it?.p && it.m === y.mudou) delete it.p; } });
  for (let i = 0; i < l.length;) {
    const lote: Envio[] = []; let bytes = 0; while (i < l.length && lote.length < LOTE && (!lote.length || bytes < LOTE_BYTES)) { bytes += JSON.stringify(l[i].dados ?? '').length; lote.push(l[i++]); }
    if (l.length > LOTE) mostrar({ texto: `Guardando na conta, ${Math.round((i / l.length) * 100)}%` });
    if (await gravar(uid, lote)) await feito(lote); else for (const x of lote) { if (await gravar(uid, [x])) await feito([x]); else recusados++; } // um item estranho não pode segurar os outros
  }
  if (recusados) console.error(`conta: ${recusados} itens recusados`); return l.length;
}

/* ---------- capas, fotos e arquivos dos livros ---------- */
const fpCapa = (l: Livro) => (l.capa ? String(l.capa) : ''), fpArquivo = (l: Livro) => (l.arquivo ? `${l.arquivo.formato}|${l.arquivo.tamanho}|${l.arquivo.nome}` : '');
/** O que deveria existir, a partir das fichas. O que está na lixeira ainda é da pessoa. */
function donos(): Map<string, { fp: string; naLixeira: boolean }> {
  const e = pegar(), o = new Map<string, { fp: string; naLixeira: boolean }>(), livro = (l: Livro, naLixeira: boolean) => { for (const [t, f] of [['capas', fpCapa], ['arquivos', fpArquivo]] as const) { const k = chave(t, l.id); if (f(l) && !o.has(k)) o.set(k, { fp: f(l), naLixeira }); } }, nota = (n: Nota, naLixeira: boolean) => n.fotos?.forEach((f) => { const k = chave('fotos', f.id); if (!o.has(k)) o.set(k, { fp: '1', naLixeira }); });
  e.livros.forEach((l) => livro(l, false)); e.notas.forEach((n) => nota(n, false)); e.lixeira.forEach((x) => { if (x.livro) livro(x.livro, true); if (x.nota) nota(x.nota, true); }); return o;
}
const pesoDe = (p: Pacote) => p.partes.reduce((n, x) => n + x[1], 0), usado = (s: Sombra) => [...new Map(Object.values(s.pacotes).map((p) => [p.sha, pesoDe(p)])).values()].reduce((a, b) => a + b, 0);
const caminho = (uid: string, sha: string) => `${BALDE}/${uid}/${sha}`;
async function desmontar(tipo: TipoPacote, id: string): Promise<{ partes: [string, Blob][]; resto: Record<string, unknown> } | null> {
  if (tipo === 'arquivos') { const a = await ler<ArquivoLivro>('arquivos', id); return a ? { partes: [['blob', a.blob]], resto: { nome: a.nome, formato: a.formato } } : null; }
  if (tipo === 'capas') { const c = await ler<Capa>('capas', id); return c ? { partes: [['cheia', c.cheia], ['mini', c.mini], ['original', c.original]].filter((x): x is [string, Blob] => x[1] instanceof Blob), resto: {} } : null; }
  const f = await ler<Foto>('fotos', id); return f ? { partes: [['cheia', f.cheia], ['mini', f.mini]], resto: {} } : null;
}
const apagarObjeto = async (uid: string, sha: string) => { const r = await pedir(uid, `/storage/v1/object/${caminho(uid, sha)}`, { method: 'DELETE' }); if (!r.ok && r.status !== 404 && !/not.?found/i.test(await r.text())) throw new ErroNuvem('servidor', 'O servidor da conta não respondeu direito. Tento de novo daqui a pouco.'); };
async function subirPacote(uid: string, k: string, fp: string): Promise<void> {
  const [tipo, id] = abrir(k) as [TipoPacote, string], d = await desmontar(tipo, id); if (!d) return;
  const partes = d.partes.map(([c, b]): Parte => [c, b.size, b.type]), tam = partes.reduce((n, x) => n + x[1], 0), fica = (motivo: 'grande' | 'cheio') => mexer(uid, (s) => { s.fora[k] = { fp, motivo }; });
  if (tam > MAX_ARQUIVO) { await fica('grande'); return; }
  const s0 = (await ler<Sombra>('chaves', 'nuvem'))!; if (usado(s0) + tam > MAX_TOTAL) { await fica('cheio'); return; }
  const corpo = new Blob(d.partes.map((x) => x[1]), { type: 'application/octet-stream' }), sha = [...new Uint8Array(await crypto.subtle.digest('SHA-256', await corpo.arrayBuffer()))].map((x) => x.toString(16).padStart(2, '0')).join('');
  if (!Object.values(s0.pacotes).some((p) => p.sha === sha)) {
    const r = await pedir(uid, `/storage/v1/object/${caminho(uid, sha)}`, { method: 'POST', headers: { 'content-type': 'application/octet-stream', 'cache-control': '3600' }, body: corpo, ms: 900_000 });
    if (!r.ok) { const t = await r.text(); if (!/duplicate|already exists/i.test(t)) { if (r.status === 413 || /too large|maximum|payload/i.test(t)) { await fica('grande'); return; } if (r.status === 402 || /quota|exceed/i.test(t)) { await fica('cheio'); return; } console.error('conta', r.status, t.slice(0, 300)); throw new ErroNuvem('servidor', 'O servidor da conta não aceitou um arquivo.'); } }
  }
  const p: Pacote = { fp, sha, partes, resto: arrumado(d.resto) as Record<string, unknown> }, m = Math.max(Date.now(), (s0.itens[k]?.m ?? 0) + 1); if (!(await gravar(uid, [{ tipo, id, dados: p, apagado: false, mudou: m }]))) throw new ErroNuvem('servidor', 'O servidor da conta não aceitou um arquivo.');
  const velho = await mexer(uid, (s) => { const a = s.pacotes[k]; s.pacotes[k] = p; s.itens[k] = { h: '', m }; delete s.fora[k]; delete s.orfaos[k]; return a && !Object.values(s.pacotes).some((x) => x.sha === a.sha) ? a.sha : ''; }); if (velho) await apagarObjeto(uid, velho);
}
async function descerPacote(uid: string, k: string, p: Pacote, andar?: (n: number) => void): Promise<boolean> {
  const [tipo, id] = abrir(k) as [TipoPacote, string], total = pesoDe(p), r = await pedir(uid, `/storage/v1/object/authenticated/${caminho(uid, p.sha)}`, { ms: 900_000 }); if (!r.ok) return false;
  let corpo: Blob; try { if (andar && r.body) { const l = r.body.getReader(), pedacos: Uint8Array<ArrayBuffer>[] = []; let n = 0; for (;;) { const x = await l.read(); if (x.done) break; pedacos.push(x.value); n += x.value.length; andar(Math.min(1, n / total)); } corpo = new Blob(pedacos); } else corpo = await r.blob(); } catch { throw new ErroNuvem('rede', SEM_REDE); }
  if (corpo.size !== total) throw new ErroNuvem('rede', 'O arquivo veio pela metade. Tente de novo.');
  const o: Record<string, unknown> = { id, ...p.resto }; let i = 0; for (const [campo, n, tipoParte] of p.partes) { o[campo] = corpo.slice(i, i + n, tipoParte); i += n; } if (tipo === 'arquivos') o.indice = null;
  await trava('sombra', async () => { const s = await ler<Sombra>('chaves', 'nuvem'); if (!s || s.uid !== uid || !(await ainda(uid))) throw new ErroNuvem('saiu', 'Você saiu da conta.'); delete s.alheios[k]; await transacao([tipo, 'chaves'], (l) => { l(tipo).put(o); l('chaves').put(s, 'nuvem'); }, false, true); });
  if (tipo !== 'arquivos') imagemChegou(id); return true;
}
const DIA = 864e5, daqui = (s: Sombra, ids: Record<string, Set<string>>, k: string, fp: string) => { const [t, id] = abrir(k); return ids[t].has(id) && s.alheios[k] !== fp; };
let reveCheio = true;
/** Devolve falso se parou no meio para deixar passar uma mudança mais urgente, como a página lida. */
async function pacotes(uid: string): Promise<boolean> {
  const { ids } = await retrato([], [], PACOTES), d = donos(), s = await mexer(uid, (x) => { if (reveCheio) { reveCheio = false; for (const k of Object.keys(x.fora)) if (x.fora[k].motivo === 'cheio') delete x.fora[k]; } for (const k of Object.keys(x.pacotes)) if (d.has(k)) delete x.orfaos[k]; else x.orfaos[k] ??= Date.now(); for (const k of Object.keys(x.orfaos)) if (!x.pacotes[k]) delete x.orfaos[k]; for (const [k, a] of Object.entries(x.alheios)) if (d.get(k)?.fp !== a) delete x.alheios[k]; for (const k of Object.keys(x.fora)) if (d.get(k)?.fp !== x.fora[k].fp) delete x.fora[k]; return x; });
  const subir: [string, string][] = [], descer: [string, Pacote][] = [];
  for (const [k, { fp, naLixeira }] of d) { const p = s.pacotes[k], aqui = daqui(s, ids, k, fp); if (p?.fp === fp) { if (!aqui && !naLixeira && !k.startsWith('arquivos/')) descer.push([k, p]); } else if (aqui && !s.fora[k]) subir.push([k, fp]); }
  let n = 0; const vez = async () => { for (let x = descer.pop(); x; x = descer.pop()) { await descerPacote(uid, x[0], x[1]); if (++n % 8 === 0) mostrar({ texto: `Trazendo capas e fotos, faltam ${descer.length}` }); } }; await Promise.all([vez(), vez(), vez(), vez()]);
  subir.sort((a, b) => Number(a[0].startsWith('arquivos/')) - Number(b[0].startsWith('arquivos/'))); // as imagens são leves e vão primeiro
  for (let i = 0; i < subir.length; i++) { mostrar({ texto: subir[i][0].startsWith('arquivos/') ? `Guardando os livros, ${i + 1} de ${subir.length}` : 'Guardando capas e fotos' }); await subirPacote(uid, ...subir[i]); if (denovo && i < subir.length - 1) return false; }
  for (const [k, desde] of Object.entries(s.orfaos)) if (Date.now() - desde > DIA) {
    const [tipo, id] = abrir(k), m = Math.max(Date.now(), (s.itens[k]?.m ?? 0) + 1); await gravar(uid, [{ tipo, id, dados: null, apagado: true, mudou: m }]);
    const sha = await mexer(uid, (x) => { const a = x.pacotes[k]; delete x.pacotes[k]; delete x.orfaos[k]; x.itens[k] = { h: '', m }; return a && !Object.values(x.pacotes).some((y) => y.sha === a.sha) ? a.sha : ''; }); if (sha) await apagarObjeto(uid, sha);
  }
  return true;
}
/** O livro que alguém quer ler agora. Devolve falso se a conta não tem o arquivo; erro de conexão vira mensagem. */
export async function trazerLivro(id: string, andar?: (n: number) => void): Promise<boolean> {
  const c = await ler<Conta>('chaves', 'conta'), s = await ler<Sombra>('chaves', 'nuvem'), k = chave('arquivos', id), l = pegar().livros.find((x) => x.id === id), p = s?.pacotes[k]; if (!c || !l || !p || p.fp !== fpArquivo(l)) return false;
  return descerPacote(c.uid, k, p, andar);
}
/** O arquivo guardado aqui é de antes de outro aparelho trocar o livro. */
export async function arquivoVelho(l: Livro): Promise<boolean> { const s = await ler<Sombra>('chaves', 'nuvem'), k = chave('arquivos', l.id); return !!s && s.alheios[k] === fpArquivo(l) && s.pacotes[k]?.fp === fpArquivo(l); }
async function livrosQueFaltam(): Promise<[string, Pacote][]> { const s = await ler<Sombra>('chaves', 'nuvem'); if (!s) return []; const { ids } = await retrato([], [], ['arquivos']); return [...donos()].flatMap(([k, { fp, naLixeira }]): [string, Pacote][] => (k.startsWith('arquivos/') && !naLixeira && s.pacotes[k]?.fp === fp && !daqui(s, ids, k, fp) ? [[k, s.pacotes[k]]] : [])); }
/** Traz todos os livros da conta para ler sem internet. */
export async function trazerTodos(andar: (feitos: number, total: number) => void): Promise<number> {
  const c = await ler<Conta>('chaves', 'conta'); if (!c) return 0; const l = await livrosQueFaltam(); let n = 0; for (const [k, p] of l) { andar(n, l.length); if (await descerPacote(c.uid, k, p)) n++; } await contar(c.uid); return n;
}

/* ---------- a volta completa ---------- */
async function contar(uid: string) { const s = await ler<Sombra>('chaves', 'nuvem'); if (s?.uid !== uid) return; const f = Object.values(s.fora); mostrar({ quando: s.quando, uso: usado(s), grandes: f.filter((x) => x.motivo === 'grande').length, cheios: f.filter((x) => x.motivo === 'cheio').length, faltam: (await livrosQueFaltam()).length }); }
let girando: Promise<void> | null = null, denovo = false, tempo = 0, tentativas = 0, ultimaFolga = 0, sujo = true;
const FOLGA = 500;
async function volta(): Promise<void> {
  const c = await ler<Conta>('chaves', 'conta'); if (!c) { if (tela?.email !== null) mostrar(null); return; } if (c.caiu) { mostrar({ email: c.email, caiu: true, fase: 'parada', texto: '' }); return; }
  mostrar({ email: c.email, caiu: false, fase: 'andando', texto: '' });
  try {
    // de vez em quando relê um pedaço já visto: duas gravações simultâneas podem aparecer fora de ordem no servidor
    const folga = Date.now() - ultimaFolga > 600_000 ? FOLGA : 0; const vieram = await puxar(c.uid, folga); if (folga) ultimaFolga = Date.now(); avisarEmDia();
    if (vieram || sujo) { sujo = false; let fim = false; try { await enviar(c.uid); fim = await pacotes(c.uid); } finally { if (!fim) sujo = true; } await mexer(c.uid, (s) => { s.quando = Date.now(); }); await contar(c.uid); } else mostrar({ quando: Date.now() }); // nada mudou em lugar nenhum: nem relê o banco
    tentativas = 0; mostrar({ fase: 'ok', texto: '', erro: '' });
  } catch (e) {
    const x = e instanceof ErroNuvem ? e : null; if (!x) console.error(e); if (x?.tipo === 'saiu') { if (!(await ler('chaves', 'conta'))) mostrar(null); return; }
    if (x?.tipo === 'caiu') { mostrar({ caiu: true, fase: 'parada', texto: '' }); return; }
    tentativas++; mostrar({ fase: x?.tipo === 'rede' ? 'semrede' : 'erro', texto: '', erro: x?.message ?? 'Algo deu errado ao falar com a sua conta.' }); if (navigator.onLine) agendar(Math.min(300_000, 5000 * 2 ** tentativas));
  }
}
/** Acerta com a conta agora. Pedidos no meio de uma volta viram uma volta a mais no fim. */
export function sincronizar(): Promise<void> {
  clearTimeout(tempo); tempo = 0; if (girando) { denovo = true; return girando; }
  girando = (async () => { do { denovo = false; await trava('volta', volta); } while (denovo); })().catch((e) => console.error(e)).finally(() => { girando = null; }); return girando;
}
function agendar(ms: number) { clearTimeout(tempo); tempo = window.setTimeout(() => void sincronizar(), ms); }
/** Sem internet, anota o que mudou e quando. */
const anotar = async () => { const c = await ler<Conta>('chaves', 'conta'); if (c) await mexer(c.uid, async (s) => marcar(s, await colher(true), !s.versao && !Object.keys(s.itens).length)).catch(() => undefined); };
const esperam = new Set<() => void>(); let emDia = 0; const avisarEmDia = () => { emDia = Date.now(); esperam.forEach((f) => f()); esperam.clear(); };
/** Antes de abrir um livro: dá um instante para chegar a página em que a pessoa parou no outro aparelho. */
export function emDiaOu(ms: number): Promise<void> { if (!temConta() || tela!.caiu || !navigator.onLine || Date.now() - emDia < 20_000) return Promise.resolve(); void sincronizar(); return new Promise((ok) => { esperam.add(ok); setTimeout(() => { esperam.delete(ok); ok(); }, ms); }); }

let ligada = false;
export async function ligarNuvem(): Promise<void> {
  if (ligada) return; ligada = true; const c = await ler<Conta>('chaves', 'conta').catch(() => undefined); mostrar(c ? { email: c.email, caiu: !!c.caiu } : null);
  let sai = 0; ouvirGravacoes(() => { if (!temConta()) return; sujo = true; clearTimeout(sai); sai = window.setTimeout(() => { if (navigator.onLine && !tela!.caiu) void sincronizar(); else void anotar(); }, 2500); });
  document.addEventListener('visibilitychange', () => { if (!temConta()) return; if (document.hidden) { if (sai) { clearTimeout(sai); sai = 0; void sincronizar(); } } else void sincronizar(); });
  addEventListener('online', () => { tentativas = 0; if (temConta()) void sincronizar(); }); addEventListener('offline', () => { if (temConta()) mostrar({ fase: 'semrede', texto: '', erro: SEM_REDE }); });
  setInterval(() => { if (temConta() && !tela!.caiu && !document.hidden && navigator.onLine && !girando && !tempo) void sincronizar(); }, 60_000);
  if (c) void sincronizar();
}

/* ---------- entrar e sair ---------- */
/** Entra e espera os dados chegarem (as capas e os livros continuam vindo depois). */
export async function entrar(email: string, senha: string): Promise<void> {
  const r = await buscar('/auth/v1/token?grant_type=password', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: email.trim(), password: senha }) });
  if (!r.ok) {
    const t = await r.text(); if (r.status === 429) throw new ErroNuvem('recusado', 'Muitas tentativas seguidas. Espere um minuto e tente de novo.'); if (/not.?confirmed/i.test(t)) throw new ErroNuvem('recusado', 'Esse e-mail ainda não foi confirmado no servidor.');
    if (r.status === 400 || r.status === 422) throw new ErroNuvem('recusado', 'E-mail ou senha não conferem.'); throw new ErroNuvem('servidor', 'O servidor da conta não respondeu. Tente de novo daqui a pouco.');
  }
  const c = paraConta(await r.json()), s = await ler<Sombra>('chaves', 'nuvem');
  await trava('sombra', () => transacao(['chaves'], (l) => { l('chaves').put(c, 'conta'); if (s?.uid !== c.uid) l('chaves').put(novaSombra(c.uid), 'nuvem'); }, false, true));
  emDia = 0; sujo = true; reveCheio = true; ultimaFolga = 0; tentativas = 0; mostrar({ ...VAZIO, email: c.email, fase: 'andando' });
  const veio = new Promise<void>((ok) => esperam.add(ok)); const fim = sincronizar(); await Promise.race([veio, fim]); if (!emDia) throw new ErroNuvem('rede', tela?.erro || SEM_REDE);
}
/** Sai só deste aparelho. Os dados daqui ficam, e os da conta também. */
export async function sairDaConta(): Promise<void> {
  const c = await ler<Conta>('chaves', 'conta'); if (c && !c.caiu && navigator.onLine) await buscar('/auth/v1/logout?scope=local', { method: 'POST', ms: 5000 }, c.acesso).catch(() => undefined);
  await transacao(['chaves'], (l) => { l('chaves').delete('conta'); }, false, true); clearTimeout(tempo); mostrar(null);
}
